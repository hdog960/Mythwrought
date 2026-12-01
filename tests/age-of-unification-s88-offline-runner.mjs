import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const m=JSON.parse(await readFile('uni-s88-isolated/manifest.json','utf8')),hash=b=>createHash('sha256').update(b).digest('hex'),id=hash(JSON.stringify(m));
const base='http://127.0.0.1:4173/uni-s88-isolated/',prefix='mythwrought-uni-isolated-s88-',previous='mythwrought-m5-shell-20261128-physics-v1';
let assertions=0;const eq=(a,b)=>{assertions++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+assertions+' '+JSON.stringify([a,b]));};
const browser=await chromium.launch({headless:true});const context=await browser.newContext();let page=await context.newPage();
try{
 await page.goto(base+'index.html');await page.evaluate(async name=>{const c=await caches.open(name);await c.put('/previous-good',new Response('original previous good witness'));},previous);
 const register=async(pin)=>page.evaluate(async pin=>{
  const r=await navigator.serviceWorker.register('worker.js?manifest='+pin,{scope:'./',updateViaCache:'none'});
  const w=r.installing??r.waiting??r.active;if(!w)return 'missing';
  if(['activated','redundant'].includes(w.state))return w.state;
  return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('worker timeout '+w.state)),120000);w.addEventListener('statechange',()=>{if(['activated','redundant'].includes(w.state)){clearTimeout(timer);resolve(w.state);}});});
 },pin);
 eq(await register(id),'activated');await page.reload();eq(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
 const check=async()=>page.evaluate(async({m,id,previous,prefix})=>{
  const c=await caches.open(prefix+id),keys=await c.keys(),old=await caches.open(previous);let bytes=0,count=0;
  for(const r of m.rows){const u=new URL(r.source+'/'+r.path,location.href),v=await c.match(u.href);if(!v)throw Error('missing '+r.path);const b=await v.arrayBuffer(),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==r.sha256||b.byteLength!==r.bytes)throw Error('hash '+r.path);bytes+=b.byteLength;count++;}
  return {count,bytes,keys:keys.length,previous:await (await old.match('/previous-good')).text()};
 },{m,id,previous,prefix});
 const good=await check();eq(good.count,363);eq(good.keys,364);eq(good.bytes,m.rows.reduce((n,r)=>n+r.bytes,0));eq(good.previous,'original previous good witness');
 // Real browser offline module imports from the exact immutable worker cache.
 await context.setOffline(true);
 const imports=await page.evaluate(async roots=>{
  const results=[];for(const s of ['uni','aw'])for(const p of roots[s]){const mod=await import('./'+s+'/'+p);results.push({s,p,exports:Object.keys(mod).length});}
  const aw=await import('./aw/src/aetherwilds/provider.mjs'),w=aw.createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true});return {roots:results.length,cell:w.cell(558,-148,1472),allExports:results.reduce((n,r)=>n+r.exports,0)};
 },m.roots);eq(imports.roots,26);eq(typeof imports.cell,'string');
 const offline=await page.evaluate(async rows=>{let count=0;for(const r of rows){const response=await fetch('./'+r.source+'/'+r.path);if(!response.ok)throw Error('offline '+r.path);const b=await response.arrayBuffer(),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==r.sha256)throw Error('offline bytes '+r.path);count++;}return count;},m.rows);eq(offline,363);
 await context.setOffline(false);
 // Serve alternative manifests with one changed reference (new immutable cache).
 // Use the actual HTTP server's file mutations, not route interception, which
 // may not see service-worker network requests.
 const {writeFile,rename}=await import('node:fs/promises'),path='uni-s88-isolated/manifest.json',row=m.rows.find(r=>r.source==='aw'&&r.path.endsWith('material-port.mjs')),asset='uni-s88-isolated/'+row.source+'/'+row.path,bytes=await readFile(asset);
 let refused=0;
 async function reject(kind){
  const altered=structuredClone(m);altered.refs.uni=kind==='missing'?'a'.repeat(40):'b'.repeat(40);const raw=JSON.stringify(altered),pin=hash(raw);await writeFile(path,raw);
  if(kind==='missing')await rename(asset,asset+'.absent');else await writeFile(asset,Buffer.concat([bytes,Buffer.from('\n// stale')]));
  try{eq(await register(pin),'redundant');eq(await page.evaluate(async n=>(await caches.keys()).includes(n),prefix+pin),false);refused++;eq(await check(),good);}
  finally{if(kind==='missing')await rename(asset+'.absent',asset);else await writeFile(asset,bytes);await writeFile(path,JSON.stringify(m));}
 }
 await reject('missing');await reject('stale');
 // Existing active worker remains usable, even after both rejected updates.
 await context.setOffline(true);eq(await page.evaluate(async p=>(await fetch(p)).ok,'./aw/'+row.path),true);await context.setOffline(false);
 const old=await check();eq(old,good);
 console.log('S88 isolated offline cache',JSON.stringify({assertions,rows:good.count,bytes:good.bytes,cacheEntries:good.keys,offlineExactFetches:offline,offlineRootImports:imports.roots,rootExports:imports.allExports,sourceCell:imports.cell,atomicRefusals:refused,previousGoodPreserved:true,productionActivation:false,refs:m.refs}));
}finally{await browser.close();}
