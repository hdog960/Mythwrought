// UNI S91 isolated module cache; never registered at the production scope.
// CacheStorage only, exact byte digest, immutable release name, no save data.
const PREFIX='mythwrought-uni-isolated-s91-',scope=new URL(self.registration.scope),MAX_ROWS=4096,MAX_BYTES=8*1024*1024,MAX_TOTAL=32*1024*1024;
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const key=r=>r.source==='shell'?r.path:r.source+'/'+r.path;
const safe=p=>typeof p==='string'&&/^(?:src|mob-preview|assets)\/[A-Za-z0-9_./-]+\.mjs$/.test(p)&&!p.split('/').some(s=>s==='.'||s==='..'||!s);
const url=p=>new URL(p,scope).href;
const manifestURL=url('manifest.json');
let ready=null;
async function inspect(){
 const response=await fetch(manifestURL,{cache:'no-store',redirect:'error'});if(!response.ok)throw Error('manifest missing');
 const raw=await response.arrayBuffer();if(raw.byteLength>2*1024*1024)throw Error('manifest size');
 const id=await digest(raw),m=JSON.parse(new TextDecoder().decode(raw));
 if(m.schema!==1||m.completeStatic!==true||m.productionActivation!==false||m.unresolved?.length!==0||!Array.isArray(m.rows)||m.rows.length<1||m.rows.length>MAX_ROWS||!['uni','aw'].every(k=>/^[a-f0-9]{40}$/.test(m.refs?.[k])))throw Error('manifest invalid');
 const rows=new Map();let total=0;
 for(const r of m.rows){if(!['uni','aw'].includes(r.source)||!safe(r.path)||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.bytes>MAX_BYTES||!/^[a-f0-9]{64}$/.test(r.sha256)||!Array.isArray(r.dependencies)||r.dependencies.some(d=>!safe(d))||rows.has(key(r)))throw Error('row invalid');rows.set(key(r),r);total+=r.bytes;}
 if(!Array.isArray(m.shell)||m.shell.length!==2)throw Error('shell missing');for(const r of m.shell){if(r.source!=='shell'||!['index.html','recovery.mjs'].includes(r.path)||rows.has(key(r))||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.bytes>MAX_BYTES||!/^[a-f0-9]{64}$/.test(r.sha256))throw Error('shell invalid');rows.set(key(r),r);total+=r.bytes;}
 if(total>MAX_TOTAL||m.rows.some(r=>r.dependencies.some(d=>!rows.has(r.source+'/'+d)))||!['uni','aw'].every(k=>Array.isArray(m.roots[k])&&m.roots[k].length&&m.roots[k].every(p=>rows.has(k+'/'+p))))throw Error('closure invalid');
 const pinned=new URL(self.location.href).searchParams.get('manifest');if(pinned!==id)throw Error('manifest identity mismatch');
 return {id,m,rows,total,raw};
}
async function verified(response,r){if(!response||!response.ok)throw Error('source missing '+key(r));const b=await response.arrayBuffer();if(b.byteLength!==r.bytes||await digest(b)!==r.sha256)throw Error('source mismatch '+key(r));return new Response(b,{headers:{'content-type':r.path==='index.html'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','cache-control':'no-store'}});}
async function readReady(){
 const id=new URL(self.location.href).searchParams.get('manifest');if(!/^[a-f0-9]{64}$/.test(id??''))throw Error('invalid pin');
 const name=PREFIX+id;if(!(await caches.keys()).includes(name))throw Error('cache missing');
 const c=await caches.open(name),meta=await c.match(manifestURL);if(!meta)throw Error('cache incomplete');
 const raw=await meta.arrayBuffer();if(await digest(raw)!==id)throw Error('manifest changed');
 const m=JSON.parse(new TextDecoder().decode(raw));return {name,c,rows:new Map([...m.rows,...m.shell].map(r=>[url(key(r)),r]))};
}
async function install(){
 if(!scope.pathname.endsWith('/uni-s91-isolated/'))throw Error('isolated scope required');
 const {id,m,rows,raw}=await inspect(),name=PREFIX+id;
 // Refuse reusing or deleting a prior immutable candidate, even same identity.
 if((await caches.keys()).includes(name))throw Error('immutable candidate already exists');
 const c=await caches.open(name);let done=0;
 try{
  for(const r of rows.values()){
   const target=url(key(r)),response=await fetch(target,{cache:'no-store',redirect:'error'});
   await c.put(target,await verified(response,r));done++;
  }
  if(done!==rows.size||(await c.keys()).length!==rows.size)throw Error('incomplete cache');
  // Read back every body before publishing completion marker.
  for(const r of rows.values())await verified(await c.match(url(key(r))),r);
  await c.put(manifestURL,new Response(raw,{headers:{'content-type':'application/json'}}));
  await self.skipWaiting();
 }catch(e){await caches.delete(name);throw e;}
}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{ready=await readReady();await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname+'uni/')&&!u.pathname.startsWith(scope.pathname+'aw/')&&u.pathname!==scope.pathname+'index.html'&&u.pathname!==scope.pathname+'recovery.mjs')return;
 e.respondWith((async()=>{try{const r=ready??=await readReady(),row=r.rows.get(u.href);if(!row)return new Response('unknown exact module',{status:404});return await verified(await r.c.match(u.href),row);}catch{return new Response('isolated cache unavailable',{status:503});}})());
});
