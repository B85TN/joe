const cacheName = 'joe-shell-v2'
const assets = ['./','index.html','app.js','style.css','questions.js','app.webmanifest','192.png','512.png','leads.json']
self.addEventListener('install',event=>{
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)))
})
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('joe-')&&n!==cacheName).map(n=>caches.delete(n)))).then(()=>self.clients.claim())
))
self.addEventListener('fetch',event=>{
  const url=event.request.url.split('#')[0]
  if(event.request.method!=='GET'||!assets.some(path=>new URL(path,self.registration.scope).href===url))return
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){
      const copy=response.clone()
      event.waitUntil(caches.open(cacheName).then(cache=>cache.put(url,copy)))
    }
    return response
  }).catch(()=>caches.match(url,{cacheName})))
})
