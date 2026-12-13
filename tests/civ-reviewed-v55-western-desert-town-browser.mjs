import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { originalCinnabarMarketCourse } from '../src/civilization/cinnabar-citizen.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const westResidents=process.argv.includes('--west-residents');
const east=process.argv.includes('--east-residents')||process.argv.includes('--east');
assert.ok(!westResidents||!east);
const withResidents=westResidents||process.argv.includes('--east-residents');
const {review}=east?await import('../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs'):
  await import('../assets/civilization/negative1247-v55-western-desert-town/review.mjs');
const market=review.selection.find(row=>row.canonicalId==='r2:market-square:desert:medium:04');
const route=originalCinnabarMarketCourse(market), court=route.at(-1).map(Math.floor);
const qualification=east?'reviewed-eastern-desert-town':'reviewed-v55';
const homes=westResidents?(await import('../assets/civilization/negative1247-v55-western-desert-town/residents.mjs')).westernDesertTownHomes:
  withResidents?(await import('../assets/civilization/negative1247-v55-eastern-desert-town/residents.mjs')).easternDesertTownHomes:[];
const specialized=withResidents&&east?await Promise.all([
  import('../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs').then(({tavernWorkday})=>tavernWorkday.residentId),
  import('../assets/civilization/negative1247-v55-eastern-desert-town/guard-workday.mjs').then(({guardWorkday})=>guardWorkday.residentId),
]):[];
const resident=homes.find(({id})=>!specialized.includes(id));
if(withResidents)assert.ok(resident);
const workdayKey=resident?V8_STORAGE_PREFIX+'mythwrought-civ-'+resident.id+'-workday-v1:'+review.scope.seed:null;
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport:{width:720,height:360}, isMobile:true, hasTouch:true });
const page = await context.newPage(), report={ scope:review.scope, chromium:browser.version(), errors:[] };
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const location=review.scope.site.split(':').slice(2).join('-');
const arrivalId='settlement-'+location, marketId='cinnabar-market-'+location;
const workerId='citizen:cinnabar:'+review.scope.site.split(':').slice(2).join(':')+':market-worker';
const workerKey=V8_STORAGE_PREFIX+'mythwrought-civ-cinnabar:'+review.scope.site.split(':').slice(2).join(':')+'-workday-v1:'+review.scope.seed;
const residentProbe=east?'stockEasternDesertTownResidents':'stockWesternDesertTownResidents';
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

async function visit([x,feet,z]){
  if(!await page.locator('#closeHelp').isVisible())await menu();
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,feet,z]);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.25;
  },[x,feet,z]);
}

const readWorkday=(key=workdayKey)=>page.evaluate(key=>localStorage.getItem(key),key);
const readResidents=()=>page.evaluate(method=>window.__mythwroughtTest[method](),residentProbe);
const saveGame=async()=>{
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  await wait(()=>document.querySelector('#status')?.textContent==='World edits verified and saved',null,15000);
};
async function registerResidents(){
  await wait(({method,size})=>window.__mythwroughtTest[method]().length===size,{method:residentProbe,size:homes.length});
  const all=await readResidents();
  assert.deepEqual(all.map(row=>row.id).sort(),homes.map(row=>row.id).sort());
  assert.ok(all.every(row=>row.registrationRevision===1&&row.placementRevision===1));
  return all;
}

