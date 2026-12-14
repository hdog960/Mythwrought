import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCelestialFrontierSource} from '../src/veilreach-expansion/source.mjs';
import {gleamstepVent,windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {GLEAMSTEP_RUSH_ID} from '../src/veilreach/flora.mjs';
import {WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR,WORLD_ASCENSION_GLEAMSTEP_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR,WORLD_ASCENSION_NEEDLEWALK_GENERATOR,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR,
  WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR,WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR,
  WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR,WORLD_ASCENSION_LATTICE_SOUND_GENERATOR,
  WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR,WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR,WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR,WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR,WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR,worldGeneratorForFrontierSpillway,WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR,WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR} from '../src/environment-ground.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {V8_ACTIVE_KEY,V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {raycast} from '../src/voxel.mjs';
import {worldGeneratorForArchipelagoBotany} from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import {worldGeneratorForArchipelago} from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import {frontierDungeonForGenerator,frontierDungeonMapName,worldGeneratorForFrontierDungeon} from '../src/veilreach-expansion/frontier-dungeon-catalog.mjs';
import {frontierCavernForGenerator,frontierCavernName,worldGeneratorForFrontierCavern} from '../src/veilreach-expansion/frontier-cavern-catalog.mjs';
import {worldGeneratorForLandform} from '../src/veilreach-expansion/frontier-landform-catalog.mjs';
import {structureForWorldGenerator,worldGeneratorForStructure} from '../src/veilreach-expansion/frontier-structure-catalog.mjs';
import {frontierMajorLandmarkMapName} from '../src/veilreach-expansion/frontier-major-landmarks.mjs';
import {frontierFormationMapName,observeMountedFrontierFormation} from '../src/veilreach-expansion/frontier-formations.mjs';
import {worldGeneratorForArchipelagoForest} from '../src/veilreach-expansion/frontier-forest-catalog.mjs';
import {WINDCUT_KITE_MOLT_FLIGHT_HEIGHT} from '../src/veilreach-expansion/mounted-windcut-kite.mjs';
import {overlandStops,walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';
import {observeCloudwellSettlementInput as observeWillowfieldSettlementInput} from './helpers/cloudwell-settlement-input.mjs';

const catalogLayout=process.argv.find(argument=>argument.startsWith('--archipelago-layout='))?.split('=')[1]??null;
const forest=process.argv.find(arg=>arg.startsWith('--frontier-forest='))?.split('=')[1]??null;
const greenReturnPath=process.argv.find(arg=>arg.startsWith('--frontier-green-return='))?.split('=')[1];
const greenReturn=greenReturnPath?JSON.parse(await readFile(greenReturnPath,'utf8')):null;
if(greenReturn)assert.equal(forest,'windfold-renewal');
const treeRenewal=forest!==null&&process.argv.includes('--tree-renewal');
const treeProof=forest&&!greenReturn?JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v608-native-tree-harvest-route.json',import.meta.url),'utf8')):null;
const landform=process.argv.find(arg=>arg.startsWith('--frontier-landform='))?.split('=')[1]??null;
const structureId=process.argv.find(argument=>argument.startsWith('--frontier-structure='))?.split('=')[1]??null;
const frontierCave=process.argv.find(arg=>arg.startsWith('--frontier-cavern='))?.split('=')[1]??null;
const frontierDungeon=process.argv.find(arg=>arg.startsWith('--frontier-dungeon='))?.split('=')[1]??null;
const botany=process.argv.find(argument=>argument.startsWith('--frontier-botany='))?.split('=')[1]??null;
const harvestAwardPlanPath=process.argv.find(argument=>argument.startsWith('--frontier-harvest-awards='))?.split('=')[1];
const harvestAwardPlan=harvestAwardPlanPath?JSON.parse(await readFile(harvestAwardPlanPath,'utf8')):null;
if(harvestAwardPlan)assert.equal(harvestAwardPlan.layout,botany);
const botanicalYield=process.argv.find(argument=>argument.startsWith('--botanical-yield='))?.split('=')[1]??null;
const waxSealRoute=process.argv.includes('--frontier-wax-seal')?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v660-native-original-wax-seal-routes.json',import.meta.url),'utf8')):null;
const plateCourse=process.argv.includes('--frontier-slate-plates')?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v668-native-slate-plate-ingredients.json',import.meta.url),'utf8')):null;
const windowCourse=process.argv.includes('--frontier-wind-window')?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v684-native-wind-window-mordant-ingredients.json',import.meta.url),'utf8')):null;
const wedgeCourse=process.argv.includes('--frontier-bound-wedge')||plateCourse||windowCourse?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json',import.meta.url),'utf8')):null;
const harvestBotany=botany!==null&&(process.argv.includes('--harvest-botany')||botanicalYield!==null);
const botanistEvidence='../docs/developer-checkpoints/evidence/2026-12-12/';
const sourceBotanyRoute=botany&&!harvestAwardPlan?JSON.parse(await readFile(new URL(botanistEvidence+
  (botanicalYield?'v656-original-botanical-yields-native-routes.json':'v636-windfold-native-rare-plant-route.json'),import.meta.url),'utf8')):null;
const authoredYield=sourceBotanyRoute?.witnesses?.find(row=>row.resource==='veilreach:resource:'+botanicalYield);
if(botanicalYield)assert.ok(authoredYield?.route,'Expected a mounted native path to the selected botanical material');
const botanyRoute=authoredYield?{layout:'windfold-chain',witness:{...authoredYield,plant:authoredYield.id}}:sourceBotanyRoute;
if(botanyRoute)assert.equal(botanyRoute.layout,botany==='windfold-needlewalk'?'windfold-chain':botany);
const catalogGenerator=worldGeneratorForArchipelagoBotany(botany)??worldGeneratorForFrontierDungeon(frontierDungeon)??worldGeneratorForFrontierCavern(frontierCave)??worldGeneratorForStructure(structureId)??worldGeneratorForLandform(landform)??worldGeneratorForArchipelagoForest(forest)??worldGeneratorForArchipelago(catalogLayout);
if(treeProof)assert.equal(treeProof.id,forest);
if(catalogLayout!==null)assert.ok(catalogGenerator,'Expected an original archipelago layout');
const obsidianArg=process.argv.find(argument=>argument.startsWith('--obsidian-steps='));
const obsidian=obsidianArg!==undefined;
const cloudwellArg=process.argv.find(argument=>argument.startsWith('--cloudwell-ring='));
const tubeArg=process.argv.find(argument=>argument.startsWith('--cloudwell-tube='));
const fallArg=process.argv.find(argument=>argument.startsWith('--cloudwell-rim-fall='));
const fall=fallArg!==undefined;
const breakwaterArg=process.argv.find(argument=>argument.startsWith('--breakwater-wash='));
const breakwater=breakwaterArg!==undefined;
const frontierSpillway=breakwater?'breakwater-wash':process.argv.find(argument=>argument.startsWith('--frontier-spillway='))?.split('=')[1];
const spillwayGenerator=worldGeneratorForFrontierSpillway(frontierSpillway);
const spillwayInput=frontierSpillway?JSON.parse(await readFile(process.env.FRONTIER_SPILLWAY_ROUTES??process.env.BREAKWATER_ROUTE,'utf8')):null;
const spillwayRoute=Array.isArray(spillwayInput)?spillwayInput.find(row=>row.qualification===frontierSpillway):spillwayInput;
if(frontierSpillway)assert.ok(spillwayRoute&&spillwayGenerator,'A verified native spillway fixture is required');
const stockSpillwayPath=process.env.FRONTIER_SPILLWAY_STOCK_ROUTE;
let stockSpillway;
if(stockSpillwayPath){
  const bytes=await readFile(stockSpillwayPath);
  stockSpillway=JSON.parse(stockSpillwayPath.endsWith('.gz')?gunzipSync(bytes):bytes);
  assert.ok(spillwayRoute&&stockSpillway.forward.ok&&stockSpillway.reverse.ok&&stockSpillway.terrainAndPack2Exact);
  assert.deepEqual([stockSpillway.seed,stockSpillway.generator,stockSpillway.qualification,stockSpillway.approach],
    [spillwayRoute.seed,spillwayGenerator,frontierSpillway,spillwayRoute.approach]);
  assert.equal(createHash('sha256').update(JSON.stringify(stockSpillway.route)).digest('hex'),stockSpillway.routeSha256);
}
const breakwaterViewOnly=breakwater&&process.argv.includes('--breakwater-view-only');
const tube=fall||tubeArg!==undefined;
const cloudwell=tube||cloudwellArg!==undefined;
const archipelagoArg=process.argv.find(argument=>argument.startsWith('--windfold-archipelago='));
const cavernArg=process.argv.find(argument=>argument.startsWith('--windfold-cavern='));
const cavern=cavernArg!==undefined;
const latticeArg=process.argv.find(argument=>argument.startsWith('--lattice-sound='));
const groundcoverArg=process.argv.find(argument=>argument.startsWith('--lattice-groundcover='));
const groundcover=groundcoverArg!==undefined;
const wildlifeArg=process.argv.find(argument=>argument.startsWith('--lattice-wildlife='));
const wildlife=wildlifeArg!==undefined;
const frontierSurface=frontierDungeon?JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v616-cloudwell-original-surface-route.json',import.meta.url),'utf8')):null;
const lattice=wildlife||groundcover||latticeArg!==undefined;
const archipelago=Boolean(spillwayRoute)||catalogGenerator!==null||obsidian||cloudwell||lattice||cavern||archipelagoArg!==undefined;
const lensArg=process.argv.find(argument=>argument.startsWith('--gleamstep-lens='));
const lens=lensArg!==undefined;
const relayArg=process.argv.find(argument=>argument.startsWith('--needlewatch-relay='));
const vaultArg=process.argv.find(argument=>argument.startsWith('--needlewalk-vault='));
const vault=vaultArg!==undefined;
const verifyRelayInscription=vault&&process.argv.includes('--relay-inscription');
const verifyWarden=verifyRelayInscription&&process.argv.includes('--needlewatch-warden');
const verifyVaultTrap=vault&&process.argv.includes('--vault-trap');
const verifyVaultRegister=vault&&process.argv.includes('--vault-register');
const verifyVaultRelic=verifyVaultRegister&&process.argv.includes('--vault-relic');
const relay=vault||relayArg!==undefined;
const needlewalkArg=process.argv.find(argument=>argument.startsWith('--needlewalk='));
const needlewalk=relay||needlewalkArg!==undefined;
const hollowArg=process.argv.find(argument=>argument.startsWith('--hollow='));
const surveyedArg=process.argv.find(argument=>argument.startsWith('--surveyed='));
const needleSettles=botany==='windfold-needlewalk'&&process.argv.includes('--frontier-needle-settles');
const verifyAchievements=process.argv.includes('--frontier-achievements');
const sealedRegister=needleSettles||botany==='windfold-needlewalk'&&process.argv.includes('--frontier-sealed-register');
const readingNeedle=sealedRegister||botany==='windfold-needlewalk'&&process.argv.includes('--frontier-reading-needle');
const inspectRegister=process.argv.includes('--frontier-inspect-register');
const returnMark=readingNeedle||botany!==null&&process.argv.includes('--frontier-return-mark');
const springhareWitness=botany!==null&&process.argv.includes('--frontier-springhare')?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v680-native-skyroot-springhare.json',import.meta.url),'utf8')):null;
const windReader=botany!==null&&process.argv.includes('--frontier-wind-reader');
const kiteMolt=windReader||botany!==null&&process.argv.includes('--frontier-kite-molt');
const kiteWitness=botany!==null&&(kiteMolt||process.argv.includes('--frontier-kite'))?JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v688-native-windcut-kite.json',import.meta.url),'utf8')):null;
const surveyed=surveyedArg!==undefined||botany!==null&&(process.argv.includes('--frontier-survey')||returnMark);
const ordinarySurveyed=process.argv.includes('--ordinary-surveyed');
const randomSurveyed=process.argv.includes('--random-surveyed-world');
if(randomSurveyed)assert.ok(ordinarySurveyed);
const surveyedMapOnly=process.argv.includes('--surveyed-map-only');
const crewCordage=surveyed&&(process.argv.includes('--crew-cordage')||returnMark);
const surveyorLore=surveyed&&process.argv.includes('--surveyor-lore');
const returnRoute=surveyed&&(crewCordage||surveyorLore||process.argv.includes('--return-route'));
const underCrown=surveyed&&(returnRoute||process.argv.includes('--under-crown'));
const firstAscent=surveyed&&(underCrown||process.argv.includes('--first-ascent'));
const hollow=hollowArg!==undefined;
const seed=spillwayRoute?spillwayRoute.seed:catalogGenerator?27206:vault?Number(vaultArg.split('=')[1]):obsidian?Number(obsidianArg.split('=')[1]):fall?Number(fallArg.split('=')[1]):tube?Number(tubeArg.split('=')[1]):cloudwell?Number(cloudwellArg.split('=')[1]):wildlife?Number(wildlifeArg.split('=')[1]):groundcover?Number(groundcoverArg.split('=')[1]):lattice?Number(latticeArg.split('=')[1]):cavern?Number(cavernArg.split('=')[1]):archipelago?Number(archipelagoArg.slice('--windfold-archipelago='.length)):lens?Number(lensArg.slice('--gleamstep-lens='.length)):relay?Number(relayArg.slice('--needlewatch-relay='.length)):needlewalk?Number(needlewalkArg.slice('--needlewalk='.length)):hollow?Number(hollowArg.slice('--hollow='.length)):surveyed?Number(surveyedArg.slice('--surveyed='.length)):27206;
const surfaceLaunch=process.argv.includes('--surface-launch');
const ecology=process.argv.includes('--rush');
const fiber=process.argv.includes('--fiber');
const cordage=process.argv.includes('--cordage');
const renewal=process.argv.includes('--renew');
const updraftMap=process.argv.includes('--updraft-map');
const gleamstep=process.argv.includes('--gleamstep')||surveyed;
const generator=spillwayGenerator??catalogGenerator??(vault?WORLD_ASCENSION_NEEDLEWALK_VAULT_GENERATOR:underCrown?WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR:obsidian?WORLD_ASCENSION_OBSIDIAN_FAULT_GENERATOR:fall?WORLD_ASCENSION_CLOUDWELL_SPILLWAY_GENERATOR:tube?WORLD_ASCENSION_CLOUDWELL_TUBE_GENERATOR:cloudwell?WORLD_ASCENSION_CLOUDWELL_RING_GENERATOR:wildlife?WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR:groundcover?WORLD_ASCENSION_LATTICE_GROUNDCOVER_GENERATOR:lattice?WORLD_ASCENSION_LATTICE_SOUND_GENERATOR:cavern?WORLD_ASCENSION_WINDFOLD_CAVERN_GENERATOR:archipelago?WORLD_ASCENSION_WINDFOLD_ARCHIPELAGO_GENERATOR:lens?WORLD_ASCENSION_GLEAMSTEP_LENS_GENERATOR:relay?WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR:needlewalk?WORLD_ASCENSION_NEEDLEWALK_GENERATOR:hollow?WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR:surveyed?WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR:
  ecology?WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR:
  gleamstep?WORLD_ASCENSION_GLEAMSTEP_GENERATOR:WORLD_ASCENSION_CELESTIAL_FRONTIER_GENERATOR);
if(spillwayRoute)assert.equal(spillwayRoute.generator,generator);
if(ordinarySurveyed)assert.equal(generator,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR);
if(breakwater)assert.equal(seed,Number(breakwaterArg.split('=')[1]));
const source=surveyed||hollow||needlewalk||lens||archipelago?(()=>{
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  return {gate:base.celestialFrontierGate,ravine:base.celestialFrontierRavine,spur:base.celestialFrontierNeedlewalk,
    relay:base.celestialFrontierNeedlewatchRelay,vault:base.celestialFrontierNeedlewalkVault,
    lens:base.celestialFrontierLens,archipelago:base.celestialFrontierArchipelago,
    structure:base.celestialFrontierStructure,cavern:base.celestialFrontierCavern,groundcover:base.celestialFrontierGroundcover,
    dungeon:base.celestialFrontierDungeon,dungeonSource:base.upperSourceProfile,
    lanterncaps:base.celestialFrontierLanterncaps,world:base};
})():createCelestialFrontierSource(seed,{gleamstep,rushes:ecology});
const {x,z,floor}=gleamstep||ecology||lens?source.ravine:source.gate;
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
const page=await context.newPage();
if(springhareWitness)await page.clock.install();
const report={seed,generator,site:[x,floor,z],browser:browser.version(),errors:[]};
const output=process.env.WINDCUT_REPORT??join(tmpdir(),'mythwrought-windcut-browser.json');
async function saveProgress(){
  if(!(spillwayRoute||ordinarySurveyed)||!process.env.WINDCUT_REPORT)return;
  await writeFile(output+'.writing',JSON.stringify(report,null,2)+'\n');
  await rename(output+'.writing',output);
}
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:360000,polling:120});
const menu=()=>page.locator('#menu').click();
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
const turn=yaw=>page.evaluate(heading=>window.__mythwroughtTest.setOrientation(heading,0),yaw);
const readVaultRecord=(generationOverride)=>page.evaluate(({database,table,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    if(!db.objectStoreNames.contains(table)){db.close();resolve(undefined);return;}
    const transaction=db.transaction(table);
    const request=transaction.objectStore(table).get(key);
    transaction.oncomplete=()=>{db.close();resolve(request.result);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+seed,generator,generationOverride??(source.dungeon?source.dungeonSource:source.vault)?.sourceVersion])});

async function positionAtGroundedSource([x,feet,z]){
  await page.evaluate(({x,feet,z})=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetZ:z-Math.floor(z)}),{x,feet,z});
  await page.waitForFunction(({x,feet,z})=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.035&&Math.hypot(p.x-x,p.z-z)<.17&&
      window.__mythwroughtTest.flightInfo().resident;
  },{x,feet,z},{timeout:120000,polling:120});
}

async function positionAtMaterial(witness){
  await positionAtGroundedSource(witness.stance??[witness.body.x,witness.body.feet,witness.body.z]);
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),witness.aim);
  await page.waitForFunction(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),witness.cell,
    {timeout:120000,polling:120});
}

async function gatherAtNativeSite(witness){
  await positionAtMaterial(witness);
  const dig=page.locator('#dig'),cell=witness.cell;
  const progressed=async()=>{
    try{
      await page.waitForFunction(cell=>window.__mythwroughtTest.block(...cell)===0,cell,{timeout:7500,polling:100});
      return true;
    }catch(error){
      if(error.name!=='TimeoutError')throw error;
      return false;
    }
  };
  for(let attempt=0;attempt<6;attempt++){
    const state=await page.evaluate(cell=>({block:window.__mythwroughtTest.block(...cell),
      aimed:document.querySelector('#scene').dataset.targetBlock===cell.join(',')}),cell);
    if(state.block===0)break;
    assert.ok(state.aimed,'Native gathered cell lost its real aim: '+cell);
    await dig.tap();
    if(await progressed())break;
    const status=await page.locator('#status').textContent();
    console.log('Waiting for native material admission',cell.join(','),status);
    assert.ok(status.startsWith('Stand within reach of '),'Native material control did not settle: '+status);
    assert.ok(attempt<5,'Original gathered cell did not become physically admissible: '+cell);
  }
  const data=JSON.parse(await readVaultRecord('frontier-survival-v1')),receipt=data.receipts.at(-1);
  assert.deepEqual(JSON.parse(receipt.outcome).cell,witness.cell);
  console.log('Gathered',JSON.parse(receipt.outcome).itemId,'from native cell',witness.cell.join(','));
  return receipt;
}

function archipelagoRoundTrip({islands,spans}){
  const byId=new Map(islands.map(island=>[island.id,island])),covered=new Set();
  const course=[islands[0]];
  function visit(island){
    for(const span of spans){
      if(covered.has(span)||span.from!==island.id&&span.to!==island.id)continue;
      const next=byId.get(span.from===island.id?span.to:span.from);
      covered.add(span);
      course.push(next);
      visit(next);
      course.push(island);
    }
  }
  visit(islands[0]);
  assert.equal(covered.size,spans.length);
  return course;
}

