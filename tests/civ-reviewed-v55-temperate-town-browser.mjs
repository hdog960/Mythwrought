import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {review} from '../assets/civilization/seed27193-v55-temperate-town/review.mjs';
import {review as snow} from '../assets/civilization/seed27193-v55-snow/review.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {DEFAULT_ACTIVE_MOBS} from '../src/mobs/engine.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {temperateHealthScope} from '../src/civilization/garden-court-health.mjs';

const clinicTrapPath=process.env.MW_TEMPERATE_TRAP_ROUTE;
const clinicTrap=clinicTrapPath?JSON.parse(await readFile(clinicTrapPath,'utf8')):null;
const verifyHealing=Boolean(clinicTrap)||process.argv.includes('--healing');
const verifyServices=verifyHealing||process.argv.includes('--services');
const verifyResidents=verifyServices||process.argv.includes('--residents');
const homes=verifyResidents?(await import('../assets/civilization/seed27193-v55-temperate-town/residents.mjs')).temperateTownHomes:[];
const observed=homes[0];
const workdayKey=observed?V8_STORAGE_PREFIX+'mythwrought-civ-'+observed.id+'-workday-v1:'+review.scope.seed:null;
const evidence=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v563-temperate-library-route.json',import.meta.url),'utf8').then(JSON.parse);
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
if(verifyHealing)page.setDefaultTimeout(120000);
const report={scope:review.scope,chromium:browser.version(),errors:[]};
const history={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const origin=process.env.MW_TEMPERATE_ORIGIN??'http://127.0.0.1:4232/';
const menu=()=>page.locator('#menu').tap();
const wait=(fn,args,timeout=180000)=>page.waitForFunction(fn,args,{timeout,polling:125});
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
const statuses=()=>page.evaluate(()=>window.__mythwroughtTest.stockTemperateTownResidents());
const readWorkday=()=>page.evaluate(key=>localStorage.getItem(key),workdayKey);
const staff={
  library:{id:'citizen:temperate-town-library:27193:-2:-4:librarian',intent:'tend-reading-room',point:[-890.5,11,-2469.5]},
  treatment:{id:'citizen:temperate-town:27193:-2:-4:garden-court-healer',intent:'staff-treatment',point:[-1078.5,11,-2681.5]},
};
const readStaffWorkdays=()=>page.evaluate(keys=>Object.fromEntries(keys.map(([role,key])=>
  [role,localStorage.getItem(key)])),Object.entries(staff).map(([role,{id}])=>
  [role,V8_STORAGE_PREFIX+'mythwrought-civ-'+id+'-workday-v1:'+review.scope.seed]));

async function arriveAt([x,y,z]){
  if(!await page.locator('#closeHelp').isVisible())await menu();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,y,z]);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.3;
  },[x,y,z]);
}

async function verifyStaffRole(role,restored=false){
  const {id,intent,point}=staff[role];
  const neighbor=[point[0]-1,point[1],point[2]];
  await arriveAt(neighbor);
  const read=async ready=>wait(({role,id,intent,restored,ready})=>{
    const api=window.__mythwroughtTest;
    const citizen=api.stockTemperateTownStaff().find(row=>row.id===id);
    if(!citizen?.actor?.grounded||citizen.intent!==intent||(restored&&!citizen.restored))return null;
    const witness=api.stockTemperateTownService()[role];
    return Boolean(witness)===ready?{citizen,witness}:null;
  },{role,id,intent,restored,ready},90000).then(handle=>handle.jsonValue());
  const neighboring=await read(false);
  await walkLibraryTo(point);
  const staffed=await read(true);
  assert.deepEqual(staffed.witness.point,point.map(Math.floor));
  assert.equal(staffed.citizen.registrationRevision,1);
  assert.equal(staffed.citizen.placementRevision,1);
  return {neighboring,staffed};
}

async function saveStaffRole(role){
  const present=await verifyStaffRole(role);
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  assert.ok((await readStaffWorkdays())[role],role+' workday was saved at the staffed stance');
  return present;
}

