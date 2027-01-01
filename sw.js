const CACHE='nutriscope-v97';
const ASSETS=['.','index.html','css/style.css','js/app.js','js/calc.js','js/data.js','js/photo.js','js/brands.js','js/calc.js?v=42','js/data.js?v=42','js/photo.js?v=42','js/brands.js?v=42','data/foods-usda.json','data/foods-tw.json','manifest.webmanifest','assets/logos/chagee.svg','assets/logos/heytea.svg','assets/logos/luckin.svg','assets/logos/starbucks.svg','assets/logos/mcdonalds.svg','assets/logos/kfc.svg'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));
// Network-first so updates show immediately; cache is the offline fallback.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(
    fetch(e.request).then(r=>{
      if(r.ok){const copy=r.clone();
        caches.open(CACHE).then(c=>c.put(e.request,copy));}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())))
  );
});
