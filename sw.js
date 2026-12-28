const TEX=['textures/Ground109-Color.jpg','textures/Ground109-NormalGL.jpg','textures/Ground109-Roughness.jpg','textures/WoodSiding006-Color.jpg','textures/WoodSiding006-NormalGL.jpg','textures/WoodSiding006-Roughness.jpg','textures/CorrugatedSteel009-Color.jpg','textures/CorrugatedSteel009-NormalGL.jpg','textures/CorrugatedSteel009-Roughness.jpg','textures/hessian_230_diff_2k.jpg'];
const V='sangar-6';
const FILES=['./','index.html','game.js','props.js','levels.js','manifest.json','icon-192.png','icon-512.png','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));await Promise.all(TEX.map(f=>c.add(f).catch(()=>{})))}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('sangar-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
