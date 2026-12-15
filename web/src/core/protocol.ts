import type { Options } from 'comctx'
import type { CompressOptions, CompressOutcome } from './types'

/* The worker contract, shared by the page and the worker so the namespace,
   the timeouts and the method list only live in one place. */
export const NAMESPACE = 'imgcap:compress'

export const PROXY_OPTIONS: Options = {
  namespace: NAMESPACE,
  readinessInterval: 250,
  /* A multi-megapixel encode blocks the worker's event loop, so the ping can
     go unanswered for far longer than a network timeout would allow. */
  readinessTimeout: 3 * 60 * 1000,
  transfer: true,
}

/** What the page can call on a worker. */
export interface Compressor {
  compress(file: File, options: CompressOptions): Promise<CompressOutcome>
}
