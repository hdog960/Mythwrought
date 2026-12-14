import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {housePositions,resolveHearthCell} from '../src/civilization/hearth-materializer.mjs';
import {originalInstitutionPlacement} from '../src/civilization/original-institution.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';

const [reportPath,nativeStaffPath,output,sourcePath,publicPath,candidateId,...extra]=process.argv.slice(2);
assert.ok(reportPath&&nativeStaffPath&&output&&!extra.length);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const terrain=JSON.parse(await readFile(reportPath));
const canonicalId=candidateId??terrain.results[0]?.canonicalId;
const placements=terrain.results.filter(row=>row.canonicalId===canonicalId);
assert.equal(placements.length,1,'Pass one verified native placement identity');
const [entry]=placements;
assert.equal(entry.state,'native-placement');
const nativeStaff=JSON.parse(await readFile(nativeStaffPath));
const witnesses=nativeStaff.results.filter(row=>row.canonicalId===canonicalId);
assert.equal(witnesses.length,1,'Pass one verified native workday identity');
const [witness]=witnesses;
assert.equal(witness.state,'native-workday');
assert.equal(nativeStaff.scope,terrain.site.id);
assert.deepEqual([witness.sourceVersion,witness.origin,witness.turns,witness.stageSha256],
  [entry.sourceVersion,entry.accepted.origin,entry.accepted.turns,entry.accepted.stageSha256]);
assert.ok(witness.forward.ok&&witness.reverse.ok);
const scope={seed:terrain.seed,generator:terrain.generator,site:terrain.site.id};
const record=await readFile(reportPath+'.'+canonicalId.replaceAll(':','-')+'.stage.json','utf8');
assert.equal(sha(record),entry.accepted.stageSha256);
const {stage}=openVillagePlacementStage(record,scope);
assert.deepEqual(stage.plots,[{canonicalId,sourceVersion:entry.sourceVersion,origin:entry.accepted.origin,turns:entry.accepted.turns}]);
const library=canonicalId.startsWith('r4:library:');
let fixtures=witness.fixtures, publicAccess, roofCells;
if(library){
  assert.ok(sourcePath&&publicPath);
  const source=await readFile(sourcePath);
  assert.equal(sha(source),entry.sourceVersion);
  const blueprint=JSON.parse(source),plot=stage.plots[0];
  assert.deepEqual([blueprint.id,blueprint.type],[canonicalId,'library']);
  const {overlay,materials}=originalInstitutionPlacement(blueprint,plot.sourceVersion);
  const {at}=housePositions(overlay,{...plot,entrances:entry.accepted.mountedEntrances});
  const sources=new Map(materials.map(({ref,numericId})=>[ref,numericId]));
  fixtures=overlay.staticPlacements.filter(({asset})=>sources.has(asset)).map(cell=>({
    at:at(cell.at),numericId:sources.get(cell.asset),orientation:(resolveHearthCell(cell).orientation+plot.turns)%4,
  }));
  assert.deepEqual(fixtures.map(({at,numericId})=>({at,id:numericId})),entry.accepted.interiors.fixtures);
  roofCells=overlay.staticPlacements.filter(({asset})=>asset.startsWith('pack3:')).length;
  const approaches=JSON.parse(await readFile(publicPath)).filter(row=>row.stageSha256===witness.stageSha256);
  assert.equal(approaches.length,1,'Pass one verified public approach for the exact stage');
  [publicAccess]=approaches;
  assert.deepEqual([publicAccess?.scope,publicAccess?.canonicalId,publicAccess?.sourceVersion],[scope,canonicalId,plot.sourceVersion]);
  assert.deepEqual(publicAccess.route.at(-1),witness.route[0]);
  assert.equal(sha(JSON.stringify(publicAccess.route)),publicAccess.routeSha256);
  assert.ok(publicAccess.forward.ok&&publicAccess.reverse.ok&&publicAccess.forward.reached===publicAccess.route.length&&
    publicAccess.reverse.reached===publicAccess.route.length);
}else assert.ok(!sourcePath&&!publicPath);
const saved=storageForVillageImage(scope.seed,stage.staged);
const legacy=[worldSlotKey(179), JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})];
const initial=Array.from({length:saved.length},(_,i)=>{const key=saved.key(i);return [V8_STORAGE_PREFIX+key,saved.getItem(key)];});
initial.push([V8_ACTIVE_KEY,'1'],[SELECTED_SEED_KEY,'179'],legacy);
const { VEILREACH_ORIGIN: origin }=process.env;
assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={scope,canonicalId,sourceVersion:entry.sourceVersion,stageSha256:sha(record),
  scopeKind:library?'Representative installed library on exact native generated terrain stage':'Representative installed building, exact native generated terrain stage',
  stage:'load exact candidate',groundStops:[],productionAdmitted:false,errors:[],
  ...(library&&{publicRouteSha256:publicAccess.routeSha256})};
