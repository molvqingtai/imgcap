import { computed, signal } from '@lit-labs/signals'
import { saveBlob, saveZip } from './download'
import { outputName } from './engine'
import { isSupportedType } from './formats'
import { WorkerPool } from './pool'
import type { Settings } from './settings'
import { dropThumbnail } from './thumbs'
import type { Issue, Item, ItemStatus } from './types'
import { buildZip, sanitizeName, uniqueName } from './zip'
import { strings } from '../i18n/strings'

const MAX_FILES = 80
const MAX_BYTES = 200 * 1024 * 1024

export type ToastTone = 'info' | 'warn' | 'error'

export interface QueueHooks {
  toast(message: string, tone?: ToastTone): void
}

/** The queue: what was dropped, what is running, what came out. The list is a
    signal of immutable items; every change swaps in a new item and a new list. */
export class Queue {
  readonly items = signal<readonly Item[]>([])
  readonly zipping = signal(false)
  readonly packing = signal<{ done: number; total: number } | null>(null)

  /** The queue as rows render it: each item with the state it is shown in. */
  readonly rows = computed(() =>
    this.items
      .get()
      .map((item) => ({ item, state: this.status(item), retryable: this.canRetry(item) })),
  )

  private seq = 0
  private pool = new WorkerPool()
  private previews = new Map<number, string>()
  private resultUrls = new Map<number, string>()

  constructor(
    private settings: Settings,
    private hooks: QueueHooks,
  ) {}

  /* ------------------------------------------------------------------ */
  /* reading                                                            */
  /* ------------------------------------------------------------------ */

  /** The state a row shows, stale when the settings moved past its result. */
  status(item: Item): ItemStatus {
    return item.state === 'done' && item.resultSignature !== this.settings.signature.get()
      ? 'stale'
      : item.state
  }

  canRetry(item: Item): boolean {
    return item.issue === null
  }

  fileName(item: Item): string {
    if (!item.result) return item.name
    return item.result.keptOriginal ? item.name : outputName(item.name, item.result.type)
  }

  /** Preview url for the compare dialog; the original file, decoded once. */
  previewUrl(item: Item): string {
    let url = this.previews.get(item.id)
    if (!url) {
      url = URL.createObjectURL(item.file)
      this.previews.set(item.id, url)
    }
    return url
  }

  /** The compressed file's object URL, made when something shows it. */
  resultUrl(item: Item): string {
    if (!item.result) return ''
    let url = this.resultUrls.get(item.id)
    if (!url) {
      url = URL.createObjectURL(item.result.blob)
      this.resultUrls.set(item.id, url)
    }
    return url
  }

  /* ------------------------------------------------------------------ */
  /* changing                                                           */
  /* ------------------------------------------------------------------ */

  addFiles(fileList: ArrayLike<File> | File[] | null | undefined): void {
    const files = Array.from(fileList || [])
    if (!files.length) return

    const items = [...this.items.get()]
    let duplicates = 0
    let overflow = 0
    let rejected = 0
    let appended = 0

    for (const file of files) {
      if (items.length >= MAX_FILES) {
        overflow++
        continue
      }

      const key = `${file.name}:${file.size}:${file.type}`
      if (items.some((item) => item.key === key)) {
        duplicates++
        continue
      }

      const issue: Issue | null = !isSupportedType(file.type)
        ? 'unsupported'
        : file.size === 0
          ? 'empty'
          : file.size > MAX_BYTES
            ? 'tooLarge'
            : null
      if (issue) rejected++

      items.push({
        id: ++this.seq,
        key,
        file,
        name: file.name || `image-${this.seq}`,
        size: file.size,
        type: file.type,
        state: issue ? 'error' : 'queued',
        result: null,
        resultSignature: '',
        issue,
        error: null,
      })
      appended++
    }

    if (overflow) this.hooks.toast(strings.tooMany(), 'warn')
    if (duplicates) this.hooks.toast(strings.duplicates(duplicates), 'info')
    if (rejected) this.hooks.toast(strings.rejected(rejected), 'warn')
    if (!appended) return

    this.items.set(items)
    this.pump()
  }

