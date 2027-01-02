// 缓存策略：HTML network-first（更新立即生效，离线回退缓存）；
// CSS/JS/data/图片 stale-while-revalidate（先给缓存、后台更新）。
// 带 ?v=<build> 的资源 URL 随版本变化，旧缓存不会挡住新版本。
// 食物库 JSON 不进 install 预缓存，运行时按需缓存，避免首次访问重复下载 3.3MB。
const CACHE='nutriscope-v390';
const ASSETS=['index.html','css/style.css?v=390','js/theme-init.js?v=390','js/app.js?v=390','js/calc.js?v=390','js/data.js?v=390','js/fitness.js?v=390','js/photo.js?v=390','js/brands.js?v=390','js/cfc-data.js?v=390','js/drinks.js?v=390','js/settings.js?v=390','js/countup.js?v=390','js/food-images.js?v=390','manifest.webmanifest','assets/logos/chagee.svg','assets/logos/heytea.svg','assets/logos/luckin.svg','assets/logos/starbucks.svg','assets/logos/mcdonalds.svg','assets/logos/kfc.svg'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));
const putCache=(req,res)=>{if(res.ok){const copy=res.clone();
  caches.open(CACHE).then(c=>c.put(req,copy));}return res;};
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const isHTML=e.request.mode==='navigate'||/\.html?$/.test(new URL(e.request.url).pathname);
  if(isHTML){ // network-first
    e.respondWith(fetch(e.request).then(r=>putCache(e.request,r))
      .catch(()=>caches.match(e.request,{ignoreSearch:true})
        .then(r=>r||caches.match('index.html'))));
    return;
  }
  // stale-while-revalidate：有缓存先返回，后台拉新版写回
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(r=>putCache(e.request,r)).catch(()=>hit);
    return hit||net;
  }));
});
