import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {review} from '../assets/civilization/seed32231-v55-desert-city/review.mjs';
import {desertSchoolReference} from '../src/civilization/reviewed-desert-school.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const {stockEntrance,fixtures,scope,id}=await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v567-desert-schoolhouse-native.json',import.meta.url),'utf8').then(JSON.parse);
assert.deepEqual(scope,review.scope);
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope,chromium:browser.version(),errors:[]};
const root=process.env.MW_SCHOOL_ORIGIN??'http://127.0.0.1:4235/';
const preview=root+'?alpha-preview&civ-qualification=reviewed-v55';
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const menu=()=>page.locator('#menu').tap();
const wait=(fn,args,timeout=180000)=>page.waitForFunction(fn,args,{timeout,polling:125});

async function ready(){
  const result=await wait(({seed,generator})=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
      window.__mythwroughtTest?.m5ObservedPose()?.seed===seed;
  },scope,480000).then(handle=>handle.jsonValue());
  assert.equal(result,true);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}

const receipts=()=>page.evaluate(async ({scope,reference})=>{
  const [{readReviewedSettlementReceipts},{readCombinedVillagePlacementReceipt}]=await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'),
    import('/src/civilization/service-placement.mjs'),
  ]);
  const town=await readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
  const school=await readCombinedVillagePlacementReceipt({indexedDB,reference,isCurrent:()=>true});
  return {town,school};
},{scope,reference:desertSchoolReference});

async function walkEntrance(){
  const [x,feet,z]=stockEntrance.from;
  const [doorX,doorFeet,doorZ]=stockEntrance.anchor.at;
  await menu();
  await page.evaluate(({x,feet,z,doorX,doorFeet,doorZ})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(Math.floor(x),feet,Math.floor(z),{offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)});
    game.aimAtStagedPoint(x,doorFeet+1.55,doorZ+1.5);
  },{x,feet,z,doorX,doorFeet,doorZ});
  await page.locator('#closeHelp').tap();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await page.keyboard.down('w');
  try{
    const crossed=await page.evaluate(({z,y})=>new Promise(resolve=>{
      const limit=performance.now()+25000;
      function sample(){
        const pose=window.__mythwroughtTest.m5ObservedPose();
        const reached=pose.onGround&&pose.z>=z&&Math.abs(pose.feet-y)<.07;
        if(reached||performance.now()>=limit){
          document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));
          resolve(reached);
        }else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }),{z:doorZ+.65,y:doorFeet});
    assert.ok(crossed);
  }finally{await page.keyboard.up('w');}
  return page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  report.stage='install the exact Alpha worker';
  await page.goto(root+'?alpha-preview&frontier-qualification=cloudwell-tube');
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&
    Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(preview,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the original twenty-building Desert City';
  await menu();
  await page.locator('#seedInput').fill(String(scope.seed));
  await page.locator('#switchWorld').tap();
  await ready();
  const before=await receipts();
  assert.equal(before.school,null);
  assert.deepEqual(JSON.parse(before.town.placement.outcome).placements,review.selection);

  report.stage='apply the reviewed Saffrongate school extension';
  assert.ok((await page.goto(preview+'&civ-extension=desert-schoolhouse',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  const after=await receipts();
  assert.deepEqual(after.town,before.town);
  assert.equal(after.school.receipt.revision,3);
  assert.equal(after.school.receipt.request.evidence,desertSchoolReference);
  console.log('Applied the original Saffrongate School as the third scoped City receipt');

  report.stage='walk through the original school entrance in Survival';
  report.entrancePose=await walkEntrance();
  assert.ok(report.entrancePose.onGround&&!report.entrancePose.creative);
  assert.ok(await page.evaluate(fixtures=>fixtures.every(({at,id})=>window.__mythwroughtTest.block(...at)===id),fixtures));
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();

  report.stage='cold reopen the same school and prior City receipts offline';
  assert.ok((await page.goto(preview,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.deepEqual(await receipts(),after);
  report.restoredFixtures=await page.evaluate(fixtures=>fixtures.filter(
    ({at,id})=>window.__mythwroughtTest.block(...at)===id).length,fixtures);
  assert.equal(report.restoredFixtures,40);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.school=id;
  report.revision=after.school.receipt.revision;
  report.receipt=after.school.receipt;
  report.priorCityReceiptsExact=true;
  report.pass=true;
  console.log('Walked the original school and recovered all 40 fixtures and its receipt offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({notice:document.querySelector('#notice')?.textContent,
    status:document.querySelector('#status')?.textContent,pose:window.__mythwroughtTest?.m5ObservedPose()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_SCHOOL_REPORT??'civ-reviewed-v55-desert-schoolhouse-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
