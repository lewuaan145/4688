const CACHE='nhaphang-agi-opening-v1.1.0';
const FILES=["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./khai-truong/app.js", "./khai-truong/assets/eng.traineddata.gz", "./khai-truong/assets/exceljs.min.js", "./khai-truong/assets/heic2any.min.js", "./khai-truong/assets/pdf-lib.min.js", "./khai-truong/assets/pdf.mjs", "./khai-truong/assets/pdf.worker.mjs", "./khai-truong/assets/tesseract-core-lstm.wasm", "./khai-truong/assets/tesseract-core-lstm.wasm.js", "./khai-truong/assets/tesseract.min.js", "./khai-truong/assets/worker.min.js", "./khai-truong/assets/zxing.js", "./khai-truong/assets/zxing_reader.wasm", "./khai-truong/ocr.js", "./khai-truong/photo.js", "./khai-truong/style.css"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nhaphang-agi-opening-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const URLS=new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!URLS.has(e.request.url))return;
e.respondWith((async()=>{const c=await caches.open(CACHE);
if(e.request.mode==='navigate'){try{return await fetch(e.request)}catch(e){return (await c.match('./'))||Response.error()}}
return (await c.match(e.request))||fetch(e.request)})())});
