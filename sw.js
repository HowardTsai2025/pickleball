// 匹克一下：讓網站沒網路也能打開
// 有網路時一律拿最新版（3 秒內沒回應就先用手機裡存的）；沒網路時用存起來的版本
const CACHE='pk-v1';
const CORE=['./','index.html','manifest.json','og.png','icon-192.png','icon-512.png','apple-touch-icon.png','favicon-32.png','favicon-16.png','favicon.ico'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);ok(r)},err=>{clearTimeout(t);no(err)})});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  // 字型：存過就直接用
  if(/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}));
    return;
  }
  if(url.origin!==location.origin)return;
  // 網站本身：先試網路拿最新版，不行再用存起來的
  const net=fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req.mode==='navigate'?'./':req,cp))}return r});
  e.respondWith(timeout(net,3000).catch(async()=>{
    const c=await caches.open(CACHE);
    const hit=req.mode==='navigate'?await c.match('./'):await c.match(req,{ignoreSearch:true});
    return hit||net;
  }));
});
