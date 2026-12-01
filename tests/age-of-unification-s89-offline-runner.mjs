import {chromium} from 'playwright';import {readFile,mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
const base='http://127.0.0.1:4173/uni-s89-isolated/',raw=await readFile('uni-s89-isolated/manifest.json'),id=createHash('sha256').update(raw).digest('hex'),profile=await mkdtemp(join(tmpdir(),'uni-s89-')),manifest=JSON.parse(raw);
let n=0,ctx;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const launch=()=>chromium.launchPersistentContext(profile,{headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 ctx=await launch();let page=ctx.pages()[0]??await ctx.newPage();page.on('requestfailed',r=>console.log('request failed',r.url(),r.failure()));page.on('response',r=>{if(r.status()>=400)console.log('bad response',r.status(),r.url());});await page.goto(base+'index.html');
 const state=await page.evaluate(async pin=>{const r=await navigator.serviceWorker.register('worker.js?manifest='+pin,{scope:'./',updateViaCache:'none'}),w=r.installing??r.waiting??r.active;if(w.state==='activated')return w.state;return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('timeout '+w.state)),120000);w.addEventListener('statechange',()=>{if(['activated','redundant'].includes(w.state)){clearTimeout(t);resolve(w.state);}});});},id);eq(state,'activated');
 await ctx.setOffline(true);await page.reload();eq(await page.title(),'UNI isolated recovery fixture');eq(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
 console.log('shell check',await page.evaluate(async()=>{const r=await fetch('./recovery.mjs');return {status:r.status,type:r.headers.get('content-type'),bytes:(await r.arrayBuffer()).byteLength};}));
 const before=await page.evaluate(async()=>{const m=await import('./recovery.mjs');return m.run('commit');});eq(before.revision,1);eq(before.stageRevision,2);
 await ctx.close();ctx=null;
 ctx=await launch();await ctx.setOffline(true);page=ctx.pages()[0]??await ctx.newPage();const nav=await page.goto(base+'index.html');eq(nav.status(),200);eq(nav.fromServiceWorker(),true);eq(await page.title(),'UNI isolated recovery fixture');
 const after=await page.evaluate(async()=>{const m=await import('./recovery.mjs');return m.run('restore');});eq(after.canonicalHash,before.canonicalHash);eq(after.pixelHash,before.pixelHash);eq(after.visible,before.visible);eq(after.revision,1);eq(after.stageRevision,2);eq(after.disposedBytes,0);eq(after.restoreChecks>0,true);
 const entries=await page.evaluate(async id=>{const c=await caches.open('mythwrought-uni-isolated-s89-'+id);return (await c.keys()).length;},id);eq(entries,manifest.rows.length+3);
 console.log('S89 cold offline canonical recovery',JSON.stringify({assertions:n,before,after,cacheEntries:entries,manifest:id,processRestart:true,coldOfflineNavigation:true,productionActivation:false}));
}finally{await ctx?.close();await rm(profile,{recursive:true,force:true});}
