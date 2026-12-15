import type { Adapter, Options } from 'comctx'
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

/** Both sides of the wire speak postMessage themselves; the adapter is the
    same few lines over a Worker or a worker global. */
interface MessageScope {
  postMessage(message: any, transfer: Transferable[]): void
  addEventListener(type: 'message', handler: (event: MessageEvent) => void): void
  removeEventListener(type: 'message', handler: (event: MessageEvent) => void): void
}

export const messageAdapter = (scope: MessageScope): Adapter => ({
  sendMessage: (message, transfer) => {
    scope.postMessage(message, transfer)
  },
  onMessage: (callback) => {
    const handler = (event: MessageEvent) => callback(event.data)
    scope.addEventListener('message', handler)
    return () => scope.removeEventListener('message', handler)
  },
})
