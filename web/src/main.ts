import './styles/base.css'
import { injectStructuredData } from './structured-data'
import './ui/app'

/* The worker only makes sense for the page served over http(s); inside the
   extension the files are already on disk. */
const isExtension = location.protocol === 'chrome-extension:' || location.protocol === 'moz-extension:'

/* The service worker is its own bundle, built beside the page. */
const SHELL_WORKER = ['sw', 'js'].join('.')

if (!isExtension) {
  injectStructuredData()
  navigator.serviceWorker.register(new URL(SHELL_WORKER, import.meta.url)).catch(() => {})
}