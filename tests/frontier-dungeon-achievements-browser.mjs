import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierDungeonForGenerator,worldGeneratorForFrontierDungeon} from '../src/veilreach-expansion/frontier-dungeon-catalog.mjs';
import {BLOCK,collides,raycast} from '../src/voxel.mjs';

const cases = [
  ['cloudwell-sounding-vault','sounding-recovered','The Fifth Sounding Recovered','Cloudwell Resonator'],
  ['lantern-basin-archive','after-the-keeper','After the Keeper','Lantern Basin Keeper Seal'],
  ['keel-ballast-vault','two-loaded-pans','Two Loaded Pans','Keel Ballast Measure'],
  ['cradle-refuge','quiet-sill-and-warning','Quiet Sill and Warning',null],
];
const selected=process.argv[2];
const chosen=selected?cases.filter(([slug])=>slug===selected):cases;
assert.ok(chosen.length,'Unknown dungeon test case');
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const seed=27206,prior={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4317/';
const results=[];

function grounded(world,[x,feet,z]) {
  return !collides(world,x+.5,feet,z+.5)&&collides(world,x+.5,feet-.002,z+.5);
}

async function run([slug,badge,badgeName,rewardName]) {
  const generator=worldGeneratorForFrontierDungeon(slug);
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator)),world=new Pack2LiveWorld(base);
  const plan=base.celestialFrontierDungeon,source=base.upperSourceProfile.sourceVersion;
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const page=await context.newPage();
  const report={seed,generator,source,slug,groundedTestStaging:true,errors:[]};
  results.push(report);
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:60000,polling:120});
  const tap=name=>page.getByRole('button',{name}).tap({timeout:30000});
  function read(generation) {
    return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
      const open=indexedDB.open(database);
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
        const tx=db.transaction(store),request=tx.objectStore(store).get(key);
        tx.oncomplete=()=>{db.close();resolve(request.result);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
  }
  async function receipt(generation,count) {
    const deadline=Date.now()+20000;
    for (;;) {
      const raw=await read(generation);
      if(raw&&JSON.parse(raw).revision>=count)return raw;
      assert.ok(Date.now()<deadline,'Missing committed '+generation+' revision '+count);
      await page.waitForTimeout(100);
    }
  }
  function ready() {
    return wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
      document.querySelector('#scene')?.dataset.mobWriter==='active',generator);
  }
  async function stage(point,aim) {
    assert.ok(grounded(world,point),point.join(','));
    await page.evaluate(({point,aim})=>{
      const game=window.__mythwroughtTest;
      game.teleportCave(...point);
      if(aim)game.aimAtStagedPoint(...aim);
    },{point,aim});
    await wait(([x,feet,z])=>{
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      return !p.creative&&p.onGround&&game.flightInfo().resident&&Math.abs(p.feet-feet)<.045&&
        Math.hypot(p.x-x-.5,p.z-z-.5)<.15;
    },point);
  }
  async function showAward() {
    await tap('Adventure Journal');
    const title=page.getByText(badgeName,{exact:true});
    await title.waitFor({timeout:25000});
    assert.equal(await title.count(),1);
    await page.getByRole('button',{name:'Close',exact:true}).tap();
  }
  async function saveAndReopenOffline() {
    await page.locator('#menu').tap();
    const advanced=page.locator('#advancedMenu');
    if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    await ready();
  }
  try {
    await page.addInitScript(({selection,key,save})=>{
      if(localStorage.getItem(selection)!==null)return;
      localStorage.setItem(selection,'179');
      localStorage.setItem(key,save);
    },prior);
    await page.goto(origin+'?alpha-preview&frontier-dungeon='+slug,{waitUntil:'domcontentloaded'});
    await wait(()=>Boolean(window.__mythwroughtTest));
    await page.locator('#menu').tap();
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').tap();
    await ready();
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    const awardGeneration='adventure:frontier-achievements';
    const absent=async()=>{
      const raw=await read(awardGeneration);
      assert.ok(!raw||!JSON.parse(JSON.parse(raw).state).includes('veilreach:achievement:'+badge));
    };
    let revision=0;
    if(!rewardName){
      report.stage='observe and recover the original trap warning';
      const trigger=plan.trap.trigger.find(point=>grounded(world,point));
      await stage(trigger);
      const warning=await receipt(source,++revision),entry=JSON.parse(warning).receipts[0];
      assert.equal(entry.request.source,'dungeon:trap-observed-verified');
      assert.equal(entry.claim,plan.trap.id);
      await absent();
      await saveAndReopenOffline();
      assert.equal(await read(source),warning);
      report.warning=JSON.parse(entry.outcome);
    }
    report.stage='solve original puzzle';
    if(plan.puzzle.kind==='weighted-pedestals'){
      const workshop=plan.rooms.find(room=>room.id===plan.puzzle.roomId);
      await stage(workshop.point);
      await tap('Inspect weighted pedestals');
      const empty=await read(source);
      assert.ok(!empty||JSON.parse(empty).revision===0);
      for(const index of plan.puzzle.target.slice(0,2)){
        const [x,y,z]=plan.puzzle.stations[index].cell,aim=[x+.5,y-.015,z+.5];
        const offsets=[[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1]];
        const from=offsets.map(([dx,dz])=>[x+dx,y,z+dz]).find(point=>{
          if(!grounded(world,point))return false;
          const eye=[point[0]+.5,point[1]+1.55,point[2]+.5];
          const hit=raycast(world,eye,aim.map((value,axis)=>value-eye[axis]),6);
          return hit?.hit.join()===[x,y-1,z].join()&&hit.adjacent.join()===[x,y,z].join();
        });
        assert.ok(from,'No grounded ray to the original weight socket');
        await stage(from,aim);
        await wait(target=>document.querySelector('#scene').dataset.targetBlock===target.join(','),[x,y-1,z]);
        await page.locator('#place').tap();
        await wait(cell=>window.__mythwroughtTest.block(...cell)===3,[x,y,z]);
        assert.ok(world.set(x,y,z,BLOCK.STONE));
      }
      await stage(workshop.point);
      await tap('Inspect weighted pedestals');
      await receipt(source,++revision);
    } else {
      for(const index of frontierDungeonForGenerator(generator).solution){
        await stage(plan.puzzle.stations[index].cell);
        const control=plan.puzzle.kind==='rune-sequence'?'Activate rune '+(index+1):
          plan.puzzle.kind==='paired-switches'?'Flip switch '+(index+1):'Turn '+(index+1)+' dial';
        await tap(new RegExp('^'+control+' · '));
        await receipt(source,++revision);
      }
    }
    const puzzle=JSON.parse(await receipt(source,revision));
    assert.equal(JSON.parse(puzzle.state).progress.solved,true);
    let history=puzzle;
    if(rewardName){
      await absent();
      report.stage='release original panel';
      const chamber=plan.rooms.find(room=>room.id===plan.secret),parent=plan.rooms.find(room=>room.id===plan.secretApproach.at(-1));
      const mid=[0,1,2].map(axis=>Math.floor((Math.min(...plan.door.map(cell=>cell[axis]))+
        Math.max(...plan.door.map(cell=>cell[axis])))/2));
      const dx=Math.sign(chamber.x-parent.x),dz=Math.sign(chamber.z-parent.z);
      const stand=plan.puzzle.kind==='weighted-pedestals'?[647,139,580]:
        [1,2,3].flatMap(distance=>[0,-1,1,-2,2].map(change=>
          [mid[0]-dx*distance,mid[1]+change,mid[2]-dz*distance])).find(point=>grounded(world,point));
      await stage(stand);
      await tap('Open concealed stone panel');
      await receipt(source,++revision);
      await absent();
      plan.projectDoors([chamber.id]);
      report.stage='claim original reward and check the Journal';
      await stage(chamber.point);
      await tap('Take '+rewardName);
      history=JSON.parse(await receipt(source,++revision));
      assert.deepEqual(JSON.parse(history.receipts.at(-1).outcome).awards,[{itemId:plan.reward.item,quantity:1}]);
    }
    const value=await receipt(awardGeneration,1),award=JSON.parse(value).receipts[0];
    assert.equal(award.claim,'veilreach:achievement:'+badge);
    const proof=JSON.parse(award.outcome);
    assert.equal(proof.puzzle.revision,puzzle.revision);
    if(rewardName)assert.equal(proof.reward.revision,history.revision);
    else assert.equal(proof.warning.revision,1);
    await showAward();
    report.stage='recover the same award offline';
    await saveAndReopenOffline();
    await showAward();
    assert.equal(await read(awardGeneration),value);
    assert.equal(await read(source),JSON.stringify(history));
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
    assert.deepEqual(report.errors,[]);
    Object.assign(report,{stage:'complete',award,puzzleRevision:puzzle.revision,
      ...(rewardName?{rewardRevision:history.revision}:{warningRevision:1}),
      exactOfflineRecovery:true,priorSavePreserved:true});
    console.log('Recovered',badgeName,'with its original receipts offline');
  } catch(error) {
    report.failure=error.message;
    report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
      target:document.querySelector('#scene')?.dataset.targetBlock,pose:window.__mythwroughtTest?.m5ObservedPose(),
      context:document.querySelector('#needlewalkRegisterAction')?.textContent})).catch(()=>null);
    throw error;
  } finally { await context.close(); }
}

try { for(const spec of chosen)await run(spec); }
finally {
  await writeFile(process.env.FRONTIER_DUNGEON_AWARDS_REPORT??'frontier-dungeon-awards-browser.json',
    JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
