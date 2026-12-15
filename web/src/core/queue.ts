import { outputName, SUPPORTED_TYPES } from './engine'
import { saveBlob, stamp } from './download'
import type { I18n } from './i18n'
import { WorkerPool } from './pool'
import type { Settings } from './settings'
import type { Item, Result } from './types'
import { buildZip, sanitizeName, uniqueName } from './zip'

const MAX_FILES = 80
const MAX_BYTES = 200 * 1024 * 1024
const THUMB_WIDTH = 96

export type ToastTone = 'info' | 'warn' | 'error'

export interface QueueHooks {
  toast(message: string, tone?: ToastTone): void
}

/** The queue: what was dropped, what is running, what came out. */
export class Queue {
  items: Item[] = []
  running = 0
  zipping = false
  packing: { done: number; total: number } | null = null

  private seq = 0
  private pool = new WorkerPool()
  private listeners = new Set<() => void>()

  constructor(
    private settings: Settings,
    private i18n: I18n,
    private hooks: QueueHooks,
  ) {}

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /* ---------------------------------------------------------------- */
  /* adding                                                            */
  /* ---------------------------------------------------------------- */

  addFiles(fileList: ArrayLike<File> | File[] | null | undefined): void {
    const files = Array.from(fileList || [])
    if (!files.length) return

    let duplicates = 0
    let overflow = 0
    let rejected = 0
    const appended: Item[] = []

    for (const file of files) {
      if (this.items.length >= MAX_FILES) {
        overflow++
        continue
      }

      const key = `${file.name}:${file.size}:${file.type}`
      if (this.items.some((item) => item.key === key)) {
        duplicates++
        continue
      }

      const item: Item = {
        id: ++this.seq,
        key,
        file,
        name: file.name || `image-${this.seq}`,
        size: file.size,
        type: file.type,
        state: 'queued',
        result: null,
        resultSignature: '',
        error: '',
        stale: false,
        thumbUrl: '',
        outUrl: '',
        previewUrl: '',
        removed: false,
      }

      if (!SUPPORTED_TYPES.includes(item.type)) {
        item.state = 'error'
        item.error = this.i18n.t('errUnsupported')
        rejected++
      } else if (file.size === 0) {
        item.state = 'error'
        item.error = this.i18n.t('errEmpty')
        rejected++
      } else if (file.size > MAX_BYTES) {
        item.state = 'error'
        item.error = this.i18n.t('errTooLarge')
        rejected++
      }

      this.items.push(item)
      appended.push(item)
    }

    if (overflow) this.hooks.toast(this.i18n.t('tooMany'), 'warn')
    if (duplicates) this.hooks.toast(this.i18n.t('duplicates', { n: duplicates }), 'info')
    if (rejected) this.hooks.toast(this.i18n.t('rejected', { n: rejected }), 'warn')
    if (!appended.length) return

    this.emit()
    for (const item of appended) void this.makeThumb(item)
    this.pump()
  }

  /* ------------------------------------------------------------------ */
  /* items                                                              */
  /* ------------------------------------------------------------------ */

  canRetry(item: Item): boolean {
    return SUPPORTED_TYPES.includes(item.type) && item.size > 0 && item.size <= MAX_BYTES
  }

  remove(item: Item): void {
    item.removed = true
    this.release(item)
    const index = this.items.indexOf(item)
    if (index >= 0) this.items.splice(index, 1)
    this.emit()
  }

  retry(item: Item): void {
    item.state = 'queued'
    item.error = ''
    this.emit()
    this.pump()
  }

  clear(): void {
    for (const item of this.items) {
      item.removed = true
      this.release(item)
    }
    this.items = []
    this.emit()
  }

  retryStale(): void {
    for (const item of this.items) {
      if (item.stale || (item.state === 'error' && this.canRetry(item))) {
        item.state = 'queued'
        item.error = ''
        item.stale = false
      }
    }
    this.emit()
    this.pump()
  }

  /** A result no longer matches the settings on screen. */
  markStale(): void {
    const current = this.settings.signature
    let changed = false
    for (const item of this.items) {
      if (item.state !== 'done') continue
      const stale = item.resultSignature !== current
      if (item.stale !== stale) {
        item.stale = stale
        changed = true
      }
    }
    if (changed) this.emit()
  }

