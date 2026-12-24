const V='kpa-v9-performance-security';
const STATIC_PATH=/\/(?:assets\/(?:css|js|img)\/|data\/)[^?]*\.(?:css|js|jpg|jpeg|png|webp|svg|json)$/i;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>key.startsWith('kpa-')&&key!==V).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // API, autentikasi, data siswa, dan lintas-origin selalu langsung ke jaringan.
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(!STATIC_PATH.test(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(V);
    try{
      const response=await fetch(request,{cache:'no-cache'});
      if(response.ok&&response.type==='basic')await cache.put(request,response.clone());
      return response;
    }catch(error){
      const cached=await cache.match(request);
      if(cached)return cached;
      throw error;
    }
  })());
});
