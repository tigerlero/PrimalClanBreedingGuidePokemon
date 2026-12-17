const CACHE='primal-order-v4';
const CORE=[
  'index.html','ev-training.html','shiny-hunting.html','breeding-lab.html','egg-moves.html','guide.html','mmo-tools.html','pokedex.html','empire-trainers.html',
  'assets/css/style.css','assets/js/app.js','assets/js/egg-moves.js','assets/js/ev-training.js','assets/js/shiny-hunting.js','assets/js/shared.js','assets/js/global-search.js','assets/js/empire-updates.js','assets/js/pvp-builds.js',
  'data/ev-yields.js','data/pokemon-reference-gen1-4.js','data/gen4-forms.js','data/pvp-reference.js','data/empire-trainers-updates.json','data/event-schedule.js','assets/vendor/qrcode.js',
  'assets/img/icon-192.png','assets/img/icon-512.png','assets/img/apple-touch-icon.png','assets/img/icon-maskable-192.png','assets/img/icon-maskable-512.png','manifest.json'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>Promise.allSettled(CORE.map(url=>cache.add(new Request(url,{cache:'reload'}))))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  // Cross-origin sprites/artwork: cache-first forever (immutable content)
  if(url.hostname==='raw.githubusercontent.com'&&url.pathname.includes('/sprites/')){
    event.respondWith(caches.open('primal-sprites').then(cache=>cache.match(request).then(hit=>hit||fetch(request).then(res=>{
      if(res.ok||res.type==='opaque'){const copy=res.clone();cache.put(request,copy)}
      return res;
    }).catch(()=>caches.match(request)))));
    return;
  }
  if(url.origin!==location.origin)return;
  const isHtml=request.mode==='navigate'||(request.headers.get('accept')||'').includes('text/html');
  if(isHtml){
    event.respondWith(fetch(request).then(response=>{
      const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));return response;
    }).catch(()=>caches.match(request).then(hit=>hit||caches.match('index.html'))));
    return;
  }
  // Same-origin assets: stale-while-revalidate — serve cached copy instantly, refresh in background.
  event.respondWith(caches.match(request).then(hit=>{
    const refresh=fetch(request).then(response=>{
      if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy))}
      return response;
    }).catch(()=>null);
    return hit||refresh.then(r=>r||fetch(request).catch(()=>new Response('',{status:504})));
  }));
});
