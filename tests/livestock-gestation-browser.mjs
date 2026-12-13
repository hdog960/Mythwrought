import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {VoxelWorld} from '../src/voxel.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {JUVENILE_RENDER_SCALE} from '../src/mobs/species.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {AnimalInteractions} from '../src/mobs/animal-interactions.mjs';
import {CompanionManager} from '../src/mobs/companion.mjs';
import {MobCombat} from '../src/mobs/combat.mjs';
import {BehaviorController} from '../src/mobs/behavior.mjs';
import {restoreRoster,serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {mobSaveKey} from '../src/mobs/live-game.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const seed=179,key=worldSlotKey(seed),rosterKey=mobSaveKey(seed);
const output=process.env.GESTATION_REPORT;
const species=process.env.GESTATION_SPECIES??'cow';
const verifyMaturation=process.argv.includes('--prepared-care-maturation');
assert.ok(output,'Set GESTATION_REPORT');
assert.ok(['cow','horse'].includes(species),'Set GESTATION_SPECIES to cow or horse');
const world=new VoxelWorld(seed),terrain=JSON.stringify(world.save());
const query=createWorldQuery(world,{resident:()=>true});
const engine=new MobEngine(query,seed);
const parents=[engine.spawn(species,[-12.5,7,-10.5]),engine.spawn(species,[-11.5,7,-10.5])];
assert.ok(parents.every(Boolean));
// Start from a previously cared-for herd. The native care test provides
// the physical pasture and water witness; this test exercises the stock menu.
const animals=AnimalInteractions.fromCheckpoint(engine,query,parents.map(id=>[id,'player']),[],parents,
  parents.map(id=>[id,120000,120000]));
const combat=new MobCombat(engine,query,new BehaviorController(engine,query));
const companions=new CompanionManager(engine,query,combat);
const roster=serializeRoster({engine,animals,companions});
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
let page,observer;
const report={scope:'Legacy terrain with prepared owned and previously cared-for parents in installed Alpha Preview',
  seed,species,parents,browser:browser.version(),errors:[],stage:'install'};
const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:120});
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const url=new URL('?alpha-preview',origin).href;
const decodeRoster=raw=>JSON.parse(JSON.parse(raw).payload);
const readRoster=()=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),rosterKey);
const readClosedRoster=async()=>{
  const saved=await observer.evaluate(key=>localStorage.getItem(key),rosterKey);
  assert.ok(saved,'The closed page must leave a verified roster');
  return saved;
};
const readLiveOffspring=async id=>(await wait(actorId=>{
  const actor=window.__mythwroughtTest?.mobAcceptanceSnapshot(actorId).tracked;
  return actor?.grounded&&actor.scaledJuvenile?
    {id:actor.id,body:actor.species.body,juvenile:actor.juvenile,origin:actor.origin}:null;
},id)).jsonValue();
const attach=async()=>{
  page=await context.newPage();
  page.on('pageerror',error=>report.errors.push(error.message));
  return page.goto(url,{waitUntil:'domcontentloaded'});
};
const stageParents=async()=>{
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  await page.evaluate(()=>window.__mythwroughtTest.teleportCave(-12,7,-12));
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').click();
  await wait(ids=>{
    const game=window.__mythwroughtTest;
    const {x,feet,z,onGround,creative}=game.m5ObservedPose();
    return onGround&&!creative&&game.flightInfo().resident&&ids.every(id=>{
      const animal=game.mobAcceptanceSnapshot(id).tracked;
      return animal&&Math.hypot(animal.position[0]-x,animal.position[1]-feet,animal.position[2]-z)<2;
    });
  },parents);
};
function prepareOriginalOffspringCare(closedBytes,id){
  const state=decodeRoster(closedBytes);
  const restored=restoreRoster(closedBytes,query);
  const originalCare=state.livestockCare??[];
  assert.ok(state.tamed.some(([actor,owner])=>actor===id&&owner==='player'));
  assert.ok(state.engine.entities.some(actor=>actor.id===id&&actor.juvenile&&actor.scaledJuvenile));
  assert.ok(!originalCare.some(([actor])=>actor===id));
  const preparedCare=[...originalCare,[id,120000,120000]];
  const owned=AnimalInteractions.fromCheckpoint(restored.engine,query,state.tamed,state.breedingCooldowns??[],
    state.stayingTames??[],preparedCare,state.gestations??[]);
  const raw=serializeRoster({...restored,animals:owned});
  assert.deepEqual(decodeRoster(raw),{...state,livestockCare:preparedCare});
  return raw;
}

