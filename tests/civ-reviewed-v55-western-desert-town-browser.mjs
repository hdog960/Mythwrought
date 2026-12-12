import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { review } from '../assets/civilization/negative1247-v55-western-desert-town/review.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { route, court } = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v560-western-cinnabar-route.json', import.meta.url)));
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport:{width:720,height:360}, isMobile:true, hasTouch:true });
const page = await context.newPage(), report={ scope:review.scope, chromium:browser.version(), errors:[] };
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const arrivalId='settlement--1247--4-4', marketId='cinnabar-market--1247--4-4';
const quest='Explore Cinnabar Town', questId='discovery:quest:cinnabar-town';
const menu=()=>page.locator('#menu').tap();
const tap=name=>page.getByRole('button',{name,exact:true}).tap();
const wait=(fn,arg,timeout=180000)=>page.waitForFunction(fn,arg,{timeout,polling:125});
const active=async ()=>{
  const ready=await wait(({seed,generator})=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
      window.__mythwroughtTest.m5ObservedPose().seed===seed;
  },review.scope,480000).then(handle=>handle.jsonValue());
  assert.equal(ready,true);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
};
const settled=()=>page.evaluate(async scope=>{
  const {readReviewedSettlementReceipts}=await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
},review.scope);
const readQuest=()=>page.evaluate(({database,table,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result,transaction=db.transaction(table);
    const result=transaction.objectStore(table).get(key);
    transaction.oncomplete=()=>{db.close();resolve(result.result);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+review.scope.seed,review.scope.generator,'civ-adventure:'+arrivalId])});

async function visit([x,feet,z]){
  await menu();
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,feet,z]);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.25;
  },[x,feet,z]);
}

async function walkMarket(){
  const turns=route.filter((point,index)=>index===0||index===route.length-1||
    point.some((value,axis)=>value-route[index-1][axis]!==route[index+1][axis]-value));
  for(const [index,point] of turns.slice(1).entries()){
    const prior=turns[index], last=index===turns.length-2;
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+1.55,z),point);
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(({point:[x,y,z],prior,last})=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        if(last)return document.querySelector('#status').textContent==='Cinnabar market recorded in the Adventure Journal';
        const dx=x-prior[0],dz=z-prior[2];
        const progress=(p.x-x)*dx+(p.z-z)*dz;
        return p.onGround&&Math.abs(p.feet-y)<.04&&progress>=-.24*Math.hypot(dx,dz);
      },{point,prior,last},{timeout:30000,polling:'raf'});
    }finally{await page.keyboard.up('w');}
  }
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  const origin=process.env.MW_TOWN_ORIGIN??'http://127.0.0.1:4230/';
  report.stage='install the exact worker';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube');
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-v55',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the exact native Western town offline';
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await active();
  const town=await settled();
  assert.deepEqual(town.scope,review.scope);
  assert.deepEqual([town.placement.revision,town.paving.revision],[1,2]);
  assert.deepEqual(JSON.parse(town.placement.outcome).placements,review.selection);
  console.log('The stock owner commissioned all thirteen Western Desert buildings offline');

  report.stage='accept the original Cinnabar quest and walk to the market';
  await visit(route[1]);
  assert.equal(await page.getByRole('button',{name:quest,exact:true}).isVisible(),false);
  await visit(route[0]);
  await tap(quest);
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  const started=JSON.parse(await readQuest());
  assert.equal(started.revision,1);
  assert.equal(started.receipts[0].claim,questId);
  await walkMarket();
  const pose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const visited=JSON.parse(await readQuest());
  assert.equal(visited.revision,2);
  assert.deepEqual(JSON.parse(visited.receipts[1].outcome).point,court);
  await tap('Adventure Journal');
  await tap('Complete '+quest);
  const marketQuest=page.getByRole('article').filter({has:page.getByRole('heading',{name:quest,exact:true})});
  await marketQuest.getByText('completed',{exact:true}).waitFor();
  const run=await readQuest();
  assert.deepEqual(JSON.parse(run).receipts.map(row=>row.claim),[questId,marketId,questId+':complete']);
  await page.getByRole('region',{name:'Adventure journal'}).getByRole('button',{name:'Close',exact:true}).tap();
  report.stage='reopen the original town and completed quest offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await readQuest(),run);
  assert.deepEqual(await settled(),town);
  await page.locator('#miniMapButton').tap();
  for(const [id,label] of [[arrivalId,'Cinnabar Town'],[marketId,'Cinnabar Split Yard Exchange']]){
    assert.equal(await page.locator('#navLandmarkList option[value="'+id+'"]').textContent({timeout:15000}),label);
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.placements=review.selection.length;
  report.questReceipts=JSON.parse(run).receipts;
  report.marketPose=pose;
  report.groundedMarketWitness=JSON.parse(visited.receipts[1].outcome);
  report.browserAppliedNativeCohort=true;
  report.exactColdOrdinarySave=true;
  report.pass=true;
  console.log('Walked the original Western Desert Cinnabar route and recovered the completed Adventure quest offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    notice:document.querySelector('#notice')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.stockCinnabarWorker?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TOWN_REPORT??'civ-reviewed-v55-western-desert-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
