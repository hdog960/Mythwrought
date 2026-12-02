import {chromium} from 'playwright';import {readFile,mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createHash} from 'node:crypto';
const base='http://127.0.0.1:4173/uni-s90-isolated/',raw=await readFile('uni-s90-isolated/manifest.json'),id=createHash('sha256').update(raw).digest('hex'),profile=await mkdtemp(join(tmpdir(),'uni-s90-')),manifest=JSON.parse(raw);
let n=0,ctx;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const launch=()=>chromium.launchPersistentContext(profile,{headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 ctx=await launch();let page=ctx.pages()[0]??await ctx.newPage();page.on('requestfailed',r=>console.log('request failed',r.url(),r.failure()));page.on('response',r=>{if(r.status()>=400)console.log('bad response',r.status(),r.url());});await page.goto(base+'index.html');
 const state=await page.evaluate(async pin=>{const r=await navigator.serviceWorker.register('worker.js?manifest='+pin,{scope:'./',updateViaCache:'none'}),w=r.installing??r.waiting??r.active;if(w.state==='activated')return w.state;return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('timeout '+w.state)),120000);w.addEventListener('statechange',()=>{if(['activated','redundant'].includes(w.state)){clearTimeout(t);resolve(w.state);}});});},id);eq(state,'activated');
 await ctx.setOffline(true);await page.reload();eq(await page.title(),'UNI isolated recovery fixture');eq(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
 console.log('shell check',await page.evaluate(async()=>{const r=await fetch('./recovery.mjs');return {status:r.status,type:r.headers.get('content-type'),bytes:(await r.arrayBuffer()).byteLength};}));
 const phases=[];
 let previous=null;
 for(const phase of ['puzzle-interrupt','branch-interrupt','finish','verify-final']){
  if(previous){await ctx.close();ctx=null;ctx=await launch();await ctx.setOffline(true);page=ctx.pages()[0]??await ctx.newPage();const nav=await page.goto(base+'index.html');eq(nav.status(),200);eq(nav.fromServiceWorker(),true);}
  const result=await page.evaluate(async({phase,previous})=>{const m=await import('./recovery.mjs');return m.run(phase,previous);},{phase,previous});phases.push(result);console.log('S90 phase',JSON.stringify(result));previous=result;
 }
 eq(phases.map(r=>r.revision),[3,7,18,18]);eq(phases.map(r=>r.stageRevision),[2,5,16,16]);eq(phases[2].canonicalHash,phases[3].canonicalHash);eq(phases[2].output.pixelHash,phases[3].output.pixelHash);eq(phases[3].frontierComplete,true);eq(phases[3].receipts,18);eq(phases[3].auth,0);
 const entries=await page.evaluate(async id=>{const c=await caches.open('mythwrought-uni-isolated-s90-'+id);return (await c.keys()).length;},id);eq(entries,manifest.rows.length+3);
 console.log('S90 offline interrupted progression',JSON.stringify({assertions:n+phases.reduce((s,r)=>s+r.assertions,0),outerAssertions:n,phaseAssertions:phases.map(r=>r.assertions),revisions:phases.map(r=>r.revision),stageRevisions:phases.map(r=>r.stageRevision),receiptCount:18,interruptedCommits:2,processRestarts:3,cacheEntries:entries,modules:manifest.rows.length,moduleBytes:manifest.rows.reduce((n,r)=>n+r.bytes,0),canonicalHash:phases[3].canonicalHash,pixelHash:phases[3].output.pixelHash,finalImage:phases[3].output,restoreChecks:phases.map(r=>r.restoreChecks),productionActivation:false}));

}finally{await ctx?.close();await rm(profile,{recursive:true,force:true});}
