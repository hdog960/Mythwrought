import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {storageForVillageImage} from '../tools/civilization/village-plot-replay.mjs';
import {overlandStops, walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';
import {originalShopDigest,prepareOriginalDesertShopGeometry} from './helpers/original-desert-shop-geometry.mjs';

const [reportPath, canonicalId, output, builder, capture] = process.argv.slice(2);
assert.ok(!capture || capture==='--captures');
const {entry,scope,stage,route,fixtures}=await prepareOriginalDesertShopGeometry(reportPath,canonicalId,builder);
const saved=storageForVillageImage(scope.seed,stage.staged);
const legacy=[worldSlotKey(179), JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})];
const initial=Array.from({length:saved.length},(_,i)=>{const key=saved.key(i);return [V8_STORAGE_PREFIX+key,saved.getItem(key)];});
initial.push([V8_ACTIVE_KEY,'1'],[SELECTED_SEED_KEY,'179'],legacy);
const {VEILREACH_ORIGIN:origin,CIV_ORIGINAL_SHOP_RELEASE:expectedRelease,CIV_ORIGINAL_SHOP_MANIFEST_SHA256:expectedManifest}=process.env;
assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(!entry.accepted.turns || expectedRelease && expectedManifest, 'Rotated shop replay needs an exact staged release and manifest');
if(expectedManifest){
  assert.match(expectedManifest,/^[0-9a-f]{64}$/);
  const response=await fetch(new URL('nonblock-stage-assets.json',origin));
  assert.ok(response.ok);
  assert.equal(originalShopDigest(Buffer.from(await response.arrayBuffer())),expectedManifest);
}
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={scope,canonicalId,sourceVersion:entry.sourceVersion,turns:entry.accepted.turns,stageSha256:entry.accepted.stageSha256,
  ...(expectedManifest&&{manifestSha256:expectedManifest}),scopeKind:'Representative installed building, exact native generated terrain stage',
  stage:'load exact candidate',groundStops:[],productionAdmitted:false,errors:[]};
