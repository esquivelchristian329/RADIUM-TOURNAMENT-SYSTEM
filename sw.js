/* RADIUM V140: keeps the app's files on this device. Tournament data is never stored here;
   requests to the database are not touched. */
const CACHE='radium-files-v140';
const LIBS=['cdn.jsdelivr.net','cdn.sheetjs.com'];
const mine=u=>u.origin===location.origin&&u.pathname.startsWith(new URL('./',location).pathname);
const wanted=u=>mine(u)||LIBS.includes(u.hostname);
/* page addresses carry match details, so pages are stored without the "?..." part */
const key=u=>u.pathname.endsWith('/')||u.pathname.endsWith('.html')?u.origin+u.pathname:u.href;
const PAGES=['index.html','scoreboard/index.html','anyo-scoreboard/index.html'];

async function save(url){
  const u=new URL(url);if(!wanted(u))return;
  const c=await caches.open(CACHE);if(await c.match(key(u)))return;
  const r=await fetch(url);if(r.status===200)await c.put(key(u),r.clone());return r;
}
/* also fetch the scoreboards, so they open even if the signal drops before first use */
async function savePages(){
  for(const page of PAGES){
    try{
      const url=new URL(page,location).href;await save(url);
      const r=await (await caches.open(CACHE)).match(url);if(!r)continue;
      const refs=[...(await r.text()).matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|mp3|ttf)(?:\?[^"]*)?)"/g)].map(m=>new URL(m[1],url).href);
      await Promise.allSettled(refs.map(save));
    }catch(e){}
  }
}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('radium-files-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.keep)e.waitUntil(Promise.allSettled(e.data.keep.map(save)).then(savePages))});

self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||!wanted(u))return;
  event.respondWith((async()=>{
    const c=await caches.open(CACHE),old=await c.match(key(u));
    const get=()=>fetch(req).then(r=>{if(r.status===200)c.put(key(u),r.clone()).catch(()=>{});return r});
    /* pages: newest if it arrives within 2.5 s, otherwise the saved copy */
    if(req.mode==='navigate'){
      const fresh=get();if(!old)return fresh;
      event.waitUntil(fresh.catch(()=>{}));
      return Promise.race([fresh.then(r=>r.ok?r:old),new Promise(done=>setTimeout(done,2500,old))]).catch(()=>old);
    }
    /* everything else: saved copy now, refresh it in the background */
    if(old){event.waitUntil(get().catch(()=>{}));return old}
    return get();
  })());
});
