// Historical visual recovery. Only a byte-checked disposable copy can be opened.
// No provisioning, replay, workday controls, storage writes, service, trade, or Save.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync,existsSync,mkdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
const [game,parent,site]=process.argv.slice(2).map(p=>resolve(p));
const profile=join(parent,'profile'),out=join(parent,'visual');
assert(existsSync(join(parent,'clone.json'))&&!existsSync(out));
const sha=b=>createHash('sha256').update(b).digest('hex');
const enc=x=>JSON.stringify(x,null,2)+'\n';
const load=p=>import(pathToFileURL(resolve(game,p+'.mjs')));
const evidence=f=>JSON.parse(read(new URL(f+'.json',import.meta.url)));
const auth=evidence('authentication'),r=evidence('original/report'),{scope,plot,role}=r;
const clone=JSON.parse(read(join(parent,'clone.json')));
assert.deepEqual(clone.beforeLaunch,auth.profile);
assert(clone.independentFiles);
const paths=readdirSync(profile,{recursive:true}).sort().filter(p=>{
 const s=lstatSync(join(profile,p));assert(!s.isSymbolicLink());return s.isFile();
});
assert(paths.every(p=>statSync(join(profile,p)).nlink===1));
assert.equal(sha(enc(paths.map(p=>[p,statSync(join(profile,p)).size,sha(read(join(profile,p)))]))),auth.profile.sha256);
const {installedBrowserDependency}=await load('tools/civilization/ordinary-theater-browser-dependency');
const {readOrdinaryPlacementReceipts,readOrdinaryServiceLedger}=await load('tests/helpers/civ-ordinary-service-ledger');
const {retireSavedTab}=await load('tests/helpers/civ-prestige-cold-custody');
const {visualFrameHandoff}=await load('tests/helpers/civ-prestige-visual-handoff');
const {chromium,identity,executablePath}=installedBrowserDependency({requireFromLauncher:createRequire(pathToFileURL(join(game,'inv1163-continue.mjs'))),env:{CHROMIUM_EXECUTABLE_PATH:'/usr/bin/chromium'}});
assert.deepEqual(identity,r.browserDependency);
const geometry=gunzipSync(read(join(site,'intrinsic.json.geometry',r.sourceVersion+'.json.gz')));
assert.equal(sha(geometry),r.sourceVersion);
const bp=JSON.parse(geometry),local=p=>p.map((v,i)=>v-plot.origin[i]);
const origin=r.custody.origin;
assert.equal(origin,'http://127.0.0.1:39697');
const stopped=async()=>{
 await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(3000)}),e=>e.cause?.code==='ECONNREFUSED');
 return 'ECONNREFUSED';
};
const manifest=evidence('original/private-manifest');
assert.equal(sha(read(join(game,'nonblock-stage-assets.json'))),r.manifestSha256);
const opt={includePack3:true,includeConstructionFence:false};
const info={schema:'mythwrought.lane08.bridgefrost-retained-clerk-visual.v1',visualOnly:true,workdayReplayed:false,
 tradeInvoked:false,saveInvoked:false,acknowledgementInvoked:false,admitted:false,poolCredit:false,jobReady:false,
 originalReportSha256:auth.priorReportSha256,originalArchiveSha256:auth.priorArchiveSha256,
 pairSha256:r.pairSha256,manifestSha256:r.manifestSha256,sourceContractSha256:r.sourceContractSha256,
 runnerSha256:sha(read(new URL(import.meta.url))),scope,plot,origin,identity,clone,originBefore:await stopped(),
 startedMs:Date.now(),navigation:[],views:[],errors:[],workdayWrites:[]};
