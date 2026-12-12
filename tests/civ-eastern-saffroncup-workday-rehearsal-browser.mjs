import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { originalCinnabarMarketCourse } from '../src/civilization/cinnabar-citizen.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { combinedVillagePlacementScope } from '../src/civilization/service-placement.mjs';

const east=process.argv.includes('--east');
const verifyCommerce=process.argv.includes('--commerce');
assert.equal(east,true);
const {tavernWorkday}=await import('../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs');
const {review}=east?await import('../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs'):
  await import('../assets/civilization/negative1247-v55-western-desert-town/review.mjs');
const market=review.selection.find(row=>row.canonicalId==='r2:market-square:desert:medium:04');
const route=originalCinnabarMarketCourse(market), court=route.at(-1).map(Math.floor);
const qualification=east?'reviewed-eastern-desert-town':'reviewed-v55';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport:{width:720,height:360}, isMobile:true, hasTouch:true });
const page = await context.newPage(), report={ scope:review.scope, chromium:browser.version(), errors:[] };
if(verifyCommerce)page.setDefaultTimeout(90000);
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const location=review.scope.site.split(':').slice(2).join('-');
const arrivalId='settlement-'+location, marketId='cinnabar-market-'+location;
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
const settled=(scope=review.scope)=>page.evaluate(async scope=>{
  const {readReviewedSettlementReceipts}=await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
},scope);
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
const tradeScope=combinedVillagePlacementScope(review.scope);
const readTrade=()=>page.evaluate(({database,table,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result,transaction=db.transaction(table);
    const result=transaction.objectStore(table).get(key);
    transaction.oncomplete=()=>{db.close();resolve(result.result);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,
  key:JSON.stringify([tradeScope.worldId,tradeScope.profileId,tradeScope.generation])});
const tradeButton=page.getByRole('button',{name:'Trade',exact:true});
const tradePanel=page.getByRole('dialog',{name:'Trade at Saffroncup'});
async function trade(name,price){
  await tradeButton.tap();
  await tradePanel.locator('article').filter({hasText:name}).getByRole('button',{name:'Review offer',exact:true}).tap();
  await tradePanel.getByText(price+' coins — confirm to trade.',{exact:true}).waitFor();
  await tradePanel.getByRole('button',{name:'Confirm trade',exact:true}).tap();
  await tradePanel.getByText('Trade confirmed.',{exact:true}).waitFor();
  await tradePanel.getByRole('button',{name:'Close',exact:true}).tap();
  return JSON.parse(await readTrade());
}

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
  report.stage='create the original Desert settlement world and install the exact worker';
  const launch=origin+'?alpha-preview&civ-qualification='+qualification;
  await page.goto(launch,{waitUntil:'domcontentloaded',timeout:240000});
  await wait(()=>Boolean(window.__mythwroughtTest),null,300000);
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await active();
  await wait(()=>Boolean(navigator.serviceWorker.controller),null,480000);
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  report.stage='open the exact commissioned Desert town through its offline worker';
  assert.ok((await page.goto(launch,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  const town=await settled();
  assert.deepEqual(town.scope,review.scope);
  assert.deepEqual([town.placement.revision,town.paving.revision],[1,2]);
  assert.deepEqual(JSON.parse(town.placement.outcome).placements,review.selection);
  const otherScope={...review.scope,site:east?'civ:surface-v1:-1247:-4:4':'civ:surface-v1:-1247:2:3'};
  assert.equal(await settled(otherScope),null);
  console.log('The stock owner commissioned '+review.selection.length+' original Desert buildings offline');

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
  report.stage='follow the original Saffroncup resident from home to the staffed ledger';
  async function standAt(point){
    await menu();
    await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
      {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
    await page.locator('#closeHelp').tap({timeout:90000});
    await wait(([x,feet,z])=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x,p.z-z)<.2;
    },point);
  }
  const registered=()=>page.evaluate(()=>window.__mythwroughtTest.stockEasternDesertTownResidents().map(row=>row.id).sort());
  await wait(()=>window.__mythwroughtTest.stockEasternDesertTownResidents().length===11,null,300000);
  const identities=await registered();
  assert.equal(new Set(identities).size,11);
  report.registeredResidents=identities.length;
  const home=tavernWorkday.route[0], observer=tavernWorkday.standing.map((n,i)=>i===1?n:n+.5);
  const neighbor=[observer[0]+1,observer[1],observer[2]];
  await standAt(home);
  report.homeDeparture=await wait(home=>{
    const row=window.__mythwroughtTest.stockEasternTownPublican()?.citizen;
    return row?.actor?.grounded&&row.intent==='walk-to-tavern-ledger'&&
      Math.hypot(...row.actor.position.map((value,i)=>value-home[i]))>.2?row:null;
  },home,240000).then(handle=>handle.jsonValue());
  const staff=(access,restored=false)=>wait(({access,restored})=>{
    const day=window.__mythwroughtTest.stockEasternTownPublican();
    return day?.citizen?.intent==='staff-tavern-ledger'&&day.citizen.actor?.grounded&&
      (!restored||day.citizen.restored)&&Boolean(day.access)===access?day:null;
  // A full workday follows simulation time, including when the installed browser renders slowly.
  },{access,restored},900000).then(handle=>handle.jsonValue());
  await standAt(neighbor);
  report.neighbor=await staff(false);
  assert.equal(report.neighbor.access,null);
  if(verifyCommerce)await tradeButton.waitFor({state:'hidden'});
  await standAt(observer);
  report.ledger=await staff(true);
  assert.deepEqual(report.ledger.access.point,tavernWorkday.standing);
  assert.equal(report.ledger.citizen.id,tavernWorkday.residentId);
  if(verifyCommerce){
    report.stage='buy twice and sell once through the authenticated staffed Saffroncup';
    const before=JSON.parse(await readTrade());
    const one=await trade('Buy Dry Twig',120);
    assert.deepEqual(one.receipts.slice(0,before.revision),before.receipts);
    const two=await trade('Buy Dry Twig',120);
    assert.deepEqual(two.receipts.slice(0,one.revision),one.receipts);
    const sold=await trade('Sell Dry Twig',80);
    assert.deepEqual(sold.receipts.slice(0,two.revision),two.receipts);
    const receipts=sold.receipts.filter(row=>row.request.source==='civ:commerce:action');
    assert.deepEqual(receipts.map(row=>{const outcome=JSON.parse(row.outcome);return [outcome.side,outcome.totalUnits];}),
      [['buy',120],['buy',120],['sell',80]]);
    const state=JSON.parse(sold.state);
    assert.deepEqual(state.merchantAccount,{wallet:840,funds:1160,stock:7,revision:3});
    assert.equal(state.inventory.stock['artifice:material:dry-twig'],1);
    report.commerce={receipts,account:state.merchantAccount,inventory:state.inventory,raw:await readTrade()};
  }
  const key=V8_STORAGE_PREFIX+'mythwrought-civ-'+tavernWorkday.residentId+':saffroncup-ledger-workday-v1:'+review.scope.seed;
  const readLedger=()=>page.evaluate(key=>localStorage.getItem(key),key);
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap({timeout:90000});
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
  const cursor=await readLedger();
  assert.ok(cursor);
  assert.equal(JSON.parse(JSON.parse(cursor).payload).placement,review.placementSha256);

  report.stage='reopen the original town, quest and workday offline';
  assert.ok((await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await readQuest(),run);
  assert.deepEqual(await settled(),town);
  assert.equal(await settled(otherScope),null);
  assert.equal(await readLedger(),cursor);
  if(verifyCommerce){
    assert.equal(await readTrade(),report.commerce.raw);
    report.commerce.exactColdRecovery=true;
  }
  await standAt(observer);
  report.restoredPublican=await staff(true,true);
  assert.equal(report.restoredPublican.citizen.id,tavernWorkday.residentId);
  assert.deepEqual(await registered(),identities);
  report.workday=JSON.parse(JSON.parse(cursor).payload).movement;
  report.exactColdWorkday=true;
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
  console.log('Walked the original Desert Cinnabar route and recovered the completed Adventure quest offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    notice:document.querySelector('#notice')?.textContent,
    profile:window.__mythwroughtTest?.fourBiomeProfile?.(),url:location.href,
    controller:navigator.serviceWorker.controller?.scriptURL,
    pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.stockCinnabarWorker?.(),
    residential:window.__mythwroughtTest?.stockEasternDesertTownResidents?.().length,publican:window.__mythwroughtTest?.stockEasternTownPublican?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TOWN_REPORT??'civ-reviewed-v55-western-desert-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
