export type Lang = 'en' | 'zh' | 'ja'

export type Unit = 'KB' | 'MB'

export type Format = 'keep' | 'image/webp' | 'image/jpeg' | 'image/png' | 'image/avif'

export type ItemState = 'queued' | 'working' | 'done' | 'error'

/** What the worker hands back for one file. */
export interface Result {
  blob: Blob
  type: string
  width: number
  height: number
  originalWidth: number
  originalHeight: number
  targetBytes: number
  /** The file already fit, so nothing was re-encoded. */
  keptOriginal: boolean
}

/** One row of the queue. Mutated in place; the queue announces the change. */
export interface Item {
  id: number
  key: string
  file: File
  name: string
  size: number
  type: string
  state: ItemState
  result: Result | null
  resultSignature: string
  error: string
  stale: boolean
  thumbUrl: string
  outUrl: string
  previewUrl: string
  removed: boolean
}

export interface Messages {
  targetBytes: number
  format: Format
}