async function observeWesternMarketWorkday(){
  report.stage='observe the exact Western Cinnabar worker at the original court';
  await visit(route.at(-5));
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+1.25,z),route.at(-1));
  const staffed=await wait(({id,court})=>{
    const game=window.__mythwroughtTest,worker=game.stockCinnabarWorker();
    if(worker?.id!==id||worker.intent!=='staff-market-court'||!worker.actor?.grounded||
       Math.hypot(...worker.actor.position.map((value,axis)=>value-court[axis]))>.2)return null;
    const visual=game.mobAcceptanceSnapshot(worker.actor.id);
    return visual?.tracked&&visual.drawn>0&&visual.glError===0&&!visual.contextLost?worker:null;
  },{id:workerId,court:route.at(-1)},90000).then(handle=>handle.jsonValue());
  assert.deepEqual([staffed.registrationRevision,staffed.placementRevision],[1,1]);
  const moving=await wait(({id,court})=>{
    const worker=window.__mythwroughtTest.stockCinnabarWorker();
    return worker?.id===id&&worker.intent==='return-to-arrival-arcade'&&worker.actor?.grounded&&
      Math.hypot(worker.actor.position[0]-court[0],worker.actor.position[2]-court[2])>1?worker:null;
  },{id:workerId,court:route.at(-1)},30000).then(handle=>handle.jsonValue());
  await saveGame();
  const workday=await readWorkday(workerKey);
  assert.ok(workday);
  const saved=JSON.parse(JSON.parse(workday).payload);
  assert.equal(saved.id,workerId);
  assert.equal(saved.placement,review.placementSha256);
  return {staffed,moving,workday,savedPosition:saved.movement.position};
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
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification='+qualification,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the exact native Desert town offline';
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
  if(westResidents)report.worker=await observeWesternMarketWorkday();
  if(withResidents){
    report.stage='observe an original '+(east?'Eastern':'Western')+' Desert resident leaving the authenticated bedside';
    const registered=await registerResidents();
    await visit(resident.route.at(-5));
    const moving=await wait(({method,id,home})=>{
      const row=window.__mythwroughtTest[method]().find(actor=>actor.id===id);
      const position=row?.actor?.position;
      return row?.intent==='walk-to-home-door'&&row.actor?.grounded&&
        Math.hypot(position[0]-home[0],position[2]-home[2])>.8?row:null;
    },{method:residentProbe,id:resident.id,home:resident.route.at(-1)}).then(handle=>handle.jsonValue());
    await saveGame();
    const workday=await readWorkday();
    assert.ok(workday);
    const {id,placement,movement}=JSON.parse(JSON.parse(workday).payload);
    assert.equal(id,resident.id);
    assert.equal(placement,review.placementSha256);
    report.residents={registered:registered.length,ids:registered.map(row=>row.id),moving,workday,savedPosition:movement.position};
    if(westResidents){
      report.worker.workday=await readWorkday(workerKey);
      report.worker.savedPosition=JSON.parse(JSON.parse(report.worker.workday).payload).movement.position;
    }
  }
  report.stage='reopen the original town and completed quest offline';
  assert.ok((await page.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await readQuest(),run);
  assert.deepEqual(await settled(),town);
  assert.equal(await settled(otherScope),null);
  if(withResidents){
    await registerResidents();
    assert.equal(await readWorkday(),report.residents.workday);
    if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
    await visit(resident.route.at(-5));
    const restored=await wait(({method,id})=>window.__mythwroughtTest[method]().find(row=>
      row.id===id&&row.restored&&row.actor?.grounded),{method:residentProbe,id:resident.id}).then(handle=>handle.jsonValue());
    assert.ok(Math.hypot(...restored.actor.position.map((value,axis)=>value-report.residents.savedPosition[axis]))<1.5);
    report.residents.restored=restored;
    report.residents.exactColdWorkday=true;
  }
  if(westResidents){
    report.stage='recover the original Western Cinnabar worker offline';
    assert.equal(await readWorkday(workerKey),report.worker.workday);
    const nearby=route.find(point=>{
      const distance=Math.hypot(point[0]-report.worker.savedPosition[0],point[2]-report.worker.savedPosition[2]);
      return distance>=2&&distance<=5;
    });
    assert.ok(nearby);
    await visit(nearby);
    const restored=await wait(id=>{
      const worker=window.__mythwroughtTest.stockCinnabarWorker();
      return worker?.id===id&&worker.restored&&worker.actor?.grounded?worker:null;
    },workerId,60000).then(handle=>handle.jsonValue());
    assert.ok(Math.hypot(...restored.actor.position.map((value,axis)=>value-report.worker.savedPosition[axis]))<1.5);
    report.worker.restored=restored;
    report.worker.exactColdWorkday=true;
  }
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
    pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.stockCinnabarWorker?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TOWN_REPORT??'civ-reviewed-v55-western-desert-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
