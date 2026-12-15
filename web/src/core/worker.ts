import { defineProxy } from 'comctx'
import { compress } from './engine'
import { messageAdapter, PROXY_OPTIONS, type Compressor } from './protocol'

/**
 * The provider side. `compress` is the only method the page can call;
 * the file blob goes over structured clone, never over the network.
 */
const [provide] = defineProxy(
  (): Compressor => ({
    compress: (file, options) => compress(file, options),
  }),
  PROXY_OPTIONS,
)

provide(messageAdapter(self as unknown as DedicatedWorkerGlobalScope))
