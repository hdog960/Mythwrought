// B only. Run from /workspace after the paid visit, Settings Save and stopped-origin cold are closed.
// MW_PRESTIGE_QUALIFICATION=1 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node st1269-B-copy.mjs LIVE_DIR CLOSED_PROFILE REPORT_SHA256 [--check]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync as stat,mkdtempSync,cpSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import {ordinaryTheaterBrowserDependency} from './st1269/tools/civilization/ordinary-theater-browser-dependency.mjs';

import {assertPrestigeQualificationLaunch} from './st1269/tests/helpers/civ-reviewed-offline-stage.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from './st1269/src/civilization/placement-stage.mjs';

import {saveFingerprint} from './st1269/src/persistence.mjs';

import {checkColdCustody,readDocumentHistory,readSessions,retireSavedTab} from './st1269/tests/helpers/civ-prestige-cold-custody-observed.mjs';
import {originalTownGrainBarns} from './st1269/src/civilization/original-grain-barns.mjs';
import {routePosition} from './st1269/src/civilization/workplace-citizen.mjs';
import {V8_STORAGE_PREFIX} from './st1269/src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {villagePlacementSaveKeys} from './st1269/src/civilization/placement-save-repair.mjs';
import {readOrdinaryPlacementReceipts,readOrdinaryServiceLedger} from './st1269/tests/helpers/civ-ordinary-service-ledger.mjs';
import {armPrestigeQualification,verifyPrestigeQualification} from './st1269/tests/helpers/civ-reviewed-offline-stage.mjs';
import {trackShopPlayer} from './st1269/tools/civilization/shop-survival.mjs';
import {checkCustomer} from './st1269/tools/civilization/bakery-duty-watch.mjs';
import {capture,stoneSpec} from './st1269-visual.mjs';

const [liveDir,original,reportPin,mode,...extra]=process.argv.slice(2);
assert(liveDir&&original&&/^[0-9a-f]{64}$/.test(reportPin)&&(!mode||mode==='--check')&&!extra.length);
assertPrestigeQualificationLaunch();
const eq=assert.deepEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),json=p=>JSON.parse(read(p)),pin=p=>sha(read(p));
const head='5069d41257cd6225f89fba2c5820bc7ac64776c8',site='B',live=resolve(liveDir),root=resolve(original),game=resolve('st1269-shell'),input=resolve('fb1262-stoneharrow-3');
eq(execFileSync('git',['-C','st1269','rev-parse','HEAD']).toString().trim(),head);
eq(pin('st1269-B-bind.json'),'3901c3779ac42e09e34dc37b6e9e18336365c07539b646c4af978a135f080ccb');
const bind=json('st1269-B-bind.json');
eq([bind.site,bind.head,bind.ownerReviewSha256,bind.reservationFileSha256],[site,head,pin('st1269-owner-B.json'),pin('st1269-root/root-stoneharrow-reservations-1269.json')]);
eq(pin(join(live,'report.json')),reportPin);
const r=json(join(live,'report.json')),audit=json(join(live,'visit-audit.json')),{plot,scope,custody,role}=r,origin=custody.origin,expected=[r.placementSha256,r.pavingSha256];
const pair=json(join(input,'pair.json')),stage=openVillagePlacementStage(pair.paving,scope).stage;
eq([r.head,r.qualificationEnv,r.rootAuthorizationSha256,r.runnerSha256],[head,'1',bind.reservationFileSha256,pin(join(game,'st1269-B.mjs'))]);
eq([scope,scope.site,plot,plot.origin],[bind.scope,'civ:surface-v1:1775983142:-312:459',bind.identity.plot,[-239309,13,352958]]);
assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
eq([stage.plots,pair.scope,sha(pair.placement),sha(pair.paving)],[[plot],scope,...expected]);
eq(role,json(join(input,'role.json')));eq(role,originalTownGrainBarns.find(x=>x.canonicalId===plot.canonicalId));
eq([r.installed,r.installedFunctional,r.cold.exactInitialWorkday,r.cold.exactLedger,r.cold.worker.restored,r.cold.originState,r.cold.worker.completedCycles,r.saved,r.errors],[true,true,true,true,true,'ECONNREFUSED',2,'World edits verified and saved',[]]);
eq([r.nativeReportSha256,r.pairSha256,r.manifestSha256,r.paidLedgerSha256,r.workdaySha256],
 [pin(join(input,'native.json')),pin(join(input,'pair.json')),pin(join(game,'nonblock-stage-assets.json')),pin(join(live,'ledger.json')),pin(join(live,'workday.json'))]);
