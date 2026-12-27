// Only the inert update document on a private duplicate. Verify the new offline bank separately from archived caches.
import {readFileSync as read,writeFileSync as write,mkdtempSync} from 'node:fs';
import {join,extname} from 'node:path';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {armPrestigeQualification} from './st1269/tests/helpers/civ-reviewed-offline-stage.mjs';
import {eq,sha,pin,hash,head,site,game,root,r,scope,expected,origin,before,duplicate,digest,history,audit,args,stopped,chromium,manifest,base,cacheName,release,key,closedDaySha} from './st1269-base.mjs';
const par=mkdtempSync('/workspace/st1269-'+site+'-boot-'),copy=join(par,'p'),assets=manifest.assets;
console.log(par);
const log={schema:'lane08.stoneharrow.copy-update.v1',head,site,scope,origin,original:before,prior:await stopped(),copy:duplicate(root,copy),originalHistory:audit.documentHistory,originalReportSha256:r.sourceVersion&&pin(site==='A'?'st1269-a-input/report.json':'bb1208-live-stoneharrow/report.json'),stage:base.version,canonicalManifestSha256:pin('st1269/nonblock-stage-assets.json'),privateManifestSha256:pin(join(game,'nonblock-stage-assets.json')),runner:pin('st1269-preboot.mjs'),common:pin('st1269-base.mjs'),errors:[],served:0};
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const srv=createServer((req,res)=>{
 try{
  const p=new URL(req.url,origin).pathname;
  if(p==='/preboot')return res.writeHead(200,{'content-type':'text/html','cache-control':'no-store'}).end('<!doctype html><title>Private cache update</title>');
  const k='.'+p;if(!Object.hasOwn(assets,k))return res.writeHead(404).end();
  const b=read(join(game,k==='./'?'index.html':k));eq(sha(b),assets[k]);log.served++;
  res.writeHead(200,{'content-type':mime[extname(p)]??(p==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(b);
 }catch(e){log.errors.push(e.message);res.writeHead(500).end()}
});
let context;
try{
 await new Promise((ok,no)=>srv.once('error',no).listen(Number(new URL(origin).port),'127.0.0.1',ok));
 context=await chromium.launchPersistentContext(copy,args);assert(context.pages().every(p=>p.url()==='about:blank'));
 const page=context.pages()[0];await page.bringToFront();await armPrestigeQualification(page,origin,scope,expected);
 page.on('pageerror',e=>log.errors.push(e.message));
 await page.goto(origin+'/preboot',{waitUntil:'domcontentloaded',timeout:18000});
 log.update=await page.evaluate(async ({cacheName,release,assets,key})=>{
  if(document.title!=='Private cache update'||window.__mythwroughtTest)throw Error('unexpected page');
  const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  const raw=localStorage.getItem(key),prior=await caches.keys();if(!raw||prior.includes(cacheName))throw Error('update identity');
  const sw=navigator.serviceWorker,registration=await sw.register('/sw-m5.js',{scope:'/',updateViaCache:'none'}),start=Date.now();
  let active=false;
  for(;Date.now()-start<150000;){
   if(registration.active?.state==='activated'&&registration.active===sw.controller&&sw.controller.scriptURL===location.origin+'/sw-m5.js'&&(await caches.keys()).includes(cacheName)){
    const ch=new MessageChannel(),value=await new Promise(resolve=>{ch.port1.onmessage=e=>resolve(e.data);sw.controller.postMessage('mythwrought-worker-release',[ch.port2]);setTimeout(()=>resolve(null),500)});
    if(value===release){active=true;break}
   }
   await new Promise(done=>setTimeout(done,150));
  }
  if(!active)throw Error('activation timeout');
  const cache=await caches.open(cacheName),entries=Object.entries(assets).filter(([p])=>!['./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js'].includes(p)),keys=new Set((await cache.keys()).map(r=>r.url));
  if(keys.size!==entries.length)throw Error('cache length '+keys.size);
  for(let i=0;i<entries.length;i+=6)await Promise.all(entries.slice(i,i+6).map(async ([p,h])=>{
   const url=new URL(p,location.origin+'/').href,response=await cache.match(url);
   if(!keys.has(url)||!response?.ok||await sha(await response.arrayBuffer())!==h)throw Error('asset '+p);
  }));
  if(raw!==localStorage.getItem(key))throw Error('changed schedule');
  return {prior,after:await caches.keys(),cacheName,release,active,verified:keys.size,controller:sw.controller.scriptURL,day:await sha(new TextEncoder().encode(raw)),elapsedMs:Date.now()-start};
 },{cacheName,release,assets,key});
 eq(log.update.day,closedDaySha);eq(log.errors,[]);
 await context.newPage();await page.close();await context.close();context=null;
 log.history=history(copy);eq(log.history.slice(0,3),audit.documentHistory.rows);eq(log.history.length,4);eq(log.history[3].url,origin+'/preboot');
 log.updated=digest(copy);console.log(log.update,log.updated);
}catch(e){log.failure=e.stack;console.error(e.stack);process.exitCode=1}
finally{
 if(context)await context.close();await new Promise(ok=>{srv.close(ok);srv.closeAllConnections()});log.final=await stopped();log.originalAfter=digest(root);eq(log.originalAfter,before);
 write(join(par,'preboot.json'),JSON.stringify(log,null,2)+'\n');
}
