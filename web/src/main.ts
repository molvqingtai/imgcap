import { startLocale } from './i18n/locale'
import { injectJsonLd } from './json-ld'
import { isExtension } from './platform'
import './ui/app'

/* The worker only makes sense for the page served over http(s); inside the
   extension the files are already on disk. */
if (!isExtension) {
  injectJsonLd()
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}

void startLocale()
