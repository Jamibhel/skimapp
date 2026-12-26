// Offline page, a saved copy of the photo reader, and files shared from other apps.
const SHELL = 'skim-shell-1'
const READER = 'skim-reader-1' // change the number when the files in /vendor change
const SHARED = 'skim-shared' // read once by components/AddDocument.js, then deleted

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(['/offline.html', '/icons/icon-192.png'])))
})

self.addEventListener('activate', (event) => {
  const keep = [SHELL, READER, SHARED]
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => !keep.includes(n)).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()))
})

async function receiveFiles(request) {
  try {
    const files = (await request.formData()).getAll('files').filter((f) => f instanceof File)
    await caches.delete(SHARED)
    const cache = await caches.open(SHARED)
    await Promise.all(files.map((file, i) => cache.put(`/shared/${String(i).padStart(3, '0')}`, new Response(file, {
      headers: { 'Content-Type': file.type || 'application/octet-stream', 'X-Name': encodeURIComponent(file.name) },
    }))))
  } catch { /* the page says that nothing arrived */ }
  return Response.redirect('/?shared=1', 303)
}

async function savedCopy(request) {
  const cache = await caches.open(READER)
  const hit = await cache.match(request)
  if (hit) return hit
  const res = await fetch(request)
  if (res.ok) await cache.put(request, res.clone())
  return res
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (url.origin !== location.origin) return
  if (request.method === 'POST' && url.pathname === '/share') event.respondWith(receiveFiles(request))
  else if (request.method !== 'GET') return
  else if (url.pathname.startsWith('/vendor/')) event.respondWith(savedCopy(request))
  else if (request.mode === 'navigate') event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
})
