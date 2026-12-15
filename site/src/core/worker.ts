import { defineProxy, type Adapter } from '../../vendor/comctx.js'
import { compress } from './engine'
import type { Messages, Result } from './types'

/**
 * comctx needs a thin adapter per context. Inside a worker the global
 * `self` already speaks postMessage, so the adapter is three lines.
 */
class WorkerAdapter implements Adapter {
  constructor(private scope: DedicatedWorkerGlobalScope) {}

  sendMessage = (message: any, transfer: Transferable[]): void => {
    this.scope.postMessage(message, transfer)
  }

  onMessage = (callback: (message: any) => void): (() => void) => {
    const handler = (event: MessageEvent) => callback(event.data)
    this.scope.addEventListener('message', handler)
    return () => this.scope.removeEventListener('message', handler)
  }
}

/**
 * The provider side. `compress` is the only method the page can call;
 * the file blob goes over structured clone, never over the network.
 */
const [provide] = defineProxy(
  () => ({
    async compress(file: File, settings: Messages): Promise<Result> {
      return compress(file, settings)
    }
  }),
  {
    namespace: 'imgcap:compress',
    heartbeatInterval: 250,
    heartbeatTimeout: 3 * 60 * 1000,
    transfer: true
  }
)

provide(new WorkerAdapter(self as unknown as DedicatedWorkerGlobalScope))