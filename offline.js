// Network first. Only this quiz's own public static resources are eligible.
// Bump this version and the asset list whenever a script or stylesheet URL changes.
const cacheName='minutes-coast-5';
const scoped=path=>new URL(path,self.registration.scope).href;
const pageURL=scoped('index.html');
const paths=['index.html','style.css?v=4','study.css?v=2','coast.css?v=1',
  'mode1.js?v=12','mode2.js?v=12','mode3.js?v=12','study.js?v=12','recall.js?v=12',
  'planner.js?v=1','coast.js?v=12','script.js?v=12','lighthouse.png'].map(scoped);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(paths.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(name=>name.startsWith('minutes-coast-')&&name!==cacheName);
  await Promise.all(old.map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const nav=request.mode==='navigate' && [scoped(''),pageURL].includes(url.origin+url.pathname);
  const key=nav?pageURL:request.url;
  if(!paths.includes(key))return;
  event.respondWith((async()=>{
    try {
      const live=await fetch(request);
      if(live.ok || live.status<500)return live;
      return (await caches.match(key,{cacheName})) || live;
    }catch(e){
      const saved=await caches.match(key,{cacheName});
      if(saved)return saved;
      throw e;
    }
  })());
});
