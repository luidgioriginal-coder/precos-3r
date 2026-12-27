const V='precos3r-v1';
const ARQ=['./','index.html','style.css','core.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png',
'lib/pdf.min.js','lib/pdf.worker.min.js','lib/tesseract.min.js','lib/worker.min.js','lib/tesseract-core-lstm.wasm.js','lib/tesseract-core-simd-lstm.wasm.js','lib/por.traineddata.gz'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('precos3r-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  const lib=e.request.url.includes('/lib/');
  const rede=()=>fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
  e.respondWith(lib?caches.match(e.request).then(r=>r||rede()):rede().catch(()=>caches.match(e.request,{ignoreSearch:true})))});