const write=()=>writeFile(output,JSON.stringify(report,null,2)+'\n');
page.on('pageerror',error=>report.errors.push(error.message));
const ready=()=>page.waitForFunction(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
  return p?.seed===seed&&p.generator===generator&&t?.m5ObservedPose()?.creative===false&&document.querySelector('#notice').hidden;
},scope,{timeout:150000});
const readOwners=()=>page.evaluate(async ({seed,fixtures,includePack3})=>{
 const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
 const t=window.__mythwroughtTest;
 const {glError,contextLost}=t.mobAcceptanceSnapshot();
 return {image:readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3}),
   fixtures:fixtures.map(({at})=>{const row=t.manual14Block(...at);return {at,numericId:row?.numericId,orientation:row?.orientation};}),
   gpu:glError,contextLost};
},{seed:scope.seed,fixtures,includePack3:Object.hasOwn(stage.staged,'pack3')});
try{
  await page.addInitScript(({active,rows})=>{if(localStorage.getItem(active)!==null)return;
    for(const [key,value] of rows)localStorage.setItem(key,value);},{active:V8_ACTIVE_KEY,rows:initial});
  await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await page.evaluate(async()=>{const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;}),true);
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  await context.setOffline(true);
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  const start=publicAccess?.route[0]??witness.route[0];
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),start);
  await page.waitForFunction(([x,y,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.15;},start,{timeout:75000});
  const walkLeg=async leg=>{
    for(const point of leg) report.groundStops.push({point,reached:await walkStockStop(page,point,-.18)});
    await write();
  };
  if(library){
    report.stage='walk the original public approach to the catalogue';
    await walkLeg(publicAccess.route.slice(1));
  }
  const before=await readOwners();
  assert.deepEqual(before.image,stage.staged);
  assert.deepEqual(before.fixtures,fixtures);
  assert.equal(before.gpu,0);
  assert.equal(before.contextLost,false);
  const renderer=await page.waitForFunction(library=>{
    const data=document.querySelector('#scene').dataset;
    const manualVertices=Number(data.manual14MeshVertices);
    if(library){
      const visibleInstances=Number(data.manual14VisibleInstances);
      return visibleInstances>0&&manualVertices>0&&{visibleInstances,vertices:manualVertices};
    }
    const indexedSections=Number(data.pack3IndexedSections);
    return indexedSections>0&&manualVertices>0&&{indexedSections,manualVertices};
  },library).then(handle=>handle.jsonValue());
  report.stage=library?'walk the original catalogue and reading room course':
    'walk the original course between the municipal records room and the council hall';
  await write();
  await walkLeg(witness.route.slice(1));
  await walkLeg(witness.route.toReversed().slice(1));
  if(library){
    report.stage='return by the same original public approach';
    await walkLeg(publicAccess.route.toReversed().slice(1));
  }
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(response?.fromServiceWorker(),true);
  await ready();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(await readOwners(),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),legacy[0]),legacy[1]);
  assert.deepEqual(report.errors,[]);
  report.stage=library?'verified original library rendering, grounded reading course and cold stage recovery':
    'verified original Civic Hall rendering, grounded circulation and offline recovery';
  report.ownerRecovery={fixtures:before.fixtures,gpuErrors:before.gpu,
    ...(library?{...renderer,roofCells}:{roof:renderer}),saveBytesEqual:true,legacyEqual:true};
}catch(error){report.failure=String(error);throw error;}
finally{await write();await browser.close();}
