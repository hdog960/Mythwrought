import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';

const [reportPath,nativeStaffPath,canonicalId,output]=process.argv.slice(2);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const terrain=JSON.parse(await readFile(reportPath));
const entry=terrain.results.find(row=>row.canonicalId===canonicalId);
assert.equal(entry.state,'native-placement');
const witness=JSON.parse(await readFile(nativeStaffPath)).results.find(row=>row.canonicalId===canonicalId&&row.site===terrain.site.id);
assert.equal(witness.stageSha256,entry.accepted.stageSha256);
assert.ok(witness.forward.ok&&witness.reverse.ok);
const scope={seed:terrain.seed,generator:terrain.generator,site:terrain.site.id};
const record=await readFile(reportPath+'.'+canonicalId.replaceAll(':','-')+'.stage.json','utf8');
assert.equal(sha(record),entry.accepted.stageSha256);
const {stage}=openVillagePlacementStage(record,scope);
assert.deepEqual(stage.plots,[{canonicalId,sourceVersion:entry.sourceVersion,origin:entry.accepted.origin,turns:0}]);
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
const report={scope,canonicalId,sourceVersion:entry.sourceVersion,stageSha256:sha(record),scopeKind:'Representative installed building, exact native generated terrain stage',
  stage:'load exact candidate',groundStops:[],productionAdmitted:false,errors:[]};
const write=()=>writeFile(output,JSON.stringify(report,null,2)+'\n');
page.on('pageerror',error=>report.errors.push(error.message));
const ready=()=>page.waitForFunction(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
  return p?.seed===seed&&p.generator===generator&&t?.m5ObservedPose()?.creative===false&&document.querySelector('#notice').hidden;
},scope,{timeout:150000});
const readOwners=()=>page.evaluate(async ({seed,hearth,anvil})=>{
 const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
 const t=window.__mythwroughtTest;
 return {image:readVillagePlacementSave(mountainV8Storage(localStorage),seed), hearth:t.manual14Block(...hearth)?.variant,
   anvil:t.pack5Block(...anvil)?.variant, gpu:t.mobAcceptanceSnapshot().glError,
   facadeOrientation:t.manual14Block(...hearth)?.orientation};
},{seed:scope.seed,hearth:witness.hearth,anvil:witness.anvil});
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
  const entrance=entry.accepted.mountedEntrances[0].at;
  await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),entrance);
  await page.waitForFunction(([x,y,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-(y-.5))<.035&&Math.hypot(p.x-x-.5,p.z-z-.5)<.15;},entrance,{timeout:75000});
  const before=await readOwners();
  assert.deepEqual(before.image,stage.staged);
  assert.equal(before.hearth,'open-flue');
  assert.equal(before.anvil,'blackiron-horn');
  assert.equal(before.gpu,0);
  const vertices=await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.manual14MeshVertices)>0&&
    Number(document.querySelector('#scene').dataset.manual14MeshVertices)).then(handle=>handle.jsonValue());
  report.stage='walk the original named work and stock bays';
  await write();
  const first=witness.route.at(-1);
  const approach=[...Array.from({length:5},(_,i)=>[entrance[0]+.5,entrance[1]-.5,entrance[2]+.5-i])];
  assert.deepEqual(approach.at(-1),first);
  for(const leg of [approach.slice(1),witness.route.toReversed().slice(1),witness.route.slice(1),approach.toReversed().slice(1)])
    for(const point of leg) report.groundStops.push({point,reached:await walkStockStop(page,point,-.18)});
  report.stage='cold recover the original building and both fixture sidecars';
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(response?.fromServiceWorker(),true);
  await ready();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(await readOwners(),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),legacy[0]),legacy[1]);
  assert.deepEqual(report.errors,[]);
  report.stage='verified original forge circulation and cold native stage recovery';
  report.ownerRecovery={hearth:before.hearth,anvil:before.anvil,gpuErrors:before.gpu,facadeOrientation:before.facadeOrientation,vertices,saveBytesEqual:true,legacyEqual:true};
}catch(error){report.failure=String(error);throw error;}
finally{await write();await browser.close();}