eq([r.cold.ledgerSha256,r.cold.workdaySha256,r.cold.owners],[pin(join(live,'cold-ledger.json')),pin(join(live,'cold-workday.json')),r.warmOwners]);
eq([r.cold.ledgerSha256,r.cold.workdaySha256],[r.paidLedgerSha256,r.workdaySha256]);
eq(r.trades.map(t=>[t.side,t.units]),[['buy',120],['sell',80],['buy',120]]);
eq(r.restock.map(t=>[t.merchantId,t.cycle,t.quantity]),[[plot.canonicalId,1,1],[plot.canonicalId,2,1]]);
const priorBytes=read(join(live,'ledger.json')),paid=JSON.parse(priorBytes),paidState=JSON.parse(paid.state);
eq([paidState.merchantAccount,paidState.inventory.stock['artifice:material:threshed-grain']],[r.account,1]);
eq([r.account.stock,r.account.wallet,r.account.funds,r.account.lastSupplyCycle],[1,840,1160,2]);
assert(r.prestigeQualification?.length===2&&r.prestigeQualification.every(q=>q.active&&q.naturalBirthAllowed===false&&q.site===scope.site&&q.placementSha256===expected[0]&&q.pavedStageSha256===expected[1]));
assert(!r.failure&&r.healthChecks.length>0&&r.healthChecks.every(q=>q.health===100&&!q.incident&&q.lease&&!q.online));
eq(pin('st1269/tests/helpers/civ-prestige-cold-custody-observed.mjs'),custody.helperSha256);
checkColdCustody(custody,audit);
const lastAttempt=r.shellAttempts.at(-1);eq(lastAttempt.state,'activated');
assert(root.endsWith('/'+lastAttempt.profileId+'/p'));
const key=V8_STORAGE_PREFIX+'mythwrought-civ-'+scope.site+':'+role.key+'-workday-v1:'+scope.seed;
const route=role.routeOffset.map(p=>p.map((v,i)=>v+plot.origin[i]));
const parseDay=bytes=>{
 const row=JSON.parse(bytes);eq(row.checksum,saveFingerprint(row.payload));
 const x=JSON.parse(row.payload);
 eq([x.id,x.placement,x.movement.completedCycles],[r.workerId,expected[0],2]);
 assert(routePosition(x.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
 return x;
};
function checksum(bytes){
 let h=-1;for(const b of bytes){h^=b;for(let i=0;i<8;i++)h=(h>>>1)^((h&1)?0x82f63b78:0);}
 h=~h;return (((h>>>15)|(h<<17))+0xa282ead8)>>>0;
}
function appended(data,pos){
 const ops=[];let parts=[],batches=0;
 while(pos<data.length){
  const left=32768-pos%32768;
  if(left<7){pos+=left;continue}
  const type=data[pos+6],n=data.readUInt16LE(pos+4);
  assert(n+7<=left&&pos+n+7<=data.length&&type>=1&&type<=4);
  eq(checksum(data.subarray(pos+6,pos+7+n)),data.readUInt32LE(pos));
  if(type===1||type===2)assert(!parts.length);else assert(parts.length);
  parts.push(data.subarray(pos+7,pos+7+n));pos+=7+n;
  if(type===2||type===3)continue;
  const x=Buffer.concat(parts);parts=[];batches++;
  const seq=Number(x.readBigUInt64LE(0)),count=x.readUInt32LE(8);let off=12;
  function field(){
   let len=0,shift=0,c;
   do{assert(shift<=28&&off<x.length);c=x[off++];len+=(c&127)*2**shift;shift+=7}while(c&128);
   off+=len;assert(off<=x.length);return x.subarray(off-len,off);
  }
  for(let i=0;i<count;i++){
   const put=x[off++];assert(put===0||put===1);const key=field(),value=put?field():null;
   assert(Number.isSafeInteger(seq+i)&&(!ops.length||seq+i>ops.at(-1).seq));
   ops.push({seq:seq+i,key,value});
  }
  eq(off,x.length);
 }
 eq(parts,[]);return {batches,ops};
}

const localDir=join('Default','Local Storage','leveldb'),keyPrefix=Buffer.from('_'+origin+'\x00\x01');
const physicalKey=name=>Buffer.concat([keyPrefix,Buffer.from(name)]);
const tables=dir=>JSON.parse(execFileSync('python3',['st1269-readtable.py',join(dir,localDir)])).map(x=>({...x,key:Buffer.from(x.key,'hex'),value:x.value?Buffer.from(x.value,'hex'):null}));
const records=dir=>tables(dir).concat(readdirSync(join(dir,localDir)).filter(f=>/^\d+\.log$/.test(f)).sort().flatMap(file=>{
  const data=read(join(dir,localDir,file));
  return appended(data,0).ops.map(op=>({...op,file}));
})).sort((a,b)=>a.seq-b.seq);
function latestDay(dir){
 const row=records(dir).findLast(v=>v.key.equals(physicalKey(key)));
 assert(row?.value&&row.value[0]===1,'No exact closed B workday in Local Storage journal');
 const bytes=row.value.subarray(1);
 return {file:row.file,seq:row.seq,bytes,record:parseDay(bytes)};
}
const digest=dir=>{
 const list=readdirSync(dir,{recursive:true}).sort().filter(p=>{const st=stat(join(dir,p));assert(!st.isSymbolicLink()&&!p.startsWith('Singleton'));return st.isFile()}).map(p=>[p,stat(join(dir,p)).size,pin(join(dir,p))]);
 return {files:list.length,sha256:hash(list),history:pin(join(dir,'Default/History'))};
};
const duplicate=(src,dst)=>{cpSync(src,dst,{recursive:true,errorOnExist:true});const d=digest(dst);eq(d,digest(src));assert(readdirSync(src,{recursive:true}).filter(p=>stat(join(src,p)).isFile()).every(p=>stat(join(src,p)).ino!==stat(join(dst,p)).ino));return d};

const before=digest(root);
eq(JSON.parse(JSON.stringify(await readDocumentHistory(root,custody))),audit.documentHistory);eq(await readSessions(root),audit.sessions);
const closedWal=latestDay(root),closedDay=closedWal.bytes,closed=closedWal.record,closedDaySha=sha(closedDay),atSave=parseDay(read(join(live,'workday.json')));
eq({...atSave,movement:{...atSave.movement,wait:closed.movement.wait}},closed);
eq(closed.movement.position,r.cold.worker.actor.position);
const {chromium,executablePath,identity}=ordinaryTheaterBrowserDependency();eq(identity,r.browser);
const manifest=json(join(game,'nonblock-stage-assets.json')),base=json('st1269/nonblock-stage-assets.json'),release='20261227-alpha-fernmantle-catalog-642',cacheName='mythwrought-m5-shell-'+release;
eq(pin(join(game,'nonblock-stage-assets.json')),'63e1cc515a1f2a18bf27e488fbad8922ec53c67ce8a1a1f7e1a11cae3ef16976');
eq([manifest.version,base.version],Array(2).fill('20261224-v1562692'));
for(const [f,h] of Object.entries(base.assets))if(f.startsWith('./src/'))eq(manifest.assets[f],h);
const history=dir=>{const db=new DatabaseSync(join(dir,'Default/History'),{readOnly:true});try{return JSON.parse(JSON.stringify(db.prepare('SELECT v.id, u.url, v.visit_time-11644473600000000 AS visitUs, (v.transition & 255) AS core FROM visits v LEFT JOIN urls u ON u.id=v.url ORDER BY v.id').all()))}finally{db.close()}};
const stopped=async()=>{await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(2500)}),e=>e.cause?.code==='ECONNREFUSED');return 'ECONNREFUSED'};
const args={headless:true,executablePath,viewport:{width:628,height:354},isMobile:true,hasTouch:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']};

const {rows,owners,plan:proposed,idsSha256}=stoneSpec(site),bp=json(join(input,'original-source.json'));
const selected={...proposed,manifestSha256:pin(join(game,'nonblock-stage-assets.json'))};
eq(selected.nativeSha256,r.nativeReportSha256);eq(selected.pairSha256,r.pairSha256);
eq(selected,json('st1269-B-plan.json'));eq(hash(selected),bind.privatePlanSha256);
eq(bind.manifestSha256,selected.manifestSha256);eq(bind.canonicalManifestSha256,pin('st1269/nonblock-stage-assets.json'));
const closedOrigin=await stopped();
if(mode==='--check'){console.log(JSON.stringify({checked:true,site,head,profileBefore:before,closedDaySha,atSave:r.workdaySha256,visit:reportPin,segments:selected.views.length}));process.exit(0);}
const originalLastSeq=records(root).at(-1).seq;
const parent=mkdtempSync('/workspace/st1269-'+site+'-run-'),copy=join(parent,'p'),out=join(parent,'visual');
console.log(parent);mkdirSync(out);const clone=duplicate(root,copy);eq(clone,before);
const report={schema:'mythwrought.stoneharrow.retained-canonical-visual-only.v2',head,site,scope,plot,expected,owners,mode:"complete-union",originalReportSha256:pin(join(live,'report.json')),pairSha256:r.pairSha256,originalManifestSha256:r.manifestSha256,manifestSha256:bind.manifestSha256,canonicalManifestSha256:bind.canonicalManifestSha256,stage:manifest.version,sourceSha256:hash(bp),rowsSha256:hash(rows),planHash:hash(selected),healthChecks:[],errors:[],captured:[],profileBefore:before,clone,independentFiles:true,preboot:false,tradeInvoked:false,priorVisitSha256:pin(join(live,'visit-audit.json')),closedDaySha256:closedDaySha,closedWal:{file:closedWal.file,seq:closedWal.seq},planBindingSha256:pin('st1269-B-bind.json'),closedOrigin,installedJobRerun:false,saveInvoked:false,visitorActionInvoked:false,offlineVisual:true,qualification:process.env.MW_PRESTIGE_QUALIFICATION,stockFramesAltered:false,rootReviewRequired:true,poolCredit:false,admitted:false,runnerSha256:pin('st1269-B-copy.mjs'),assetSha256:manifest.assets['./src/main.mjs'],visualOnly:true,priorRoleReplayed:false,priorSaveReplayed:false,workdayWrites:[],browserDependency:identity};
report.tableReader=pin('st1269-readtable.py');
const save=()=>write(join(out,'retained.json'),JSON.stringify(report,null,2)+'\n');
let context,page,player;
const guard=async tag=>{
 await checkCustomer(player,scope.seed,tag);
 const data=await player.evaluate(h=>({health:h.read(),coldHealth:h.coldHealth(),continuity:globalThis.barnHealthMonitor.read(),mob:window.__mythwroughtTest.mobStatus(),pose:window.__mythwroughtTest.m5ObservedPose(),faults:window.__mythwroughtTest.gpuUploadFaults(),online:navigator.onLine,lease:window.__mythwroughtTest.ordinarySettlementStatus().saveLease}));
 assert(!data.health.incident&&data.health.health===100&&!data.online&&data.lease&&!data.faults.length&&!data.pose.creative&&data.pose.seed===scope.seed);
 eq([data.mob.enabled,data.mob.health,data.mob.gpuSafe,data.mob.damaged,data.mob.readonly,data.coldHealth,data.mob.elapsed],[true,100,true,false,false,'ready',data.health.elapsed]);
 assert(data.continuity.samples>0&&!data.continuity.fault&&Number.isFinite(data.mob.elapsed)&&data.mob.elapsed>=0,JSON.stringify(data));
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
 eq([state.road,state.id,state.restored,state.cycle],[r.warmOwners.road,r.cold.worker.id,true,2]);
 for(const [file,val] of Object.entries({ledger,workday:schedule,banks:JSON.stringify(banks)}))write(join(out,label+'-'+file+'.json'),val,{flag:'wx'});
 return {receipt,ledger:sha(ledger),workday:sha(schedule),banks:bankHashes,rawBanks:hash(banks),...state};
};
write(join(out,'bound-plan.json'),JSON.stringify(selected,null,2)+'\n');
try{

 context=await chromium.launchPersistentContext(copy,{...args,offline:true});
 report.startup=context.pages().map(p=>p.url());assert(report.startup.length&&report.startup.every(u=>u==='about:blank'));page=context.pages()[0];await page.bringToFront();report.browserVersion=context.browser().version();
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
 await page.evaluate(()=>{
   let samples=0,fault;
   const inspect=()=>{
     const m=window.__mythwroughtTest.mobStatus();samples++;
     if(!(m?.enabled===true&&m.readonly===false&&m.damaged===false&&m.health===100&&m.gpuSafe===true&&Number.isFinite(m.elapsed)&&m.elapsed>=0))
       fault??={at:performance.now(),status:m};
   };
   const tick=()=>{inspect();requestAnimationFrame(tick);};tick();
   globalThis.barnHealthMonitor={read(){inspect();return {samples,fault};}};
 });
 await guard('clone-lease');
 await page.waitForFunction(({job,site})=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site)?.restored,{job:role.occupation,site:scope.site},{timeout:15000});
 report.before=await verify('before');console.log('closed profile and all source cells authenticated');save();


 report.cache=await page.evaluate(async ({keys,cacheName})=>{
  const names=await caches.keys();if(names.length!==1||names[0]!==cacheName)throw Error('Unrecognized service-worker cache');const cache=await caches.open(cacheName),entries={};for(const k of keys){const rsp=await cache.match(new URL(k,location.origin+'/').href);if(!rsp?.ok)throw Error('Missing cached object '+k);entries[k]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await rsp.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');}
  const worker=navigator.serviceWorker.controller,ch=new MessageChannel(),active=await new Promise(ok=>{ch.port1.onmessage=e=>ok(e.data);worker.postMessage('mythwrought-worker-release',[ch.port2]);setTimeout(()=>ok(null),3000)});
  return {worker:worker.scriptURL,offline:!navigator.onLine,cacheName,active,entries};
 },{cacheName,keys:['./','./src/main.mjs','./src/prestige-transparent-owner-witness.mjs','./src/civilization/prestige-qualification-ecology.mjs','./src/civilization/desert-village-workplaces.mjs','./src/civilization/workplace-citizen.mjs','./src/civilization/original-grain-barns.mjs','./assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz']});
 eq(report.cache.active,release);
 for(const [f,h] of Object.entries(report.cache.entries))eq(h,manifest.assets[f]);assert(report.cache.offline);eq(report.cache.worker,origin+'/sw-m5.js');
 save();const visual=await capture({page,out,site});
 report.captured=visual.captured.map(v=>v.imageSha256);eq(report.captured.length,selected.views.length);
 report.after=await verify('after');eq(report.before,report.after);eq(report.workdayWrites,[]);await guard('end-exteriors');
 report.noWorkdayWritesBeforeClose=true;
 report.finalOrigin=await stopped();
 eq(report.navigation,[origin+'/?alpha-preview']);eq(report.errors,[]);
 await retireSavedTab(page,origin);await context.close();context=null;

 report.copyHistory=history(copy);
 eq(report.copyHistory.slice(0,3),audit.documentHistory.rows);eq(report.copyHistory.length,4);eq(report.copyHistory[3].url,origin+'/?alpha-preview');
 const retired=latestDay(copy);report.retiredWorkdaySha256=sha(retired.bytes);
 const protectedBanks=Object.values(villagePlacementSaveKeys(scope.seed,{includePack3:true,includeConstructionFence:true})).flat();
 const protectedKeys=[...protectedBanks,...protectedBanks.map(k=>V8_STORAGE_PREFIX+k)].map(physicalKey);
 const newRows=records(copy).filter(x=>x.seq>originalLastSeq);
 report.retiredBankWrites=newRows.filter(v=>protectedKeys.some(k=>k.equals(v.key))).map(v=>v.seq);
 report.retiredScheduleWrites=newRows.filter(v=>v.key.equals(physicalKey(key))).map(v=>({seq:v.seq,sha256:v.value&&sha(v.value.subarray(1))}));
 eq(report.retiredBankWrites,[]);eq(report.retiredScheduleWrites,[]);eq(retired.bytes,closedDay);
 report.retiredProfile=digest(copy);

 report.capturedBoth=true;
}catch(e){report.failure=e.stack;console.error(String(e.stack).slice(0,560));process.exitCode=1}
finally{if(context)await context.close();report.originalAfter=digest(root);eq(report.originalAfter,before);eq(pin(join(live,'report.json')),reportPin);save()}

