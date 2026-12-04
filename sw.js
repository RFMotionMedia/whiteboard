/* Online: always load the newest version of the page. Offline (or very slow): use the saved copy. */
const CACHE='whiteboard-v9';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  const page=req.mode==='navigate'||req.destination==='document';
  e.respondWith(caches.open(CACHE).then(async c=>{
    const saved=await c.match(req,{ignoreSearch:true})||(page?await c.match('./'):null);
    const net=fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(req,r.clone());return r});
    if(!page)return saved||net;                                   /* icons etc: saved copy is fine */
    const slow=new Promise(r=>setTimeout(()=>r(saved),4000));     /* page: newest, unless offline or >4s */
    try{return (await Promise.race([net,saved?slow:net]))||await net}catch(err){return saved||Response.error()}
  }));
});
