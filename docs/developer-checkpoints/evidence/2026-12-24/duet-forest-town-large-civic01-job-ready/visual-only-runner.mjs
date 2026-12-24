import assert from'node:assert/strict';import{createHash}from'node:crypto';import{readFile,writeFile,mkdir,cp}from'node:fs/promises';import{resolve}from'node:path';import{gunzipSync}from'node:zlib';
import{ordinaryTheaterBrowserDependency}from'../tools/civilization/ordinary-theater-browser-dependency.mjs';
import{openVillagePlacementStage,consecutiveVillageRoadStages}from'../src/civilization/placement-stage.mjs';
import{physicalRegionAt}from'../src/world-height.mjs';
import{readOrdinaryPlacementReceipts,readOrdinaryServiceLedger}from'./helpers/civ-ordinary-service-ledger.mjs';
import{settlementLandmarkId}from'../src/civilization/settlement-identity.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),base='D:/Mythwrought-Local-Workforce-DOT/pixel-mountain01-stage/';
const [label,priorPath,out,mode]=process.argv.slice(2);assert(label&&priorPath&&out&&['--preflight','--BROWSER-SLOT-GRANTED'].includes(mode));
const priorBytes=await readFile(priorPath+'/report.json'),prior=JSON.parse(priorBytes),w=JSON.parse(await readFile(base+'DuetCivic-'+label+'-route-evidence.json'));
assert(prior.verified&&prior.originClosed==='ECONNREFUSED'&&w.result.route&&w.result.road);assert.deepEqual([prior.scope,prior.plot],[w.scope,w.plot]);
const pairBytes=await readFile(base+'DuetCivic-'+label+'-Site1-pair.json'),pair=JSON.parse(pairBytes);assert.equal(sha(pairBytes),prior.pairSha256);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,prior.scope));
const {scope,plot}=prior,R=openVillagePlacementStage(pair.paving,scope).stage,payload=await readFile(base+'source-transfers/'+plot.sourceVersion+'.json'),source=JSON.parse(payload);assert.equal(sha(payload),plot.sourceVersion);assert.equal(plot.turns,0);
const manifest=await readFile('nonblock-stage-assets.json');assert.equal(sha(manifest),prior.manifestPin);const {assets}=JSON.parse(manifest);
const room=source.spaces.find(r=>r.kind==='meeting'),block=new Map(source.cells.map(c=>[c.at.join(','),c.asset])),inRoom=([x,z])=>room.footprint.some(q=>q[0]===x&&q[1]===z);
const poses=[],add=(a,b)=>a.map((x,i)=>x+b[i]),oldPose=prior.councilResidency.witness.camera.eye.map((v,i)=>v-plot.origin[i]);
/** Compare 5 stock eye rays, not a single most-open ray that hides walls in the player FOV. */
function eyeRays(eye,target,read){
 const d=target.map((v,i)=>v-eye[i]),n=Math.hypot(...d),h=Math.hypot(d[0],d[2]);
 return [-.35,-.15,0,.15,.35].map(s=>{let v=[d[0]/n+s*d[2]/h,d[1]/n,d[2]/n-s*d[0]/h],k=Math.hypot(...v);v=v.map(x=>x/k);
 for(let t=.075;t<=9;t+=.075){const cell=eye.map((x,i)=>Math.floor(x+v[i]*t));const material=read(cell);if(material)return {cell,material,distance:t};}return {distance:9,cell:null,material:null};});
}
const candidates=[];
for(const n of source.navigation){const [x,y,z]=n.at;if(!inRoom([x,z])||block.get([x,y-1,z].join(','))!=='base:stone'||block.has([x,y,z].join(','))||block.has([x,y+1,z].join(',')))continue;const feet=[x+.5,y,z+.5],eye=add(feet,[0,1.55,0]);for(let i=0;i<16;i++){const yaw=i*Math.PI/8,target=add(eye,[Math.sin(yaw)*4,0,Math.cos(yaw)*4]),rays=eyeRays(eye,target,q=>block.get(q.join(','))),minimum=Math.min(...rays.map(r=>r.distance));if(minimum<1.8)continue;candidates.push({feet,target,sourceRays:rays,minimum:rays.map(r=>Math.max(1.5,r.distance-.45)),score:minimum*4+rays.reduce((sum,r)=>sum+r.distance,0)});}}
candidates.sort((a,b)=>b.score-a.score);assert(candidates.length,'No source-authenticated clear council FOV');const first=candidates[0];poses.push({...first,name:'council-room'});const second=candidates.find(p=>Math.hypot(...p.feet.map((v,i)=>v-first.feet[i]))>1.5)??first;poses.push({...second,name:'council-alternate'});if(label.startsWith('mountain-')||label.startsWith('enchanted-forest-')||label.startsWith('temperate-medium-02')||label.startsWith('desert-small-02')||label.startsWith('temperate-small-02')||label.startsWith('town-')){const frontPose=prior.frontResidency.witness.pose;const feet=[frontPose.x,frontPose.feet,frontPose.z].map((v,i)=>v-plot.origin[i]),target=[(source.bounds[0]-1)/2,Math.min(3,source.bounds[1]*.2),0],sourceRays=eyeRays(add(feet,[0,1.55,0]),target,q=>block.get(q.join(',')));poses.push({name:'front-lower',feet,target,sourceRays,minimum:null});}
const {chromium,executablePath,identity:browserDependency}=ordinaryTheaterBrowserDependency();assert.deepEqual(browserDependency,prior.browserDependency);
if(mode==='--preflight'){console.log(JSON.stringify({ready:true,label,linkedReport:sha(priorBytes),oldPose,poses,noBrowser:true}));process.exit(0);}
const origin=prior.browserCustody.origin;await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
await mkdir(out);const profile=resolve(out,'profile');await cp(priorPath+'/profile',profile,{recursive:true,errorOnExist:true,force:false,preserveTimestamps:true});
const started=performance.now(),report={linkedReportSha256:sha(priorBytes),scope,plot,pairSha256:sha(pairBytes),manifestPin:prior.manifestPin,readOnlyVisualOnly:true,noSave:true,noGameplayReplay:true,originClosedBefore:true,errors:[],views:[]};let context,page;
async function readExact(){
 const receipt=await readOrdinaryPlacementReceipts(page,scope);assert.deepEqual(receipt,{placementSha256:prior.expected[0],pavedStageSha256:prior.expected[1],plots:[plot]});
 const image=await page.evaluate(async ({scope, fixtures})=>{const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),{readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs'),g=window.__mythwroughtTest;return {banks:readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:true}),fixtures:fixtures.map(({at})=>{const f=g.manual14Block(...at);return {at,numericId:f?.numericId,orientation:f?.orientation};})};},{scope,fixtures:w.result.route.fixtures});
 assert.deepEqual(image.banks,R.staged);assert.deepEqual(image.fixtures,w.result.route.fixtures);
 const journal=await readOrdinaryServiceLedger(page,scope,'civ-study:'+settlementLandmarkId(scope.site,'municipal-records'));
 assert(journal&&sha(journal)===prior.journalSha256);return {receipt,banks:Object.fromEntries(Object.entries(image.banks).map(([k,v])=>[k,hash(v)])),fixtures:image.fixtures,journal:sha(journal)};
}
try{
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,viewport:{width:932,height:430},isMobile:true,hasTouch:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});page=context.pages()[0]??await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await context.setOffline(true);
 const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});assert.equal(response.url(),origin+'/?alpha-preview');assert(response.fromServiceWorker());assert.equal(sha(await response.body()),assets['./']);
 await page.waitForFunction(s=>{const g=window.__mythwroughtTest,p=g?.fourBiomeProfile();return p?.seed===s.seed&&p.generator===s.generator&&g.ordinarySettlementStatus().saveLease;},scope,{timeout:45000});if(await page.locator('#closeHelp:visible').isVisible())await page.locator('#closeHelp:visible').tap();
 report.before=await readExact();const required=[...new Set(source.cells.map(c=>physicalRegionAt(...add(c.at,plot.origin)).key))].sort();
 for(const p of poses){
  const feet=add(p.feet,plot.origin),target=add(p.target,plot.origin);await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),feet);
  await page.waitForFunction(([x,y,z])=>{const g=window.__mythwroughtTest,p=g.m5ObservedPose();return g.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<=.12&&Math.abs(p.feet-y)<.025;},feet,{timeout:15000});
  await page.evaluate(target=>{const g=window.__mythwroughtTest,p=g.m5ObservedPose(),dx=target[0]-p.x,dz=target[2]-p.z;g.setOrientation(Math.atan2(dx,dz),Math.atan2(target[1]-p.feet-1.55,Math.hypot(dx,dz)));g.startCivVisualWitness();},target);
  const witness=await page.evaluate(async ({required,target})=>{const g=window.__mythwroughtTest,scene=document.querySelector('#scene'),begin=performance.now();let last=-1,count=0,out;
  for(;performance.now()-begin<45000;){await new Promise(requestAnimationFrame);const frame=Number(scene.dataset.renderedFrames);if(frame===last)continue;last=frame;const s=g.snapshot(),v=g.civVisualWitnessFrame(),camera=v?.camera,p=g.m5ObservedPose(),missing=required.filter(k=>!s.chunks.includes(k)),pending=required.filter(k=>s.pending.includes(k)),faults=g.gpuUploadFaults();let aim=0;if(camera){const delta=target.map((t,i)=>t-camera.eye[i]),n=Math.hypot(...delta);aim=delta.reduce((a,x,i)=>a+x*camera.forward[i]/n,0);}
   const ready=aim>.999&&!missing.length&&!pending.length&&!faults.length&&!s.graphics.lost&&s.graphics.shaderReady&&p.onGround&&!p.creative;count=ready?count+1:0;out={frame,count,ready,aim,camera,required,missing,pending,faults,wanted:v?.wanted,drawn:v?.drawn};if(count>=4||faults.length||s.graphics.lost)break;}
  return out;},{required,target});assert(witness?.ready&&witness.count>=4,JSON.stringify(witness));
  const live=await page.evaluate(({eye,target})=>{const read=(x,y,z)=>window.__mythwroughtTest.block(x,y,z),d=target.map((v,i)=>v-eye[i]),n=Math.hypot(...d),h=Math.hypot(d[0],d[2]);return[-.35,-.15,0,.15,.35].map(s=>{let v=[d[0]/n+s*d[2]/h,d[1]/n,d[2]/n-s*d[0]/h],k=Math.hypot(...v);v=v.map(x=>x/k);for(let t=.075;t<=9;t+=.075){const cell=eye.map((x,i)=>Math.floor(x+v[i]*t)),material=read(...cell);if(material!==0)return{cell,material,distance:t};}return{distance:9,cell:null,material:null};})},{eye:witness.camera.eye,target});
  if(p.minimum)assert(live.every((q,i)=>q.distance>=p.minimum[i]),JSON.stringify({name:p.name,live}));
  const file=resolve(out,p.name+'.png'),bytes=await page.screenshot({path:file});report.views.push({name:p.name,feet,target,sourceRays:p.sourceRays,liveRays:live,witness,file,sha256:sha(bytes)});
 }
 const roster=await page.waitForFunction(site=>{const ids=window.__mythwroughtTest.ordinaryVillageAcceptance(site).citizens;return ids.filter(id=>id===site+':civic-hall:clerk').length?ids:null},scope.site,{timeout:15000}).then(h=>h.jsonValue());assert.equal(roster.filter(id=>id===scope.site+':civic-hall:clerk').length,1,'duplicate live clerk registration');report.liveClerkCount=1;report.liveClerkRoster=roster; report.after=await readExact();assert.deepEqual(report.after,report.before);assert.deepEqual(report.errors,[]);await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');report.originClosedAfter=true;report.verified=true;
}catch(e){report.error=String(e);if(page)await page.screenshot({path:resolve(out,'failure.png'),timeout:5000}).catch(()=>{});throw e;}finally{await context?.close();report.elapsedMs=performance.now()-started;await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});}
console.log(JSON.stringify({verified:report.verified,linkedReportSha256:report.linkedReportSha256,views:report.views.map(v=>[v.name,v.sha256]),elapsedMs:report.elapsedMs}));
