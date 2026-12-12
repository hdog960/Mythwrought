import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {review} from '../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import {review as snow} from '../assets/civilization/seed27193-v55-snow/review.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const evidence=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v563-temperate-library-route.json',import.meta.url),'utf8').then(JSON.parse);
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope:review.scope,chromium:browser.version(),errors:[]};
const history={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const origin=process.env.MW_TEMPERATE_ORIGIN??'http://127.0.0.1:4232/';
const menu=()=>page.locator('#menu').tap();
const wait=(fn,args,timeout=180000)=>page.waitForFunction(fn,args,{timeout,polling:125});
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());

async function ready(){
  const result=await wait(({seed,generator})=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
      window.__mythwroughtTest?.m5ObservedPose()?.seed===seed;
  },review.scope,480000).then(handle=>handle.jsonValue());
  assert.equal(result,true);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}

const readTown=()=>page.evaluate(async ({scope,snowScope})=>{
  const [{readReviewedSettlementReceipts},{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'),
    import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const get=target=>readReviewedSettlementReceipts({...target,indexedDB,verifyCurrent:()=>true});
  return {town:await get(scope),snow:await get(snowScope),
    save:readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:false})};
},{scope:review.scope,snowScope:snow.scope});

async function walkLibraryTo(point){
  const initial=await pose();
  const [x,y,z]=point;
  const dx=x-initial.x,dz=z-initial.z,distance=Math.hypot(dx,dz);
  if(distance<.15)return;
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+1.55,z),point);
  await page.keyboard.down('w');
  try{
    const reached=await page.evaluate(({x,z,ux,uz})=>new Promise(resolve=>{
      const end=performance.now()+20000;
      function sample(){
        const p=window.__mythwroughtTest.m5ObservedPose();
        const arrived=(x-p.x)*ux+(z-p.z)*uz<=.12;
        if(arrived||performance.now()>=end){
          document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));
          resolve(arrived);
        }else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }),{x,z,ux:dx/distance,uz:dz/distance});
    const arrived=await pose();
    assert.ok(reached&&arrived.onGround&&!arrived.creative&&Math.abs(arrived.feet-y)<.04&&
      Math.hypot(arrived.x-x,arrived.z-z)<.4,JSON.stringify({point,arrived}));
  }finally{await page.keyboard.up('w');}
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },history);
  report.stage='install the exact Alpha worker';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube');
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&
    Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-temperate-town',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the reviewed Temperate Town offline';
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await ready();
  const commissioned=await readTown();
  assert.deepEqual(commissioned.town.scope,review.scope);
  assert.equal(commissioned.snow,null);
  assert.deepEqual([commissioned.town.placement.revision,commissioned.town.paving.revision],[1,2]);
  assert.deepEqual(JSON.parse(commissioned.town.placement.outcome).placements,review.selection);
  console.log('Stock offline startup commissioned the exact fourteen Building versions');

  report.stage='walk the original library rooms in Survival';
  const [x,y,z]=evidence.course[0];
  await menu();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,y,z]);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.3;
  },[x,y,z]);
  for(const point of evidence.course.slice(1))await walkLibraryTo(point);
  report.libraryPose=await pose();
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  const sealed=await readTown();
  assert.deepEqual(sealed.town,commissioned.town);

  report.stage='reopen the same town and library save offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.deepEqual(await readTown(),sealed);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),history.key),history.save);
  assert.deepEqual(report.errors,[]);
  report.placements=review.selection.length;
  report.exactColdOrdinarySave=true;
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.pass=true;
  console.log('Walked the native library rooms and recovered the exact Temperate Town save offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({notice:document.querySelector('#notice')?.textContent,
    status:document.querySelector('#status')?.textContent,pose:window.__mythwroughtTest?.m5ObservedPose()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TEMPERATE_REPORT??'civ-reviewed-v55-temperate-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
