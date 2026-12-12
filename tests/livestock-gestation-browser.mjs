import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {VoxelWorld} from '../src/voxel.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {AnimalInteractions} from '../src/mobs/animal-interactions.mjs';
import {CompanionManager} from '../src/mobs/companion.mjs';
import {MobCombat} from '../src/mobs/combat.mjs';
import {BehaviorController} from '../src/mobs/behavior.mjs';
import {serializeRoster} from '../src/mobs/roster-persistence.mjs';
import {mobSaveKey} from '../src/mobs/live-game.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const seed=179,key=worldSlotKey(seed),rosterKey=mobSaveKey(seed);
const world=new VoxelWorld(seed),terrain=JSON.stringify(world.save());
const query=createWorldQuery(world,{resident:()=>true});
const engine=new MobEngine(query,seed);
const parents=[engine.spawn('cow',[-12.5,7,-10.5]),engine.spawn('cow',[-11.5,7,-10.5])];
assert.ok(parents.every(Boolean));
// Start from a previously cared-for herd. The native care test provides
// the physical pasture and water witness; this test exercises the stock menu.
const animals=AnimalInteractions.fromCheckpoint(engine,query,parents.map(id=>[id,'player']),[],[],
  parents.map(id=>[id,120000,120000]));
const combat=new MobCombat(engine,query,new BehaviorController(engine,query));
const companions=new CompanionManager(engine,query,combat);
const roster=serializeRoster({engine,animals,companions});
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,parents,browser:browser.version(),errors:[]};
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000,polling:120});
page.on('pageerror',error=>report.errors.push(error.message));
try{
  await page.addInitScript(({selection,key,rosterKey,terrain,roster})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,terrain);
    localStorage.setItem(rosterKey,roster);
  },{selection:SELECTED_SEED_KEY,key,rosterKey,terrain,roster});
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/')+'?alpha-preview');
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  await page.evaluate(()=>window.__mythwroughtTest.teleportCave(-12,7,-12));
  await wait(()=>window.__mythwroughtTest.flightInfo().resident);
  await page.locator('#closeHelp').click();
  await wait(ids=>ids.every(id=>Boolean(window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked)),parents);
  await page.locator('#menu').click();
  if(!await page.locator('#advancedMenu').evaluate(details=>details.open))await page.locator('#advancedMenu summary').click();
  await page.locator('#mobBreed').click();
  assert.match(await page.locator('#mobInfo').textContent(),/pair is expecting offspring/);
  const readRoster=()=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),rosterKey);
  const reserved=await readRoster();
  assert.equal(reserved.engine.entities.length,2);
  assert.deepEqual(reserved.gestations,[[...parents,90000]]);
  await page.locator('#mobBreed').click();
  assert.doesNotMatch(await page.locator('#mobInfo').textContent(),/expecting offspring/);
  await page.reload({waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.deepEqual((await readRoster()).gestations,reserved.gestations);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),terrain);
  assert.deepEqual(report.errors,[]);
  report.pass=true;
  report.reserved=reserved.gestations;
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  console.log('The stock breeding control reserved one owned pair and preserved it after reopen');
}finally{
  await writeFile(process.env.GESTATION_REPORT??'/tmp/mythwrought-v515-gestation-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
