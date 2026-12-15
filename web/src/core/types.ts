export type Unit = 'KB' | 'MB'

export type Format = 'keep' | 'image/webp' | 'image/jpeg' | 'image/png' | 'image/avif'

export type ItemState = 'queued' | 'working' | 'done' | 'error'

/** What a row shows: the state, with a finished result that no longer matches
    the settings on screen called out as stale. */
export type ItemStatus = ItemState | 'stale'

/** Why a file never reached the worker; translated when it is shown. */
export type Issue = 'unsupported' | 'empty' | 'tooLarge'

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

/** One row of the queue. Never mutated: a change replaces the item, which is
    what lets a row see that it changed. */
export interface Item {
  readonly id: number
  readonly key: string
  readonly file: File
  readonly name: string
  readonly size: number
  readonly type: string
  readonly state: ItemState
  readonly result: Result | null
  /** The settings the result was made with. */
  readonly resultSignature: string
  readonly issue: Issue | null
  /** What the worker said when it failed. */
  readonly error: string
  readonly outUrl: string
}

export interface Messages {
  targetBytes: number
  format: Format
}
