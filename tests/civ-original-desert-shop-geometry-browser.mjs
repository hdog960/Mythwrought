import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {overlandStops, walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';

const [reportPath, canonicalId, output] = process.argv.slice(2);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = JSON.parse(await readFile(reportPath));
const entry = terrain.results.find(row => row.canonicalId === canonicalId);
assert.equal(entry?.state, 'native-placement');
const witness = entry.accepted.interiors.workday;
assert.ok(witness.verifiedMovementTicks.every(ticks => ticks > 0));
const scope = { seed: terrain.seed, generator: terrain.generator, site: terrain.site.id };
const record = await readFile(reportPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
assert.equal(sha(record), entry.accepted.stageSha256);
const { stage } = openVillagePlacementStage(record, scope);
assert.deepEqual(stage.plots, [{ canonicalId, sourceVersion: entry.sourceVersion, origin: entry.accepted.origin, turns: 0 }]);
const at = local => local.map((coordinate, axis) => coordinate + entry.accepted.origin[axis]);
const route = witness.route.map(at);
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
const readOwners=()=>page.evaluate(async ({seed,fixtures,includePack3})=>{
 const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
 const t=window.__mythwroughtTest;
 return {image:readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3}),
   fixtures:fixtures.map(({at})=>{const row=t.pack5Block(...at);return {at,symbolicId:row?.symbolicId,variant:row?.variant,rotation:row?.rotation};}),
   gpu:t.mobAcceptanceSnapshot().glError};
},{seed:scope.seed,includePack3:Object.hasOwn(stage.staged,'pack3'),fixtures:witness.fixtures.map(fixture=>({...fixture,at:at(fixture.at)}))});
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
  const start=route[0];
  const entrance=start.map(Math.floor);
  await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),entrance);
  await page.waitForFunction(([x,y,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x-.5,p.z-z-.5)<.15;},entrance,{timeout:75000});
  const before=await readOwners();
  assert.deepEqual(before.image,stage.staged);
  assert.deepEqual(before.fixtures,witness.fixtures.map(({at:local,asset,variant,orientation})=>
    ({at:at(local),symbolicId:asset,variant,rotation:orientation})));
  assert.equal(before.gpu,0);
  const renderer = await page.waitForFunction(()=>{
    const data=document.querySelector('#scene').dataset;
    const vertices=Number(data.renderedMeshVertices);
    return vertices>0&&{vertices,visibleSections:Number(data.loadedChunks)};
  }).then(handle=>handle.jsonValue());
  report.stage='walk the original shop workroom and service counter course';
  await write();
  const cells=route.map(point=>point.map(Math.floor));
  for(const leg of [cells,cells.toReversed()]){
    const {completed,blocked}=await walkStockStopBatch(page,overlandStops(leg,[]),-.18);
    report.groundStops.push(...completed);
    await write();
    assert.equal(blocked,undefined,JSON.stringify(blocked));
  }
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(response?.fromServiceWorker(),true);
  await ready();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(await readOwners(),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),legacy[0]),legacy[1]);
  assert.deepEqual(report.errors,[]);
  report.stage='verified original shop rendering, grounded circulation and offline recovery';
  report.ownerRecovery={fixtures:before.fixtures,gpuErrors:before.gpu,renderer,saveBytesEqual:true,legacyEqual:true};
}catch(error){report.failure=String(error);throw error;}
finally{await write();await browser.close();}
