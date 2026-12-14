import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { originalCinnabarMarketCourse } from '../src/civilization/cinnabar-citizen.mjs';
import { cinnabarProduceWorkday } from '../src/civilization/original-cinnabar-produce.mjs';
import { combinedVillagePlacementScope } from '../src/civilization/service-placement.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { readRedwashWorkday } from '../src/civilization/redwash-citizen.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { overlandStops, walkStockStop, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const east=process.argv.includes('--east');
const supplyOnly=process.argv.includes('--supply-only');
const verifySupply=supplyOnly||process.argv.includes('--supply');
const twoMerchants=process.argv.includes('--two-merchants');
const produce=process.argv.includes('--produce');
const temple=process.argv.includes('--temple');
const skipQuest=supplyOnly||twoMerchants||produce;
assert.equal(east,true);
assert.ok([twoMerchants,verifySupply,produce,temple].filter(Boolean).length<=1);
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
    if(window.__mythwroughtTest?.fourBiomeProfile()?.generator!==generator||
      window.__mythwroughtTest.m5ObservedPose().seed!==seed)return false;
    const writer=document.querySelector('#scene').dataset.mobWriter;
    return writer==='active'?true:writer==='unavailable'?'Creature writer unavailable':false;
  },review.scope,480000).then(handle=>handle.jsonValue());
  assert.equal(ready,true,JSON.stringify(report.consoleErrors));
};
const settled=(scope=review.scope)=>page.evaluate(async scope=>{
  const {readReviewedSettlementReceipts}=await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
},scope);
const readGameplayBytes=(worldId,profileId,generation)=>page.evaluate(({database,table,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result,transaction=db.transaction(table);
    const result=transaction.objectStore(table).get(key);
    transaction.oncomplete=()=>{db.close();resolve(result.result);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,
  key:JSON.stringify([worldId,profileId,generation])});
const readQuest=()=>readGameplayBytes('world:'+review.scope.seed,review.scope.generator,'civ-adventure:'+arrivalId);
const commerceScope=combinedVillagePlacementScope(review.scope);
const readCommerce=()=>readGameplayBytes(commerceScope.worldId,commerceScope.profileId,commerceScope.generation);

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

async function verifyTemple(origin, town){
  const plot=review.selection.find(row=>row.canonicalId==='r2:temple:desert:medium:04');
  const bytes=gunzipSync(await readFile(new URL('../assets/civilization/negative1247-v55-eastern-desert-town/'+
    plot.sourceVersion+'.json.gz',import.meta.url)));
  const blueprint=JSON.parse(bytes);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'),plot.sourceVersion);
  assert.equal(blueprint.id,plot.canonicalId);
  const at=tradePlacementTransform(blueprint,plot);
  const target=name=>{
    const {x,y,z}=blueprint.routeTargets.find(row=>row.name===name);
    return [x,y,z];
  };
  const start=target('Offset north entrance'), altar=target('Southeast altar chapel');
  const cells=new Set(blueprint.voxels.map(({x,y,z})=>[x,y,z].join(',')));
  const canStand=([x,y,z])=>cells.has([x,y-1,z].join(','))&&!cells.has([x,y,z].join(','))&&!cells.has([x,y+1,z].join(','));
  const queue=[[start]], seen=new Set([start.join(',')]);
  let route;
  for(const path of queue){
    const [x,y,z]=path.at(-1);
    if(x===altar[0]&&z===altar[2]){route=path;break;}
    for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]){
      const next=[x+dx,y,z+dz], key=next.join(',');
      if(!seen.has(key)&&canStand(next)){seen.add(key);queue.push([...path,next]);}
    }
  }
  assert.ok(route?.length>2,'Original authored altar must be connected to its interior entrance');
  const course=overlandStops(route.map(point=>at(point)),[]);
  const read=()=>readGameplayBytes('world:'+review.scope.seed,review.scope.generator,'divinity-v1');
  const inscription=page.getByRole('button',{name:'Read inscription',exact:true});
  const covenant='The Veiled Order';
  const landmark='saffronvault-hall-of-quiet';
  report.stage='walk the original Saffronvault entrance to the altar';
  await visit(at(start).map((value,axis)=>value+(axis===1?0:.5)));
  assert.equal(await inscription.isVisible(),false);
  const walking=await walkStockStopBatch(page,course);
  assert.deepEqual(walking.completed.map(step=>step.point),course,JSON.stringify(walking.blocked));
  await inscription.tap();
  await page.getByRole('button',{name:'Join '+covenant,exact:true}).tap();
  await page.getByRole('button',{name:'Leave '+covenant,exact:true}).waitFor();
  const exact=await read(), saved=JSON.parse(exact), state=JSON.parse(saved.state);
  const discovery=saved.receipts[0], witness=JSON.parse(discovery.request.evidence);
  assert.equal(discovery.claim,'civ:saffronvault-inscription');
  assert.deepEqual([witness.canonicalId,witness.sourceVersion,witness.placementDigest,witness.point],
    [plot.canonicalId,plot.sourceVersion,review.placementSha256,at(altar)]);
  assert.deepEqual(state.saffronvault,{known:true,revision:1});
  assert.equal(state.divinity.core.active,'divinity:covenant:veiled-order');
  await page.locator('#miniMapButton').tap();
  assert.equal(await page.locator('#navLandmarkList option[value="'+landmark+'"]').textContent(),blueprint.title);
  report.stage='recover the original Saffronvault covenant and discovery offline';
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification='+qualification,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.deepEqual(await settled(),town);
  assert.equal(await read(),exact);
  await visit(at(altar).map((value,axis)=>value+(axis===1?0:.5)));
  await inscription.tap();
  await page.getByRole('button',{name:'Leave '+covenant,exact:true}).waitFor();
  assert.equal(await read(),exact);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  report.temple={plot,landmark,footsteps:walking.completed,witness,discovery,revision:saved.revision,
    covenant:state.divinity.core.active,exactColdRecovery:true,duplicateDiscoveryRetainsExactBytes:true};
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  assert.deepEqual(report.errors,[]);
  report.pass=true;
}

