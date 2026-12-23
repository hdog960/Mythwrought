import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {buttonMushroomGeneration,buttonMushroomItem,buttonMushroomScene,
  readOriginalButtonMushroom} from '../src/age-of-harvest/button-mushroom-sites.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {createCandidateScene,describeCandidateObject} from '../src/nonblock/candidate-scene.mjs';
import {planEnvironmentalScenery} from '../src/nonblock/staged-habitats.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {BLOCK,collides,raycast} from '../src/voxel.mjs';

const output=process.env.ALPHA_MUSHROOM_REPORT;
assert.ok(output,'Set ALPHA_MUSHROOM_REPORT');
const seed=30248;
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const seen=new Set(),specimens=[];
for(let cz=-3;cz<=3&&specimens.length<2;cz++) for(let cx=-3;cx<=3&&specimens.length<2;cx++){
  const layout=planEnvironmentalScenery(world.base,cx,cz);
  const scene=createCandidateScene(seed,generator,layout,{
    storage:{getItem:()=>null},
    blockAt:(...point)=>world.get(...point)!==BLOCK.AIR,
    voxelPick:(origin,direction,limit)=>raycast(world,origin,direction,limit),
  });
  for(const mushroom of layout.filter(row=>row.sceneId===buttonMushroomScene)){
    const object=describeCandidateObject(seed,mushroom);
    if(seen.has(object.instanceKey))continue;
    seen.add(object.instanceKey);
    const [x,y,z]=object.anchor;
    if(settlementCellProtected(world,x,y,z)||settlementCellProtected(world,x,y-1,z))continue;
    const aim=object.min.map((value,axis)=>(value+object.max[axis])/2);
    const nearby=[[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,1],[1,2],[1,-2]];
    const stations=nearby.flatMap(([dx,dz])=>[y,y+1,y-1].map(feet=>[x+dx,feet,z+dz]));
    const stance=stations.find(([sx,feet,sz])=>{
      if(collides(world,sx+.5,feet,sz+.5)||!collides(world,sx+.5,feet-.025,sz+.5))return false;
      const eye=[sx+.5,feet+1.55,sz+.5];
      return scene.pick(eye,aim.map((value,axis)=>value-eye[axis]))?.instanceKey===object.instanceKey;
    });
    if(!stance)continue;
    const id='harvest:button-mushroom:'+seed+':'+object.anchor.join(':')+':'+mushroom.variant;
    assert.equal(readOriginalButtonMushroom(world,id)?.instanceKey,object.instanceKey);
    assert.equal(readOriginalButtonMushroom(world,id.replace(/:[0-3]$/,':'+((mushroom.variant+1)%4))),null);
    specimens.push({id,key:object.instanceKey,stance,aim,anchor:object.anchor,variant:mushroom.variant});
    if(specimens.length===2)break;
  }
}
assert.equal(specimens.length,2);
const report={seed,generator,specimens,errors:[],stage:'native source verified'};
await writeFile(output,JSON.stringify(report,null,2)+'\n');
if(process.argv.includes('--native-only'))process.exit(0);

const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
const page=await context.newPage();
const history={select:SELECTED_SEED_KEY,key:worldSlotKey(179),raw:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const inventory=page.getByRole('region',{name:'Foraging inventory'});
const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:90});
const active=()=>wait(({seed,generator})=>{
  const profile=window.__mythwroughtTest?.fourBiomeProfile();
  return profile?.seed===seed&&profile.generator===generator&&document.querySelector('#notice').hidden&&
    document.querySelector('#scene').dataset.mobWriter==='active';
},{seed,generator},150000);
const raw=()=>page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    if(!db.objectStoreNames.contains(store)){db.close();return resolve(null);}
    const tx=db.transaction(store),query=tx.objectStore(store).get(key);
    tx.oncomplete=()=>{db.close();resolve(query.result??null);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+seed,generator,buttonMushroomGeneration])});
async function aim({stance,aim,key},visible){
  await page.evaluate(({stance,aim})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(...stance);
    game.aimAtStagedPoint(...aim);
  },{stance,aim});
  await wait(({key,visible})=>{
    const {dataset}=document.querySelector('#scene');
    return window.__mythwroughtTest.m5ObservedPose().onGround&&Number(dataset.loadedChunks)===25&&
      Number(dataset.pendingChunks)===0&&dataset.nonblockSaveState==='ready'&&
      (dataset.nonblockTarget===key)===visible;
  },{key,visible});
}
async function openInventory(){
  await page.locator('#menu').tap();
  await page.locator('#advancedMenu > summary').tap();
  await inventory.waitFor();
}
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  report.stage='stock offline creation';
  await page.addInitScript(({select,key,raw})=>{
    if(localStorage.getItem(select)!==null)return;
    localStorage.setItem(select,'179');
    localStorage.setItem(key,raw);
  },history);
  const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4331';
  await page.goto(new URL('/?alpha-preview',origin).href);
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async()=>{
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  await context.setOffline(true);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  report.stage='source interruption and stock gathering';
  await aim(specimens[0],true);
  const before=await raw();
  assert.equal(JSON.parse(before).revision,0);
  await page.locator('#dig').tap();
  await page.evaluate(()=>window.__mythwroughtTest.setOrientation(0,.5));
  await page.getByText('Gathering stopped',{exact:true}).waitFor();
  assert.equal(await raw(),before);
  for(const [index,specimen] of specimens.entries()){
    await aim(specimen,true);
    await page.locator('#dig').tap();
    await page.getByText('Button Mushroom collected · '+(index+1),{exact:true}).waitFor();
    await aim(specimen,false);
  }
  const gathered=JSON.parse(await raw());
  assert.deepEqual(gathered.receipts.map(row=>row.claim),specimens.map(row=>row.id));
  assert.deepEqual(JSON.parse(gathered.state).inventory.stock,{[buttonMushroomItem]:2});
  report.stage='original handcraft';
  await openInventory();
  await inventory.getByRole('button',{name:'Craft Trail Ration',exact:true}).tap();
  await inventory.getByText('1 × Trail Ration',{exact:true}).waitFor();
  await page.locator('#closeHelp').tap();
  // Real movement spends food through Survival before the stock inventory can eat.
  await page.keyboard.down('w');
  try { await page.waitForTimeout(1100); }
  finally { await page.keyboard.up('w'); }
  await openInventory();
  const eat=inventory.getByRole('button',{name:'Eat Trail Ration',exact:true});
  await eat.tap();
  await inventory.getByText('Ate Trail Ration.',{exact:true}).waitFor();
  const consumed=await raw(),record=JSON.parse(consumed);
  assert.equal(record.revision,5);
  assert.deepEqual(record.receipts.slice(0,2),gathered.receipts);
  const expenditure=JSON.parse(record.receipts[3].outcome),meal=JSON.parse(record.receipts[4].outcome);
  assert.ok(expenditure.walkMs>0&&expenditure.food<100000);
  assert.equal(meal.kind,'survival-item-consumption');
  assert.equal(meal.itemId,'artifice:consumable:trail-ration');
  assert.deepEqual(meal.delta,{food:100000-expenditure.food,water:0});
  assert.deepEqual(JSON.parse(record.state).inventory.stock,{});
  report.stage='cold recovery';
  await page.reload();
  await active();
  for(const specimen of specimens)await aim(specimen,false);
  assert.equal(await raw(),consumed);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),history.key),history.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',receipts:record.receipts,exactColdRecovery:true,
    interruptedGatherUnchanged:true,historicalPreserved:true});
} catch(error) {
  report.error=String(error);
  throw error;
} finally {
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
