import { computed, signal } from '@lit-labs/signals'
import { saveBlob, stamp } from './download'
import { outputName, SUPPORTED_TYPES } from './engine'
import { WorkerPool } from './pool'
import type { Settings } from './settings'
import { strings } from './strings'
import { dropThumbnail } from './thumbs'
import type { Issue, Item, ItemStatus } from './types'
import { buildZip, sanitizeName, uniqueName } from './zip'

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

  readonly working = computed(() => this.items.get().filter((item) => item.state === 'working'))

  private seq = 0
  private pool = new WorkerPool()
  private previews = new Map<number, string>()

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
    return SUPPORTED_TYPES.includes(item.type) && item.size > 0 && item.size <= MAX_BYTES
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

      const issue: Issue | null = !SUPPORTED_TYPES.includes(file.type)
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
        error: '',
        outUrl: '',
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
    this.patch(item.id, { state: 'queued', error: '' })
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
            ? { ...item, state: 'queued', error: '', issue: null }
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
    if (!ready.length || this.zipping.get()) {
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

      const zip = await buildZip(entries, (done, total) => this.packing.set({ done, total }))

      saveBlob(zip, `imgcap-${stamp()}.zip`)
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
    while (this.working.get().length < this.pool.concurrency) {
      const next = this.items.get().find((item) => item.state === 'queued')
      if (!next) break
      void this.runItem(next)
    }
  }

  /* Runs synchronously up to the first await, so the item is already marked
     working when pump() looks for the next one. */
  private async runItem(item: Item): Promise<void> {
    this.patch(item.id, { state: 'working', error: '' })

    const options = this.settings.options.get()
    const signature = this.settings.signature.get()

    try {
      const result = await this.pool.compress(item.file, options)
      const current = this.find(item.id)
      if (!current) return
      if (current.outUrl) URL.revokeObjectURL(current.outUrl)
      this.patch(item.id, {
        state: 'done',
        result,
        resultSignature: signature,
        outUrl: URL.createObjectURL(result.blob),
      })
    } catch (error) {
      if (!this.find(item.id)) return
      this.patch(item.id, { state: 'error', error: (error as Error)?.message || '' })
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
    if (item.outUrl) URL.revokeObjectURL(item.outUrl)
    const preview = this.previews.get(item.id)
    if (preview) URL.revokeObjectURL(preview)
    this.previews.delete(item.id)
    dropThumbnail(item.file)
  }
}
