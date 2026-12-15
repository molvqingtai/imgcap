import './styles/base.css'
import { injectStructuredData } from './structured-data'
import './ui/app'

/* The worker only makes sense for the page served over http(s); inside the
   extension the files are already on disk. */
const isExtension = location.protocol === 'chrome-extension:' || location.protocol === 'moz-extension:'

if (!isExtension) {
  injectStructuredData()
  navigator.serviceWorker.register(new URL('../sw.ts', import.meta.url)).catch(() => {})
}