const write=()=>writeFile(output,JSON.stringify(report,null,2)+'\n');
page.on('pageerror',error=>report.errors.push(error.message));
const ready=()=>page.waitForFunction(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
  return p?.seed===seed&&p.generator===generator&&t?.m5ObservedPose()?.creative===false&&document.querySelector('#notice').hidden;
},scope,{timeout:150000});
const waitForFixtureMount=()=>page.waitForFunction(anchors=>{
  const game=window.__mythwroughtTest;
  return anchors.every(at=>Boolean(game?.pack5Block(...at)));
},fixtures.map(({at})=>at),{timeout:30000});
async function captureView(name,requireFittings){
  const state=await page.waitForFunction(requireFittings=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose(),data=document.querySelector('#scene').dataset;
    const {glError,contextLost}=game.mobAcceptanceSnapshot();
    const {renderedMeshVertices,pack5MeshVertices,pack5VisibleInstances,pack5DrawCalls,
      pack5PendingPages,pack5BudgetExcluded}=data;
    if(!pose.onGround||glError||contextLost||Number(renderedMeshVertices)<=0||
      requireFittings&&(Number(pack5DrawCalls)<=0||Number(pack5PendingPages)>0))return null;
    return {pose,glError,contextLost,vertices:Number(renderedMeshVertices),fittingVertices:Number(pack5MeshVertices),
      fittingInstances:Number(pack5VisibleInstances),fittingDraws:Number(pack5DrawCalls),
      pendingPages:Number(pack5PendingPages),budgetExcluded:Number(pack5BudgetExcluded)};
  },requireFittings,{timeout:30000}).then(handle=>handle.jsonValue());
  const path=output+'.'+name+'.png';
  const image=await page.locator('#scene').screenshot({path});
  report.captures??={};
  report.captures[name]={state,path,sha256:originalShopDigest(image)};
}
const readOwners=()=>page.evaluate(async ({seed,fixtures,includePack3})=>{
 const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
 const t=window.__mythwroughtTest;
 return {image:readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3}),
   fixtures:fixtures.map(({at})=>{const row=t.pack5Block(...at);return {at,symbolicId:row?.symbolicId,variant:row?.variant,rotation:row?.rotation};}),
   gpu:t.mobAcceptanceSnapshot().glError};
},{seed:scope.seed,includePack3:Object.hasOwn(stage.staged,'pack3'),fixtures});
try{
  await page.addInitScript(({active,rows})=>{if(localStorage.getItem(active)!==null)return;
    for(const [key,value] of rows)localStorage.setItem(key,value);},{active:V8_ACTIVE_KEY,rows:initial});
  await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await page.evaluate(async()=>{const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;}),true);
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  if(expectedRelease)assert.equal(report.release,expectedRelease);
  await context.setOffline(true);
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  // Pack 5 restoration finishes asynchronously after the stock profile loads.
  await waitForFixtureMount();
  const start=route[0];
  const entrance=start.map(Math.floor);
  await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),entrance);
  await page.waitForFunction(([x,y,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x-.5,p.z-z-.5)<.15;},entrance,{timeout:75000});
  const before=await readOwners();
  assert.deepEqual(before.image,stage.staged);
  assert.deepEqual(before.fixtures,fixtures);
  assert.equal(before.gpu,0);
  const renderer = await page.waitForFunction(()=>{
    const data=document.querySelector('#scene').dataset;
    const vertices=Number(data.renderedMeshVertices);
    return vertices>0&&{vertices,visibleSections:Number(data.loadedChunks)};
  }).then(handle=>handle.jsonValue());
  report.stage='walk the original shop workroom and service counter course';
  await write();
  const cells=route.map(point=>point.map(Math.floor));
  for(const [index,leg] of [cells,cells.toReversed()].entries()){
    const {completed,blocked}=await walkStockStopBatch(page,overlandStops(leg,[]),-.18);
    report.groundStops.push(...completed);
    await write();
    assert.equal(blocked,undefined,JSON.stringify(blocked));
    if(capture&&index===0){
      const [x,y,z]=fixtures[0].at;
      await page.evaluate(([x,y,z])=>{
        const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
        const dx=x+.5-pose.x,dz=z+.5-pose.z;
        game.setOrientation(Math.atan2(dx,dz),Math.atan2(y+.65-pose.feet-1.55,Math.hypot(dx,dz)));
      },[x,y,z]);
      await captureView('counter',true);
    }
  }
  if(capture){
    const doorway=entry.accepted.mountedEntrances.find(row=>row.road);
    assert.ok(doorway);
    const outside={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[doorway.facing];
    assert.ok(outside);
    const view=await page.evaluate(({at:[x,y,z],outside:[dx,dz]})=>{
      const game=window.__mythwroughtTest;
      for(const distance of [3,4,2])for(const elevation of [0,-1,1,-2,2]){
        const cx=x+dx*distance,cy=y+elevation,cz=z+dz*distance;
        if(game.block(cx,cy-1,cz)===0||game.block(cx,cy,cz)!==0||game.block(cx,cy+1,cz)!==0)continue;
        try{
          const pose=game.teleportCave(cx,cy,cz);
          game.setOrientation(Math.atan2(x+.5-pose.x,z+.5-pose.z),0);
          return [cx,cy,cz];
        }catch{ /* An occupied doorway can reject the observer's full body. */ }
      }
      return null;
    },{at:doorway.at,outside});
    assert.ok(view,'No grounded camera cell near the original doorway');
    await captureView('entrance',false);
  }
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(response?.fromServiceWorker(),true);
  await ready();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await waitForFixtureMount();
  assert.deepEqual(await readOwners(),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),legacy[0]),legacy[1]);
  assert.deepEqual(report.errors,[]);
  report.stage='verified original shop rendering, grounded circulation and offline recovery';
  report.ownerRecovery={fixtures:before.fixtures,gpuErrors:before.gpu,renderer,saveBytesEqual:true,legacyEqual:true};
}catch(error){report.failure=String(error);throw error;}
finally{await write();await browser.close();}
