import { defineProxy, type Adapter } from 'comctx'
import type { Messages, Result } from './types'

const NAMESPACE = 'imgcap:compress'

const CONCURRENCY = Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 1))

/* The worker is its own bundle, built beside the page. The name is assembled at
   run time so the bundler leaves this as a plain URL lookup instead of pulling
   the file into the page's dependency graph. */
const WORKER_FILE = ['worker', 'js'].join('.')

class PageAdapter implements Adapter {
  constructor(private worker: Worker) {}

  sendMessage = (message: any, transfer: Transferable[]): void => {
    this.worker.postMessage(message, transfer)
  }

  onMessage = (callback: (message: any) => void): (() => void) => {
    const handler = (event: MessageEvent) => callback(event.data)
    this.worker.addEventListener('message', handler)
    return () => this.worker.removeEventListener('message', handler)
  }
}

interface Compressor {
  compress(file: File, settings: Messages): Promise<Result>
}

const [, inject] = defineProxy(
  (): Compressor => ({
    async compress() {
      throw new Error('Not implemented on the page side.')
    },
  }),
  {
    namespace: NAMESPACE,
    heartbeatInterval: 250,
    /* A multi-megapixel encode blocks the worker's event loop, so the ping
       can go unanswered for far longer than a network timeout would allow. */
    heartbeatTimeout: 3 * 60 * 1000,
    transfer: true,
  },
)

interface Entry {
  worker: Worker
  proxy: Compressor
  busy: number
}

/** One worker per slot; a call goes to the slot that is least busy. */
export class WorkerPool {
  private entries: Entry[] = []

  get concurrency(): number {
    return CONCURRENCY
  }

  async compress(file: File, options: Messages): Promise<Result> {
    this.ensure()
    const entry = this.entries.reduce(
      (best, item) => (item.busy < best.busy ? item : best),
      this.entries[0],
    )
    entry.busy++
    try {
      return await entry.proxy.compress(file, options)
    } finally {
      entry.busy--
    }
  }

  terminate(): void {
    for (const entry of this.entries) {
      try {
        entry.worker.terminate()
      } catch {
        /* noop */
      }
    }
    this.entries = []
  }

  private ensure(): void {
    if (this.entries.length) return
    for (let i = 0; i < CONCURRENCY; i++) {
      const worker = new Worker(new URL(WORKER_FILE, import.meta.url), {
        type: 'module',
        name: `imgcap-${i}`,
      })
      this.entries.push({ worker, proxy: inject(new PageAdapter(worker)), busy: 0 })
    }
  }
}