const readRecord=scope=>page.evaluate(({database,table,scope})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result,transaction=db.transaction(table);
    const request=transaction.objectStore(table).get(JSON.stringify([scope.worldId,scope.profileId,scope.generation]));
    transaction.oncomplete=()=>{db.close();resolve(request.result?JSON.parse(request.result):null);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,scope});
const readHealth=()=>readRecord(temperateHealthScope);

async function takeNativeDamage(){
  await wait(()=>window.__mythwroughtTest.mobStatus().healthAuthority==='canonical');
  const previous=await readHealth();
  await arriveAt(staff.library.point);
  const hostile=await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    game.setOrientation(-Math.PI/2,0);
    return game.mobAcceptanceFixture('goblin',{freeze:false,preserveCitizens:true});
  });
  await wait(()=>{
    const health=window.__mythwroughtTest.mobStatus().health;
    return health>0&&health<100;
  },null,35000);
  await menu();
  const harmed=await readHealth();
  const hit=harmed.receipts.slice(previous.revision).find(row=>row.request.source==='health:event');
  assert.equal(JSON.parse(hit.request.evidence).source,hostile.entityId);
  assert.equal(JSON.parse(hit.outcome).healthAfter,93);
  return {harmed,hit};
}

async function takeDungeonDamage(){
  const {seed,generator,source,entrance,hub,hatches,trap}=clinicTrap;
  assert.deepEqual([seed,generator],[review.scope.seed,review.scope.generator]);
  await wait(()=>window.__mythwroughtTest.mobStatus().healthAuthority==='canonical');
  assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource()),source);
  const centers=([x,y,z])=>[x+.5,y,z+.5];
  async function walk(route){
    let anchor=0;
    for(let index=1;index<route.length;index++){
      const prior=route[index-1],point=route[index],next=route[index+1];
      const straight=next&&prior[1]===point[1]&&point[1]===next[1]&&
        [0,2].every(axis=>point[axis]-prior[axis]===next[axis]-point[axis]);
      if(straight&&index-anchor<12)continue;
      await walkLibraryTo(centers(point));
      anchor=index;
    }
  }
  async function follow(legs){
    for(const {to,route} of legs){
      await walk(route);
      await wait(room=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.dungeon.discovered.includes(room),to,45000);
    }
  }
  const scope={worldId:'world:'+seed,profileId:generator,generation:'fd-v48-generated-site-r1'};
  const open=()=>page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.dungeon.openDoors);
  report.stage='enter the original dungeon from the grounded connector';
  await arriveAt(centers(entrance.route[0]));
  await walk(entrance.route);
  await wait(()=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.dungeon.discovered.includes('r0.0'));
  await follow(hub);
  for(const {key,toKey,toUpper,approach,descent,lower} of hatches){
    report.stage='recover '+key.keyId+' and use the original '+key.gateId+' hatch';
    await follow(toKey);
    await page.getByRole('button',{name:'Take dungeon key',exact:true}).tap();
    await follow(toUpper);
    await walk(approach.route);
    const closed=await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),key.gateCells);
    await page.getByRole('button',{name:'Open stair hatch',exact:true}).tap();
    await wait(gate=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.dungeon.openDoors.includes(gate),key.gateId);
    await wait(({cells,closed})=>cells.every((cell,index)=>window.__mythwroughtTest.block(...cell)!==closed[index]),
      {cells:key.gateCells,closed},30000);
    await follow([{to:lower,route:descent.route}]);
  }
  report.stage='observe the original Cursed Tiles warning and take one canonical hit';
  await follow(trap.toTrap);
  await wait(id=>{
    const state=window.__mythwroughtTest.forgottenDepthsTrap();
    return state?.id===id&&state.phase==='ready'&&state.cycle===0;
  },trap.spec.id,45000);
  const previous=await readHealth();
  const healthBefore=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
  assert.equal(healthBefore,JSON.parse(previous.state).health.health);
  const [,warning]=await Promise.all([walk(trap.strike),page.waitForFunction(id=>{
    const state=window.__mythwroughtTest.forgottenDepthsTrap();
    return state?.id===id&&state.phase==='warning'&&state.cycle===1?state:null;
  },trap.spec.id,{timeout:45000}).then(handle=>handle.jsonValue())]);
  assert.equal(warning.family,'cursed-tiles');
  await wait(expected=>window.__mythwroughtTest.mobStatus().health===expected,healthBefore-6,35000);
  await wait(id=>{
    const state=window.__mythwroughtTest.forgottenDepthsTrap();
    return state?.id===id&&state.phase==='cooldown'&&state.cycle===1;
  },trap.spec.id,35000);
  await menu();
  const harmed=await readHealth();
  const hits=harmed.receipts.slice(previous.revision).filter(row=>row.request.source==='health:event');
  assert.equal(hits.length,1);
  const [hit]=hits;
  assert.deepEqual(harmed.receipts.slice(-3).map(row=>row.request.source),['health:reserve','health:event','health:clear']);
  assert.equal(JSON.parse(hit.request.evidence).source,'dungeon-trap:'+trap.spec.id+':1');
  assert.deepEqual([JSON.parse(hit.outcome).healthBefore,JSON.parse(hit.outcome).healthAfter],[healthBefore,healthBefore-6]);
  assert.equal(JSON.parse(harmed.state).healthPending,null);
  const dungeon=await readRecord(scope);
  assert.ok(dungeon);
  assert.deepEqual(await open(),hatches.map(({key})=>key.gateId));
  report.stage='recover the dungeon and exact canonical trap hit offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await wait(()=>window.__mythwroughtTest.mobStatus().healthAuthority==='canonical');
  assert.deepEqual(await readHealth(),harmed);
  assert.deepEqual(await readRecord(scope),dungeon);
  assert.equal(await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health),healthBefore-6);
  report.dungeonTrap={source,warning,hit,exactColdHealth:true,exactColdDungeon:true,stagedAtConnector:true};
  return {harmed,hit};
}