async function holdForwardTo({x,z,ux,uz,margin=.15}){
  await page.keyboard.down('w');
  try{
    return await page.evaluate(({x,z,ux,uz,margin})=>new Promise(resolve=>{
      const deadline=performance.now()+100000;
      function sample(){
        const pose=window.__mythwroughtTest.m5ObservedPose();
        const reached=(x-pose.x)*ux+(z-pose.z)*uz<=margin;
        if(reached||performance.now()>=deadline){
          // Release in the game frame that reached the target so slow host polling cannot overshoot a narrow path.
          document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
          resolve(reached);
        }else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }),{x,z,ux,uz,margin});
  }finally{await page.keyboard.up('w');}
}
const walk=async(axis,target,yaw)=>{
  const initial=await pose(),sign=Math.sign(target-initial[axis]);
  await turn(yaw);
  if(archipelago||underCrown||vault){
    const ended=await holdForwardTo({x:axis==='x'?target:initial.x,z:axis==='z'?target:initial.z,
      ux:axis==='x'?sign:0,uz:axis==='z'?sign:0});
    const ending=await pose();
    assert.ok(ended&&!ending.creative&&Math.abs(ending[axis]-target)<.5,JSON.stringify({axis,target,ending}));
    return;
  }
  await page.keyboard.down('w');
  try{
    await page.waitForFunction(({axis,target,sign})=>
      sign*(window.__mythwroughtTest.m5ObservedPose()[axis]-target)>=0,{axis,target,sign},{timeout:120000});
  }catch(error){
    const ending=await pose();
    throw Error('Survival walk did not reach its station '+JSON.stringify({axis,target,initial,ending}),{cause:error});
  }finally{await page.keyboard.up('w');}
  const ending=await pose();
  assert.equal(ending.creative,false);
  assert.ok(Math.abs(ending[axis]-target)<.5,JSON.stringify({axis,target,ending}));
};
const oldKey=worldSlotKey(179),oldSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
const occupiedWorlds=randomSurveyed?[180,-743,19,-88,27051,27193].map(value=>
  [worldSlotKey(value),JSON.stringify({schema:1,seed:value,edits:[]})]):[];
if(randomSurveyed)assert.ok(occupiedWorlds.every(([key])=>key!==worldSlotKey(seed)));
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save,occupiedWorlds,randomSeed})=>{
    if(randomSeed!==null){
      const random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=values=>{
        if(values instanceof Int32Array&&values.length===1){
          values[0]=randomSeed;
          const attempts='ordinary-frontier-random-seed-requests';
          sessionStorage.setItem(attempts,String(Number(sessionStorage.getItem(attempts))+1));
          return values;
        }
        return random(values);
      };
    }
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
    for(const [slot,value] of occupiedWorlds)localStorage.setItem(slot,value);
  },{selection:SELECTED_SEED_KEY,key:oldKey,save:oldSave,occupiedWorlds,randomSeed:randomSurveyed?seed:null});
  const launch=ordinarySurveyed?'?alpha-preview':catalogGenerator?(botany?'?alpha-preview&frontier-botany='+encodeURIComponent(botany):
    frontierDungeon?'?alpha-preview&frontier-dungeon='+encodeURIComponent(frontierDungeon):
    frontierCave?'?alpha-preview&frontier-cavern='+encodeURIComponent(frontierCave):
    structureId?'?alpha-preview&frontier-structure='+encodeURIComponent(structureId):
    landform?'?alpha-preview&frontier-landform='+encodeURIComponent(landform):
    forest?'?alpha-preview&frontier-forest='+encodeURIComponent(forest):
    '?alpha-preview&frontier-archipelago='+encodeURIComponent(catalogLayout)):
    '?alpha-preview&frontier-qualification'+(vault?'=needlewalk-vault':underCrown?'=hollow-lanterncap':obsidian?'=obsidian-steps':frontierSpillway?'='+frontierSpillway:fall?'=cloudwell-rim-fall':tube?'=cloudwell-tube':cloudwell?'=cloudwell-ring':wildlife?'=lattice-wildlife':groundcover?'=lattice-groundcover':lattice?'=lattice-sound':cavern?'=windfold-cavern':archipelago?'=windfold-archipelago':lens?'=gleamstep-lens':relay?'=needlewatch-relay':needlewalk?'=needlewalk':hollow?'=hollow':surveyed?'=surveyed':
    ecology?'=gleamstep-ecology':gleamstep?'=gleamstep':'');
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/')+launch,{waitUntil:'domcontentloaded',timeout:240000});
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  if(ordinarySurveyed){
    assert.equal(await page.evaluate(async()=>{
      const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }),true);
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
  }
  await menu();
  if(randomSurveyed)await page.locator('#newWorld').click();
  else{
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').click();
  }
  const started=await page.waitForFunction(expected=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected;
  },generator,{timeout:480000,polling:150}).then(handle=>handle.jsonValue());
  assert.equal(started,true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  if(ordinarySurveyed){
    assert.equal(new URL(page.url()).search,launch);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    report.ordinarySurveyedAdmission={offline:true,plainPreview:true};
  }
  if(randomSurveyed){
    const requests=await page.evaluate(()=>Number(sessionStorage.getItem('ordinary-frontier-random-seed-requests')));
    assert.ok(requests>0);
    Object.assign(report.ordinarySurveyedAdmission,{randomSeedRequests:requests,stockNewWorld:true});
  }
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if(ordinarySurveyed)await saveProgress();
  console.log('Created',generator,randomSurveyed?'using the stock New World button':'using the ordinary seed control',report.build);
  if(spillwayRoute){
    report.stage='approach the original updraft';
    await saveProgress();
  }
  await menu();
  if(greenReturn){
    assert.equal(seed,greenReturn.seed);
    const start=await page.evaluate(()=>Date.now());
    await page.clock.setFixedTime(new Date(start));
    const key=V8_STORAGE_PREFIX+worldSlotKey(seed), awardScope='adventure:frontier-achievements';
    const readForest=()=>page.evaluate(async key=>{
      const {expandTerrainStorage}=await import('/src/terrain-save-runs.mjs');
      const record=JSON.parse(expandTerrainStorage(localStorage.getItem(key)));
      return {harvests:record.frontierTreeHarvests??[],renewals:record.frontierTreeRenewals??[]};
    },key);
    const block=cell=>page.evaluate(cell=>window.__mythwroughtTest.block(...cell),cell);
    await page.locator('#closeHelp').click();
    const original=[];
    for(const tree of greenReturn.found){
      report.stage='harvest the original basal trunk for '+tree.id;
      await positionAtMaterial({...tree.view,cell:tree.target});
      assert.notEqual(await block(tree.target),0);
      await page.locator('#dig').tap();
      await wait(cell=>window.__mythwroughtTest.block(...cell)===0,tree.target);
      const harvest=(await readForest()).harvests.find(row=>row.id===tree.id);
      assert.deepEqual(harvest.root,tree.root);
      assert.equal(harvest.sourceVersion,greenReturn.source);
      assert.equal(harvest.harvestedAt,start);
      original.push(harvest);
    }
    assert.equal((await readForest()).renewals.length,0);
    assert.equal(await readVaultRecord(awardScope),undefined);
    for(const [index,tree] of greenReturn.found.entries()){
      report.stage='observe original native renewal for '+tree.id;
      await positionAtGroundedSource(tree.view.stance);
      const due=start+tree.renewDays*SKY_DAY_MS;
      await page.clock.setFixedTime(new Date(due-1));
      await page.waitForTimeout(1500);
      assert.equal(await block(tree.target),0);
      await page.clock.setFixedTime(new Date(due));
      await wait(cell=>window.__mythwroughtTest.block(...cell)!==0,tree.target);
      const {renewals}=await readForest();
      assert.deepEqual(renewals[index],{...original[index],renewedAt:due});
      if(index<greenReturn.found.length-1)assert.equal(await readVaultRecord(awardScope).then(raw=>raw?JSON.parse(raw).revision:0),0);
    }
    const journal=page.getByRole('button',{name:'Adventure Journal',exact:true});
    const green=page.getByRole('region',{name:'Frontier achievements'}).getByRole('heading',{name:'Green Return',exact:true});
    await journal.click();
    await green.waitFor();
    const forestRecord=await readForest(), record=await readVaultRecord(awardScope);
    const [receipt]=JSON.parse(record).receipts;
    assert.equal(receipt.claim,'veilreach:achievement:green-return');
    assert.deepEqual(JSON.parse(receipt.outcome).trees,forestRecord.renewals);
    assert.deepEqual(forestRecord.harvests,[]);
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await journal.click();
    await green.waitFor();
    assert.deepEqual(await readForest(),forestRecord);
    assert.equal(await readVaultRecord(awardScope),record);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.greenReturn={receipt,renewals:forestRecord.renewals,exactCold:true};
    report.offline=true;
    report.pass=true;
    console.log('Earned the original Green Return award and recovered all three native renewals offline');
  }else if(harvestAwardPlan){
    const {starter=[],courses}=harvestAwardPlan;
    await page.locator('#closeHelp').click();
    if(starter.length){
      report.stage='craft the original Bound Wedge from its native ingredients';
      for(const source of starter)await gatherAtNativeSite(source);
      await menu();
      const advanced=page.locator('#advancedMenu');
      if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
      const inventory=page.locator('#frontierInventory');
      await inventory.getByRole('button',{name:'Craft Bound Wedge',exact:true}).tap();
      await inventory.getByText('1 × Bound Wedge',{exact:true}).waitFor();
      await inventory.getByRole('button',{name:'Equip Bound Wedge',exact:true}).tap();
      await page.locator('#closeHelp').click();
    }
    for(const {name,sources} of courses){
      report.stage='collect the two original sources for '+name;
      for(const source of sources)await gatherAtNativeSite(source);
    }
    const journal=page.getByRole('button',{name:'Adventure Journal',exact:true});
    const awards=page.getByRole('region',{name:'Frontier achievements'});
    const confirmAwards=async()=>{
      await journal.click();
      for(const {name} of courses)await awards.getByRole('heading',{name,exact:true}).waitFor();
    };
    await confirmAwards();
    const resourceGeneration='frontier-survival-v1', awardGeneration='adventure:frontier-achievements';
    const rawAwards=await readVaultRecord(awardGeneration), rawHarvest=await readVaultRecord(resourceGeneration);
    const {receipts}=JSON.parse(rawAwards), harvestReceipts=JSON.parse(rawHarvest).receipts;
    for(const {id,sources} of courses){
      const receipt=receipts.find(row=>row.claim==='veilreach:achievement:'+id);
      const {resources}=JSON.parse(receipt.outcome);
      assert.equal(resources.length,sources.length);
      for(const [index,row] of resources.entries()){
        assert.equal(row.claim,harvestReceipts[row.revision-1].claim);
        assert.deepEqual(JSON.parse(harvestReceipts[row.revision-1].outcome).cell,sources[index].cell);
      }
    }
    report.stage='recover the original harvest achievements from the installed cache';
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await confirmAwards();
    assert.equal(await readVaultRecord(awardGeneration),rawAwards);
    assert.equal(await readVaultRecord(resourceGeneration),rawHarvest);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.harvestAwards={receipts,exactCold:true};
    report.offline=true;
    report.pass=true;
    console.log('Recovered the exact original harvest achievements through stock Survival offline');
  }else if(ecology){
    const plant=[277,167,517];
    const inventory=page.locator('#frontierInventory');
    if(fiber||cordage||renewal)await inventory.waitFor({state:'attached',timeout:30000});
    const expectedStock=(item,quantity)=>wait(label=>document.querySelector('#frontierInventory li')?.textContent===label,
      `${quantity} × ${item}`);
    const plants=cordage?[plant,[277,166,520],[287,166,501]]:[plant];
    const mineRush=async(cell,closeMenu)=>{
      assert.equal(source.get(...cell),GLEAMSTEP_RUSH_ID);
      const target=await page.evaluate(({x,feet,cell})=>{
        const game=window.__mythwroughtTest;
        const pose=game.teleportCave(x,feet,cell[2]);
        const dx=cell[0]+.42-pose.x,dy=cell[1]+.5-pose.feet-1.55,dz=cell[2]+.47-pose.z;
        game.setOrientation(Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)));
        return game.heightTarget();
      },{x,feet:floor+1,cell});
      assert.deepEqual(target.hit,cell);
      if(closeMenu)await page.locator('#closeHelp').click();
      await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(',')&&
        window.__mythwroughtTest.flightInfo().resident,cell);
      await page.locator('#dig').click();
      await wait(cell=>window.__mythwroughtTest.block(...cell)===0,cell);
      return target;
    };
    for(const [index,cell] of plants.entries()){
      const target=await mineRush(cell,index===0);
      if(index===0)report.target=target;
      if(fiber||cordage||renewal)await expectedStock('Plant Fiber',index+1);
    }
    if(fiber){
      // Reproduce an interruption after the inventory receipt, before terrain save.
      assert.equal(await page.evaluate(({plant,id})=>{
        window.__mythwroughtTest.placeFixture(...plant,id);
        return window.__mythwroughtTest.block(...plant);
      },{plant,id:GLEAMSTEP_RUSH_ID}),GLEAMSTEP_RUSH_ID);
    }
    await menu();
    if(!await page.locator('#advancedMenu').evaluate(details=>details.open))
      await page.locator('#advancedMenu summary').click();
    if(cordage){
      const craft=inventory.getByRole('button',{name:'Craft Cordage'});
      await craft.click();
      await expectedStock('Cordage',1);
      assert.equal(await craft.isDisabled(),true);
      assert.equal(await inventory.locator('li').count(),1);
    }
    await page.locator('#save').click();
    if(renewal)await page.clock.setFixedTime(new Date(Date.now()+SKY_DAY_MS+5000));
    await context.setOffline(true);
    const response=await page.reload({waitUntil:'domcontentloaded'});
    assert.ok(response.fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    if(fiber)await expectedStock('Plant Fiber',1);
    if(cordage)await expectedStock('Cordage',1);
    if(renewal){
      await expectedStock('Plant Fiber',1);
      await wait(({cell,id})=>window.__mythwroughtTest.block(...cell)===id,{cell:plant,id:GLEAMSTEP_RUSH_ID});
      await menu();
      await mineRush(plant,true);
      await expectedStock('Plant Fiber',2);
      report.renewal={elapsedMs:SKY_DAY_MS,stockBeforeSecondCut:1,stockAfterSecondCut:2};
    }
    for(const cell of plants)assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),cell),0);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.plant=plant;
    if(fiber)report.fiberReceipt={quantity:1,recoveredMissingTerrainEdit:true};
    if(cordage)report.cordageReceipt={plants,quantity:1,fiberRemaining:0,recovered:true};
    report.offline=true;
    report.pass=true;
    console.log('Mined a naturally supported Gleamstep rush and reopened the edit offline');
  }else if(kiteWitness){
    const {species,approach,origins}=kiteWitness;
    const verifyHabitatReturn=botany==='windfold-needlewalk'&&process.argv.includes('--frontier-kite-return');
    assert.equal(generator,verifyHabitatReturn?'mythwrought-world-ascension-v93-windfold-needlewalk':kiteWitness.generator);
    const closer=page.locator('#closeHelp');
    const night=page.locator('#skySetNight'),day=page.locator('#skySetDay');
    const nativeWait=(fn,argument)=>page.waitForFunction(fn,argument,{timeout:95000,polling:120}).then(handle=>handle.jsonValue());
    async function perchAtApproach(){
      if(!await closer.isVisible())await menu();
      await night.click();
      await page.evaluate(([x,y,z])=>{
        const game=window.__mythwroughtTest;
        game.teleportCave(Math.floor(x),y,Math.floor(z));
        game.setOrientation(Math.PI,0);
      },approach);
      await closer.click();
      return nativeWait(species=>{
        const actors=window.__mythwroughtTest.frontierWildlife(species);
        return actors.length===2&&actors.every(actor=>actor.grounded&&actor.state!=='dormant')?
          actors.map(({origin})=>origin).sort((a,b)=>b[2]-a[2]):null;
      },species);
    }
    report.stage='observe the original Windcut Kite pair on native perches';
    const perches=await perchAtApproach();
    assert.deepEqual(perches,origins);
    await nativeWait(()=>Number(document.querySelector('#scene').dataset.mobActors)>=2&&
      Number(document.querySelector('#scene').dataset.mobDrawCalls)>0,true);
    if(verifyHabitatReturn){
      const actorEntries=()=>page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)
        .map(({id,origin,state})=>({id,origin,state})).sort((a,b)=>a.id.localeCompare(b.id)),species);
      const original=await actorEntries();
      assert.equal(original.length,2);
      report.stage='leave the original kite habitat beyond streaming';
      const {twig}=JSON.parse(await readFile(new URL(
        '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json',import.meta.url),'utf8'));
      await menu();
      await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z)),
        twig.stance);
      await closer.click();
      await nativeWait(id=>{
        const pair=window.__mythwroughtTest.frontierWildlife(id);
        return pair.length===2&&pair.every(actor=>actor.state==='dormant');
      },species);
      await page.waitForTimeout(13000);
      const dormant=await actorEntries();
      assert.deepEqual(dormant,original.map(actor=>({...actor,state:'dormant'})));
      report.stage='return to the original perches with the same habitat actors';
      assert.deepEqual(await perchAtApproach(),perches);
      const returned=await actorEntries();
      assert.deepEqual(returned.map(({id,origin})=>({id,origin})),original.map(({id,origin})=>({id,origin})));
      assert.ok(returned.every(actor=>actor.state!=='dormant'));
      report.habitatReturn={original,dormant,returned,sameActors:true};
    }
    await menu();
    await day.click();
    await closer.click();
    report.stage='observe the original pair take off over the sill';
    const flying=await nativeWait(({species,height})=>{
      const actors=window.__mythwroughtTest.frontierWildlife(species);
      return actors.length===2&&actors.every(actor=>actor.motionMode==='fly'&&actor.position[1]>actor.origin[1]+height)?
        actors.map(({origin,position})=>({origin,position})):null;
    },{species,height:kiteMolt?WINDCUT_KITE_MOLT_FLIGHT_HEIGHT:2});
    report.stage=kiteMolt?'collect both original molted quills after a grounded return':
      'observe the original kite flee a grounded approach';
    await menu();
    await night.click();
    await closer.click();
    await nativeWait(species=>{
      const actors=window.__mythwroughtTest.frontierWildlife(species);
      return actors.length===2&&actors.every(actor=>actor.grounded);
    },species);
    if(kiteMolt){
      const quill=page.getByRole('button',{name:'Collect molted quill',exact:true});
      const pickups=[];
      for(const [index,origin] of origins.entries()){
        const reached=await holdForwardTo({x:origin[0],z:origin[2]+.85,ux:0,uz:-1});
        const stance=await pose();
        assert.ok(reached&&stance.onGround&&!stance.creative);
        await quill.tap({timeout:45000});
        await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Collected Molted Kite Quill'),
          {},{timeout:45000,polling:120});
        const saved=JSON.parse(await readVaultRecord('frontier-survival-v1'));
        assert.equal(saved.receipts.length,index+1);
        const receipt=saved.receipts.at(-1);
        assert.deepEqual(JSON.parse(receipt.outcome).origin,origin);
        assert.equal(receipt.request.source,'harvest:foraging:windcut-kite-molt');
        pickups.push({origin,stance,receipt});
      }
      if(windReader){
        report.stage='gather the authentic Wind Reader material course';
        const [course,materials,instrument]=await Promise.all([
          'v696-native-wind-reader-course.json','v664-bound-wedge-quartz-native-course.json',
          'v684-native-wind-window-mordant-ingredients.json',
        ].map(name=>readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/'+name,import.meta.url),'utf8').then(JSON.parse)));
        assert.equal(course.generator,generator);
        for(const witness of [...course.twigs,...materials.shards,materials.fiber,course.fiber])await gatherAtNativeSite(witness);
        const advanced=page.locator('#advancedMenu'),inventory=page.locator('#frontierInventory');
        const openInventory=async()=>{
          await menu();
          if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
        };
        const craft=async (label,quantity=1)=>{
          await inventory.getByRole('button',{name:'Craft '+label,exact:true}).tap();
          await inventory.getByText(quantity+' × '+label,{exact:true}).waitFor();
        };
        await openInventory();
        await craft('Bound Wedge');
        await inventory.getByRole('button',{name:'Equip Bound Wedge',exact:true}).tap();
        await closer.click();
        for(const witness of [...instrument.quartz,...instrument.lichen,instrument.grit])await gatherAtNativeSite(witness);
        report.stage='assemble the original Wind Reader in the installed crafting menu';
        await openInventory();
        assert.equal(await inventory.getByRole('button',{name:'Craft Wind Reader',exact:true}).isDisabled(),true);
        for(const [label,quantity] of [['Wooden Peg',2],['Vane Fletching',1],['Stone Grit',3],
          ['Rime Sight Window',1],['Lichen Mordant',1],['Splitwood Slat',1],['Wind Reader',1]])await craft(label,quantity);
        const raw=await readVaultRecord('frontier-survival-v1'),record=JSON.parse(raw),stock=JSON.parse(record.state).inventory.stock;
        assert.equal(record.receipts.length,24);
        assert.deepEqual(stock,course.expected);
        assert.deepEqual(record.receipts.slice(-7).map(row=>JSON.parse(row.request.evidence).elapsedTicks),[5,12,7,24,18,9,23]);
        const {landing,relay}=course,vent=windcutVent(source.gate);
        const observeWind=async (witness,body)=>{
          report.stage='read the original Windcut updraft from '+witness.kind;
          if(!await closer.isVisible())await menu();
          await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),{
            offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z),
          }),body);
          await closer.click();
          await page.getByRole('button',{name:'Read wind',exact:true}).tap({timeout:90000});
          const text='Updraft rises '+Math.round(witness.rise)+' blocks';
          const label=witness.kind==='relay'?'Windcut Updraft '+witness.bearing+'° · '+text:text;
          await page.waitForFunction(want=>document.getElementById('status').textContent===want,label,{timeout:45000,polling:120});
          const standing=await pose();
          assert.ok(standing.onGround&&!standing.creative);
          return {label,standing};
        };
        const fromLift=await observeWind(landing,[vent.x,landing.point[1],vent.z]);
        const platform=[relay.point[0]+.5,relay.point[1],relay.point[2]+.5];
        const fromRelay=await observeWind(relay,platform);
        report.stage='recover the original Wind Reader and repeat its world reading offline';
        await context.setOffline(true);
        assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
        await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
        assert.equal(await readVaultRecord('frontier-survival-v1'),raw);
        const cold=await observeWind(relay,platform);
        assert.equal(cold.label,fromRelay.label);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
        assert.deepEqual(report.errors,[]);
        report.windReader={pickups,stock,receipts:record.receipts,fromLift,fromRelay,cold,exactCold:true};
        report.offline=true;
        report.pass=true;
        console.log('Crafted the original Wind Reader, read the updraft and Relay, and reopened all receipts offline');
      }else{
      report.stage='craft an original Wooden Peg and the Kite Vane';
      const {twig}=JSON.parse(await readFile(new URL(
        '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json',import.meta.url),'utf8'));
      await gatherAtNativeSite(twig);
      await menu();
      const advanced=page.locator('#advancedMenu');
      if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
      const inventory=page.locator('#frontierInventory');
      await inventory.getByText('2 × Molted Kite Quill',{exact:true}).waitFor();
      const vane=inventory.getByRole('button',{name:'Craft Vane Fletching',exact:true});
      assert.equal(await vane.isDisabled(),true);
      await inventory.getByRole('button',{name:'Craft Wooden Peg',exact:true}).tap();
      await inventory.getByText('2 × Wooden Peg',{exact:true}).waitFor();
      await vane.tap();
      await inventory.getByText('1 × Vane Fletching',{exact:true}).waitFor();
      await inventory.getByText('1 × Wooden Peg',{exact:true}).waitFor();
      const raw=await readVaultRecord('frontier-survival-v1'),record=JSON.parse(raw);
      assert.equal(record.receipts.length,5);
      assert.equal(JSON.parse(record.receipts[3].request.evidence).elapsedTicks,5);
      assert.equal(JSON.parse(record.receipts[4].request.evidence).elapsedTicks,12);
      assert.equal(record.receipts[4].request.source,'artifice:recipe:frontier-kite-vane');
      report.stage='recover two original molt receipts and the Vane Fletching offline';
      await context.setOffline(true);
      assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      assert.equal(await readVaultRecord('frontier-survival-v1'),raw);
      await wait(()=>[...document.querySelectorAll('#frontierInventory li')].some(item=>item.textContent==='1 × Vane Fletching'));
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.windcutMolt={pickups,flying,receipts:record.receipts,stock:JSON.parse(record.state).inventory.stock,exactCold:true};
      report.offline=true;
      report.pass=true;
      console.log('Collected both original kite molts and recovered the crafted Vane Fletching offline');
      }
    }else{
    const approached=await holdForwardTo({x:approach[0],z:origins[0][2]+2,ux:0,uz:-1});
    const standing=await pose();
    assert.ok(approached&&standing.onGround&&!standing.creative);
    const fled=await nativeWait(({id,originZ})=>{
      const actor=window.__mythwroughtTest.frontierWildlife(id).find(row=>row.origin[2]===originZ);
      return actor?.motionMode==='fly'&&actor.position[1]>actor.origin[1]+.7?actor.position:null;
    },{id:species,originZ:origins[0][2]});
    report.stage='reobserve both original perches after cold offline reopen';
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    const reopened=await perchAtApproach();
    assert.deepEqual(reopened,origins);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.windcutKite={perches,flying,fled,reopened};
    report.offline=true;
    report.pass=true;
    console.log('Observed both original Windcut Kites flying and returning to native perches offline');
    }
  }else if(springhareWitness){
    assert.equal(generator,springhareWitness.generator);
    const {species,center}=springhareWitness;
    async function dawnAtPairedSpurs(){
      if(!await page.locator('#closeHelp').isVisible())await menu();
      await page.locator('#skySetNight').click();
      await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z)),center);
      await page.locator('#closeHelp').click();
      await wait(()=>window.__mythwroughtTest.flightInfo().resident);
      await page.clock.fastForward(365000);
      const actor=await page.waitForFunction(({id,center})=>{
        const value=window.__mythwroughtTest.latticeWildlife();
        return value?.species.id===id&&value.grounded&&Math.hypot(value.origin[0]-center[0],value.origin[2]-center[2])<16?value:null;
      },{id:species,center},{timeout:45000,polling:120}).then(handle=>handle.jsonValue());
      report.springhareAdmission={origin:actor.origin,position:actor.position,grounded:actor.grounded,state:actor.state};
      console.log('Observed Springhare admission '+JSON.stringify(report.springhareAdmission));
      await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+.3,z),actor.position);
      await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.mobActors)>0&&
        Number(document.querySelector('#scene').dataset.mobDrawCalls)>0,{}, {timeout:30000,polling:120});
      report.springhareRendered=true;
      const samples=[];
      for(let frame=0;frame<16;frame++){
        await page.clock.fastForward(180);
        const sample=await page.evaluate(()=>{
          const value=window.__mythwroughtTest.latticeWildlife();
          return {actor:value,phase:Number(document.querySelector('#scene').dataset.skyClockPhaseMs)};
        });
        samples.push({p:sample.actor?.position,state:sample.actor?.state,phase:sample.phase});
        if(sample.actor&&Math.hypot(...sample.actor.position.map((coordinate,axis)=>coordinate-actor.origin[axis]))>.22)break;
      }
      report.springhareSamples=samples;
      const moving=await page.evaluate(()=>window.__mythwroughtTest.latticeWildlife());
      assert.ok(moving&&Math.hypot(...moving.position.map((coordinate,axis)=>coordinate-actor.origin[axis]))>.22,
        'Original actor must move from its native admission point');
      return {species:moving.species.id,origin:moving.origin,position:moving.position,grounded:moving.grounded,
        draws:Number(await page.locator('#scene').getAttribute('data-mob-draw-calls'))};
    }
    report.stage='observe the original Springhare at dawn and confirm daytime inactivity';
    const drawn=await dawnAtPairedSpurs();
    await menu();
    await page.locator('#skySetDay').click();
    await page.locator('#closeHelp').click();
    await wait(()=>window.__mythwroughtTest.latticeWildlife()===null);
    report.stage='reobserve the original native actor offline at dawn';
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    const reopened=await dawnAtPairedSpurs();
    assert.equal(reopened.species,drawn.species);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.springhare={drawn,reopened,dayInactive:true,controlledDawn:true};
    report.offline=true;
    report.pass=true;
    console.log('Observed original Springhare movement, daytime inactivity and native readmission offline');
  }else if(wedgeCourse){
    const {twig,shards,fiber,ore}=wedgeCourse;
    const tool='artifice:tool:bound-wedge',quartz='artifice:material:frontier-gleamstep-rime-quartz';
    assert.equal(generator,wedgeCourse.generator);
    assert.equal(seed,wedgeCourse.seed);
    await page.locator('#closeHelp').click();
    const collect=gatherAtNativeSite;
    report.stage='verify the original seam refuses a bare-handed strike';
    await positionAtMaterial(ore);
    await page.locator('#dig').tap();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Equip the Bound Wedge'),
      null,{timeout:30000,polling:120});
    assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),ore.cell),ore.host);

    report.stage='gather the original broken bough, exposed scree and renewable Rush';
    for(const witness of [twig,...shards])await collect(witness);
    const firstFiber=await collect(fiber),renewAt=JSON.parse(firstFiber.outcome).readyAt;
    await page.clock.setFixedTime(new Date(renewAt));
    await wait(({cell,block})=>window.__mythwroughtTest.block(...cell)===block,{cell:fiber.cell,block:fiber.block});
    await collect(fiber);

    report.stage='craft the original Bound Wedge and equip the owned tool';
    await menu();
    const advanced=page.locator('#advancedMenu');
    if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
    const inventory=page.locator('#frontierInventory');
    await inventory.getByText('3 × Flint Shard',{exact:true}).waitFor();
    await inventory.getByText('1 × Dry Twig',{exact:true}).waitFor();
    await inventory.getByText('2 × Plant Fiber',{exact:true}).waitFor();
    await inventory.getByRole('button',{name:'Craft Bound Wedge',exact:true}).tap();
    await inventory.getByText('1 × Bound Wedge',{exact:true}).waitFor();
    await inventory.getByRole('button',{name:'Equip Bound Wedge',exact:true}).tap();
    assert.equal(await inventory.getByRole('button',{name:'Unequip Bound Wedge',exact:true}).getAttribute('aria-pressed'),'true');
    await page.locator('#closeHelp').click();

    report.stage='extract original Gleamstep Rime Quartz with the equipped Wedge';
    const extracted=await collect(ore);
    const expectedStock={[tool]:1,[quartz]:1},checkedCells=[twig,...shards,fiber,ore].map(witness=>witness.cell);
    if(plateCourse){
      report.stage='extract two original Windcut Banded Slate deposits and an extra flint shard';
      const {knapping,markSlates}=plateCourse;
      assert.equal(plateCourse.generator,generator);
      for(const witness of [knapping,...markSlates]){
        await collect(witness);
        checkedCells.push(witness.cell);
      }
      report.stage='knap two Flint Flakes and cut one set of Survey Marker Plates';
      await menu();
      if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
      await inventory.getByText('2 × Windcut Banded Slate',{exact:true}).waitFor();
      await inventory.getByRole('button',{name:'Craft Flint Flake',exact:true}).tap();
      await inventory.getByText('2 × Flint Flake',{exact:true}).waitFor();
      await inventory.getByRole('button',{name:'Craft Survey Marker Plates',exact:true}).tap();
      await inventory.getByText('1 × Survey Marker Plates',{exact:true}).waitFor();
      await inventory.getByText('1 × Flint Flake',{exact:true}).waitFor();
      expectedStock['artifice:material:flint-flake']=1;
      expectedStock['artifice:material:frontier-survey-marker-plates']=1;
    }
    if(windowCourse){
      report.stage='gather original Rime Quartz, Sill Lichen and the flint for Stone Grit';
      const other=windowCourse.quartz.find(row=>row.cell.join(',')!==ore.cell.join(','));
      assert.ok(other&&windowCourse.generator===generator);
      for(const witness of [other,...windowCourse.lichen,windowCourse.grit]){
        await collect(witness);
        checkedCells.push(witness.cell);
      }
      report.stage='craft original Stone Grit, Rime Sight Window and Lichen Mordant';
      await menu();
      if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
      await inventory.getByRole('button',{name:'Craft Stone Grit',exact:true}).tap();
      await inventory.getByText('3 × Stone Grit',{exact:true}).waitFor();
      await inventory.getByRole('button',{name:'Craft Rime Sight Window',exact:true}).tap();
      await inventory.getByText('1 × Rime Sight Window',{exact:true}).waitFor();
      await inventory.getByRole('button',{name:'Craft Lichen Mordant',exact:true}).tap();
      await inventory.getByText('1 × Lichen Mordant',{exact:true}).waitFor();
      await inventory.getByText('1 × Stone Grit',{exact:true}).waitFor();
      delete expectedStock[quartz];
      Object.assign(expectedStock,{
        'artifice:material:stone-grit':1,'artifice:material:frontier-rime-sight-window':1,
        'artifice:material:frontier-lichen-mordant':1,
      });
    }
    const record=await readVaultRecord('frontier-survival-v1'),data=JSON.parse(record);
    assert.equal(data.receipts.length,windowCourse?15:plateCourse?13:8);
    assert.equal(data.receipts[6].request.source,'artifice:recipe:bound-wedge');
    assert.equal(JSON.parse(data.receipts[6].request.evidence).elapsedTicks,16);
    assert.equal(extracted.request.source,'harvest:mining:gleamstep-rime-quartz');
    assert.deepEqual(JSON.parse(data.state).inventory.stock,expectedStock);
    if(plateCourse){
      const [flake,plates]=data.receipts.slice(-2);
      assert.equal(flake.request.source,'artifice:recipe:flint-flake');
      assert.equal(plates.request.source,'artifice:recipe:frontier-split-slate-marks');
      assert.equal(JSON.parse(flake.request.evidence).elapsedTicks,8);
      assert.equal(JSON.parse(plates.request.evidence).elapsedTicks,20);
      report.slatePlates={flake,plates,expectedStock};
    }
    if(windowCourse){
      const receipts=data.receipts.slice(-3);
      assert.deepEqual(receipts.map(row=>row.request.source),[
        'artifice:recipe:stone-grit','artifice:recipe:frontier-cut-wind-window','artifice:recipe:frontier-lichen-dye']);
      assert.deepEqual(receipts.map(row=>JSON.parse(row.request.evidence).elapsedTicks),[7,24,18]);
      report.windWindow={receipts,expectedStock};
    }
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    assert.equal(await readVaultRecord('frontier-survival-v1'),record);
    assert.ok(await page.evaluate(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),
      checkedCells));
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.boundWedge={tool,quartz,extracted,record,stagedGroundedVisits:true,exactColdRecord:true};
    report.offline=true;
    report.pass=true;
    console.log('Crafted and equipped the Bound Wedge, extracted Gleamstep Rime Quartz and recovered the receipts offline');
  }else if(waxSealRoute){
    const {fiber,wax,ravine,oneSide}=waxSealRoute;
    assert.equal(generator,waxSealRoute.generator);
    assert.equal(seed,waxSealRoute.seed);
    assert.ok(oneSide&&[fiber,...wax].every(witness=>witness.side===oneSide));
    const vent=gleamstepVent(ravine,oneSide),lower=ravine.launches[oneSide<0?0:1];
    report.stage='ascend the original Gleamstep ravine lift';
    await page.evaluate(({vent,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(vent.x),lower,Math.floor(vent.z),
      {offsetZ:vent.z-Math.floor(vent.z)}),{vent,lower});
    await page.locator('#closeHelp').click();
    await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
    await page.locator('#scene').focus();
    await page.keyboard.down('Space');
    try{
      await wait(feet=>window.__mythwroughtTest.m5ObservedPose().feet>=feet-.02,vent.upper);
    }finally{await page.keyboard.up('Space');}
    const path=async points=>{
      for(const {x,feet,z} of points){
        const current=await pose(),dx=x-current.x,dz=z-current.z,distance=Math.hypot(dx,dz);
        if(distance>.12){
          await turn(Math.atan2(dx,dz));
          assert.ok(await holdForwardTo({x,z,ux:dx/distance,uz:dz/distance,margin:.065}));
        }
        await wait(({x,feet,z})=>{
          const p=window.__mythwroughtTest.m5ObservedPose();
          return p.onGround&&Math.abs(p.feet-feet)<.035&&Math.hypot(p.x-x,p.z-z)<.28;
        },{x,feet,z});
      }
    };
    report.stage='harvest the original Rush and two Crown Cushions along the native ravine';
    const ingredients=[];
    for(const witness of [fiber,...wax]){
      await path(witness.route);
      await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),witness.aim);
      await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),witness.cell);
      await page.locator('#dig').tap();
      await wait(cell=>window.__mythwroughtTest.block(...cell)===0,witness.cell);
      const settled=JSON.parse(await readVaultRecord('frontier-survival-v1'));
      ingredients.push(JSON.parse(settled.receipts.at(-1).outcome));
      await path(witness.route.slice(0,-1).reverse());
    }
    assert.deepEqual(ingredients.map(row=>row.cell),[fiber,...wax].map(row=>row.cell));
    report.stage='use the original Wax Seal handcraft recipe from the grounded player menu';
    await menu();
    const advanced=page.locator('#advancedMenu');
    if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
    const inventory=page.locator('#frontierInventory');
    const item='artifice:material:frontier-weather-sealant';
    const craft=inventory.getByRole('button',{name:'Craft Weather Sealant',exact:true});
    await inventory.getByText('1 × Plant Fiber',{exact:true}).waitFor();
    await inventory.getByText('2 × Crown Cushion Wax',{exact:true}).waitFor();
    await craft.tap();
    await inventory.getByText('1 × Weather Sealant',{exact:true}).waitFor();
    assert.equal(await craft.isDisabled(),true);
    const record=await readVaultRecord('frontier-survival-v1'),data=JSON.parse(record),receipt=data.receipts.at(-1);
    assert.equal(data.receipts.length,4);
    assert.equal(receipt.request.source,'artifice:recipe:frontier-wax-seal');
    assert.equal(JSON.parse(receipt.request.evidence).elapsedTicks,16);
    assert.deepEqual(JSON.parse(data.state).inventory.stock,{[item]:1});
    await page.locator('#save').click();
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    assert.equal(await readVaultRecord('frontier-survival-v1'),record);
    assert.ok(await page.evaluate(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),ingredients.map(row=>row.cell)));
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.waxSeal={ingredients,item,receipt,exactColdRecord:true,record};
    report.offline=true;
    report.pass=true;
    console.log('Crafted the original Weather Sealant and recovered it offline');
  }else if(archipelago&&!firstAscent&&!vault){
    const {approach,islands}=source.archipelago;
    const formationId=landform?'formation-'+landform:null;
    const formationName=frontierFormationMapName(formationId);
    const majorId=structureId?'major-'+structureId:null;
    const majorName=frontierMajorLandmarkMapName(majorId);
    const major=page.locator('#navLandmarkList option[value="'+majorId+'"]');
    const formation=page.locator('#navLandmarkList option[value="'+formationId+'"]');
    if(wildlife)await page.locator('#skySetDay').click();
    const marker=page.locator('#navLandmarkList option[value="frontier-archipelago-updraft"]');
    async function approachUpdraft(phase){
      if(!stockSpillway){
        await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
          {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),approach);
        await page.locator('#closeHelp').click();
        return;
      }

      await page.locator('#closeHelp').click();
      await wait(({x,feet,z})=>{
        const game=window.__mythwroughtTest,current=game.m5ObservedPose();
        return current.onGround&&!current.creative&&game.flightInfo().resident&&
          Math.hypot(current.x-x,current.feet-feet,current.z-z)<.14;
      },stockSpillway.spawn);
      const stock={phase,spawn:await pose(),routeSha256:stockSpillway.routeSha256,stops:[]};
      (report.stockApproaches??=[]).push(stock);
      report.stage='walk from ordinary spawn to the original updraft '+phase;
      await saveProgress();
      const settlementInput=breakwater&&seed===27206?await page.evaluateHandle(observeWillowfieldSettlementInput,{
        seed,site:'civ:surface-v1:27206:0:0',name:'Willowfield',
      }):null;
      try{
        for(const point of overlandStops(stockSpillway.route,[],true)){
          stock.stops.push({point,pose:await walkStockStop(page,point)});
          if(stock.stops.length%16===0)await saveProgress();
        }
        // This original updraft is offset from the last verified ground cell center.
        stock.updraft=breakwater?await walkStockStop(page,[approach.x,approach.lower,approach.z]):await pose();
      }finally{
        if(settlementInput){
          stock.settlementTransitions=await settlementInput.evaluate(observer=>observer.transitions).catch(()=>[]);
          await settlementInput.evaluate(observer=>observer.close()).catch(()=>{});
          await settlementInput.dispose().catch(()=>{});
        }
      }
      assert.ok(stock.settlementTransitions?.every(transition=>transition.posePreserved)??true,
        JSON.stringify(stock.settlementTransitions));
      assert.ok(Math.hypot(stock.updraft.x-approach.x,stock.updraft.feet-approach.lower,stock.updraft.z-approach.z)<.18);
      await saveProgress();
    }
    await approachUpdraft('before disconnect');
    async function witnessUpdraft(){
      const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
      await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+48,frame);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),'Archipelago Updraft');
      await page.locator('#closeExploration').click();
    }
    await wait(()=>document.querySelector('#status').textContent==='Archipelago Updraft · Jump to ascend');
    await witnessUpdraft();
    await page.locator('#jump').tap();
    await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.015,approach.upper);
    if(spillwayRoute){
      report.spillwayArrival=await pose();
      await saveProgress();
    }

    async function visitCavern(){
      const cave=source.cavern,headland=islands.at(-1),[mouthX,mouthY,mouthZ]=cave.approaches[0];
      const outer=[
        [headland.x+12,mouthY,mouthZ],
        [headland.x+12,mouthY,mouthZ+2],
        [mouthX,mouthY,mouthZ+2]
      ];
      const stations=[...outer,cave.approaches[0],...cave.walk,...outer.toReversed(),[headland.x,mouthY,headland.z]];
      const marker=page.locator('#navLandmarkList option[value="lee-root-gallery"]');
      report.cavern={cuts:cave.cuts.length,landmark:cave.landmark,reached:[]};
      for(const [x,feet,z] of stations){
        const initial=await pose(),dx=x+.5-initial.x,dz=z+.5-initial.z,length=Math.hypot(dx,dz);
        await turn(Math.atan2(dx,dz));
        const stopped=await holdForwardTo({x:x+.5,z:z+.5,ux:dx/length,uz:dz/length});
        assert.ok(stopped,JSON.stringify({target:[x,feet,z],initial,ending:await pose()}));
        const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
        await wait(last=>Number(document.querySelector('#scene').dataset.renderedFrames)>last+11,frame);
        const reached=await pose();
        assert.ok(reached.onGround&&!reached.creative&&Math.abs(reached.feet-feet)<.04&&
          Math.floor(reached.x)===x&&Math.floor(reached.z)===z,JSON.stringify({target:[x,feet,z],reached}));
        report.cavern.reached.push(reached);
        if(x===cave.landmark.point[0]&&feet===cave.landmark.point[1]&&z===cave.landmark.point[2]){
          const observedFrames=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
          await wait(last=>Number(document.querySelector('#scene').dataset.renderedFrames)>last+36,observedFrames);
          await page.locator('#miniMapButton').click();
          assert.equal(await marker.textContent({timeout:10000}),'Lee-root Gallery');
          await page.locator('#closeExploration').click();
        }
      }
      console.log('Walked into Lee-root Gallery, discovered its chamber and returned through its original mouth');
    }
    async function visitCloudwellTube(){
      const {cavern}=source, crown=islands[2];
      const {approaches,landmark}=cavern;
      const center=[crown.x,crown.floor+1,crown.z];
      const east=[center,[crown.x,center[1],crown.z+2],[approaches[0][0],center[1],crown.z+2],approaches[0]];
      const south=[approaches[1],[crown.x-2,center[1],approaches[1][2]],[crown.x-2,center[1],crown.z],center];
      const circuit=[...east,...cavern.walk,...south.slice(1)];
      const marker=page.locator('#navLandmarkList option[value="cloudwell-tube"]');
      const arrived=[];
      for(const [x,feet,z] of [...circuit.slice(1),...circuit.toReversed().slice(1)]){
        const initial=await pose(),dx=x+.5-initial.x,dz=z+.5-initial.z,length=Math.hypot(dx,dz);
        await turn(Math.atan2(dx,dz));
        const stopped=await holdForwardTo({x:x+.5,z:z+.5,ux:dx/length,uz:dz/length,margin:.105});
        assert.ok(stopped,JSON.stringify({target:[x,feet,z],initial,ending:await pose()}));
        const reached=await wait(([x,feet,z])=>{
          const current=window.__mythwroughtTest.m5ObservedPose();
          return current.onGround&&!current.creative&&Math.abs(current.feet-feet)<.04&&
            Math.floor(current.x)===x&&Math.floor(current.z)===z?current:null;
        },[x,feet,z]).then(handle=>handle.jsonValue());
        arrived.push(reached);
        if(x===landmark.point[0]&&feet===landmark.point[1]&&z===landmark.point[2]){
          const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
          await wait(last=>Number(document.querySelector('#scene').dataset.renderedFrames)>last+36,frame);
          await page.locator('#miniMapButton').click();
          assert.equal(await marker.textContent({timeout:10000}),'Cloudwell Tube');
          await page.locator('#closeExploration').click();
        }
      }
      report.tube={landmark,cutCells:cavern.cuts.length,arrived};
      console.log('Walked through both original Cloudwell Tube mouths in both directions and recorded its native chamber');
    }

    async function visitObsidianFault(){
      const {cavern}=source, riser=islands[1];
      const [mouthX,rim,mouthZ]=cavern.approaches[0];
      const rimTurns=[[riser.x+8,rim,mouthZ],[riser.x+8,rim,mouthZ+2],[mouthX,rim,mouthZ+2]];
      const route=[...rimTurns,cavern.approaches[0],...cavern.walk,...rimTurns.toReversed(),[riser.x,rim,riser.z]];
      const observed=page.locator('#navLandmarkList option[value="steps-fault"]');
      const reached=[];
      for(const [x,feet,z] of route){
        const initial=await pose(),dx=x+.5-initial.x,dz=z+.5-initial.z,length=Math.hypot(dx,dz);
        await turn(Math.atan2(dx,dz));
        const stopped=await holdForwardTo({x:x+.5,z:z+.5,ux:dx/length,uz:dz/length,margin:.09});
        assert.ok(stopped,JSON.stringify({target:[x,feet,z],initial,ending:await pose()}));
        const current=await wait(([x,feet,z])=>{
          const stance=window.__mythwroughtTest.m5ObservedPose();
          return stance.onGround&&!stance.creative&&Math.abs(stance.feet-feet)<.04&&
            Math.floor(stance.x)===x&&Math.floor(stance.z)===z?stance:null;
        },[x,feet,z]).then(handle=>handle.jsonValue());
        reached.push(current);
        if(cavern.landmark.point.every((value,index)=>value===[x,feet,z][index])){
          const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
          await wait(last=>Number(document.querySelector('#scene').dataset.renderedFrames)>last+36,frame);
          await page.locator('#miniMapButton').click();
          assert.equal(await observed.textContent({timeout:10000}),'Obsidian Steps Fault');
          await page.locator('#closeExploration').click();
        }
      }
      report.fault={landmark:cavern.landmark,cutCells:cavern.cuts.length,reached};
      console.log('Walked the original fault galleries and recorded the grounded chamber');
    }

    report.islands=[];


    if(fall||spillwayRoute){
      report.stage='walk to the original mounted spillway';
      const watercourse=source.world.celestialFrontierSpillway;
      const cells=[watercourse.feed,...watercourse.drop];
      const nativeWater=spillwayRoute?new Pack2LiveWorld(source.world):null;
      function originalViewPoint(stance,{point:aimed,hit:wanted}){
        const eye=[stance.x,stance.feet+1.55,stance.z];
        // The stock approach can stop within a fraction of its native
        // waypoint. Find a face sample on the same original fall cell.
        const point=[aimed,...[.5,.75,.25,.9,.1].map(height=>[aimed[0],wanted[1]+height,aimed[2]])]
          .find(sample=>{
            const ray=sample.map((value,axis)=>value-eye[axis]);
            const hit=raycast(nativeWater,eye,ray,Math.hypot(...ray)+.03,{includeNaturalPack2Water:true});
            return hit?.hit.every((value,axis)=>value===wanted[axis]);
          });
        assert.ok(point,JSON.stringify({stance,aimed,wanted}));
        return point;
      }
      async function approachSurveyedSpillway(){
        const {course,route,view}=spillwayRoute;
        assert.deepEqual(course,watercourse);
        const crossing=spillwayRoute.islands?spillwayRoute.islands.map(id=>islands.find(island=>island.id===id)):islands.slice(0,3);
        for(const island of crossing){
          assert.ok(island);
          const initial=await pose();
          const axis=Math.abs(island.x+.5-initial.x)>=Math.abs(island.z+.5-initial.z)?'x':'z';
          const direction=Math.sign(island[axis]+.5-initial[axis]);
          await walk(axis,island[axis]+.5,axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI);
          const stance=await pose();
          assert.ok(stance.onGround&&!stance.creative&&Math.abs(stance.feet-island.floor-1)<.04);
          report.islands.push({id:island.id,pose:stance});
          await saveProgress();
        }
        for(let i=1;i<route.length;i++){
          const [x,feet,z]=route[i];
          const [beforeX,,beforeZ]=route[i-1];
          const next=route[i+1];
          if(next&&x-beforeX===next[0]-x&&z-beforeZ===next[2]-z)continue;
          if(x!==beforeX)await walk('x',x+.5,Math.sign(x-beforeX)*Math.PI/2);
          else await walk('z',z+.5,z>beforeZ?0:Math.PI);
          await page.waitForFunction(([x,feet,z])=>{
            const stance=window.__mythwroughtTest.m5ObservedPose();
            return stance.onGround&&!stance.creative&&Math.abs(stance.feet-feet)<.04&&
              Math.hypot(stance.x-x-.5,stance.z-z-.5)<.4;
          },[x,feet,z],{timeout:30000});
        }
        return view.point;
      }
      async function approachRimFall(){
        const [shelf,terraces,crown]=islands;
        await walk('x',shelf.x+.5,Math.PI/2);
        await walk('x',terraces.x+.5,Math.PI/2);
        await walk('z',crown.z+.5,0);
        await walk('z',608.5,0);
        await walk('x',570.5,Math.PI/2);
        await walk('z',627.5,0);
        return [572.5,152.5,631.5];
      }
      async function witnessFall(){
        let point=await (spillwayRoute?approachSurveyedSpillway():approachRimFall());
        const stance=await pose();
        const expectedFeet=spillwayRoute?spillwayRoute.route.at(-1)[1]:152;
        assert.ok(stance.onGround&&!stance.creative&&Math.abs(stance.feet-expectedFeet)<.04);
        if(nativeWater)point=originalViewPoint(stance,spillwayRoute.view);
        await page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
        const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
        await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+2,frame);
        await page.waitForFunction(()=>Number(document.querySelector('#scene').dataset.waterSections)>0,
          undefined,{timeout:45000,polling:120});
        const blocks=await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),cells);
        assert.ok(blocks.every(id=>id===76),JSON.stringify({cells,blocks}));
        const scene=await page.locator('#scene').evaluate(canvas=>({waterSections:Number(canvas.dataset.waterSections),
          waterCulled:Number(canvas.dataset.veilreachWaterCulled),
          upperGpuOwners:Number(canvas.dataset.upperGpuOwners),loadedChunks:Number(canvas.dataset.loadedChunks),
          glError:canvas.getContext('webgl2').getError()}));
        assert.ok(scene.waterSections>scene.waterCulled&&scene.upperGpuOwners<=8&&scene.loadedChunks<=25&&scene.glError===0);
        return {stance,scene,blocks,point};
      }
      const original=await witnessFall();
      if(breakwater&&process.env.BREAKWATER_IMAGE)await page.screenshot({path:process.env.BREAKWATER_IMAGE});
      if(spillwayRoute&&process.env.FRONTIER_SPILLWAY_PICTURES){
        const pictures=process.env.FRONTIER_SPILLWAY_PICTURES;
        await mkdir(pictures,{recursive:true});
        await page.screenshot({path:join(pictures,frontierSpillway+'.png')});
        if(frontierSpillway==='outwash-twin-bank'){
          for(const [label,cell] of [['lip',spillwayRoute.visibleFall[0]],['receiver',spillwayRoute.visibleFall.at(-1)]]){
            const point=originalViewPoint(original.stance,cell);
            await page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
            const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
            await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+2,frame);
            await page.screenshot({path:join(pictures,frontierSpillway+'-'+label+'.png')});
          }
        }
      }
      report.waterfall={id:watercourse.id,cells,original};
      await saveProgress();
      if(!breakwaterViewOnly){
        report.stage='reopen and walk to the original spillway offline';
        await context.setOffline(true);
        assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
        await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
        await menu();
        await approachUpdraft('offline');
        if(stockSpillway)assert.equal(await page.evaluate(()=>navigator.onLine),false);
        await witnessUpdraft();
        await page.locator('#jump').tap();
        await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.015,approach.upper);
        report.waterfall.reopened=await witnessFall();
        report.offline=true;
      }
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.stage='complete';
      report.pass=true;
      console.log('Walked to '+watercourse.id+' and observed its original physical water and renderer'+
        (report.offline?' offline':' from the grounded view'));
    }else if(wildlife){
      const species='frontier-verdant-driftstilt',origin=[499.5,145,521.5];
      async function observeFauna(){
        await walk('x',islands[0].x+.5,Math.PI/2);
        const actor=await wait(({id,origin})=>{
          const value=window.__mythwroughtTest.latticeWildlife();
          return value?.species.id===id&&value.grounded&&value.origin.every((coordinate,axis)=>coordinate===origin[axis])?value:null;
        },{id:species,origin}).then(handle=>handle.jsonValue());
        const moving=await wait(previous=>{
          const value=window.__mythwroughtTest.latticeWildlife();
          return value?.grounded&&Math.hypot(...value.position.map((coordinate,axis)=>coordinate-previous[axis]))>.22?value:null;
        },actor.position).then(handle=>handle.jsonValue());
        await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+.65,z),moving.position);
        await wait(()=>Number(document.querySelector('#scene').dataset.mobActors)>0&&
          Number(document.querySelector('#scene').dataset.mobDrawCalls)>0);
        return {species:moving.species.id,origin:moving.origin,position:moving.position,grounded:moving.grounded,
          draws:Number(await page.locator('#scene').getAttribute('data-mob-draw-calls'))};
      }
      const drawn=await observeFauna();
      await menu();
      await page.locator('#skySetNight').click();
      await page.locator('#closeHelp').click();
      await wait(()=>window.__mythwroughtTest.latticeWildlife()===null);
      await menu();
      await page.locator('#skySetDay').click();
      await page.locator('#closeHelp').click();
      await wait(()=>window.__mythwroughtTest.latticeWildlife()?.grounded===true);
      await context.setOffline(true);
      assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:90000});
      await menu();
      await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
        {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),approach);
      await page.locator('#closeHelp').click();
      await wait(()=>document.querySelector('#status').textContent==='Archipelago Updraft · Jump to ascend');
      await page.locator('#jump').tap();
      await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.015,approach.upper);
      const reopened=await observeFauna();
      assert.deepEqual(reopened.origin,drawn.origin);
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.wildlife={drawn,reopened,nightInactive:true};
      report.offline=true;
      report.pass=true;
      console.log('Observed the original Driftstilt walking, verified its night inactivity and reobserved it offline');
    }else if(groundcover){
      const plant=[493,144,512];
      const placed=source.groundcover.find(({cell})=>cell.every((value,axis)=>value===plant[axis]));
      assert.equal(placed.plant.id,'veilreach:flora:seep-paddlewort');
      assert.equal(source.groundcover.length,60);
      await walk('x',islands[0].x+.5,Math.PI/2);
      await walk('x',494.5,-Math.PI/2);
      const stance=await pose();
      assert.ok(stance.onGround&&!stance.creative&&Math.abs(stance.feet-144)<.04);
      await page.evaluate(()=>window.__mythwroughtTest.aimAtStagedPoint(493.52,144.24,512.53));
      await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),plant);
      const registered=await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),plant);
      assert.equal(registered,449);
      await page.locator('#dig').tap();
      await wait(cell=>window.__mythwroughtTest.block(...cell)===0,plant);
      await menu();
      const advanced=page.locator('#advancedMenu');
      if(await advanced.getAttribute('open')===null)await advanced.locator('summary').click();
      await page.locator('#save').click();
      await page.getByText('World edits verified and saved',{exact:true}).waitFor();
      await context.setOffline(true);
      assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),plant),0);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),'Archipelago Updraft');
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.groundcover={id:placed.plant.id,registered,plant,stance,total:source.groundcover.length,
        species:new Set(source.groundcover.map(row=>row.plant.id)).size};
      report.pass=true;
      report.offline=true;
      console.log('Mined the original rooted Seep Paddlewort and recovered its edit and Updraft marker offline');
    }else{
      const course=catalogGenerator?archipelagoRoundTrip(source.archipelago):
        tube?[0,1,2,1,0].map(index=>islands[index]):cloudwell?[0,1,2,3,0,3,2,1,0].map(index=>islands[index]):lattice?[0,1,2,5,4,3,0,1,4,1,0].map(index=>islands[index]):[...islands,...islands.slice(0,-1).toReversed()];
      for(const island of course){
        const current=await pose();
        const axis=Math.abs(island.x+.5-current.x)>=Math.abs(island.z+.5-current.z)?'x':'z';
        const target=island[axis]+.5,sign=Math.sign(target-current[axis]);
        const yaw=axis==='x'?Math.PI/2*sign:sign>0?0:Math.PI;
        await walk(axis,target,yaw);
        const reached=await pose();
        assert.ok(reached.onGround&&Math.abs(reached.feet-island.floor-1)<.04);
        report.islands.push({id:island.id,pose:reached});
        console.log('Reached archipelago island',island.id);
        if(treeProof?.reached.island===island.id&&!report.tree){
          report.stage='harvest the original rooted Step Birch';
          const tree=treeProof.reached;
          async function trunkTrail(points){
            for(const [x,feet,z] of points){
              const current=await pose(),dx=x-current.x,dz=z-current.z,length=Math.hypot(dx,dz);
              if(length>.13){
                await turn(Math.atan2(dx,dz));
                assert.ok(await holdForwardTo({x,z,ux:dx/length,uz:dz/length,margin:.08}));
              }
              await wait(([x,feet,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
                return p.onGround&&Math.abs(p.feet-feet)<.055&&Math.hypot(x-p.x,z-p.z)<.3;
              },[x,feet,z]);
            }
          }
          await trunkTrail(tree.trail.slice(1));
          await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),tree.aim);
          await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),tree.basal);
          assert.deepEqual(await page.evaluate(cells=>cells.map(([x,y,z])=>window.__mythwroughtTest.block(x,y,z)),tree.cells),
            tree.cells.map(cell=>cell[3]));
          await page.locator('#dig').tap();
          await wait(cells=>cells.every(([x,y,z])=>window.__mythwroughtTest.block(x,y,z)===0),tree.cells);
          report.tree={id:tree.id,basal:tree.basal,cells:tree.cells.length,trail:tree.trail.length};
          if(treeRenewal){
            report.stage='wait out the original Step Birch renewal interval';
            const key=V8_STORAGE_PREFIX+worldSlotKey(seed);
            const receipt=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).frontierTreeHarvests?.[0],key);
            assert.equal(receipt.id,tree.id);
            assert.deepEqual(receipt.root,tree.root);
            const native=source.world.celestialFrontierTrees.find(row=>row.id===tree.id&&row.root.every((coordinate,i)=>coordinate===tree.root[i]));
            const due=receipt.harvestedAt+native.renewDays*SKY_DAY_MS;
            await page.clock.setFixedTime(new Date(due-1));
            await page.waitForTimeout(1800);
            assert.ok(await page.evaluate(cells=>cells.every(([x,y,z])=>window.__mythwroughtTest.block(x,y,z)===0),tree.cells));
            await page.clock.setFixedTime(new Date(due));
            await wait(cells=>cells.every(([x,y,z,id])=>window.__mythwroughtTest.block(x,y,z)===id),tree.cells);
            const renewed=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
            assert.equal(renewed.frontierTreeHarvests,undefined);
            assert.ok(tree.cells.every(cell=>!renewed.edits.some(edit=>cell.slice(0,3).every((coordinate,i)=>coordinate===edit[i]))));
            report.tree.renewal={harvestedAt:receipt.harvestedAt,due,days:native.renewDays,cells:tree.cells.length};
          }
          await page.evaluate(()=>document.activeElement?.blur());
          await trunkTrail(tree.trail.slice(0,-1).reverse());
        }
        if(source.structure&&!report.structure&&structureForWorldGenerator(generator).island===island.id){
          report.stage='walk the original structure and read its inscription';
          const plan=source.structure;
          const read=page.getByRole('button',{name:'Read inscription',exact:true});
          assert.equal(await read.isVisible(),false);
          async function reachStructurePoint([x,y,z]){
            const current=await pose();
            const axis=Math.abs(x+.5-current.x)>=Math.abs(z+.5-current.z)?'x':'z';
            const target=(axis==='x'?x:z)+.5;
            const direction=Math.sign(target-current[axis]);
            if(Math.abs(target-current[axis])>.16)await walk(axis,target,axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI);
            const reached=await pose();
            assert.ok(reached.onGround&&Math.abs(reached.feet-y)<.035&&Math.abs(reached.x-x-.5)<.36&&
              Math.abs(reached.z-z-.5)<.36,JSON.stringify({reached,point:[x,y,z]}));
            return reached;
          }
          await reachStructurePoint(plan.approach);
          let witness;
          for(const cell of plan.walk){
            const reached=await reachStructurePoint(cell);
            if(!cell.every((value,axis)=>value===plan.point[axis]))continue;
            await read.waitFor({timeout:30000});
            await read.tap();
            await wait(text=>document.querySelector('#status')?.textContent===text,plan.inscription);
            witness=reached;
            await page.evaluate(()=>document.activeElement?.blur());
            if(majorName){
              await page.locator('#miniMapButton').click();
              assert.equal(await major.textContent({timeout:15000}),majorName);
              await page.locator('#closeExploration').click();
            }
          }
          assert.ok(witness);
          await reachStructurePoint([island.x,island.floor+1,island.z]);
          await read.waitFor({state:'hidden'});
          report.structure={id:plan.id,witness,inscription:plan.inscription,majorName,route:plan.walk.length};
        }
        if(frontierCave&&!report.frontierCave&&frontierCavernForGenerator(generator).island===island.id){
          report.stage='walk the original protected cave and discover its landmark';
          const cave=source.cavern;
          const name=frontierCavernName(frontierCave);
          async function cavePoint([x,feet,z]){
            const current=await pose(),dx=x+.5-current.x,dz=z+.5-current.z,distance=Math.hypot(dx,dz);
            if(distance>.13){
              await turn(Math.atan2(dx,dz));
              assert.ok(await holdForwardTo({x:x+.5,z:z+.5,ux:dx/distance,uz:dz/distance,margin:.07}));
            }
            await wait(([x,feet,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
              return p.onGround&&Math.abs(p.feet-feet)<.04&&Math.hypot(x+.5-p.x,z+.5-p.z)<.32;
            },[x,feet,z]);
          }
          const surface=frontierCave==='skyroot-throat'?JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v620-skyroot-original-surface-course.json',import.meta.url),'utf8')):null;
          const surfaceCell=([x,feet,z])=>[Math.floor(x),feet,Math.floor(z)];
          if(surface){
            assert.equal(surface.generator,generator);
            for(const point of surface.approach.turns.slice(1))await cavePoint(surfaceCell(point));
          }else await cavePoint(cave.approaches[0]);
          let observed=null;
          for(const point of cave.walk){
            await cavePoint(point);
            if(!point.every((value,axis)=>value===cave.landmark.point[axis]))continue;
            const before=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
            await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+32,before);
            await page.locator('#miniMapButton').click();
            assert.equal(await page.locator('#navLandmarkList option[value="'+frontierCave+'"]').textContent({timeout:15000}),name);
            await page.locator('#closeExploration').click();
            observed=await pose();
          }
          assert.ok(observed?.onGround);
          report.frontierCave={id:cave.id,name,observed,cuts:cave.cuts.length,course:cave.walk.length};
          report.stage='walk the original cave’s supported surface return';
          if(surface){
            for(const point of surface.returning.turns.slice(1))await cavePoint(surfaceCell(point));
          }else await cavePoint([island.x,island.floor+1,island.z]);
          report.frontierCave.originalSurfaceReturn=true;
        }
        if(source.dungeon&&!report.frontierDungeon&&frontierDungeonForGenerator(generator).island===island.id){
          const plan=source.dungeon;
          assert.equal(plan.puzzle.kind,'rune-sequence');
          report.stage='walk the original Cloudwell Sounding Vault and solve the rune sequence';
          const lookup=new Map(plan.rooms.map(room=>[room.id,room]));
          const entry=lookup.get(plan.entrance), chamber=lookup.get(plan.secret), puzzle=lookup.get(plan.puzzle.roomId);
          const records=plan.secretApproach.map(id=>lookup.get(id));
          async function dungeonPoint([x,feet,z]){
            const current=await pose(),dx=x+.5-current.x,dz=z+.5-current.z;
            const length=Math.hypot(dx,dz);
            if(length>.15){
              await turn(Math.atan2(dx,dz));
              assert.ok(await holdForwardTo({x:x+.5,z:z+.5,ux:dx/length,uz:dz/length,margin:.08}));
            }
            await wait(([x,feet,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();
              return p.onGround&&Math.abs(p.feet-feet)<.055&&Math.hypot(x+.5-p.x,z+.5-p.z)<.35;
            },[x,feet,z]);
          }
          const surface=frontierSurface.turns.map(([x,feet,z])=>[Math.floor(x),feet,Math.floor(z)]);
          assert.equal(frontierSurface.generator,generator);
          for(const point of surface.slice(1))await dungeonPoint(point);
          await dungeonPoint(entry.point);
          await wait(()=>Number(document.querySelector('#scene').dataset.renderedFrames)>0);
          await page.waitForTimeout(1500);
          await page.locator('#miniMapButton').click();
            assert.equal(await page.locator('#navLandmarkList option[value="'+frontierDungeon+'"]').textContent({timeout:15000}),frontierDungeonMapName(frontierDungeon));
          await page.locator('#closeExploration').click();
          const bench=plan.rooms.find(room=>room.role==='gallery'), workshop=plan.rooms.find(room=>room.role==='workshop');
          await dungeonPoint(bench.point);
          await dungeonPoint(workshop.point);
          await dungeonPoint(puzzle.point);
          for(const index of plan.puzzle.target){
            await dungeonPoint(plan.puzzle.stations[index].cell);
            await page.getByRole('button',{name:new RegExp('^Activate rune '+(index+1)+' · ')}).tap();
            await page.evaluate(()=>document.activeElement?.blur());
            await dungeonPoint(puzzle.point);
          }
          const solved=JSON.parse(await readVaultRecord());
          assert.equal(solved.receipts.length,4);
          assert.ok(JSON.parse(solved.state).progress.solved);
          report.stage='open the original panel and recover the Cloudwell Resonator';
          const parent=records.at(-1);
          await dungeonPoint(parent.point);
          const mid=[0,1,2].map(axis=>Math.floor((Math.min(...plan.door.map(cell=>cell[axis]))+
            Math.max(...plan.door.map(cell=>cell[axis])))/2));
          mid[1]=Math.min(...plan.door.map(cell=>cell[1]));
          mid[0]-=Math.sign(chamber.x-parent.x);
          mid[2]-=Math.sign(chamber.z-parent.z);
          await dungeonPoint(mid);
          assert.ok(await page.evaluate(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)!==0),plan.door));
          await page.getByRole('button',{name:'Open concealed stone panel',exact:true}).tap();
          await wait(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),plan.door);
          await page.evaluate(()=>document.activeElement?.blur());
          await dungeonPoint(chamber.point);
          const take=page.getByRole('button',{name:'Take Cloudwell Resonator',exact:true});
          await take.tap();
          await take.waitFor({state:'hidden'});
          await page.evaluate(()=>document.activeElement?.blur());
          const record=await readVaultRecord(),settled=JSON.parse(record);
          assert.equal(settled.receipts.length,6);
          assert.deepEqual(JSON.parse(settled.receipts.at(-1).outcome).awards,[{itemId:plan.reward.item,quantity:1}]);
          report.frontierDungeon={id:plan.id,record,item:plan.reward.item,opened:plan.door.length};
          report.stage='return around the original Cloudwell entrance on its supported surface route';
          await dungeonPoint(parent.point);
          await dungeonPoint(bench.point);
          await dungeonPoint(entry.point);
          await dungeonPoint(plan.approach);
          for(const point of surface.slice(0,-1).reverse())await dungeonPoint(point);
          report.frontierDungeon.originalSurfaceReturn=true;
        }
        if(botanyRoute?.witness.island===island.id&&!report.botany){
          report.stage='inspect original rooted botany';
          const {witness}=botanyRoute;
          const plantMarker=page.locator('#navLandmarkList option[value="'+witness.marker+'"]');
          async function nativeBotanyTrail(points){
            for(const {x,feet,z} of points){
              const current=await pose(),dx=x-current.x,dz=z-current.z,distance=Math.hypot(dx,dz);
              if(distance>.13){
                await turn(Math.atan2(dx,dz));
                assert.ok(await holdForwardTo({x,z,ux:dx/distance,uz:dz/distance,margin:.07}));
              }
              await wait(({x,feet,z})=>{
                const current=window.__mythwroughtTest.m5ObservedPose();
                return current.onGround&&Math.abs(current.feet-feet)<.055&&Math.hypot(current.x-x,current.z-z)<.32;
              },{x,feet,z});
            }
          }
          if(witness.marker){
            await page.locator('#miniMapButton').click();
            assert.equal(await plantMarker.count(),0);
            await page.locator('#closeExploration').click();
          }
          await nativeBotanyTrail(witness.route.slice(1));
          await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),witness.aim);
          await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),witness.cell);
          const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
          await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+36,frame);
          if(witness.marker){
            await page.locator('#miniMapButton').click();
            assert.equal(await plantMarker.textContent({timeout:15000}),witness.name);
            await page.locator('#closeExploration').click();
          }
          report.botany={id:witness.plant,name:witness.name,cell:witness.cell,marker:witness.marker,route:witness.route.length};
          if(harvestBotany){
            report.stage='gather and regrow the original '+witness.name;
            const block=await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),witness.cell);
            const item='artifice:material:frontier-'+(botanicalYield??'milkcup-clover');
            async function collect(){
              await page.locator('#dig').tap();
              await wait(cell=>window.__mythwroughtTest.block(...cell)===0,witness.cell);
              await wait(name=>document.querySelector('#status').textContent==='Collected '+name,witness.name);
              return readVaultRecord('frontier-survival-v1');
            }
            const first=JSON.parse(await collect()), receipt=JSON.parse(first.receipts[0].outcome);
            assert.deepEqual(receipt.cell,witness.cell);
            assert.equal(receipt.itemId,item);
            assert.equal(receipt.quantity,1);
            assert.equal(first.receipts.length,1);
            assert.equal(JSON.parse(first.state).inventory.stock[item],1);
            const began=JSON.parse(first.receipts[0].request.evidence).time;
            assert.equal(receipt.readyAt-began,witness.renewAfter??4*SKY_DAY_MS);
            await page.clock.setFixedTime(new Date(receipt.readyAt-1));
            await page.waitForTimeout(1800);
            assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),witness.cell),0);
            await page.clock.setFixedTime(new Date(receipt.readyAt));
            await wait(({cell,block})=>window.__mythwroughtTest.block(...cell)===block,{cell:witness.cell,block});
            await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),witness.aim);
            await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),witness.cell);
            const raw=await collect(),second=JSON.parse(raw);
            assert.equal(second.receipts.length,2);
            assert.equal(JSON.parse(second.state).inventory.stock[item],2);
            assert.equal(JSON.parse(second.state).inventory.capacity[item],32);
            assert.notEqual(second.receipts[0].claim,second.receipts[1].claim);
            report.botany.harvest={item,first:receipt,claims:second.receipts.map(row=>row.claim),raw};
          }
          await nativeBotanyTrail(witness.route.slice(0,-1).reverse());
        }
        if(cavern&&island===islands.at(-1))await visitCavern();
        if(obsidian&&island===islands[1]&&!report.fault)await visitObsidianFault();
        if(tube&&island===islands[2]&&!report.tube)await visitCloudwellTube();
      }
      if(formationName){
        report.stage='observe the original footing, crest, and underside';
        const footprint=[];
        const [island]=islands;
        const point={x:island.x+.5,feet:island.floor+1,z:island.z+.5,onGround:true};
        assert.ok(observeMountedFrontierFormation(source.world,point,
          (...cell)=>{footprint.push(cell);return true;}));
        const detail=footprint.slice(2);
        const focus=[0,1,2].map(axis=>.5+detail.reduce((sum,cell)=>sum+cell[axis],0)/detail.length);
        report.formationFocus=focus;
        report.formationResidency=[];
        async function survey(sightline){
          await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),sightline);
          const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
          await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+32,frame);
          report.formationResidency.push({sightline,pose:await pose(),residency:await page.evaluate(
            cells=>window.__mythwroughtTest.frontierFormationResidency(cells),footprint)});
        }
        if(landform==='splayed-deposit'){
          await walk('x',478.5,-Math.PI/2);
          await survey(detail[0].map(value=>value+.5));
          await survey(detail[2].map(value=>value+.5));
          await walk('x',island.x+.5,Math.PI/2);
        }
        await survey(focus);
        await page.locator('#miniMapButton').click();
        assert.equal(await formation.textContent({timeout:15000}),formationName);
        await page.locator('#closeExploration').click();
      }
      report.archipelagoStream=await page.locator('#scene').evaluate(e=>Object.fromEntries(
        ['loadedChunks','upperGpuOwners','upperGpuBytes'].map(key=>[key,Number(e.dataset[key])])));
      assert.ok(report.archipelagoStream.loadedChunks<=25&&report.archipelagoStream.upperGpuOwners<=8&&
        report.archipelagoStream.upperGpuBytes<=7077888);
      if(tube||obsidian||frontierDungeon||harvestBotany){
        await turn(-Math.PI/2);
        const clearMouth=await holdForwardTo({x:approach.x-.15,z:approach.z,ux:-1,uz:0,margin:.03});
        assert.ok(clearMouth,JSON.stringify(await pose()));
      }else await walk('x',approach.x-.09,-Math.PI/2);
      const liftState=await page.waitForFunction(({lower,x,z})=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        if(document.querySelector('#status').textContent==='Archipelago Updraft · Move toward the island, or Jump to descend')return 'upper';
        if(p.onGround&&Math.abs(p.feet-lower)<.03&&Math.hypot(p.x-x,p.z-z)<.4)return 'lower';
      },approach,{timeout:25000}).then(handle=>handle.jsonValue());
      report.stage='descend the original archipelago updraft';
      if(liftState==='upper'){
        await page.locator('#scene').focus();
        await page.keyboard.down('Space');
        try{
          await page.waitForFunction(upper=>window.__mythwroughtTest.m5ObservedPose().feet<upper-.2,
            approach.upper,{timeout:40000,polling:80});
        }finally{await page.keyboard.up('Space');}
      }
      await wait(({lower,x,z})=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        return p.onGround&&Math.abs(p.feet-lower)<.03&&Math.hypot(p.x-x,p.z-z)<.4;
      },approach);
      report.returned=await pose();
      await witnessUpdraft();
      await context.setOffline(true);
      const response=catalogGenerator?await page.goto(new URL('?alpha-preview',page.url()).href,{waitUntil:'domcontentloaded'}):
        await page.reload({waitUntil:'domcontentloaded'});
      assert.ok(response.fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),'Archipelago Updraft');
      if(formationName){
        assert.equal(await formation.textContent({timeout:10000}),formationName);
        report.originalFormation={id:formationId,name:formationName,offline:true};
      }
      if(treeProof){
        assert.ok(report.tree);
        assert.ok(await page.evaluate(({cells,renewed})=>cells.every(([x,y,z,id])=>
          window.__mythwroughtTest.block(x,y,z)===(renewed?id:0)),{cells:treeProof.reached.cells,renewed:treeRenewal}));
        if(treeRenewal)report.tree.renewal.exactColdRestoration=true;
        else report.tree.exactColdHarvest=true;
      }
      if(majorName){
        assert.equal(await major.textContent({timeout:10000}),majorName);
        report.structure.exactColdLandmark=true;
      }
      if(source.dungeon){
        assert.equal(await readVaultRecord(),report.frontierDungeon.record);
        await wait(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),source.dungeon.door);
            assert.equal(await page.locator('#navLandmarkList option[value="'+frontierDungeon+'"]').textContent({timeout:15000}),frontierDungeonMapName(frontierDungeon));
        report.frontierDungeon.exactColdRecovery=true;
        report.frontierDungeon.exactColdLandmark=true;
      }
      if(frontierCave){
        assert.equal(await page.locator('#navLandmarkList option[value="'+frontierCave+'"]').textContent({timeout:15000}),report.frontierCave.name);
        report.frontierCave.exactColdLandmark=true;
      }
      if(botanyRoute){
        const {witness}=botanyRoute;
        if(witness.marker){
          assert.equal(await page.locator('#navLandmarkList option[value="'+witness.marker+'"]').textContent({timeout:15000}),witness.name);
          report.botany.exactColdMarker=true;
        }
        if(harvestBotany){
          assert.equal(await readVaultRecord('frontier-survival-v1'),report.botany.harvest.raw);
          assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),witness.cell),0);
          report.botany.harvest.exactColdSettlements=true;
        }
      }
      if(tube)assert.equal(await page.locator('#navLandmarkList option[value="cloudwell-tube"]').textContent({timeout:10000}),
        'Cloudwell Tube');
      if(obsidian)assert.equal(await page.locator('#navLandmarkList option[value="steps-fault"]').textContent({timeout:10000}),
        'Obsidian Steps Fault');
      if(cavern)assert.equal(await page.locator('#navLandmarkList option[value="lee-root-gallery"]').textContent({timeout:10000}),
        'Lee-root Gallery');
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.offline=true;
      report.pass=true;
      if(catalogGenerator)report.originalLayout={id:catalogLayout??forest??landform??structureId??frontierCave??frontierDungeon??botany,spans:source.archipelago.spans.length,reopenedWithoutSelection:true};
      console.log(catalogGenerator?'Walked all spans in both directions and reopened the original '+catalogLayout+' profile offline':
        obsidian?'Walked all four original Obsidian Steps spans and recovered both markers offline':
        cloudwell?'Walked all four Cloudwell spans in both directions and recovered its original updraft offline':
        lattice?'Walked the Lattice Sound perimeter and central span and recovered its original updraft offline':
        'Walked both Windfold spans both ways and recovered its original updraft offline');
    }
  }else if(lens){
    const {ravine,lens:cave}=source;
    const vents=[-1,1].map((side,index)=>({...gleamstepVent(ravine,side),lower:ravine.launches[index]}));
    const north=vents[0],marker=page.locator('#navLandmarkList option[value="gleamstep-lens"]');
    await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
      {offsetZ:z-Math.floor(z)}),north);
    await page.locator('#closeHelp').click();
    report.lensRoutes=[];
    for(const index of [0,1]){
      const from=vents[index],to=vents[1-index];
      report.stage='ascend the Gleamstep updraft '+(index+1);
      await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
      await page.locator('#jump').tap();
      await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.015,from.upper);
      report.stage='walk to the Gleamstep Lens chamber '+(index+1);
      console.log('Ascended the Gleamstep updraft',index+1);
      await walk('z',cave.mouths[index][2]+.5,index===0?0:Math.PI);
      await walk('x',cave.chamber[0]+.5,Math.PI/2);
      await walk('z',cave.chamber[2]+.5,index===0?0:Math.PI);
      const chamber=await pose();
      report.stage='observe the Gleamstep Lens chamber '+(index+1);
      assert.ok(chamber.onGround&&Math.abs(chamber.feet-cave.chamber[1])<.035);
      const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
      await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+24,frame);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Lens');
      await page.locator('#closeExploration').click();
      report.stage='descend from the Gleamstep Lens '+(index+1);
      console.log('Observed the Gleamstep Lens chamber',index+1);
      await walk('z',cave.mouths[1-index][2]+.5,index===0?0:Math.PI);
      await walk('x',ravine.x+.5,-Math.PI/2);
      await walk('z',to.z+(index===0?-.15:.15),index===0?0:Math.PI);
      await page.keyboard.press('Space');
      await wait(({lower,x,z})=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        return p.onGround&&Math.abs(p.feet-lower)<.03&&Math.hypot(p.x-x,p.z-z)<.4;
      },to);
      report.lensRoutes.push({from,to,chamber,landed:await pose()});
      console.log('Walked the Lens cave between both dry approaches, direction',index+1);
    }
    await context.setOffline(true);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await page.locator('#miniMapButton').click();
    assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Lens');
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.offline=true;
    report.pass=true;
    console.log('Recovered the grounded Gleamstep Lens discovery offline');
  }else if(hollow||needlewalk){
    const {gate}=source,vent=windcutVent(gate),lower=gate.launch;
    const label=relay?'Needlewatch Relay':needlewalk?'Needlewalk':'Windcut Hollow';
    const markerId=relay?'needlewatch-relay':needlewalk?'needlewalk':'windcut-hollow';
    const marker=page.locator('#navLandmarkList option[value="'+markerId+'"]');
    const vaultMarker=page.locator('#navLandmarkList option[value="needlewalk-survey-vault"]');
    await page.evaluate(({vent,lower})=>{
      window.__mythwroughtTest.teleportCave(Math.floor(vent.x),lower,Math.floor(vent.z),
        {offsetZ:vent.z-Math.floor(vent.z)});
    },{vent,lower});
    await page.locator('#closeHelp').click();
    await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
    await page.locator('#jump').tap();
    await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.012,vent.upper);
    report.ascended=await pose();
    console.log('Survival reached the route by the natural Windcut updraft');
    if(needlewalk){
      const {spur}=source;
      await walk('z',gate.z+.49,0);
      console.log('Reached the original Windcut sill');
      await walk('x',spur.x+.5,-Math.PI/2);
      report.aerie=await pose();
      console.log('Walked the supported span to the Needlewalk aerie');
      if(relay){
        const relay=source.relay;
        await walk('x',relay.entrance[0]+.65,-Math.PI/2);
        await walk('z',relay.sightingLine[2]+.52,Math.PI);
        report.relay=await pose();
        assert.ok(report.relay.onGround&&Math.abs(report.relay.feet-relay.sightingLine[1])<.035);
        report.relayStream=await page.locator('#scene').evaluate(e=>Object.fromEntries(
          ['loadedChunks','upperGpuOwners','upperGpuBytes'].map(key=>[key,Number(e.dataset[key])])));
        assert.ok(report.relayStream.loadedChunks<=25&&report.relayStream.upperGpuOwners<=8&&
          report.relayStream.upperGpuBytes<=7077888);
        const relayFrame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
        await wait(frame=>Number(document.querySelector('#scene').dataset.renderedFrames)>frame+24,relayFrame);
        if(verifyRelayInscription){
          report.stage='read the original Needlewatch sighting-line inscription';
          const read=page.getByRole('button',{name:'Read Needlewatch inscription',exact:true});
          await read.tap();
          await wait(text=>document.querySelector('#status').textContent===text,relay.inscription);
          const first=JSON.parse(await readVaultRecord()),receipt=first.receipts[0];
          assert.equal(first.receipts.length,1);
          assert.equal(JSON.parse(first.state).progress.revision,0);
          assert.equal(JSON.parse(first.state).relayInscription,relay.inscription);
          assert.equal(receipt.claim,'needlewatch-relay:inscription');
          await read.tap();
          await wait(text=>document.querySelector('#status').textContent===text,relay.inscription);
          assert.equal(JSON.parse(await readVaultRecord()).receipts.length,1);
          report.relayInscription={text:relay.inscription,point:relay.sightingLine,receipt};
        }
        await walk('z',spur.z+.45,0);
        await walk('x',spur.x+.5,Math.PI/2);
        console.log('Reached the original Needlewatch sighting line and returned to the aerie');
      }
      if(vault){
        const plan=source.vault;
        report.stage='descend the original stairs to the Survey Vault vestibule';
        const [x,y,z]=plan.landmark.point;
        await walk('z',z+.6,0);
        await wait(y=>{
          const p=window.__mythwroughtTest.m5ObservedPose();
          return p.onGround&&Math.abs(p.feet-y)<.035;
        },y);
        report.vault={id:plan.id,rooms:plan.rooms.map(room=>room.id),vestibule:await pose()};
        const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
        await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+24,frame);
        await page.locator('#miniMapButton').click();
        assert.equal(await vaultMarker.textContent({timeout:10000}),'Needlewalk Survey Vault');
        await page.locator('#closeExploration').click();
        if(verifyVaultRegister){
          report.stage='operate the original Wind Register dials with the original clues';
          const {stations,target,clues}=plan.puzzle;
          const paces=[];
          await walk('z',stations[0].cell[2]+.5,0);
          let revision=0;
          for(const [index,{id,cell:[dx,feet,dz]}] of stations.entries()){
            let here=await pose();
            if(Math.abs(here.x-dx-.5)>.23)await walk('x',dx+.5,here.x<dx+.5?Math.PI/2:-Math.PI/2);
            here=await pose();
            if(Math.abs(here.z-dz-.5)>.23)await walk('z',dz+.5,here.z<dz+.5?0:Math.PI);
            assert.ok((await pose()).onGround&&Math.abs((await pose()).feet-feet)<.035);
            const dial=page.getByRole('button',{name:'Turn '+id+' dial · '+clues[index],exact:true});
            if(index===stations.length-1)assert.equal(await dial.isVisible(),false);
            for(let step=0;step<target[index];step++){
              await dial.tap();
              await page.evaluate(()=>document.activeElement?.blur());
              await wait(n=>window.__mythwroughtTest.needlewalkRegisterState()?.progress.revision===n,++revision);
            }
            paces.push({id,adjustments:target[index]});
          }
          const state=await page.evaluate(()=>window.__mythwroughtTest.needlewalkRegisterState());
          assert.deepEqual(state.progress.dials,target);
          assert.ok(state.progress.solved);
          assert.deepEqual(state.openDoors,[]);
          report.register={dials:paces,solution:state.progress};
          if(inspectRegister){
            await page.getByRole('button',{name:'Inspect Wind Register',exact:true}).tap();
            await wait(()=>document.getElementById('status').textContent==='Wind Register inspected');
            const record=JSON.parse(await readVaultRecord());
            const receipt=record.receipts.at(-1);
            assert.equal(receipt.request.source,'dungeon:puzzle:inspect');
            assert.equal(JSON.parse(receipt.outcome).kind,'dungeon-puzzle-inspected-verified');
            report.register.inspection=receipt;
          }
          await walk('x',x+.55,source.vault.puzzle.stations.at(-1).cell[0]<x?Math.PI/2:-Math.PI/2);
          await walk('z',z+.45,Math.PI);
        }
        const panel=plan.hiddenDoor.map((coordinate,axis)=>coordinate+(axis===1?1:0));
        await walk('x',panel[0]+.45,-Math.PI/2);
        if(verifyVaultTrap){
          report.stage='trigger the original spike floor and reach the safe western ledge';
          const health=()=>page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
          const before=await health();
          const warning=await wait(()=>{const s=window.__mythwroughtTest.needlewalkTrapStatus();
            return s?.phase==='warning'?s:null;}).then(handle=>handle.jsonValue());
          assert.equal(warning.id,plan.trap.id);
          await wait(n=>window.__mythwroughtTest.mobStatus().health===n-7,before);
          const damaged=await health();
          const [safeX,safeY,safeZ]=plan.trap.bypass[1];
          await walk('x',safeX+.52,-Math.PI/2);
          const bypass=await pose();
          assert.ok(bypass.onGround&&Math.abs(bypass.feet-safeY)<.04&&Math.floor(bypass.z)===safeZ);
          const ready=await wait(()=>{const s=window.__mythwroughtTest.needlewalkTrapStatus();
            return s?.phase==='ready'?s:null;}).then(handle=>handle.jsonValue());
          assert.equal(ready.cycle,warning.cycle);
          assert.equal(await health(),damaged);
          report.trap={id:warning.id,cycle:warning.cycle,before,damaged,bypass,reset:true};
          await walk('x',panel[0]+.45,Math.PI/2);
        }
        await walk('z',panel[2]-1.2,0);
        await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.5,z+.5),panel);
        await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),panel);
        const sealed=await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),plan.hiddenPanel);
        assert.ok(sealed.every(id=>id!==0));
        await page.locator('#dig').tap();
        await wait(()=>document.querySelector('#status')?.textContent.includes('stone panel is sealed'));
        assert.deepEqual(await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),plan.hiddenPanel),sealed);
        report.vault.protectedCells=sealed.length;
        if(verifyVaultRegister){
          report.stage='open the authenticated concealed panel and enter the original hidden chamber';
          await walk('z',panel[2]-.48,0);
          await page.getByRole('button',{name:'Open concealed stone panel',exact:true}).tap();
          await wait(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),plan.hiddenPanel);
          const bytes=await readVaultRecord(),settled=JSON.parse(bytes);
          assert.equal(settled.receipts.length,(verifyRelayInscription?8:7)+Number(inspectRegister));
          assert.equal(settled.receipts.at(-1).request.source,'dungeon:concealed-door:reveal');
          await walk('z',panel[2]+2.45,0);
          const secret=await pose();
          assert.ok(secret.onGround&&!secret.creative);
          report.register.secret=secret;
          report.register.record=bytes;
          if(verifyVaultRelic){
            report.stage='take the original Surveyor’s Spirit Level and read a real placement';
            const name='Surveyor’s Spirit Level',itemId='veilreach:artifact:surveyors-spirit-level';
            const take=page.getByRole('button',{name:'Take '+name,exact:true});
            await take.tap();
            await wait(id=>window.__mythwroughtTest.needlewalkRegisterState()?.inventory?.stock[id]===1,itemId);
            await take.waitFor({state:'hidden'});
            const actual=await readVaultRecord();
            const receipt=JSON.parse(actual).receipts.at(-1);
            assert.equal(receipt.request.source,'artifice:loot:dungeon-site');
            assert.deepEqual(JSON.parse(receipt.outcome).awards,[{itemId,quantity:1}]);
            await page.evaluate(([px,py,pz])=>window.__mythwroughtTest.aimAtStagedPoint(px,py,pz),
              [secret.x,Math.floor(secret.feet)-.4,secret.z+1.4]);
            await wait(()=>document.querySelector('#scene').dataset.canPlace==='true');
            await page.getByRole('button',{name:'Read '+name,exact:true}).tap();
            const measurement=await wait(()=>{const status=document.querySelector('#status')?.textContent;
              return status?.startsWith('Placement level ')?status:null;}).then(handle=>handle.jsonValue());
            assert.equal(await readVaultRecord(),actual);
            report.register.record=actual;
            report.relic={itemId,receipt,measurement};
            // The measurement button retains keyboard focus until the player returns to the scene.
            await page.evaluate(()=>document.activeElement?.blur());
          }
        }
        await walk('z',z+.45,Math.PI);
        await walk('x',x+.55,Math.PI/2);
        await walk('z',spur.z+.45,Math.PI);
        await wait(feet=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-feet)<.035,spur.floor+1);
        report.vault.returned=await pose();
      }
      if(verifyWarden){
        const actorId='veilreach:'+source.vault.sourceVersion+':'+seed+'/encounter:needlewatch-warden:boss';
        const itemId='veilreach:artifact:warden-vane',anchor=[source.spur.x+7.5,source.spur.floor+1,source.spur.z+.5];
        const health=()=>page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
        const actor=()=>page.evaluate(id=>window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked,actorId);
        const before=await health();
        report.stage='walk onto the original Warden shelf and observe the rendered lunge warning';
        await walk('x',anchor[0]-2,Math.PI/2);
        const lunge=await wait(id=>{
          const game=window.__mythwroughtTest, status=game.needlewatchEncounterStatus(),draw=game.mobAcceptanceSnapshot(id);
          const vertices=Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return status?.ability==='guarded-lunge'&&status.mode==='warning'&&draw.tracked?.encounter&&draw.drawCalls>0&&
            vertices>0?{status,position:draw.tracked.position,vertices}:null;
        },actorId).then(handle=>handle.jsonValue());
        assert.deepEqual(lunge.position,anchor);
        assert.equal(lunge.status.cells,6);
        await wait(initial=>window.__mythwroughtTest.mobStatus().health<initial,before);
        const struck=await health();
        assert.equal(before-struck,8);

        report.stage='step within the ward pulse ring and avoid the original floor pattern';
        await walk('x',anchor[0]-.7,Math.PI/2);
        const dodging=await pose();
        assert.ok(dodging.onGround&&dodging.x>anchor[0]-1.15&&Math.abs(dodging.z-anchor[2])<.55);
        const pulse=await wait(()=>{
          const status=window.__mythwroughtTest.needlewatchEncounterStatus();
          const vertices=Number(document.querySelector('#scene').dataset.dungeonEncounterVertices);
          return status?.ability==='ward-pulse'&&status.mode==='warning'&&vertices>0?{status,vertices}:null;
        }).then(handle=>handle.jsonValue());
        assert.equal(pulse.status.cells,16);
        const exposed=await wait(()=>{
          const last=window.__mythwroughtTest.needlewatchEncounterStatus()?.lastStrike;
          return last?.ability==='ward-pulse'?last:null;
        }).then(handle=>handle.jsonValue());
        report.warden={lunge,pulse,exposed,dodging,before,struck,afterPulse:await health()};
        assert.equal(exposed.hit,false,JSON.stringify(report.warden));

        report.stage='leave through the original east retreat and approach the Warden again';
        await walk('x',anchor[0]+7,Math.PI/2);
        assert.ok((await pose()).onGround);
        assert.equal(await actor(),null);
        await walk('x',anchor[0]+2,-Math.PI/2);
        await wait(id=>window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked?.health>0,actorId);
        await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+1.16,z),anchor);
        report.stage='defeat and claim the Warden Vane using the normal controls';
        const take=page.getByRole('button',{name:'Take Warden Vane',exact:true});
        assert.equal(await take.isVisible(),false);
        const hits=[];
        for(let index=0;index<5;index++){
          await page.locator('#dig').tap();
          hits.push((await actor())?.health);
        }
        assert.deepEqual(hits,[30,22,14,6,0]);
        await take.tap();
        await wait(id=>window.__mythwroughtTest.needlewalkRegisterState()?.wardenReward?.stock[id]===1,itemId);
        await take.waitFor({state:'hidden'});
        await page.evaluate(()=>document.activeElement?.blur());
        assert.equal(await actor(),null);
        const record=await readVaultRecord(),receipt=JSON.parse(record).receipts.at(-1);
        assert.equal(receipt.request.source,'artifice:loot:needlewatch-warden');
        assert.deepEqual(JSON.parse(receipt.outcome).awards,[{itemId,quantity:1}]);
        if(report.register)report.register.record=record;
        report.warden={...report.warden,itemId,actorId,hits,receipt,record};
        await walk('x',source.spur.x+.5,-Math.PI/2);
        console.log('Defeated the original Needlewatch Warden and recovered its Vane');
      }
      assert.ok(report.aerie.onGround&&Math.abs(report.aerie.feet-gate.floor-1)<.035);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),label);
      await page.locator('#closeExploration').click();
      await walk('x',gate.x+.51,Math.PI/2);
      report.crossedBothWays=true;
      console.log('Walked back to Windcut');
    }else{
      await walk('z',gate.z-6.65,0);
      await walk('x',gate.x+15.35,Math.PI/2);
      await walk('z',gate.z+.35,0);
      report.chamber=await pose();
      assert.ok(report.chamber.onGround&&Math.abs(report.chamber.feet-gate.floor-1)<.035);
      const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
      await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+24,frame);
      await page.locator('#miniMapButton').click();
      assert.equal(await marker.textContent({timeout:10000}),label);
      await page.locator('#closeExploration').click();
      await walk('z',gate.z+6.35,0);
      await walk('x',gate.x+.63,-Math.PI/2);
    }
    if(vault){
      await walk('z',vent.z+.1,Math.PI);
      await turn(Math.PI);
      await page.keyboard.press('Space');
    }else{
      await walk('z',vent.z+.16,Math.PI);
      await page.keyboard.press('Space');
    }
    await wait(target=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&Math.abs(p.feet-target)<.03;
    },lower);
    report.returned=await pose();
    report.stream=await page.locator('#scene').evaluate(e=>Object.fromEntries(
      ['loadedChunks','upperGpuOwners','upperGpuBytes'].map(key=>[key,Number(e.dataset[key])])));
    assert.ok(report.stream.loadedChunks<=25&&report.stream.upperGpuOwners<=8&&report.stream.upperGpuBytes<=7077888);
    await context.setOffline(true);
    const response=await page.reload({waitUntil:'domcontentloaded'});
    assert.ok(response.fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await page.locator('#miniMapButton').click();
    assert.equal(await marker.textContent({timeout:10000}),label);
    if(vault)assert.equal(await vaultMarker.textContent({timeout:10000}),'Needlewalk Survey Vault');
    if(verifyRelayInscription){
      const replayed=JSON.parse(await readVaultRecord());
      assert.deepEqual(replayed.receipts.filter(row=>row.claim==='needlewatch-relay:inscription'),[report.relayInscription.receipt]);
      assert.equal(JSON.parse(replayed.state).relayInscription,report.relayInscription.text);
      report.relayInscription.exactColdReceipt=true;
    }
    if(verifyWarden){
      assert.equal(await readVaultRecord(),report.warden.record);
      await wait(id=>window.__mythwroughtTest.needlewalkRegisterState()?.wardenReward?.stock[id]===1,report.warden.itemId);
      report.warden.exactColdReceipt=true;
    }
    if(verifyVaultRegister){
      assert.equal(await readVaultRecord(),report.register.record);
      await wait(()=>window.__mythwroughtTest.needlewalkRegisterState()?.openDoors.includes('concealed-stone'));
      assert.ok((await page.evaluate(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),source.vault.hiddenPanel)));
      report.register.exactColdReceipts=true;
      if(verifyVaultRelic){
        assert.equal(await page.evaluate(id=>window.__mythwroughtTest.needlewalkRegisterState().inventory.stock[id],
          report.relic.itemId),1);
        report.relic.exactColdInventory=true;
      }
    }
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.offline=true;
    report.pass=true;
    console.log('Stock Survival crossed '+label+' and recovered its map marker offline');
  }else if(surveyed){
    const {gate,ravine}=source;
    const windcut={...windcutVent(gate),lower:gate.launch};
    const ravineVents=[-1,1].map((side,index)=>({...gleamstepVent(ravine,side),lower:ravine.launches[index]}));
    const awaitLanding=point=>wait(({x,z,lower})=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(pose.feet-lower)<.025&&Math.hypot(pose.x-x,pose.z-z)<.4;
    },point);
    const jump=()=>page.locator('#jump').tap();
    const ascend=async point=>{
      await jump();
      await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.01,point.upper);
    };
    const placeAt=async(point,heading)=>{
      await page.evaluate(({point,heading})=>{
        const {x,z,lower}=point;
        window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),{offsetZ:z-Math.floor(z)});
        window.__mythwroughtTest.setOrientation(heading,0);
      },{point,heading});
      const closer=page.locator('#closeHelp');
      if(await closer.isVisible())await closer.click();
      await awaitLanding(point);
      await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
      const frame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
      await wait(previous=>Number(document.querySelector('#scene').dataset.renderedFrames)>previous+24,frame);
    };
    if(firstAscent){
      const journal=page.getByRole('button',{name:'Adventure Journal',exact:true});
      const firstAscentRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'The First Ascent'})});
      const closeJournal=()=>page.getByRole('region',{name:'Adventure journal'}).getByRole('button',{name:'Close',exact:true}).click();
      const scope=[GAMEPLAY_DB,GAMEPLAY_STORE,V8_ACTIVE_KEY,V8_STORAGE_PREFIX];
      const ascentScope='adventure:windcut-first-ascent', hollowScope='adventure:windcut-under-crown';
      const gleamstepScope='adventure:gleamstep-return-route', crewScope='adventure:gleamstep-crew-cordage';
      const returnMarkScope='adventure:needlewatch-return-mark';
      const readingScope='adventure:needlewatch-reading';
      const sealedScope='adventure:needlewatch-register';
      const endingScope='adventure:needlewatch-level';
      const achievementScope='adventure:frontier-achievements';
      let readingSettled=null,sealedSettled=null,rawRegister=null,endingSettled=null,endingStock=null;
      let achievementBytes=null;
      const readRecord=([name,store,activeKey,storagePrefix,key,revision])=>new Promise((resolve,reject)=>{
        const request=indexedDB.open((localStorage.getItem(activeKey)==='1'?storagePrefix:'')+name);
        request.onerror=()=>reject(request.error);
        request.onsuccess=()=>{
          const db=request.result;
          if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
          const read=db.transaction(store,'readonly').objectStore(store).get(key);
          read.onerror=()=>{db.close();reject(read.error);};
          read.onsuccess=()=>{
            db.close();
            const record=read.result?JSON.parse(read.result):null;
            resolve(record?.revision===revision?read.result:null);
          };
        };
      });
      const recordAt=async (revision,chapter=ascentScope)=>{
        const key=JSON.stringify(['world:'+seed,generator,chapter]);
        const deadline=Date.now()+120000;
        do{
          const record=await page.evaluate(readRecord,[...scope,key,revision]);
          if(typeof record==='string')return record;
          await new Promise(resolve=>setTimeout(resolve,125));
        }while(Date.now()<deadline);
        throw Error('Adventure receipt '+revision+' did not settle in '+chapter);
      };
      const underCrownRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Under the Crown',exact:true})});
      const returnRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'The Return Route',exact:true})});
      const crewRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'A Line for the Next Crew',exact:true})});
      const markRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'The Missing Return Mark',exact:true})});
      let hollowSettled=null,returnSettled=null,crewSettled=null,markSettled=null;
      const verifyLore=async count=>{
        if(!surveyorLore)return [];
        const {windcutSurveyorLore}=await import('../src/veilreach-expansion/frontier-quests.mjs');
        const book=page.getByRole('region',{name:windcutSurveyorLore.name,exact:true});
        if(count===0){
          assert.equal(await book.count(),0);
          return [];
        }
        await book.waitFor();
        const found=await book.getByRole('article').evaluateAll(rows=>rows.map(row=>({
          name:row.querySelector('h3').textContent,text:row.querySelector('p').textContent
        })));
        assert.deepEqual(found,windcutSurveyorLore.entries.slice(0,count).map(({name,text})=>({name,text})));
        return found;
      };
      const closer=page.locator('#closeHelp');
      if(await closer.isVisible())await closer.click();
      await journal.click({timeout:30000});
      await verifyLore(0);
      if(underCrown)assert.equal(await page.getByRole('button',{name:'Begin Under the Crown',exact:true}).count(),0);
      await page.getByRole('button',{name:'Begin The First Ascent',exact:true}).click();
      await firstAscentRow.getByText('active',{exact:true}).waitFor();
      await recordAt(1);
      await closeJournal();
      await placeAt(windcut,0);
      await recordAt(2);
      report.firstAscent={launch:await pose()};
      await ascend(windcut);
      await walk('z',gate.z+.48,0);
      await recordAt(3);
      report.firstAscent.sill=await pose();
      assert.ok(report.firstAscent.sill.onGround&&!report.firstAscent.sill.creative);
      await journal.click();
      await page.getByRole('button',{name:'Complete The First Ascent',exact:true}).click();
      await firstAscentRow.getByText('completed',{exact:true}).waitFor();
      const settled=await recordAt(4);
      await verifyLore(1);
      report.firstAscent.receipts=JSON.parse(settled).receipts.map(({claim,outcome})=>[claim,JSON.parse(outcome)]);
      assert.deepEqual(report.firstAscent.receipts.map(([claim])=>claim),[
        'discovery:quest:frontier-survey-first-ascent','windcut-updraft','windcut-gate','discovery:quest:frontier-survey-first-ascent:complete']);
      await closeJournal();
      if(underCrown){
        report.stage='accept Under the Crown and walk the original side passage';
        await journal.click();
        if(returnRoute)assert.equal(await page.getByRole('button',{name:'Begin The Return Route',exact:true}).count(),0);
        await page.getByRole('button',{name:'Begin Under the Crown',exact:true}).click();
        await underCrownRow.getByText('active',{exact:true}).waitFor();
        await recordAt(1,hollowScope);
        await closeJournal();
        const examine=page.getByRole('button',{name:'Examine Hollow Lanterncap',exact:true});
        assert.equal(await examine.isVisible(),false);
        await walk('z',gate.z-6.65,Math.PI);
        await walk('x',gate.x+15.35,Math.PI/2);
        await walk('z',gate.z+.35,0);
        await recordAt(2,hollowScope);
        const chamber=await pose();
        assert.ok(chamber.onGround&&!chamber.creative);
        await walk('x',gate.x+17.5,Math.PI/2);
        await walk('z',gate.z+3.5,0);
        const stance=await pose();
        assert.ok(stance.onGround&&!stance.creative);
        const eye=[stance.x,stance.feet+1.55,stance.z];
        const specimen=source.lanterncaps.map(({cell,plant})=>{
          const box=plant.boxes[1];
          const point=cell.map((coord,i)=>coord+(box[i]+box[i+3])/2);
          const vector=point.map((axis,i)=>axis-eye[i]);
          return {cell,point,vector,range:Math.hypot(...vector)};
        }).filter(({range})=>range<=4).sort((a,b)=>a.range-b.range).find(({cell,vector})=>
          raycast(source.world,eye,vector,4)?.hit?.every((value,i)=>value===cell[i]));
        assert.ok(specimen,'The original side aisle must have a visible native Lanterncap');
        report.stage='examine the grounded original Lanterncap';
        await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),specimen.point);
        await examine.tap();
        await recordAt(3,hollowScope);
        await journal.click();
        await page.getByRole('button',{name:'Complete Under the Crown',exact:true}).click();
        await underCrownRow.getByText('completed',{exact:true}).waitFor();
        hollowSettled=await recordAt(4,hollowScope);
        await verifyLore(2);
        report.underCrown={chamber,stance,cell:specimen.cell,receipts:JSON.parse(hollowSettled).receipts.map(({claim,outcome})=>[claim,JSON.parse(outcome)])};
        assert.deepEqual(report.underCrown.receipts.map(([claim])=>claim),[
          'discovery:quest:frontier-survey-hollow-record','windcut-hollow','veilreach:flora:hollow-lanterncap',
          'discovery:quest:frontier-survey-hollow-record:complete']);
        assert.deepEqual(report.underCrown.receipts[2][1].point,specimen.cell);
        await closeJournal();
      }
      if(returnRoute){
        report.stage='accept the original Return Route';
        await journal.click();
        await page.getByRole('button',{name:'Begin The Return Route',exact:true}).click();
        await returnRow.getByText('active',{exact:true}).waitFor();
        await recordAt(1,gleamstepScope);
        await closeJournal();
        await placeAt(ravineVents[0],0);
        const landings=[];
        for(const [index,from] of ravineVents.entries()){
          const heading=index===0?0:Math.PI, to=ravineVents[1-index];
          report.stage=index===0?'complete the original north-to-south return':
            'complete the original south-to-north return';
          await turn(heading);
          await ascend(from);
          await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
          await page.keyboard.down('w');
          try{
            const crossed=await page.evaluate(({x,z,upper})=>new Promise(resolve=>{
              const deadline=performance.now()+120000;
              const release=(button,code)=>document.dispatchEvent(
                new KeyboardEvent('keyup',{key:button,code,bubbles:true}));
              function sample(){
                const current=window.__mythwroughtTest.m5ObservedPose();
                const arrived=Math.hypot(current.x-x,current.z-z)<.265&&Math.abs(current.feet-upper)<.25;
                if(arrived||performance.now()>=deadline){
                  release('w','KeyW');
                  if(arrived){
                    document.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true}));
                    release(' ','Space');
                  }
                  resolve(arrived);
                }else requestAnimationFrame(sample);
              }
              requestAnimationFrame(sample);
            }),to);
            assert.ok(crossed,JSON.stringify({to,pose:await pose()}));
          }finally{await page.keyboard.up('w');}
          await awaitLanding(to);
          const landing=await pose();
          landings.push(landing);
          await recordAt(index+2,gleamstepScope);
        }
        await journal.click();
        await page.getByRole('button',{name:'Complete The Return Route',exact:true}).click();
        await returnRow.getByText('completed',{exact:true}).waitFor();
        returnSettled=await recordAt(4,gleamstepScope);
        const lore=await verifyLore(3);
        if(surveyorLore)report.surveyorLore={entries:lore};
        report.returnRoute={landings,receipts:JSON.parse(returnSettled).receipts.map(({claim,outcome})=>[claim,JSON.parse(outcome)])};
        assert.deepEqual(report.returnRoute.receipts.map(([claim])=>claim),[
          'discovery:quest:frontier-survey-return-route','gleamstep-north-to-south','gleamstep-south-to-north',
          'discovery:quest:frontier-survey-return-route:complete']);
        await closeJournal();
      }
      if(crewCordage){
        report.stage='accept A Line for the Next Crew';
        const course=botany?'v676-botanical-crew-rush-witnesses.json':'v568-crew-cordage-native.json';
        const plants=JSON.parse(await readFile(new URL(
          '../docs/developer-checkpoints/evidence/2026-12-12/'+course,import.meta.url),'utf8')).plants;
        const inventory=page.locator('#frontierInventory');
        await journal.click();
        if(returnMark)assert.equal(await page.getByRole('button',{name:'Begin The Missing Return Mark',exact:true}).count(),0);
        await page.getByRole('button',{name:'Begin A Line for the Next Crew',exact:true}).click();
        await crewRow.getByText('active',{exact:true}).waitFor();
        await recordAt(1,crewScope);
        await closeJournal();
        await turn(0);
        await ascend(ravineVents[0]);
        const harvest=[];
        for(const [index,plant] of plants.entries()){
          report.stage='walk to and gather the original rush '+(index+1);
          if(botany){
            await gatherAtNativeSite({...plant,stance:plant.pose});
            await recordAt(index+2,crewScope);
            harvest.push({cell:plant.cell,stance:await pose()});
            continue;
          }
          await walk('z',plant.pose[2],0);
          const stance=await pose();
          assert.ok(stance.onGround&&!stance.creative);
          await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y,z),plant.aim);
          await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),plant.cell);
          const dig=page.locator('#dig');
          await dig.tap();
          await dig.evaluate(button=>button.blur());
          await wait(cell=>window.__mythwroughtTest.block(...cell)===0,plant.cell);
          await recordAt(index+2,crewScope);
          harvest.push({cell:plant.cell,stance});
        }
        report.stage='craft Cordage through the original stock owner';
        await menu();
        if(!await page.locator('#advancedMenu').evaluate(details=>details.open))
          await page.locator('#advancedMenu summary').click();
        await inventory.getByRole('button',{name:'Craft Cordage'}).click();
        await wait(()=>document.querySelector('#frontierInventory li')?.textContent==='1 × Cordage');
        const crafted=JSON.parse(await recordAt(5,crewScope));
        assert.equal(JSON.parse(crafted.state).run.status,'ready');
        await closer.click();
        await journal.click();
        await page.getByRole('button',{name:'Complete A Line for the Next Crew',exact:true}).click();
        await crewRow.getByText('completed',{exact:true}).waitFor();
        crewSettled=await recordAt(6,crewScope);
        report.crewCordage={harvest,stagedGroundedHarvest:Boolean(botany),receipts:JSON.parse(crewSettled).receipts.map(({request,claim,outcome})=>
          ({source:request.source,claim,outcome:JSON.parse(outcome)}))};
        assert.deepEqual(report.crewCordage.receipts.map(row=>row.source),[
          'adventure:quest:accept','gathering-harvested','gathering-harvested','gathering-harvested','artifice-crafted',
          'adventure:quest:complete']);
        await closeJournal();
      }
      if(returnMark){
        report.stage='accept The Missing Return Mark and walk to the original sighting line';
        await journal.click();
        await page.getByRole('button',{name:'Begin The Missing Return Mark',exact:true}).click();
        await markRow.getByText('active',{exact:true}).waitFor();
        await recordAt(1,returnMarkScope);
        await closeJournal();
        await placeAt(windcut,0);
        await ascend(windcut);
        await walk('z',gate.z+.49,0);
        await walk('x',source.spur.x+.5,-Math.PI/2);
        await walk('x',source.relay.entrance[0]+.65,-Math.PI/2);
        await walk('z',source.relay.sightingLine[2]+.52,Math.PI);
        const relayVisit=JSON.parse(await recordAt(2,returnMarkScope));
        assert.deepEqual(JSON.parse(relayVisit.receipts[1].outcome).point,source.relay.sightingLine);
        const sighting=await pose();
        assert.ok(sighting.onGround&&!sighting.creative);

        report.stage='gather and craft the original Windcut Survey Marker Plates after the Relay visit';
        const [{twig,shards,fiber},{knapping,markSlates}]=await Promise.all([
          'v664-bound-wedge-quartz-native-course.json','v668-native-slate-plate-ingredients.json',
        ].map(file=>readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/'+file,import.meta.url),'utf8').then(JSON.parse)));
        for(const witness of [twig,...shards,knapping])await gatherAtNativeSite(witness);
        const {wedgeFiber}=JSON.parse(await readFile(new URL(
          '../docs/developer-checkpoints/evidence/2026-12-12/v676-botanical-crew-rush-witnesses.json',import.meta.url),'utf8'));
        await gatherAtNativeSite(fiber);
        await gatherAtNativeSite(wedgeFiber);
        const advanced=page.locator('#advancedMenu'),inventory=page.locator('#frontierInventory');
        await menu();
        if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
        await inventory.getByRole('button',{name:'Craft Bound Wedge',exact:true}).tap();
        await inventory.getByText('1 × Bound Wedge',{exact:true}).waitFor();
        await inventory.getByRole('button',{name:'Equip Bound Wedge',exact:true}).tap();
        await inventory.getByRole('button',{name:'Craft Flint Flake',exact:true}).tap();
        await inventory.getByText('2 × Flint Flake',{exact:true}).waitFor();
        await closer.click();
        for(const witness of markSlates)await gatherAtNativeSite(witness);
        await menu();
        if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
        await inventory.getByRole('button',{name:'Craft Survey Marker Plates',exact:true}).tap();
        await inventory.getByText('1 × Survey Marker Plates',{exact:true}).waitFor();
        const craftProof=JSON.parse(await recordAt(3,returnMarkScope)).receipts.at(-1);
        const harvest=JSON.parse(await readVaultRecord('frontier-survival-v1'));
        const event=JSON.parse(craftProof.outcome),sourceReceipt=harvest.receipts.at(-1);
        assert.equal(event.claim,sourceReceipt.claim);
        assert.equal(event.revision,sourceReceipt.revision);
        assert.equal(sourceReceipt.request.source,'artifice:recipe:frontier-split-slate-marks');
        await closer.click();
        await journal.click();
        await page.getByRole('button',{name:'Complete The Missing Return Mark',exact:true}).click();
        await markRow.getByText('completed',{exact:true}).waitFor();
        markSettled=await recordAt(4,returnMarkScope);
        report.returnMark={sighting,sourceReceipt,stagedGroundedMaterialVisits:true,receipts:JSON.parse(markSettled).receipts};
        await closeJournal();
      }
      if(readingNeedle){
        report.stage='obtain both original Kite molts on the botanical Needlewalk profile';
        const folder='../docs/developer-checkpoints/evidence/2026-12-12/';
        const [kite,course,instrument,extra]=await Promise.all([
          'v688-native-windcut-kite.json','v696-native-wind-reader-course.json','v684-native-wind-window-mordant-ingredients.json',
          'v708-native-fifth-flint.json',
        ].map(name=>readFile(new URL(folder+name,import.meta.url),'utf8').then(JSON.parse)));
        assert.equal(extra.generator,generator);
        const {species,approach,origins}=kite;
        const stock=async()=>JSON.parse(await readVaultRecord('frontier-survival-v1'));
        const originalReceipts=(await stock()).receipts.length;
        await menu();
        await page.locator('#skySetNight').click();
        await page.evaluate(([x,y,z])=>{
          const game=window.__mythwroughtTest;
          game.teleportCave(Math.floor(x),y,Math.floor(z));
          game.setOrientation(Math.PI,0);
        },approach);
        await closer.click();
        const readPair=()=>page.evaluate(id=>window.__mythwroughtTest.frontierWildlife(id)
          .map(({origin,position,state,grounded,motionMode})=>({origin,position,state,grounded,motionMode})),species);
        const waitForPair=async (condition,stage)=>{
          try{return await page.waitForFunction(condition,species,{timeout:75000,polling:120});}
          catch(error){report.kiteFailure={stage,actors:await readPair()};throw error;}
        };
        report.stage='ground the original pair on the authored Windcut perches';
        await waitForPair(id=>{
          const pair=window.__mythwroughtTest.frontierWildlife(id);
          return pair.length===2&&pair.every(actor=>actor.grounded&&actor.state!=='dormant');
        },'ground the two source actors');
        assert.deepEqual((await readPair()).map(actor=>actor.origin).sort((a,b)=>b[2]-a[2]),origins);
        await menu();
        await page.locator('#skySetDay').click();
        await closer.click();
        report.stage='observe each original Kite in visible flight';
        for(const origin of origins){
          try{
            await page.waitForFunction(({id,origin,height})=>window.__mythwroughtTest.frontierWildlife(id).some(actor=>
              actor.origin.every((value,axis)=>value===origin[axis])&&!actor.grounded&&
              actor.motionMode==='fly'&&actor.position[1]>origin[1]+height),
            {id:species,origin,height:WINDCUT_KITE_MOLT_FLIGHT_HEIGHT},{timeout:75000,polling:120});
          }catch(error){report.kiteFailure={origin,stage:'original flight',actors:await readPair()};throw error;}
        }
        await menu();
        await page.locator('#skySetNight').click();
        await closer.click();
        report.stage='collect both authentic molts after the authored grounded return';
        await waitForPair(id=>{
          const pair=window.__mythwroughtTest.frontierWildlife(id);
          return pair.length===2&&pair.every(actor=>actor.grounded&&actor.state!=='dormant');
        },'return to both source perches');
        for(const [index,origin] of origins.entries()){
          const reached=await holdForwardTo({x:origin[0],z:origin[2]+.85,ux:0,uz:-1});
          assert.ok(reached&&(await pose()).onGround);
          await page.getByRole('button',{name:'Collect molted quill',exact:true}).tap({timeout:45000});
          await wait(()=>document.getElementById('status').textContent.includes('Collected Molted Kite Quill'));
          const {receipts}=await stock();
          assert.equal(receipts.length,originalReceipts+index+1);
          assert.deepEqual(JSON.parse(receipts.at(-1).outcome).origin,origin);
        }
        report.stage='craft the original Wind Reader before accepting Reading the Needle';
        for(const witness of [...course.twigs.slice(1),...instrument.quartz,...instrument.lichen,extra.found])
          await gatherAtNativeSite(witness);
        await menu();
        const advanced=page.locator('#advancedMenu'),inventory=page.locator('#frontierInventory');
        if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
        for(const [label,count] of [['Wooden Peg',2],['Vane Fletching',1],['Stone Grit',3],['Rime Sight Window',1],
          ['Lichen Mordant',1],['Splitwood Slat',1],['Wind Reader',1]]){
          await inventory.getByRole('button',{name:'Craft '+label,exact:true}).tap();
          await inventory.getByText(count+' × '+label,{exact:true}).waitFor();
        }
        const originalReader=(await stock()).receipts.at(-1);
        assert.equal(originalReader.request.source,'artifice:recipe:frontier-wind-reader');
        await closer.click();
        await journal.click();
        const readingRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Reading the Needle',exact:true})});
        await page.getByRole('button',{name:'Begin Reading the Needle',exact:true}).click();
        await readingRow.getByText('active',{exact:true}).waitFor();
        await closeJournal();
        const [acceptance,recipe]=JSON.parse(await recordAt(2,readingScope)).receipts;
        assert.equal(acceptance.request.source,'adventure:quest:accept');
        assert.equal(JSON.parse(recipe.outcome).claim,originalReader.claim);
        assert.equal(JSON.parse(recipe.outcome).revision,originalReader.revision);

        report.stage='walk the original Needlewalk span and descend the original Survey Vault stairs';
        await placeAt(windcut,0);
        await ascend(windcut);
        await walk('z',gate.z+.49,0);
        await walk('x',source.spur.x+.5,-Math.PI/2);
        await walk('z',source.vault.landmark.point[2]+.6,0);
        const visit=JSON.parse(await recordAt(3,readingScope)).receipts.at(-1);
        assert.deepEqual(JSON.parse(visit.outcome).point,source.vault.landmark.point);
        const vestibule=await pose();
        assert.ok(vestibule.onGround&&!vestibule.creative);
        await journal.click();
        await page.getByRole('button',{name:'Complete Reading the Needle',exact:true}).click();
        await readingRow.getByText('completed',{exact:true}).waitFor();
        readingSettled=await recordAt(4,readingScope);
        report.readingNeedle={vestibule,originalReader,receipts:JSON.parse(readingSettled).receipts,earlierCraftAccepted:true};
        await closeJournal();
      }
      if(sealedRegister){
        const plan=source.vault,{stations,target,clues}=plan.puzzle;
        const sealedRow=page.getByRole('article').filter({has:page.getByRole('heading',{name:'The Sealed Register',exact:true})});
        report.stage='accept The Sealed Register after the original Reading the Needle';
        await journal.click();
        await page.getByRole('button',{name:'Begin The Sealed Register',exact:true}).click();
        await sealedRow.getByText('active',{exact:true}).waitFor();
        await recordAt(1,sealedScope);
        await closeJournal();
        report.stage='solve and inspect the original Wind Register from its authored controls';
        await walk('z',stations[0].cell[2]+.5,0);
        let revision=0;
        for(const [index,{id,cell:[x,y,z]}] of stations.entries()){
          let here=await pose();
          if(Math.abs(here.x-x-.5)>.23)await walk('x',x+.5,here.x<x+.5?Math.PI/2:-Math.PI/2);
          here=await pose();
          if(Math.abs(here.z-z-.5)>.23)await walk('z',z+.5,here.z<z+.5?0:Math.PI);
          const standing=await pose();
          assert.ok(standing.onGround&&Math.abs(standing.feet-y)<.035);
          const dial=page.getByRole('button',{name:'Turn '+id+' dial · '+clues[index],exact:true});
          for(let step=0;step<target[index];step++){
            await dial.tap();
            await page.evaluate(()=>document.activeElement?.blur());
            await wait(n=>window.__mythwroughtTest.needlewalkRegisterState()?.progress.revision===n,++revision);
          }
        }
        const solved=await page.evaluate(()=>window.__mythwroughtTest.needlewalkRegisterState());
        assert.deepEqual(solved.progress.dials,target);
        assert.ok(solved.progress.solved);
        assert.equal(solved.registerInspected,undefined);
        await page.getByRole('button',{name:'Inspect Wind Register',exact:true}).tap();
        const inspectionChapter=JSON.parse(await recordAt(2,sealedScope)).receipts[1];
        const inspection=JSON.parse(await readVaultRecord()).receipts.at(-1);
        assert.equal(inspection.request.source,'dungeon:puzzle:inspect');
        assert.equal(JSON.parse(inspectionChapter.outcome).claim,inspection.claim);
        assert.equal(JSON.parse(inspectionChapter.outcome).revision,inspection.revision);
        report.stage='open the authentic panel and enter the concealed chamber';
        const [centerX,,centerZ]=plan.landmark.point;
        await walk('x',centerX+.55,-Math.PI/2);
        await walk('z',centerZ+.45,Math.PI);
        const [panelX,,panelZ]=plan.hiddenDoor;
        await walk('x',panelX+.45,-Math.PI/2);
        await walk('z',panelZ-.48,0);
        await page.getByRole('button',{name:'Open concealed stone panel',exact:true}).tap();
        await wait(cells=>cells.every(cell=>window.__mythwroughtTest.block(...cell)===0),plan.hiddenPanel);
        const door=JSON.parse(await readVaultRecord()).receipts.at(-1);
        assert.equal(door.request.source,'dungeon:concealed-door:reveal');
        await walk('z',panelZ+2.45,0);
        const chamber=await pose();
        assert.ok(chamber.onGround&&!chamber.creative);
        const visit=JSON.parse(await recordAt(3,sealedScope)).receipts[2];
        assert.equal(JSON.parse(visit.outcome).claim,door.claim);
        await journal.click();
        await page.getByRole('button',{name:'Complete The Sealed Register',exact:true}).click();
        await sealedRow.getByText('completed',{exact:true}).waitFor();
        sealedSettled=await recordAt(4,sealedScope);
        rawRegister=await readVaultRecord();
        report.sealedRegister={chamber,inspection,door,receipts:JSON.parse(sealedSettled).receipts};
        await closeJournal();
      }
      if(needleSettles){
        const title='Where the Needle Settles',level='Surveyor’s Spirit Level';
        const row=page.getByRole('article').filter({has:page.getByRole('heading',{name:title,exact:true})});
        report.stage='accept the final chapter and inspect the original Spirit Level';
        await journal.click();
        await page.getByRole('button',{name:'Begin '+title,exact:true}).click();
        await row.getByText('active',{exact:true}).waitFor();
        await recordAt(1,endingScope);
        await closeJournal();
        await page.getByRole('button',{name:'Take '+level,exact:true}).tap();
        const levelId='veilreach:artifact:surveyors-spirit-level';
        await wait(id=>window.__mythwroughtTest.needlewalkRegisterState()?.inventory?.stock[id]===1,levelId);
        await page.getByRole('button',{name:'Inspect '+level,exact:true}).tap();
        const inspection=JSON.parse(await recordAt(2,endingScope)).receipts[1];
        rawRegister=await readVaultRecord();
        const levelSource=JSON.parse(rawRegister).receipts.at(-1);
        assert.equal(levelSource.request.source,'dungeon:reward:inspect');
        assert.equal(JSON.parse(inspection.outcome).claim,levelSource.claim);
        assert.equal(JSON.parse(inspection.outcome).revision,levelSource.revision);

        report.stage='mine the original Vein Spar and make the Spirit Level Bearing';
        const spar=JSON.parse(await readFile(new URL(
          '../docs/developer-checkpoints/evidence/2026-12-12/v716-native-needlewalk-spar.json',import.meta.url),'utf8'));
        assert.equal(spar.generator,generator);
        await gatherAtNativeSite(spar.found);
        const advanced=page.locator('#advancedMenu'),inventory=page.locator('#frontierInventory');
        await menu();
        if(!await advanced.evaluate(details=>details.open))await advanced.locator('summary').click();
        await inventory.getByText('1 × Needlewalk Vein Spar',{exact:true}).waitFor();
        await inventory.getByRole('button',{name:'Craft Spirit Level Bearing',exact:true}).tap();
        await inventory.getByText('1 × Spirit Level Bearing',{exact:true}).waitFor();
        assert.equal(await inventory.getByText('1 × Needlewalk Vein Spar',{exact:true}).count(),0);
        endingStock=await readVaultRecord('frontier-survival-v1');
        const bearingSource=JSON.parse(endingStock).receipts.at(-1);
        const bearing=JSON.parse(await recordAt(3,endingScope)).receipts[2];
        assert.equal(bearingSource.request.source,'artifice:recipe:frontier-lap-spar-bearing');
        assert.equal(JSON.parse(bearingSource.request.evidence).elapsedTicks,24);
        assert.equal(JSON.parse(bearing.outcome).claim,bearingSource.claim);
        assert.equal(JSON.parse(bearing.outcome).revision,bearingSource.revision);
        await closer.click();

        report.stage='return to the original Needlewatch sighting line and finish the final chapter';
        await placeAt(windcut,0);
        await ascend(windcut);
        await walk('z',gate.z+.49,0);
        await walk('x',source.spur.x+.5,-Math.PI/2);
        await walk('x',source.relay.entrance[0]+.65,-Math.PI/2);
        await walk('z',source.relay.sightingLine[2]+.52,Math.PI);
        const visit=JSON.parse(await recordAt(4,endingScope)).receipts[3];
        assert.deepEqual(JSON.parse(visit.outcome).point,source.relay.sightingLine);
        const sighting=await pose();
        assert.ok(sighting.onGround&&!sighting.creative);
        await journal.click();
        await page.getByRole('button',{name:'Complete '+title,exact:true}).click();
        await row.getByText('completed',{exact:true}).waitFor();
        endingSettled=await recordAt(5,endingScope);
        report.needleSettles={sighting,levelSource,bearingSource,stagedGroundedSparVisit:true,
          receipts:JSON.parse(endingSettled).receipts};
        await closeJournal();
      }
      if(verifyAchievements){
        report.stage='read the original achievements after their verified chapter settlements';
        achievementBytes=await recordAt(needleSettles?3:1,achievementScope);
        const receipts=JSON.parse(achievementBytes).receipts;
        assert.deepEqual(receipts.map(row=>row.claim),['veilreach:achievement:both-directions',
          ...(needleSettles?['veilreach:achievement:weathered-seams','veilreach:achievement:a-steady-reading']:[])]);
        assert.equal(JSON.parse(receipts[0].outcome).claim,JSON.parse(returnSettled).receipts.at(-1).claim);
        if(needleSettles){
          const mineralReceipts=JSON.parse(endingStock).receipts;
          const minerals=JSON.parse(receipts[1].outcome).minerals;
          assert.equal(minerals.length,3);
          for(const row of minerals)assert.equal(row.claim,mineralReceipts[row.revision-1].claim);
          assert.equal(JSON.parse(receipts[2].outcome).claim,JSON.parse(endingSettled).receipts.at(-1).claim);
        }
        const panel=page.getByRole('region',{name:'Frontier achievements'});
        await journal.click();
        await panel.getByRole('heading',{name:'Both Directions',exact:true}).waitFor();
        if(needleSettles){
          await panel.getByRole('heading',{name:'Weathered Seams',exact:true}).waitFor();
          await panel.getByRole('heading',{name:'A Steady Reading',exact:true}).waitFor();
        }
        await closeJournal();
        report.frontierAchievements={receipts};
      }
      report.stage='reopen the same Adventure receipts offline';
      await context.setOffline(true);
      assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      await journal.waitFor({state:'visible',timeout:30000});
      if(await closer.isVisible())await closer.click();
      await journal.click();
      await firstAscentRow.getByText('completed',{exact:true}).waitFor();
      assert.equal(await recordAt(4),settled);
      if(underCrown){
        if(!await underCrownRow.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await underCrownRow.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(4,hollowScope),hollowSettled);
      }
      if(returnRoute){
        if(!await returnRow.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await returnRow.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(4,gleamstepScope),returnSettled);
        if(surveyorLore){
          assert.deepEqual(await verifyLore(3),report.surveyorLore.entries);
          report.surveyorLore.exactOffline=true;
        }
      }
      if(crewCordage){
        if(!await crewRow.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await crewRow.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(6,crewScope),crewSettled);
        await wait(()=>[...document.querySelectorAll('#frontierInventory li')].some(item=>item.textContent==='1 × Cordage'));
      }
      if(returnMark){
        if(!await markRow.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await markRow.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(4,returnMarkScope),markSettled);
        report.returnMark.exactCold=true;
      }
      if(readingNeedle){
        const row=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Reading the Needle',exact:true})});
        if(!await row.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await row.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(4,readingScope),readingSettled);
        report.readingNeedle.exactCold=true;
      }
      if(sealedRegister){
        const row=page.getByRole('article').filter({has:page.getByRole('heading',{name:'The Sealed Register',exact:true})});
        if(!await row.isVisible()){
          await closeJournal();
          await journal.click();
        }
        await row.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(4,sealedScope),sealedSettled);
        assert.equal(await readVaultRecord(),rawRegister);
        report.sealedRegister.exactCold=true;
      }
      if(needleSettles){
        const row=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Where the Needle Settles',exact:true})});
        await row.getByText('completed',{exact:true}).waitFor();
        assert.equal(await recordAt(5,endingScope),endingSettled);
        assert.equal(await readVaultRecord('frontier-survival-v1'),endingStock);
        report.needleSettles.exactCold=true;
      }
      if(verifyAchievements){
        const panel=page.getByRole('region',{name:'Frontier achievements'});
        await panel.getByRole('heading',{name:'Both Directions',exact:true}).waitFor();
        if(needleSettles){
          await panel.getByRole('heading',{name:'Weathered Seams',exact:true}).waitFor();
          await panel.getByRole('heading',{name:'A Steady Reading',exact:true}).waitFor();
        }
        assert.equal(await recordAt(needleSettles?3:1,achievementScope),achievementBytes);
        report.frontierAchievements.exactCold=true;
      }
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
      assert.deepEqual(report.errors,[]);
      report.offline=true;
      report.pass=true;
      console.log(crewCordage?'Completed the original Windcut and Gleamstep chapters and reopened eighteen Adventure receipts':
        returnRoute?'Completed the original north and south Gleamstep crossings and reopened twelve Adventure receipts':
        underCrown?'Completed both original Windcut Adventures and reopened all eight receipts offline':
        'Completed the original First Ascent in stock Survival and reopened the same four receipts offline');
    }else{
    if(surveyedMapOnly){
      for(const point of [windcut,...ravineVents])await placeAt(point,0);
    }else{
      await placeAt(windcut,0);
      await ascend(windcut);
      await jump();
      await awaitLanding(windcut);
      report.windcutLanded=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
      if(ordinarySurveyed)await saveProgress();
      console.log('Windcut touch ascent and descent passed');
      report.gleamstepCrossings=[];
      for(const [index,from] of ravineVents.entries()){
        const to=ravineVents[1-index],direction=index===0?1:-1;
        await placeAt(from,index===0?0:Math.PI);
        await ascend(from);
        await page.keyboard.down('w');
        try{await page.waitForFunction(({z,direction})=>direction*(window.__mythwroughtTest.m5ObservedPose().z-z)>=-.18,
          {z:to.z,direction},{timeout:120000});}
        finally{await page.keyboard.up('w');}
        const crossing=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
        assert.equal(crossing.creative,false);
        const witness={from,to,crossing};
        report.gleamstepCrossings.push(witness);
        assert.ok(Math.hypot(crossing.x-to.x,crossing.z-to.z)<.32&&crossing.feet>floor+.75);
        await page.keyboard.press('Space');
        try{await awaitLanding(to);}
        finally{
          witness.lastPose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
        }
        if(ordinarySurveyed)await saveProgress();
        console.log('Gleamstep direction',direction,'passed');
      }
    }
    await context.setOffline(true);
    const response=await page.reload({waitUntil:'domcontentloaded'});
    assert.ok(response.fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await page.locator('#miniMapButton').click();
    for(const id of ['windcut-updraft','gleamstep-north-updraft','gleamstep-south-updraft']){
      const option=page.locator('#navLandmarkList option[value="'+id+'"]');
      assert.ok(await option.textContent({timeout:10000}));
    }
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.routes={windcut,gleamstep:ravineVents};
    if(randomSurveyed){
      assert.deepEqual(await page.evaluate(worlds=>worlds.map(([key])=>[key,localStorage.getItem(key)]),occupiedWorlds),occupiedWorlds);
      report.ordinarySurveyedAdmission.occupiedWorldsPreserved=true;
    }
    report.offline=true;
    report.pass=true;
    console.log(surveyedMapOnly?'All three surveyed surface markers recovered offline':
      'Surveyed Windcut and both Gleamstep directions passed and all surface markers recovered offline');
    }
  }else if(updraftMap&&gleamstep){
    const marker=page.locator('#navLandmarkList option[value="gleamstep-north-updraft"]');
    const from=gleamstepVent(source.ravine,-1);
    await page.evaluate(({x,z})=>{
      window.__mythwroughtTest.teleportCave(Math.floor(x),9,Math.floor(z),{offsetZ:z-Math.floor(z)});
    },from);
    await page.locator('#closeHelp').click();
    await wait(()=>document.querySelector('#status').textContent.includes('Gleamstep Updraft · Jump to ascend'));
    const initialFrame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
    await wait(frame=>Number(document.querySelector('#scene').dataset.renderedFrames)>frame+24,initialFrame);
    const openMap=()=>page.locator('#miniMapButton').click();
    await openMap();
    assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Updraft North');
    await context.setOffline(true);
    const response=await page.reload({waitUntil:'domcontentloaded'});
    assert.ok(response.fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await openMap();
    assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Updraft North');
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.landmark='Gleamstep Updraft North';
    report.surface=[from.x,9,from.z];
    report.offline=true;
    report.pass=true;
    console.log('Discovered the original surface updraft in the normal map and recovered it offline');
  }else if(surfaceLaunch&&gleamstep){
    const from=gleamstepVent(source.ravine,-1),to=gleamstepVent(source.ravine,1);
    await page.evaluate(({x,z})=>{
      window.__mythwroughtTest.teleportCave(Math.floor(x),9,Math.floor(z),{offsetZ:z-Math.floor(z)});
      window.__mythwroughtTest.setOrientation(0,0);
    },from);
    await page.locator('#closeHelp').click();
    await wait(()=>document.querySelector('#status').textContent.includes('Gleamstep Updraft · Jump to ascend'));
    await page.locator('#scene').focus();
    await page.keyboard.press('Space');
    await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.01,from.upper);
    await page.keyboard.down('w');
    try{await wait(exit=>window.__mythwroughtTest.m5ObservedPose().z>=exit-.22,to.z);}
    finally{await page.keyboard.up('w');}
    const crossing=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    assert.equal(crossing.creative,false);
    assert.ok(Math.abs(crossing.z-to.z)<.32&&crossing.feet>floor+.75);
    await page.keyboard.press('Space');
    await wait(exit=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(pose.feet-9)<.025&&Math.abs(pose.z-exit)<.4;
    },to.z);
    report.route={from,crossing,landed:await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose())};
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.pass=true;
    console.log('Stock Survival crossed from the northern snow landing to the southern snow landing');
  }else if(surfaceLaunch){
    await page.evaluate(([x,z])=>{
      window.__mythwroughtTest.teleportCave(x,8,z-21,{offsetZ:.3});
      window.__mythwroughtTest.setOrientation(0,0);
    },[x,z]);
    await wait(()=>window.__mythwroughtTest.flightInfo().resident);
    await page.locator('#closeHelp').click();
    await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
    await page.locator('#scene').focus();
    await page.keyboard.press('Space');
    await wait(()=>window.__mythwroughtTest.m5ObservedPose().feet>=20);
    const airborne=await page.evaluate(()=>window.__mythwroughtTest.flightInfo());
    assert.equal(airborne.creativeEnabled,false);
    assert.equal(airborne.active,false);
    await page.keyboard.press('Space');
    await wait(()=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(pose.feet-8)<.025;
    });
    report.launch={heightReached:airborne.position.y,survival:true,returnedToGround:true};
    report.pass=true;
    assert.deepEqual(report.errors,[]);
    console.log('Stock Survival jump rode the natural lift and returned to the original terrain');
  }else if(gleamstep){
    await page.evaluate(([x,feet,z])=>{
      window.__mythwroughtTest.teleportCave(x,feet,z);
      window.__mythwroughtTest.setOrientation(0,0);
    },[x,floor+1,z-9]);
    const owner=runtimeMeshKey(Math.floor(x/16),Math.floor((z+6)/16),runtimeSectionForY(floor));
    await wait(key=>window.__mythwroughtTest.flightInfo().resident&&
      document.querySelector('#scene').dataset.veilreachVisibleOwners?.split(';').includes(key),owner);
    await page.locator('#closeHelp').click();
    await page.keyboard.down('w');
    try{await wait(goal=>window.__mythwroughtTest.m5ObservedPose().z>=goal,z+3);}
    finally{await page.keyboard.up('w');}
    report.reached=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    assert.equal(report.reached.onGround,true);
    assert.equal(report.reached.creative,false);
    assert.ok(Math.abs(report.reached.feet-floor-1)<.03);
    const ridgeBlocks=await page.evaluate(([x,y,z])=>{
      const game=window.__mythwroughtTest;
      return [game.block(x-12,y,z),game.block(x+12,y,z)];
    },[x,floor+8,z]);
    assert.ok(ridgeBlocks.every(Boolean));
    report.ridgeBlocks=ridgeBlocks;
    if(process.argv.includes('--discover')){
      const initialFrame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
      await wait(frame=>Number(document.querySelector('#scene').dataset.renderedFrames)>frame+24,initialFrame);
      const marker=page.locator('#navLandmarkList option[value="gleamstep-ravine"]');
      const openMap=()=>page.locator('#miniMapButton').click();
      await openMap();
      assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Ravine');
      await page.locator('#closeExploration').click();
      await context.setOffline(true);
      const response=await page.reload({waitUntil:'domcontentloaded'});
      assert.ok(response.fromServiceWorker());
      await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
      await openMap();
      assert.equal(await marker.textContent({timeout:10000}),'Gleamstep Ravine');
      report.landmark='Gleamstep Ravine';
      report.offline=true;
    }
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
    assert.deepEqual(report.errors,[]);
    report.pass=true;
    console.log('Walked through the native valley in Survival with both ridges present');
  }else{
    await page.evaluate(([x,feet,z])=>{
      window.__mythwroughtTest.teleportCave(x,feet,z);
      window.__mythwroughtTest.setOrientation(0,0);
    },[x,floor+1,z-9]);
    const section=runtimeSectionForY(floor+1);
    const buttress=runtimeMeshKey(Math.floor((x+8)/16),Math.floor(z/16),section);
    await wait(key=>window.__mythwroughtTest.flightInfo().resident&&
      document.querySelector('#scene').dataset.veilreachVisibleOwners?.split(';').includes(key),buttress);
    await page.locator('#closeHelp').click();
    await page.keyboard.down('w');
    try{await wait(goal=>window.__mythwroughtTest.m5ObservedPose().z>=goal,z+1);}
    finally{await page.keyboard.up('w');}
    const reached=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    assert.equal(reached.onGround,true);
    assert.ok(Math.abs(reached.feet-floor-1)<.03);
    const standingFrame=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
    await wait(frame=>Number(document.querySelector('#scene').dataset.renderedFrames)>frame+16,standingFrame);
    const openMap=()=>page.locator('#miniMapButton').click();
    const marker=page.locator('#navLandmarkList option[value="windcut-gate"]');
    await openMap();
    assert.equal(await marker.textContent({timeout:10000}),'Windcut Gate');
    await page.locator('#closeExploration').click();
    report.landmark='Windcut Gate';
    const edit=await page.evaluate(()=>{
      const game=window.__mythwroughtTest;
      game.setOrientation(Math.PI/2,0);
      return game.heightTarget().hit;
    });
    assert.ok(edit);
    await wait(cell=>document.querySelector('#scene').dataset.targetBlock===cell.join(','),edit);
    await page.locator('#dig').click();
    await wait(cell=>window.__mythwroughtTest.block(...cell)===0,edit);
    report.edit=edit;
    report.reached=reached;
    await menu();
    if(!await page.locator('#advancedMenu').evaluate(details=>details.open))
      await page.locator('#advancedMenu summary').click();
    await page.locator('#save').click();
    const legacy=()=>page.evaluate(key=>localStorage.getItem(key),oldKey);
    assert.equal(await legacy(),oldSave);
    await context.setOffline(true);
    const response=await page.reload({waitUntil:'domcontentloaded'});
    assert.ok(response.fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),edit),0);
    assert.equal(await legacy(),oldSave);
    await openMap();
    assert.equal(await marker.textContent({timeout:10000}),'Windcut Gate');
    assert.deepEqual(report.errors,[]);
    report.pass=true;
    report.offline=true;
    console.log('Walked through the generated arch, mined its buttress and reopened the edit offline');
  }
}catch(error){
  report.failure=error.message;
  report.startup=await page.evaluate(()=>({profile:window.__mythwroughtTest?.fourBiomeProfile?.(),
    notice:document.querySelector('#notice')?.textContent,worker:navigator.serviceWorker.controller?.scriptURL})).catch(()=>null);
  report.lastPose=await pose().catch(()=>null);
  report.status=await page.locator('#status').textContent({timeout:1500}).catch(()=>null);
  throw error;
}finally{
  try{
    await writeFile(output,JSON.stringify(report,null,2)+'\n');
  }finally{await browser.close();}
}
