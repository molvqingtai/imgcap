import type { MimeType } from './formats'

export type Unit = 'KB' | 'MB'

export type Format = 'keep' | MimeType

export type ItemState = 'queued' | 'working' | 'done' | 'error'

/** What a row shows: the state, with a finished result that no longer matches
    the settings on screen called out as stale. */
export type ItemStatus = ItemState | 'stale'

/** Why a file never reached the worker; translated when it is shown. */
export type Issue = 'unsupported' | 'empty' | 'tooLarge'

/** What the worker needs to compress one file. */
export interface CompressOptions {
  targetBytes: number
  format: Format
}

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

/** A compression that produced nothing. `issue` is a reason the UI can
    translate; `message` is whatever the worker said otherwise. */
export interface Failure {
  issue?: Issue
  message?: string
}

export type CompressOutcome = { ok: true; result: Result } | { ok: false; failure: Failure }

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
  /** Why the worker failed, when it did. */
  readonly error: Failure | null
}