async function matureOwnedOffspring(id,adultBody){
  report.stage='restore the original owned offspring with prepared prior care';
  await page.close();
  const beforeCare=await readClosedRoster();
  const prepared=prepareOriginalOffspringCare(beforeCare,id);
  await observer.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:rosterKey,raw:prepared});
  assert.ok((await attach()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.initialGestationRoster),prepared);
  await stageParents();
  assert.deepEqual(await readLiveOffspring(id),report.offspringBody);
  report.maturation={scope:'Same installed newborn with prepared prior care counters',id};
  report.stage='save partial maturation during ordinary offline Survival';
  const partial=await (await wait(({key,id})=>{
    const state=JSON.parse(JSON.parse(localStorage.getItem(key)).payload);
    const actor=state.engine.entities.find(row=>row.id===id);
    const care=state.livestockCare?.find(([actorId])=>actorId===id);
    return actor?.scaledJuvenile&&care?.[3]>0&&care[3]<60000?care:null;
  },{key:rosterKey,id})).jsonValue();
  await page.close();
  const partiallySaved=await readClosedRoster();
  const priorMaturation=decodeRoster(partiallySaved).livestockCare.find(([actor])=>actor===id);
  assert.ok(priorMaturation[3]>=partial[3]&&priorMaturation[3]<60000);
  report.maturation.beforeOffline=priorMaturation;
  report.stage='restore maturation and observe the same grown animal offline';
  assert.ok((await attach()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.initialGestationRoster),partiallySaved);
  await stageParents();
  const adult=await (await wait(({key,id})=>{
    const state=JSON.parse(JSON.parse(localStorage.getItem(key)).payload);
    const saved=state.engine.entities.find(row=>row.id===id);
    const animal=window.__mythwroughtTest?.mobAcceptanceSnapshot(id).tracked;
    if(!saved||!animal?.grounded||animal.juvenile||animal.scaledJuvenile||saved.juvenile||saved.scaledJuvenile||
      state.gestations||!state.tamed.some(([actor,owner])=>actor===id&&owner==='player'))return null;
    return {id,origin:animal.origin,body:animal.species.body,position:animal.position};
  },{key:rosterKey,id},180000)).jsonValue();
  assert.deepEqual(adult.body,adultBody);
  assert.deepEqual(adult.origin,report.offspringBody.origin);
  report.maturation.adult=adult;
  report.stage='cold reopen the exact grown animal and historical terrain';
  await page.close();
  const grownBytes=await readClosedRoster();
  const grown=decodeRoster(grownBytes);
  assert.ok(grown.tamed.some(([actor,owner])=>actor===id&&owner==='player'));
  assert.equal(grown.engine.entities.filter(actor=>actor.id===id&&!actor.juvenile&&!actor.scaledJuvenile).length,1);
  assert.equal(grown.livestockCare?.find(([actor])=>actor===id)?.[3],undefined);
  assert.ok((await attach()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.initialGestationRoster),grownBytes);
  await stageParents();
  const reopened=await (await wait(id=>{
    const actor=window.__mythwroughtTest?.mobAcceptanceSnapshot(id).tracked;
    return actor?.grounded&&{id:actor.id,body:actor.species.body,juvenile:actor.juvenile,origin:actor.origin};
  },id)).jsonValue();
  assert.deepEqual(reopened,{id,body:adultBody,juvenile:false,origin:report.offspringBody.origin});
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  report.maturation.exactColdAdult=true;
}