  /* ------------------------------------------------------------------ */
  /* compression                                                        */
  /* ------------------------------------------------------------------ */

  private pump(): void {
    while (this.running < this.pool.concurrency) {
      const next = this.items.find((item) => item.state === 'queued')
      if (!next) break
      void this.runItem(next)
    }
  }

  private async runItem(item: Item): Promise<void> {
    this.running++
    item.state = 'working'
    item.error = ''
    this.emit()

    const options = this.settings.options
    const signature = this.settings.signature

    try {
      const result: Result = await this.pool.compress(item.file, options)
      if (item.removed) return
      if (item.outUrl) URL.revokeObjectURL(item.outUrl)
      item.result = result
      item.resultSignature = signature
      item.outUrl = URL.createObjectURL(result.blob)
      item.state = 'done'
      item.stale = false
    } catch (error) {
      if (item.removed) return
      item.state = 'error'
      item.error = (error as Error)?.message || this.i18n.t('errFailed')
    } finally {
      this.running--
      if (!item.removed) {
        this.emit()
        this.pump()
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* thumbnails                                                         */
  /* ------------------------------------------------------------------ */

  /* Decoding a 12 megapixel photo to paint a 34px square is the single most
     expensive thing a long queue does, and it happens again every time a row
     scrolls into view. Render one small bitmap instead and keep the original
     file for the compare dialog. */
  private async makeThumb(item: Item): Promise<void> {
    if (!SUPPORTED_TYPES.includes(item.type)) return

    try {
      const bitmap = await createImageBitmap(item.file, {
        resizeWidth: THUMB_WIDTH,
        resizeQuality: 'low',
      })
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
      bitmap.close()

      const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.8 })
      if (item.removed) return
      item.thumbUrl = URL.createObjectURL(blob)
      this.emit()
    } catch {
      /* Keep the placeholder: pointing the <img> at a huge original is what
         paints a broken-image icon while the browser chews on the decode. */
    }
  }

  /* ------------------------------------------------------------------ */
  /* downloads                                                          */
  /* ------------------------------------------------------------------ */

  fileName(item: Item): string {
    if (!item.result) return item.name
    return item.result.keptOriginal ? item.name : outputName(item.name, item.result.type)
  }

  download(item: Item): void {
    if (!item.result) return
    saveBlob(item.result.blob, this.fileName(item))
  }

  async downloadAll(): Promise<void> {
    const signatureNow = this.settings.signature
    const all = this.items.filter((item) => item.result)
    const ready = all.filter((item) => item.resultSignature === signatureNow)
    const skipped = all.length - ready.length
    if (!ready.length || this.zipping) {
      if (all.length) this.hooks.toast(this.i18n.t('reapplyFirst'), 'warn')
      return
    }

    this.zipping = true
    this.emit()

    try {
      const used = new Set<string>()
      const entries = ready.map((item) => ({
        name: uniqueName(sanitizeName(this.fileName(item)), used),
        blob: item.result!.blob,
      }))

      const zip = await buildZip(entries, (done, total) => {
        this.packing = { done, total }
        this.emit()
      })

      saveBlob(zip, `imgcap-${stamp()}.zip`)
      const suffix = skipped ? this.i18n.t('packedSuffix', { n: skipped }) : ''
      this.hooks.toast(this.i18n.t('packed', { n: entries.length, suffix }))
    } catch (error) {
      this.hooks.toast(
        this.i18n.t('zipFailed', { msg: (error as Error)?.message || 'unknown' }),
        'error',
      )
    } finally {
      this.zipping = false
      this.packing = null
      this.emit()
    }
  }

  /** Preview url for the compare dialog; the original file, decoded once. */
  previewUrl(item: Item): string {
    if (!item.previewUrl) item.previewUrl = URL.createObjectURL(item.file)
    return item.previewUrl
  }

  terminate(): void {
    this.pool.terminate()
  }

  private release(item: Item): void {
    if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl)
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    if (item.outUrl) URL.revokeObjectURL(item.outUrl)
    item.thumbUrl = ''
    item.previewUrl = ''
    item.outUrl = ''
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}
