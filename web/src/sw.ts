/**
 * Offline shell for the installed app.
 *
 * Network first: a deploy is picked up on the next load instead of pinning
 * whatever the browser happened to cache. The cache only answers when the
 * network does not.
 */

const CACHE = 'imgcap-v6'

/* Bundled asset names carry a hash, so the shell only lists what keeps its
   name; everything else is filled in by the fetch handler on first load. */
const SHELL = ['./', 'manifest.webmanifest']

const sw = self as unknown as ServiceWorkerGlobalScope

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => sw.skipWaiting()),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      await sw.clients.claim()
    })(),
  )
})

sw.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (new URL(request.url).origin !== sw.location.origin) return

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(CACHE)
          void cache.put(request, response.clone())
        }
        return response
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true })
        if (cached) return cached
        if (request.mode === 'navigate') {
          const shell = await caches.match('./', { ignoreSearch: true })
          if (shell) return shell
        }
        throw error
      }
    })(),
  )
})
