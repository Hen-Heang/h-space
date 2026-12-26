// H-Space service worker. It does two things:
//
// - Web Push. Receives pushes from the `kori-send-push` Supabase Edge Function
//   (payload: { title, body, url }) and shows a notification; clicking focuses
//   an open tab or opens the URL.
// - Offline screen. When a page can't be reached, shows offline.html instead
//   of the browser's error page.

// The offline page is the only thing this worker stores. Never add app pages,
// API replies or vault data: they would stay on the device after sign-out.
//
// Raise the number after changing offline.html, so installed apps save it again.
const OFFLINE_PAGE = "/offline.html"
const OFFLINE_CACHE_PREFIX = "h-space-offline-"
const OFFLINE_CACHE = `${OFFLINE_CACHE_PREFIX}1`

async function saveOfflinePage() {
  const cache = await caches.open(OFFLINE_CACHE)
  // "reload" skips the browser's HTTP cache, which may hold the old page.
  await cache.add(new Request(OFFLINE_PAGE, { cache: "reload" }))
}

async function deleteOldOfflinePages() {
  const names = await caches.keys()
  const old = names.filter(
    (name) => name.startsWith(OFFLINE_CACHE_PREFIX) && name !== OFFLINE_CACHE,
  )
  await Promise.all(old.map((name) => caches.delete(name)))
}

self.addEventListener("install", (event) => {
  self.skipWaiting()
  // If this fails, the browser shows its own error page, as it did before.
  // Notifications need this worker either way, so it still installs.
  event.waitUntil(saveOfflinePage().catch(() => undefined))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      deleteOldOfflinePages(),
      // Lets the browser request a page while this worker is still starting,
      // so that handling page loads doesn't make them slower.
      self.registration.navigationPreload?.enable(),
    ]),
  )
})

self.addEventListener("fetch", (event) => {
  const { mode, method } = event.request
  // Only opening or reloading a page. Data, images and scripts go to the
  // network as if this worker weren't here.
  if (mode !== "navigate" || method !== "GET") return
  event.respondWith(loadPage(event))
})

async function loadPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request))
  } catch {
    return (await caches.match(OFFLINE_PAGE)) ?? Response.error()
  }
}

self.addEventListener("push", (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: "H-Space", body: event.data ? event.data.text() : "" }
  }

  const title = data.title || "H-Space"
  const options = {
    body: data.body || "",
    icon: "/icons/icon-192.png",
    // Android draws only the badge's alpha channel, so it's a white silhouette.
    badge: "/icons/badge-96.png",
    data: { url: data.url || "/" },
    tag: data.tag || undefined,
  }

  // Test hook: let an open page observe that a push was received.
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of clientList) {
        client.postMessage({ type: "push-received", payload: data })
      }
      await self.registration.showNotification(title, options)
    })(),
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || "/"
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of clientList) {
        const target = new URL(url, self.location.origin)
        if (new URL(client.url).pathname === target.pathname && "focus" in client) {
          return client.focus()
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url)
    })(),
  )
})
