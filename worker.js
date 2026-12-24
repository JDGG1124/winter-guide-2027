// Cache only the public encrypted document under its bare path.
// No invite query, unlocked content, edit payload or external request is cached.
'use strict'
const base=self.registration.scope
const cacheId='winter-guide-2027-shell-v1'
async function refresh(){
 const result=await fetch(base,{cache:'reload',referrerPolicy:'no-referrer',credentials:'omit',redirect:'error'})
 if(!result.ok||!result.headers.get('Content-Type')?.includes('text/html'))throw Error('unavailable')
 const source=await result.clone().text()
 if(!source.includes('id="sealed"')||!source.includes('name="winter-cache"')||!source.trimEnd().endsWith('</html>'))throw Error('incomplete')
 const cache=await caches.open(cacheId)
 await cache.put(base,result.clone())
 return result
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 try{await refresh()}catch{}
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.mode!=='navigate'||req.method!=='GET'||![base,base+'index.html'].includes(u.origin+u.pathname))return
 const current=refresh().catch(()=>null)
 event.waitUntil(current.then(()=>undefined))
 event.respondWith((async()=>{
  const last=await caches.match(base,{cacheName:cacheId})
  const response=last?await Promise.race([current,new Promise(done=>setTimeout(()=>done(null),3000))]):await current
  return response||last||fetch(req)
 })())
})