async function run(){
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  const origin=process.env.MW_TOWN_ORIGIN??'http://127.0.0.1:4230/';
  report.stage='install the exact worker';
  if(temple)console.log(report.stage);
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded',timeout:120000});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification='+qualification,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the exact native Desert town offline';
  if(temple)console.log(report.stage);
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await active();
  const town=await settled();
  assert.deepEqual(town.scope,review.scope);
  assert.deepEqual([town.placement.revision,town.paving.revision],[1,2]);
  assert.deepEqual(JSON.parse(town.placement.outcome).placements,review.selection);
  const otherScope={...review.scope,site:east?'civ:surface-v1:-1247:-4:4':'civ:surface-v1:-1247:2:3'};
  assert.equal(await settled(otherScope),null);
  console.log('The stock owner commissioned '+review.selection.length+' original Desert buildings offline');

  if(temple)return verifyTemple(origin,town);
  if(!skipQuest){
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
    report.marketPose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    const visited=JSON.parse(await readQuest());
    assert.equal(visited.revision,2);
    report.groundedMarketWitness=JSON.parse(visited.receipts[1].outcome);
    assert.deepEqual(report.groundedMarketWitness.point,court);
    await tap('Adventure Journal');
    await tap('Complete '+quest);
    const marketQuest=page.getByRole('article').filter({has:page.getByRole('heading',{name:quest,exact:true})});
    await marketQuest.getByText('completed',{exact:true}).waitFor();
    await page.getByRole('region',{name:'Adventure journal'}).getByRole('button',{name:'Close',exact:true}).tap();
  }
  const run=await readQuest();
  if(!skipQuest){
    report.questReceipts=JSON.parse(run).receipts;
    assert.deepEqual(report.questReceipts.map(row=>row.claim),[questId,marketId,questId+':complete']);
    console.log('The original Eastern Cinnabar quest recorded three receipts');
  }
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
  const staff=(access,restored=false,timeout=360000)=>wait(({access,restored})=>{
    const day=window.__mythwroughtTest.stockEasternTownPublican();
    return day?.citizen?.intent==='staff-tavern-ledger'&&day.citizen.actor?.grounded&&
      (!restored||day.citizen.restored)&&Boolean(day.access)===access?day:null;
  },{access,restored},timeout).then(handle=>handle.jsonValue());
  if(skipQuest){
    await standAt(observer);
    await staff(true);
  }else{
    await standAt(home);
    report.homeDeparture=await wait(home=>{
      const row=window.__mythwroughtTest.stockEasternTownPublican()?.citizen;
      return row?.actor?.grounded&&row.intent==='walk-to-tavern-ledger'&&
        Math.hypot(...row.actor.position.map((value,i)=>value-home[i]))>.2?row:null;
    },home,240000).then(handle=>handle.jsonValue());
    console.log('The original publican left the verified Eastern bedside');
  }
  await standAt(neighbor);
  report.neighbor=await staff(false);
  assert.equal(report.neighbor.access,null);
  const tradeButton=page.getByRole('button',{name:'Trade',exact:true});
  await tradeButton.waitFor({state:'hidden'});
  const beforeTrade=JSON.parse(await readCommerce());
  assert.deepEqual(beforeTrade.receipts,[town.placement,town.paving]);
  await standAt(observer);
  report.ledger=await staff(true);
  assert.deepEqual(report.ledger.access.point,tavernWorkday.standing);
  assert.equal(report.ledger.citizen.id,tavernWorkday.residentId);
  console.log('The original publican staffed the grounded ledger');

  report.stage='trade with the staffed Eastern Saffroncup through the stock Adventure panel';
  const panelFor=venue=>page.getByRole('dialog',{name:'Trade at '+venue,exact:true});
  const panel=panelFor('Saffroncup');
  const twig='artifice:material:dry-twig';
  async function trade(name,price,venue='Saffroncup'){
    const panel=panelFor(venue);
    await tradeButton.tap({timeout:90000});
    await panel.waitFor({state:'visible',timeout:90000});
    await panel.locator('article').filter({hasText:name}).getByRole('button',{name:'Review offer',exact:true}).tap({timeout:90000});
    await panel.getByText(price+' coins — confirm to trade.',{exact:true}).waitFor({timeout:90000});
    await panel.getByRole('button',{name:'Confirm trade',exact:true}).tap({timeout:90000});
    await panel.getByText('Trade confirmed.',{exact:true}).waitFor({timeout:90000});
    await panel.getByRole('button',{name:'Close',exact:true}).tap({timeout:90000});
    return JSON.parse(await readCommerce());
  }
  const first=await trade('Buy Dry Twig',120);
  const firstState=JSON.parse(first.state);
  assert.equal(firstState.inventory.stock[twig],1);
  assert.deepEqual(firstState.merchantAccount,{wallet:880,funds:1120,stock:7,revision:1});
  assert.equal(firstState.merchantOffer.terms.currencyRef,'adventure:coin');
  assert.equal(firstState.merchantOffer.terms.placementVersion,tavernWorkday.tavern.sourceVersion);
  assert.equal(firstState.merchantOffer.terms.merchantId,tavernWorkday.tavern.canonicalId);
  assert.deepEqual(first.receipts.slice(0,2),beforeTrade.receipts);
  let redwash;
  if(twoMerchants){
    report.stage='walk from the original adjacent tile into the staffed Redwash counter';
    redwash=readRedwashWorkday(town.placement,{worldId:'world:'+review.scope.seed,profileId:review.scope.generator});
    assert.ok(redwash);
    const [x,feet,z]=redwash.placement.point;
    const next=[x+.5,feet,z+.5];
    await standAt([x+1.5,feet,z+.5]);
    assert.equal(await page.evaluate(()=>window.__mythwroughtTest.stockRedwashCounter()),null);
    await tradeButton.waitFor({state:'hidden'});
    await page.evaluate(()=>window.__mythwroughtTest.setOrientation(-Math.PI/2,0));
    await page.keyboard.down('w');
    try {
      await wait(([x,feet,z])=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        return p.onGround&&Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x,p.z-z)<.25;
      },next,15000);
    } finally { await page.keyboard.up('w'); }
    const redwashObserver=await wait(point=>{
      const game=window.__mythwroughtTest,counter=game.stockRedwashCounter(),merchant=game.stockRedwashMerchant();
      return counter?.point?.every((value,index)=>value===point[index])&&merchant?.actor?.grounded?
        {counter,merchant,pose:game.m5ObservedPose()}:null;
    },redwash.placement.point,120000).then(handle=>handle.jsonValue());
    assert.equal(redwashObserver.merchant.id,redwash.id);
    assert.equal(redwashObserver.merchant.intent,'staff-counter');
    report.redwash={observed:redwashObserver,neighborRefused:true,stockInputApproach:true};
    report.stage='buy from the original staffed Redwash merchant through the same panel';
  }
  const second=await trade('Buy Dry Twig',120,twoMerchants?'Redwash':'Saffroncup');
  assert.equal(JSON.parse(second.state).inventory.stock[twig],2);
  if(twoMerchants){
    const state=JSON.parse(second.state);
    const [shop]=state.additionalMerchants;
    assert.deepEqual(state.merchantAccount,{...firstState.merchantAccount,wallet:760});
    assert.equal(shop.binding.terms.merchantId,redwash.placement.service);
    assert.equal(shop.binding.terms.placementVersion,redwash.placement.sourceVersion);
    assert.deepEqual(shop.account,{funds:1120,stock:7,revision:1});
    assert.deepEqual(second.receipts.slice(0,first.revision),first.receipts);
    report.stage='return to the original Saffroncup counter for the cross-venue sale';
    await standAt(observer);
    await staff(true);
  }
  const finalTrade=await trade('Sell Dry Twig',80);
  const finalState=JSON.parse(finalTrade.state);
  assert.equal(finalState.inventory.stock[twig],1);
  const primary=twoMerchants?{wallet:840,funds:1040,stock:8,revision:2}:{wallet:840,funds:1160,stock:7,revision:3};
  assert.deepEqual(finalState.merchantAccount,primary);
  if(twoMerchants)assert.deepEqual(finalState.additionalMerchants,JSON.parse(second.state).additionalMerchants);
  assert.deepEqual(finalTrade.receipts.slice(0,second.revision),second.receipts);
  const tradeReceipts=finalTrade.receipts.filter(({request})=>request.source==='civ:commerce:action');
  assert.equal(tradeReceipts.length,3);
  if(twoMerchants)assert.deepEqual(tradeReceipts.map(({outcome})=>JSON.parse(outcome).merchantId),
    [tavernWorkday.tavern.canonicalId,redwash.placement.service,tavernWorkday.tavern.canonicalId]);
  const exactTrade=await readCommerce();
  console.log(twoMerchants?'Stock Saffroncup and Redwash settled all three original trades':
    'Stock Eastern Saffroncup completed two purchases and one sale');
  const key=V8_STORAGE_PREFIX+'mythwrought-civ-'+tavernWorkday.residentId+':saffroncup-ledger-workday-v1:'+review.scope.seed;
  const readLedger=()=>page.evaluate(key=>localStorage.getItem(key),key);
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  if(twoMerchants){
    const purse=page.locator('#advancedMenu #civInventoryPurse');
    await purse.filter({hasText:/^Purse: 840 coins$/}).waitFor({state:'visible'});
    assert.equal(await purse.count(),1);
    assert.equal(await purse.textContent(),'Purse: 840 coins');
    report.redwash.sharedPursePanel=true;
  }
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
  assert.equal(await readCommerce(),exactTrade);
  if(twoMerchants){
    const purse=page.locator('#advancedMenu #civInventoryPurse');
    await wait(()=>document.querySelectorAll('#advancedMenu #civInventoryPurse').length===1 &&
      document.querySelector('#advancedMenu #civInventoryPurse').textContent==='Purse: 840 coins');
    assert.equal(await purse.count(),1);
    report.redwash.exactColdSharedPursePanel=true;
  }
  await standAt(observer);
  report.restoredPublican=await staff(true,true);
  assert.equal(report.restoredPublican.citizen.id,tavernWorkday.residentId);
  assert.deepEqual(await registered(),identities);
  report.workday=JSON.parse(JSON.parse(cursor).payload).movement;
  report.exactColdWorkday=true;
  report.commerce={terms:finalState.merchantOffer.terms,account:finalState.merchantAccount,
    inventory:finalState.inventory.stock,tradeReceipts,exactColdCommerce:true};
  if(twoMerchants)report.commerce.additionalMerchants=finalState.additionalMerchants;
  console.log('The original workday and three trades recovered byte for byte offline');
  if(verifySupply){
    report.stage='wait for an original return home and reopen the staffed tavern';
    const priorCycle=report.restoredPublican.citizen.completedCycles;
    await standAt(neighbor);
    await wait(()=>window.__mythwroughtTest.stockEasternTownPublican()?.citizen.intent==='return-to-bedside',null,480000);
    await standAt(home);
    const completed=await wait(priorCycle=>{
      const day=window.__mythwroughtTest.stockEasternTownPublican();
      return day?.citizen.completedCycles>priorCycle?day.citizen.completedCycles:null;
    },priorCycle,1200000).then(handle=>handle.jsonValue());
    report.observedSupplyCycle=completed;
    console.log('The publican returned to the original residence and completed cycle '+completed);
    await standAt(observer);
    await staff(true,false,1200000);
    async function reopenCounter(){
      await tradeButton.tap({timeout:90000});
      await panel.waitFor({state:'visible',timeout:90000});
      const saved=await readCommerce();
      await panel.getByRole('button',{name:'Close',exact:true}).tap({timeout:90000});
      return saved;
    }
    const suppliedBytes=await reopenCounter();
    const supplied=JSON.parse(suppliedBytes);
    const after=JSON.parse(supplied.state),receipt=supplied.receipts.at(-1);
    assert.equal(supplied.revision,finalTrade.revision+1);
    assert.deepEqual(supplied.receipts.slice(0,finalTrade.revision),finalTrade.receipts);
    assert.equal(receipt.request.source,'civ:commerce:restock');
    assert.equal(Number(receipt.request.evidence),completed);
    assert.equal(receipt.claim,'supply:'+completed+':restock');
    assert.deepEqual(JSON.parse(receipt.outcome),{kind:'adventure-merchant-restock',
      merchantId:tavernWorkday.tavern.canonicalId,itemId:twig,cycle:completed,quantity:1});
    assert.equal(after.merchantAccount.stock,Math.min(finalState.merchantOffer.terms.stock,finalState.merchantAccount.stock+2));
    assert.equal(after.merchantAccount.lastSupplyCycle,completed);
    assert.deepEqual([after.merchantAccount.wallet,after.merchantAccount.funds],
      [finalState.merchantAccount.wallet,finalState.merchantAccount.funds]);
    assert.deepEqual(after.inventory,finalState.inventory);
    assert.equal(await reopenCounter(),suppliedBytes);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await active();
    assert.equal(await readCommerce(),suppliedBytes);
    assert.deepEqual(await settled(),town);
    assert.equal(await readQuest(),run);
    await wait(()=>window.__mythwroughtTest.stockEasternDesertTownResidents().length===11,null,300000);
    assert.deepEqual(await registered(),identities);
    report.commerce.supply={completed,receipt,account:after.merchantAccount,exactColdSupply:true};
  }
  if(produce){
    report.stage='verify the original Cinnabar supply and staffed produce counter';
    const at=tradePlacementTransform(cinnabarProduceWorkday,market);
    const standing=at(cinnabarProduceWorkday.publicCell).map((value,axis)=>value+(axis===1?0:.5));
    await standAt([standing[0]+1,standing[1],standing[2]]);
    await tradeButton.waitFor({state:'hidden'});
    const reached=await walkStockStop(page,standing);
    const vendor=await wait(()=>{
      const row=window.__mythwroughtTest.stockCinnabarProduceVendor();
      return row?.actor?.grounded&&row.intent==='staff-produce-counter'&&row.completedCycles>0&&row;
    },null,420000).then(handle=>handle.jsonValue());
    const supplyState=await trade('Buy Threshed Grain',120,'Cinnabar Produce Counter');
    const account=JSON.parse(supplyState.state);
    const [stall]=account.additionalMerchants;
    const item='artifice:material:threshed-grain';
    assert.equal(account.inventory.stock[item],1);
    assert.equal(account.inventory.stock[twig],1);
    assert.deepEqual(account.merchantAccount,{...primary,wallet:720});
    assert.deepEqual(stall.binding.terms.originalStall,{buildingId:market.canonicalId,name:'produce'});
    assert.equal(stall.binding.terms.placementVersion,market.sourceVersion);
    const delivery=supplyState.receipts.filter(row=>row.request.source==='civ:commerce:restock');
    assert.equal(delivery.length,1);
    const supplied=JSON.parse(delivery[0].outcome);
    assert.equal(supplied.merchantId,stall.binding.terms.merchantId);
    assert.equal(supplied.itemId,item);
    assert.ok(supplied.cycle>0&&supplied.cycle<=vendor.completedCycles&&supplied.quantity===supplied.cycle);
    assert.deepEqual(stall.account,{funds:1120,stock:supplied.quantity-1,revision:2,lastSupplyCycle:supplied.cycle});
    const exact=await readCommerce();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await active();
    assert.deepEqual(await settled(),town);
    assert.equal(await readCommerce(),exact);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    report.produce={vendor,reached,neighborRefused:true,delivery:delivery[0],stall,inventory:account.inventory.stock,
      wallet:account.merchantAccount.wallet,exactColdCommerce:true};
  }
  if(!skipQuest){
    await page.locator('#miniMapButton').tap();
    for(const [id,label] of [[arrivalId,'Cinnabar Town'],[marketId,'Cinnabar Split Yard Exchange']]){
      assert.equal(await page.locator('#navLandmarkList option[value="'+id+'"]').textContent({timeout:15000}),label);
    }
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.placements=review.selection.length;
  report.browserAppliedNativeCohort=true;
  report.exactColdOrdinarySave=true;
  report.pass=true;
  console.log(twoMerchants?'Recovered both original Eastern merchant accounts and the shared purse offline':
    supplyOnly?'Recovered the Eastern town, trades and replenishment offline':
    'Walked the original Desert Cinnabar route and recovered the completed Adventure quest offline');
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('console',message=>{
  if(message.type()==='error'&&message.text().startsWith('MYTHWROUGHT'))(report.consoleErrors??=[]).push(message.text());
});
page.on('dialog',dialog=>dialog.accept());
try{
  await run();
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    notice:document.querySelector('#notice')?.textContent,writer:document.querySelector('#scene')?.dataset.mobWriter,
    pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.stockCinnabarWorker?.(),
    residential:window.__mythwroughtTest?.stockEasternDesertTownResidents?.().length,publican:window.__mythwroughtTest?.stockEasternTownPublican?.(),
    redwash:window.__mythwroughtTest?.stockRedwashMerchant?.(),redwashAccess:window.__mythwroughtTest?.stockRedwashCounter?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TOWN_REPORT??'civ-reviewed-v55-western-desert-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