  remove(item: Item): void {
    this.release(item)
    this.items.set(this.items.get().filter((other) => other.id !== item.id))
  }

  retry(item: Item): void {
    this.patch(item.id, { state: 'queued', error: null })
    this.pump()
  }

  clear(): void {
    for (const item of this.items.get()) this.release(item)
    this.items.set([])
  }

  /** Runs everything again that the current settings have overtaken. */
  retryStale(): void {
    this.items.set(
      this.items
        .get()
        .map((item) =>
          this.status(item) === 'stale' || (item.state === 'error' && this.canRetry(item))
            ? { ...item, state: 'queued', error: null, issue: null }
            : item,
        ),
    )
    this.pump()
  }

  download(item: Item): void {
    if (!item.result) return
    saveBlob(item.result.blob, this.fileName(item))
  }

  async downloadAll(): Promise<void> {
    const signatureNow = this.settings.signature.get()
    const all = this.items.get().filter((item) => item.result)
    const ready = all.filter((item) => item.resultSignature === signatureNow)
    const skipped = all.length - ready.length
    if (this.zipping.get()) return
    if (!ready.length) {
      if (all.length) this.hooks.toast(strings.reapplyFirst(), 'warn')
      return
    }

    this.zipping.set(true)

    try {
      const used = new Set<string>()
      const entries = ready.map((item) => ({
        name: uniqueName(sanitizeName(this.fileName(item)), used),
        blob: item.result!.blob,
      }))

      const saved = await saveZip(() =>
        buildZip(entries, (done, total) => this.packing.set({ done, total })),
      )
      if (!saved) return
      this.hooks.toast(strings.packed(entries.length, skipped ? strings.packedSuffix(skipped) : ''))
    } catch (error) {
      this.hooks.toast(strings.zipFailed((error as Error)?.message || 'unknown'), 'error')
    } finally {
      this.zipping.set(false)
      this.packing.set(null)
    }
  }

  terminate(): void {
    this.pool.terminate()
  }

  /* ------------------------------------------------------------------ */
  /* compression                                                        */
  /* ------------------------------------------------------------------ */

  private pump(): void {
    let slots =
      this.pool.concurrency - this.items.get().filter((item) => item.state === 'working').length
    while (slots-- > 0) {
      const next = this.items.get().find((item) => item.state === 'queued')
      if (!next) break
      void this.runItem(next)
    }
  }

  /* Runs synchronously up to the first await, so the item is already marked
     working when pump() looks for the next one. */
  private async runItem(item: Item): Promise<void> {
    this.patch(item.id, { state: 'working', error: null })

    const options = this.settings.options.get()
    const signature = this.settings.signature.get()

    try {
      const outcome = await this.pool.compress(item.file, options)
      if (!outcome.ok) {
        this.patch(item.id, { state: 'error', error: outcome.failure })
        return
      }
      const current = this.find(item.id)
      if (!current) return
      const old = this.resultUrls.get(item.id)
      if (old) {
        URL.revokeObjectURL(old)
        this.resultUrls.delete(item.id)
      }
      this.patch(item.id, {
        state: 'done',
        result: outcome.result,
        resultSignature: signature,
      })
    } catch (error) {
      this.patch(item.id, {
        state: 'error',
        error: { message: (error as Error)?.message || '' },
      })
    } finally {
      this.pump()
    }
  }

  /* ------------------------------------------------------------------ */
  /* plumbing                                                           */
  /* ------------------------------------------------------------------ */

  private find(id: number): Item | undefined {
    return this.items.get().find((item) => item.id === id)
  }

  private patch(id: number, change: Partial<Item>): void {
    this.items.set(this.items.get().map((item) => (item.id === id ? { ...item, ...change } : item)))
  }

  private release(item: Item): void {
    const result = this.resultUrls.get(item.id)
    if (result) URL.revokeObjectURL(result)
    this.resultUrls.delete(item.id)
    const preview = this.previews.get(item.id)
    if (preview) URL.revokeObjectURL(preview)
    this.previews.delete(item.id)
    dropThumbnail(item.file)
  }
}
