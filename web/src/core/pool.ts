import { defineProxy, type Adapter } from 'comctx'
import { messageAdapter, PROXY_OPTIONS, type Compressor } from './protocol'
import type { CompressOptions, CompressOutcome } from './types'

const CONCURRENCY = Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 1))

const [, inject] = defineProxy(
  (): Compressor => ({
    async compress() {
      throw new Error('Not implemented on the page side.')
    },
  }),
  PROXY_OPTIONS,
)

interface Entry {
  proxy: Compressor & Disposable
  busy: number
}

/** One worker per slot; a call goes to the slot that is least busy. */
export class WorkerPool {
  private entries: Entry[] = []

  get concurrency(): number {
    return CONCURRENCY
  }

  async compress(file: File, options: CompressOptions): Promise<CompressOutcome> {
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
    for (const entry of this.entries) entry.proxy[Symbol.dispose]()
    this.entries = []
  }

  private ensure(): void {
    if (this.entries.length) return
    for (let i = 0; i < CONCURRENCY; i++) {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
        name: `imgcap-${i}`,
      })
      const adapter: Adapter = {
        ...messageAdapter(worker),
        /* comctx's injector proxy is disposable: disposing it drops the
           listeners it registered and then calls this. */
        [Symbol.dispose]: () => worker.terminate(),
      }
      this.entries.push({ proxy: inject(adapter), busy: 0 })
    }
  }
}