try{
  await context.addInitScript(({selection,key,rosterKey,terrain,roster})=>{
    window.initialGestationRoster=localStorage.getItem(rosterKey);
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,terrain);
    localStorage.setItem(rosterKey,roster);
  },{selection:SELECTED_SEED_KEY,key,rosterKey,terrain,roster});
  await attach();
  assert.equal(await page.evaluate(async()=>{
    const module=await import(new URL('./src/manual-biomes/m5-offline-registration.mjs',location.href).href);
    return (await module.ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  // Keep one inert origin document available to inspect the final write after
  // each game page closes without opening another simulation.
  observer=await context.newPage();
  const icon=await observer.goto(new URL('assets/icon.svg',url).href,{waitUntil:'domcontentloaded'});
  assert.ok(icon?.ok());
  assert.equal(await observer.evaluate(()=>document.documentElement.localName),'svg');
  await page.bringToFront();
  await stageParents();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.stage='reserve the original ninety-second gestation through the stock menu';
  await page.locator('#menu').click();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').click();
  await page.locator('#mobBreed').click();
  assert.match(await page.locator('#mobInfo').textContent(),/pair is expecting offspring/);
  const reserved=await readRoster();
  assert.equal(reserved.engine.entities.length,2);
  assert.deepEqual(reserved.gestations,[[...parents,90000]]);
  await page.locator('#mobBreed').click();
  assert.doesNotMatch(await page.locator('#mobInfo').textContent(),/expecting offspring/);
  await page.locator('#closeHelp').click();
  report.stage='save partial attended gestation';
  report.partiallyElapsed=await (await wait(key=>{
    const state=JSON.parse(JSON.parse(localStorage.getItem(key)).payload);
    const row=state.gestations?.[0];
    return row&&row[2]>0&&row[2]<90000?state.gestations:null;
  },rosterKey)).jsonValue();
  report.stage='continue the saved timer in offline Survival';
  await page.close();
  // Pagehide can persist additional attended ticks after the polling sample.
  const partiallySaved=await readClosedRoster();
  report.beforeOffline=decodeRoster(partiallySaved).gestations;
  assert.deepEqual(report.beforeOffline[0].slice(0,2),parents);
  assert.ok(report.beforeOffline[0][2]>0&&report.beforeOffline[0][2]<=report.partiallyElapsed[0][2]);
  await context.setOffline(true);
  assert.ok((await attach()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.initialGestationRoster),partiallySaved);
  await stageParents();
  const offspring=await (await wait(({key,species})=>{
    const state=JSON.parse(JSON.parse(localStorage.getItem(key)).payload);
    return state.gestations===undefined&&state.engine.entities.find(actor=>actor.species===species&&
      actor.juvenile&&actor.scaledJuvenile&&state.tamed.some(([id,owner])=>id===actor.id&&owner==='player'));
  },{key:rosterKey,species},240000)).jsonValue();
  const born=await readRoster();
  const juvenileIds=state=>state.engine.entities.filter(actor=>actor.species===species&&actor.juvenile&&
    actor.scaledJuvenile&&state.tamed.some(([id,owner])=>id===actor.id&&owner==='player')).map(actor=>actor.id);
  assert.deepEqual(juvenileIds(born),[offspring.id]);
  assert.ok(parents.every(id=>born.tamed.some(([owned,owner])=>owned===id&&owner==='player')));
  assert.equal(born.gestations,undefined);
  report.offspringBody=await readLiveOffspring(offspring.id);
  assert.ok(report.offspringBody.juvenile);
  const adultBody=engine.get(parents[0]).species.body;
  for(const axis of ['height','radius'])assert.equal(report.offspringBody.body[axis],adultBody[axis]*JUVENILE_RENDER_SCALE);
  report.stage='cold offline reopen the one verified offspring';
  await page.close();
  const closedBytes=await readClosedRoster();
  const closed=decodeRoster(closedBytes);
  assert.deepEqual(juvenileIds(closed),[offspring.id]);
  assert.equal(closed.gestations,undefined);
  assert.ok((await attach()).fromServiceWorker());
  assert.equal(await page.evaluate(()=>window.initialGestationRoster),closedBytes);
  // The active roster may suspend an actor outside the newly resident chunks.
  // Confirm the exact entry snapshot above, then verify the original body in play.
  const reopened=await readRoster();
  assert.deepEqual(juvenileIds(reopened),[offspring.id]);
  assert.equal(reopened.gestations,undefined);
  await stageParents();
  assert.deepEqual(await readLiveOffspring(offspring.id),report.offspringBody);
  assert.ok(parents.every(id=>reopened.tamed.some(([owned,owner])=>owned===id&&owner==='player')));
  if(verifyMaturation)await matureOwnedOffspring(offspring.id,adultBody);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),terrain);
  assert.deepEqual(report.errors,[]);
  report.pass=true;
  report.reserved=reserved.gestations;
  report.offspring=offspring;
  report.offlineReopens=verifyMaturation?5:2;
  report.stage='complete';
  console.log('The stock breeding control restored the attended timer offline and persisted one owned young '+species);
}finally{
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
