const CACHE='nutriscope-v3';const ASSETS=['.','index.html','css/style.css','js/app.js','js/calc.js','js/data.js','js/photo.js','data/foods-usda.json','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
