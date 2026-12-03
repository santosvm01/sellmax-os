self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.mode!=='navigate'||new URL(event.request.url).origin!==location.origin) return;
  event.respondWith(fetch(event.request).catch(()=>new Response('Conecte-se à internet para abrir o Sellmax OS.',{
    status:503,headers:{'content-type':'text/plain; charset=utf-8'}
  })));
});
