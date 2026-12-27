import {eq,sha,hash,json,pin,head,site,A,live,input,game,r,audit,plot,scope,custody,role,origin,expected,root,pair,stage,closedDaySha,key,closedDay,closed,atSave,digest,duplicate,before,chromium,identity,manifest,base,release,cacheName,history,stopped,args} from './st1269-base.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,readdirSync,existsSync,lstatSync as stat,mkdtempSync,cpSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {checkColdCustody,readDocumentHistory,readSessions,retireSavedTab} from './st1269/tests/helpers/civ-prestige-cold-custody.mjs';
import {readOrdinaryPlacementReceipts,readOrdinaryServiceLedger} from './st1269/tests/helpers/civ-ordinary-service-ledger.mjs';
import {assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification} from './st1269/tests/helpers/civ-reviewed-offline-stage.mjs';
import {trackShopPlayer} from './st1269/tools/civilization/shop-survival.mjs';
import {checkCustomer} from './st1269/tools/civilization/bakery-duty-watch.mjs';
import {capture,stoneSpec} from './st1269-visual.mjs';
const {rows,owners,plan:proposed,idsSha256}=stoneSpec(site),bp=json('fb1262-stoneharrow-3/original-source.json');
const selected={...proposed,manifestSha256:pin(join(game,'nonblock-stage-assets.json'))};
eq(selected.nativeSha256,r.nativeReportSha256);eq(selected.pairSha256,r.pairSha256);
const dir=read('st1269-'+site+'-boot.log','utf8').split('\n')[0],boot=json(join(dir,'preboot.json')),updated=join(dir,'p');
eq([boot.original,boot.originalAfter,boot.updated,boot.update.day,boot.update.release,boot.runner,boot.common],[before,before,digest(updated),closedDaySha,release,pin('st1269-preboot.mjs'),pin('st1269-base.mjs')]);assert(!boot.failure&&boot.update.active);
const closedOrigin=await stopped();
if(process.argv[3]==='--check'){console.log('checked',site,before,selected.views.map(v=>v.countable.length));process.exit(0)}
const parent=mkdtempSync('/workspace/st1269-'+site+'-run-'),copy=join(parent,'p'),out=join(parent,'visual');
console.log(parent);mkdirSync(out);const clone=duplicate(updated,copy);eq(clone,boot.updated);
const report={schema:'mythwrought.stoneharrow.retained-canonical-visual-only.v2',head,site,scope,plot,expected,owners,mode:"complete-union",originalReportSha256:pin(join(live,'report.json')),pairSha256:r.pairSha256,originalManifestSha256:r.manifestSha256,manifestSha256:boot.privateManifestSha256,canonicalManifestSha256:boot.canonicalManifestSha256,stage:manifest.version,sourceSha256:hash(bp),rowsSha256:hash(rows),planHash:hash(selected),healthChecks:[],errors:[],captured:[],profileBefore:before,clone,independentFiles:true,updateSha256:pin(join(dir,'preboot.json')),closedOrigin,installedJobRerun:false,saveInvoked:false,visitorActionInvoked:false,offlineVisual:true,qualification:process.env.MW_PRESTIGE_QUALIFICATION,stockFramesAltered:false,rootReviewRequired:true,poolCredit:false,admitted:false,runnerSha256:pin('st1269-A.mjs'),assetSha256:manifest.assets['./src/main.mjs'],visualOnly:true,priorRoleReplayed:false,priorSaveReplayed:false,workdayWrites:[],browserDependency:identity};
const save=()=>write(join(out,'retained.json'),JSON.stringify(report,null,2)+'\n');
let context,page,player;
const guard=async tag=>{
 await checkCustomer(player,scope.seed,tag);
 const data=await player.evaluate(h=>({health:h.read(),pose:window.__mythwroughtTest.m5ObservedPose(),faults:window.__mythwroughtTest.gpuUploadFaults(),online:navigator.onLine,lease:window.__mythwroughtTest.ordinarySettlementStatus().saveLease}));
 assert(!data.health.incident&&data.health.health===100&&!data.online&&data.lease&&!data.faults.length&&!data.pose.creative&&data.pose.seed===scope.seed);
 const q=await verifyPrestigeQualification(page,scope,expected);assert(q);report.healthChecks.push({tag,...data,q});
};
const verify=async(label)=>{
 const receipt=await readOrdinaryPlacementReceipts(page,scope);eq(receipt,r.warmOwners.receipt);
 const ledger=await readOrdinaryServiceLedger(page,scope);eq(sha(ledger),r.paidLedgerSha256);
 const data=await page.evaluate(async({rows,scope,road,key,options,fixtures,job})=>{
  const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
  const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const banks=readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,options);
  const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,scope.site),pack2=JSON.parse(banks.pack2[0]).cells;
  const mounted=fixtures.map(f=>({at:f.at,id:t.manual14Block(...f.at)?.numericId}));
  return {banks,schedule:localStorage.getItem(key),ids:rows.map(o=>o.manual?t.manual14Block(...o.at)?.numericId:t.block(...o.at)),road:road.map(o=>t.block(...o.at)),mounted,id:w?.id,restored:w?.restored,cycle:w?.completedCycles};
 },{rows,scope,road:stage.road,key,options:{includePack3:Object.hasOwn(stage.staged,'pack3'),includeConstructionFence:Object.hasOwn(stage.staged,'constructionFence')},fixtures:r.warmOwners.fixtures,job:role.occupation});
 const {ids,banks,schedule,...state}=data;
 if(sha(schedule)!==closedDaySha)throw Error('Closed schedule changed during capture');
 eq(hash(ids),idsSha256);eq(sha(schedule),closedDaySha);
 const norm=v=>{const base=JSON.parse(v);base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);return base};
 const bankHashes=Object.fromEntries(Object.entries(banks).map(([k,v])=>[k,hash(k==='base'?norm(v[0]):v)]));
 eq(bankHashes,r.warmOwners.banks);eq(bankHashes,r.cold.owners.banks);
 eq(state.mounted,r.warmOwners.fixtures.map(({at,id,facing})=>({at,id,...(facing!==undefined?{facing}:{})})));
 eq([state.road,state.id,state.restored,state.cycle],[r.warmOwners.road,r.cold.worker.id,true,1]);
 for(const [file,val] of Object.entries({ledger,workday:schedule,banks:JSON.stringify(banks)}))write(join(out,label+'-'+file+'.json'),val,{flag:'wx'});
 return {receipt,ledger:sha(ledger),workday:sha(schedule),banks:bankHashes,rawBanks:hash(banks),...state};
};
write(join(out,'bound-plan.json'),JSON.stringify(selected,null,2)+'\n');
try{

 context=await chromium.launchPersistentContext(copy,{...args,offline:true});
 report.startup=context.pages().map(p=>p.url());assert(report.startup.length&&report.startup.every(u=>u==='about:blank'));page=context.pages()[0];await page.bringToFront();eq(context.browser().version(),r.browserVersion);
 assert(await armPrestigeQualification(page,origin,scope,expected));
 page.on('pageerror',e=>report.errors.push(e.message));page.on('crash',()=>report.errors.push('crash'));
 report.navigation=[];page.on('request',req=>{if(req.isNavigationRequest())report.navigation.push(req.url())});
 const cdp=await context.newCDPSession(page),offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);
 await cdp.send('DOMStorage.enable');
 for(const op of ['domStorageItemAdded','domStorageItemUpdated','domStorageItemRemoved','domStorageItemsCleared'])cdp.on('DOMStorage.'+op,e=>{if(e.key===key||!e.key)report.workdayWrites.push({op,at:Date.now(),value:e.newValue&&sha(e.newValue)})});
 await page.addInitScript(key=>{globalThis.closedBarnInitial=localStorage.getItem(key)},key);
 const start=performance.now(),response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded',timeout:30000});
 assert(response.fromServiceWorker()&&response.status()===200);eq(sha(await response.body()),manifest.assets['./']);
 await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
 report.initialScheduleSha256=sha(await page.evaluate(()=>globalThis.closedBarnInitial));
 console.log('schedule',report.initialScheduleSha256,r.workdaySha256);eq(report.initialScheduleSha256,closedDaySha);report.afterColdWait=closed.movement.wait;report.atSaveWait=atSave.movement.wait;write(join(out,'after-cold-workday.json'),closedDay);
 await page.waitForFunction(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return !navigator.onLine&&p?.seed===seed&&p.generator===generator&&t.ordinarySettlementStatus().saveLease},scope,{polling:90,timeout:Math.max(1,30000-performance.now()+start)});
 report.readyMs=performance.now()-start;assert(report.readyMs<30000);
 player=await page.evaluateHandle(trackShopPlayer);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
 report.initialHealth=await checkCustomer(player,scope.seed,'before-cold-counter');
 await guard('clone-lease');
 await page.waitForFunction(({job,site})=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site)?.restored,{job:role.occupation,site:scope.site},{timeout:15000});
 report.before=await verify('before');console.log('closed profile and all source cells authenticated');save();


 report.cache=await page.evaluate(async ({keys,cacheName})=>{
  const cache=await caches.open(cacheName),entries={};for(const k of keys){const rsp=await cache.match(new URL(k,location.origin+'/').href);if(!rsp?.ok)throw Error('Missing cached object '+k);entries[k]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await rsp.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');}
  const worker=navigator.serviceWorker.controller,ch=new MessageChannel(),active=await new Promise(ok=>{ch.port1.onmessage=e=>ok(e.data);worker.postMessage('mythwrought-worker-release',[ch.port2]);setTimeout(()=>ok(null),3000)});
  return {worker:worker.scriptURL,offline:!navigator.onLine,cacheName,active,entries};
 },{cacheName,keys:['./','./src/main.mjs','./src/prestige-transparent-owner-witness.mjs','./src/civilization/prestige-qualification-ecology.mjs','./src/civilization/desert-village-workplaces.mjs','./src/civilization/workplace-citizen.mjs','./src/civilization/original-grain-barns.mjs','./assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz']});
 eq(report.cache.active,release);
 for(const [f,h] of Object.entries(report.cache.entries))eq(h,manifest.assets[f]);assert(report.cache.offline);eq(report.cache.worker,origin+'/sw-m5.js');
 save();const visual=await capture({page,out,site});
 report.captured=visual.captured.map(v=>v.imageSha256);eq(report.captured.length,4);
 report.after=await verify('after');eq(report.before,report.after);eq(report.workdayWrites,[]);await guard('end-exteriors');
 report.noWorkdayWritesBeforeClose=true;
 report.finalOrigin=await stopped();
 eq(report.navigation,[origin+'/?alpha-preview']);eq(report.errors,[]);
 await retireSavedTab(page,origin);await context.close();context=null;

 report.copyHistory=history(copy);
 eq(report.copyHistory.slice(0,4),boot.history);eq(report.copyHistory.length,5);eq(report.copyHistory[4].url,origin+'/?alpha-preview');
 report.capturedBoth=true;
}catch(e){report.failure=e.stack;console.error(String(e.stack).slice(0,560));process.exitCode=1}
finally{if(context)await context.close();report.originalAfter=digest(root);eq(report.originalAfter,before);eq(digest(updated),boot.updated);save()}
