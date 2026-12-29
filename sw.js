const cacheName = 'joe-shell-v1'
const assets = ['./','index.html','app.js','style.css','questions.js','app.webmanifest','192.png','512.png']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets))))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!assets.some(path=>new URL(path,self.registration.scope).href===event.request.url))return
  event.respondWith(fetch(event.request).catch(()=>caches.match(event.request,{cacheName})))
})