async function recoverFromDamage({harmed,hit}){
  const aid=page.getByRole('button',{name:'Ask Garden-Court Healer for aid'});
  const [x,y,z]=staff.treatment.point;
  await arriveAt([x-1,y,z]);
  assert.equal(await aid.isVisible(),false);
  await walkLibraryTo(staff.treatment.point);
  await aid.tap({timeout:65000});
  await wait(()=>window.__mythwroughtTest.mobStatus().health===100);
  const healed=await readHealth();
  const receipts=healed.receipts.filter(row=>row.request.source==='civ:garden-court-aid');
  assert.equal(receipts.length,1);
  assert.deepEqual(healed.receipts.slice(0,harmed.revision),harmed.receipts);
  const result=JSON.parse(receipts[0].outcome);
  assert.deepEqual([result.kind,result.healthBefore,result.healthAfter],['heal',JSON.parse(harmed.state).health.health,100]);
  assert.equal(result.cooldownUntilMs,JSON.parse(harmed.state).health.cooldownUntilMs);
  await aid.tap({timeout:65000});
  await wait(()=>document.querySelector('#status')?.textContent.includes('already full'));
  assert.deepEqual(await readHealth(),healed);
  return {hit:JSON.parse(hit.outcome),receipt:receipts[0],healed,neighborRefused:true,fullHealthRefused:true};
}
async function registered(){
  await wait(n=>window.__mythwroughtTest.stockTemperateTownResidents().length===n,homes.length);
  const all=await statuses();
  assert.deepEqual(all.map(row=>row.id).sort(),homes.map(row=>row.id).sort());
  assert.ok(all.every(row=>row.registrationRevision===1&&row.placementRevision===1));
  return all;
}
async function visitResidence(openMenu=true){
  if(openMenu)await menu();
  const point=observed.route.at(-5);
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
  await page.locator('#closeHelp').tap();
}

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
    if(!reached)assert.fail(JSON.stringify({point,arrived:await pose()}));
    await wait(([x,y,z])=>{
      const arrived=window.__mythwroughtTest.m5ObservedPose();
      return arrived.onGround&&!arrived.creative&&Math.abs(arrived.feet-y)<.04&&
        Math.hypot(arrived.x-x,arrived.z-z)<.4;
    },point,15000);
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
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded',timeout:240000});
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
  if(verifyServices){
    report.stage='observe the original librarian and clinician at their public stances';
    const ids=await wait(()=>window.__mythwroughtTest.stockTemperateTownStaff().length===2&&
      window.__mythwroughtTest.stockTemperateTownStaff().map(row=>row.id),null).then(handle=>handle.jsonValue());
    assert.deepEqual(ids.sort(),Object.values(staff).map(row=>row.id).sort());
    report.services={library:await saveStaffRole('library')};
    if(verifyHealing){
      report.stage='take native damage and receive aid only at the staffed clinic';
      report.healing=await recoverFromDamage(await (clinicTrap?takeDungeonDamage():takeNativeDamage()));
    }
    report.services.treatment=await saveStaffRole('treatment');
  }
  if(verifyResidents){
    report.stage='load all nineteen original residents and walk one native home route';
    const all=await registered();
    const awake=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().counts.awake);
    assert.ok(awake<=DEFAULT_ACTIVE_MOBS);
    await visitResidence(!(await page.locator('#closeHelp').isVisible()));
    const moving=await wait(({id,home})=>{
      const row=window.__mythwroughtTest.stockTemperateTownResidents().find(candidate=>candidate.id===id);
      const position=row?.actor?.position;
      return row?.actor?.grounded&&row.intent==='walk-to-home-door'&&
        Math.hypot(position[0]-home[0],position[2]-home[2])>1?row:null;
    },{id:observed.id,home:observed.route.at(-1)}).then(handle=>handle.jsonValue());
    report.residents={registered:all.length,awake,moving};
  }
  await menu();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  const sealed=await readTown();
  assert.deepEqual(sealed.town,commissioned.town);
  if(verifyServices){
    report.services.workdays=await readStaffWorkdays();
    for(const [role,bytes] of Object.entries(report.services.workdays)){
      const workday=JSON.parse(JSON.parse(bytes).payload);
      assert.equal(workday.id,staff[role].id);
      assert.equal(workday.placement,review.placementSha256);
    }
  }
  if(verifyResidents){
    report.residents.workday=await readWorkday();
    assert.ok(report.residents.workday);
    const payload=JSON.parse(JSON.parse(report.residents.workday).payload);
    assert.equal(payload.id,observed.id);
    assert.equal(payload.placement,review.placementSha256);
    report.residents.savedPosition=payload.movement.position;
  }

  report.stage='reopen the same town and library save offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.deepEqual(await readTown(),sealed);
  if(verifyHealing){
    await wait(()=>window.__mythwroughtTest.mobStatus().healthAuthority==='canonical');
    assert.deepEqual(await readHealth(),report.healing.healed);
    assert.equal(await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health),100);
    report.healing.exactColdHealth=true;
  }
  if(verifyServices){
    assert.deepEqual(await readStaffWorkdays(),report.services.workdays);
    report.services.restored={library:await verifyStaffRole('library',true),treatment:await verifyStaffRole('treatment',true)};
    report.services.exactColdWorkdays=true;
  }
  if(verifyResidents){
    await registered();
    assert.equal(await readWorkday(),report.residents.workday);
    await visitResidence(!(await page.locator('#closeHelp').isVisible()));
    const restored=await wait(id=>window.__mythwroughtTest.stockTemperateTownResidents().find(row=>
      row.id===id&&row.actor?.grounded&&row.restored),observed.id).then(handle=>handle.jsonValue());
    assert.ok(Math.hypot(...restored.actor.position.map((value,axis)=>value-report.residents.savedPosition[axis]))<1.5);
    report.residents.restored=restored;
    report.residents.exactColdWorkday=true;
    assert.equal(restored.registrationRevision,1);
  }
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
    status:document.querySelector('#status')?.textContent,pose:window.__mythwroughtTest?.m5ObservedPose(),
    registered:window.__mythwroughtTest?.stockTemperateTownResidents?.().length})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.MW_TEMPERATE_REPORT??'civ-reviewed-v55-temperate-town-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