mkdirSync(out);
const save=()=>write(join(out,'observation.json'),enc(info));
let context,page;
const checkOwner=async()=>{
 const placement=await readOrdinaryPlacementReceipts(page,scope);
 assert.deepEqual(placement,r.warmOwners.receipt);
 const ledger=await readOrdinaryServiceLedger(page,scope);
 // This clerk registers under the site-specific world ID, unlike the generic owner-generation helper.
 const registration=await page.evaluate(async ({scope,generation})=>{
  const {GAMEPLAY_DB,GAMEPLAY_STORE}=await import('/src/age-of-integration/gameplay-transactions.mjs');
  const {V8_STORAGE_PREFIX}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const key=JSON.stringify(['world:'+scope.seed+':'+scope.site,scope.generator,generation]);
  return new Promise((resolve,reject)=>{
   const opened=indexedDB.open(V8_STORAGE_PREFIX+GAMEPLAY_DB);
   opened.onerror=()=>reject(opened.error);
   opened.onupgradeneeded=()=>opened.transaction.abort();
   opened.onsuccess=()=>{
    const db=opened.result,tx=db.transaction(GAMEPLAY_STORE,'readonly');
    const req=tx.objectStore(GAMEPLAY_STORE).get(key);
    tx.oncomplete=()=>{db.close();resolve(req.result)};
    tx.onabort=()=>{db.close();reject(tx.error)};
   };
  });
 },{scope,generation:role.registryGeneration});
 assert.equal(sha(ledger),auth.ledgerSha256);assert.equal(sha(registration),auth.workerLedgerSha256);
 const o=await page.evaluate(async({scope,role,owners,opt,key})=>{
   const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
   const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
   const banks=readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,opt);
   const t=window.__mythwroughtTest;
   const base=JSON.parse(banks.base[0]);
   base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
   const dig=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('');
   const h={};for(const [k,v] of Object.entries(banks))h[k]=await dig(JSON.stringify(k==='base'?base:v));
   const fixtures=owners.fixtures.map(f=>({at:f.at,id:f.live?t.block(...f.at):t.manual14Block(...f.at)?.numericId,...(!f.live&&{facing:t.manual14Block(...f.at)?.orientation})}));
   return {banks:h,fixtures,acceptance:t.ordinaryVillageAcceptance(scope.site),duty:t.ordinaryInventoryInspection(scope.site),
     workdaySha256:await dig(localStorage.getItem(key)),worker:t.ordinaryVillageWorkday(role.occupation,scope.site),offline:!navigator.onLine};
 },{scope,role,owners:r.warmOwners,opt,key:auth.key});
 assert.deepEqual(o.banks,r.warmOwners.banks);
 assert.deepEqual(o.fixtures,r.warmOwners.fixtures.map(({at,id,facing})=>({at,id,...(facing!==undefined&&{facing})})));
 assert.deepEqual(o.acceptance,r.cold.snapshot.acceptance);
 assert.deepEqual(o.duty.handoff,r.handoff);assert.deepEqual(o.duty.record,r.cold.snapshot.duty.record);
 assert(o.offline&&o.worker.restored&&o.worker.id===auth.assignment.id&&o.worker.completedCycles===1);
 return {...o,receipt:placement,ledgerSha256:sha(ledger),workerLedgerSha256:sha(registration)};
};
async function snapshot(){
 return page.evaluate(({site,occupation})=>{
  const t=window.__mythwroughtTest,worker=t.ordinaryVillageWorkday(occupation,site);
  const {tracked,visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames}=t.mobAcceptanceSnapshot(worker?.actor?.id);
  const {resident,bodyClear,active}=t.flightInfo(),pose=t.m5ObservedPose();
  const ground=t.block(Math.floor(pose.x),Math.floor(pose.feet)-1,Math.floor(pose.z));
  return {pose,ground,resident,bodyClear,active,offline:!navigator.onLine,worker,duty:t.ordinaryInventoryInspection(site),
   mob:{tracked:tracked&&{id:tracked.id,species:tracked.species.id,position:tracked.position,state:tracked.state,visual:tracked.visual,grounded:tracked.grounded,yaw:tracked.yaw},
      visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames},frame:t.civVisualWitnessFrame(),atMs:Date.now()};
 },{site:scope.site,occupation:role.occupation});
}
const wait=(fn,arg,timeout=45000)=>page.waitForFunction(fn,arg,{timeout,polling:85}).then(h=>h.jsonValue());
const capture=async(label,cell)=>{
 const localCell=local(cell);
 assert(bp.walkable.some(row=>row.join()===localCell.join()),String(localCell));
 const priorFrame=await page.evaluate(cell=>{
  const t=window.__mythwroughtTest;
  const prior=Number(document.querySelector('#scene').dataset.renderedFrames);
  t.teleportCave(...cell);
  return prior;
 },cell);
 const settled=await wait(([site,x,y,z,prior])=>{
   const t=window.__mythwroughtTest,p=t.m5ObservedPose(),f=t.flightInfo(),w=t.ordinaryVillageWorkday('inventory-clerk',site);
   if(w?.actor?.grounded){
    const [a,b,c]=w.actor.position;t.aimAt(a-.5,b+.44,c-.5);
   }
   const frame=t.civVisualWitnessFrame();
   if(Math.hypot(p.x-x-.5,p.z-z-.5)>1)return {visitorMoved:true};
   return f.resident&&f.bodyClear&&p.onGround&&!p.creative&&Math.abs(p.feet-y)<.05&&w?.actor?.grounded&&frame?.frame>prior+9&&
     frame.graphics?.shaderReady&&!frame.graphics?.lost&&{id:w.actor.id};
 },[scope.site,...cell,priorFrame],15000);
 if(settled.visitorMoved){(info.observerInterruptions??=[]).push({label,cell});return;}
 const target=await page.evaluate(async site=>{
   const t=window.__mythwroughtTest;
   const [x,y,z]=t.ordinaryVillageWorkday('inventory-clerk',site).actor.position;
   t.aimAt(x-.5,y+.44,z-.5);
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   return [x,y+.94,z];
 },scope.site);
 const before=await snapshot(),file=label+'.png',snapTime=Date.now();
 const bytes=await page.screenshot({path:join(out,file),timeout:10000});
 const after=await snapshot();
 const rows=[{at:cell.map((n,i)=>i===1?n-1:n)},{at:[Math.floor(target[0]),11,Math.floor(target[2])]}];
 const view={file,sha256:sha(bytes),cell,localCell,priorFrame,target,contextRows:rows,snapTime,before,after,
   handoff:visualFrameHandoff(rows,before.frame,{target,priorFrame})};
 info.views.push(view);save();
 console.log(label,view.handoff.reason,before.pose,before.mob.tracked,after.mob.tracked);
};
try{
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,offline:true,
  viewport:{width:1040,height:600},isMobile:true,hasTouch:true,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
 info.startupUrls=context.pages().map(t=>t.url());console.log(info.startupUrls);
 assert(info.startupUrls.every(url=>url==='about:blank'));
 page=context.pages()[0]??await context.newPage();assert.equal(page.url(),'about:blank');
 info.browser=context.browser()?.version();assert.equal(info.browser,r.browserVersion);
 page.on('crash',()=>info.errors.push('crash'));page.on('pageerror',e=>info.errors.push(e.message));
 page.on('request',request=>{if(request.isNavigationRequest())info.navigation.push({url:request.url(),method:request.method(),ms:Date.now()})});
 await context.setOffline(true);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Network.enable');await cdp.send('DOMStorage.enable');
 cdp.on('DOMStorage.domStorageItemUpdated',({key,newValue})=>{if(key===auth.key)info.workdayWrites.push({ms:Date.now(),sha256:sha(newValue)})});
 const offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
 await cdp.send('Network.emulateNetworkConditions',offline);
 await page.addInitScript(key=>{globalThis.bridgefrostReadAtEntry=localStorage.getItem(key)},auth.key);
 const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded',timeout:60000});
 assert(response.fromServiceWorker()&&response.status()===200);
 info.document={htmlSha256:sha(await response.body()),serviceWorker:response.fromServiceWorker(),status:response.status(),url:response.url()};
 assert.equal(info.document.htmlSha256,auth.htmlSha256);
 await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
 const first=await page.evaluate(()=>globalThis.bridgefrostReadAtEntry);
 assert.equal(sha(first),auth.workdays[1].sha256);
 info.firstWorkdaySha256=sha(first);
 info.firstMovement=JSON.parse(JSON.parse(first).payload).movement;save();
 console.log('offline launch',info.firstWorkdaySha256);
 await wait(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
   return !navigator.onLine&&p?.seed===seed&&p.generator===generator&&t.ordinarySettlementStatus().saveLease;
 },scope,125000);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
 // The original ordinary stock owner registers when the visitor arrives in the settlement.
 info.arrival=await page.evaluate(()=>window.__mythwroughtTest.teleportCave(89575,12,85614));
 await wait(({site,id})=>{
  const t=window.__mythwroughtTest,a=t.ordinaryVillageAcceptance(site),w=t.ordinaryVillageWorkday('inventory-clerk',site);
  return a?.phase==='reopened'&&w?.id===id&&w.restored;
 },{site:scope.site,id:auth.assignment.id},60000);
 info.before=await checkOwner();
 save();console.log('owner pins matched',info.before.worker);
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 await capture('west-aisle',[89575,12,85614]);
 const current=async()=>page.evaluate(site=>window.__mythwroughtTest.ordinaryVillageWorkday('inventory-clerk',site)?.actor?.position,scope.site);
 for(const [label,x,offset] of [['west-side',89576,1.4],['west-facing',89574,3.0]]){
   const pos=await current();if(!pos||pos[0]>89574.9||pos[2]>85621)break;
   const z=Math.min(85624,Math.floor(pos[2]+offset));
   await capture(label,[x,12,z]);
 }
 await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
 info.after=await checkOwner();
 save();console.log('after',info.after.worker);
 const names=Object.keys(manifest.assets).filter(n=>n==='./'||n==='./src/main.mjs'||n.includes('original-inventory-inspection')||n.includes('workplace-citizen')||n.includes('desert-village-workplaces')||n.includes('mobs/live-game')||n.includes('ordinary-desert-village')||n.includes('alpha-1515-scope')||n.includes('ordinary-desert-production/catalog')||n.includes('ordinary-desert-production/production-approvals')||n.includes('ordinary-desert-production/decision')||n.includes(r.sourceVersion));
 info.runtime=await page.evaluate(async names=>{
  const namesInCache=await caches.keys(),entries={};
  for(const path of names){
   const hit=await caches.match(new URL(path,location.href).href);
   if(!hit)continue;
   entries[path]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await hit.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
  }
  return {namesInCache,entries,worker:navigator.serviceWorker.controller?.scriptURL};
 },names);
 assert(Object.keys(info.runtime.entries).length>=6);
 for(const [k,v]of Object.entries(info.runtime.entries))assert.equal(v,manifest.assets[k]);
 info.originAfter=await stopped();
 assert.deepEqual(info.errors,[]);
 assert.equal(info.navigation.length,1);assert.equal(info.navigation[0].url,origin+'/?alpha-preview');
 assert(info.views.length&&info.views.every(v=>v.before.worker.completedCycles===1&&v.after.worker.completedCycles===1));
 save();await retireSavedTab(page,origin);
 await context.close();context=null;
 info.closedMs=Date.now();
 const db=new DatabaseSync(join(profile,'Default/History'),{readOnly:true});
 info.cloneHistory=db.prepare('SELECT v.id, u.url, v.visit_time-11644473600000000 AS visitUs,(v.transition & 255) AS core FROM visits v LEFT JOIN urls u ON u.id=v.url ORDER BY v.id').all();
 db.close();
 assert.deepEqual(JSON.parse(JSON.stringify(info.cloneHistory.slice(0,3))),evidence('original/visit-audit').documentHistory.rows);
 assert.equal(info.cloneHistory.length,4);assert.equal(info.cloneHistory[3].url,origin+'/?alpha-preview');
 info.complete=true;
}catch(e){info.failure=String(e.stack).slice(0,880);console.error(info.failure);process.exitCode=1}
finally{if(context)await context.close();save()}
