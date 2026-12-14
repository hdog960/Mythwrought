import assert from 'node:assert/strict';
import {gatewayReceiptExtension,isGatewayHealthReceipt} from './helpers/aetherwilds-gateway-receipts.mjs';
import {overlandStops,walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {gatewayBlueprint} from '../src/aetherwilds/gateway.mjs';
import {WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR, WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR,WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR,WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR,WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR,WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR,WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR,WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR} from '../src/environment-ground.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {physicalRegionAt} from '../src/world-height.mjs';
import {aetherwildsFloraRenewal,aetherwildsRenewalRecords} from '../src/world-ascension/aetherwilds-flora-renewal.mjs';
import {SURVEYED_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';
import {validAetherwildsHealth} from '../src/world-ascension/aetherwilds-health-owner.mjs';
import {aetherwildsItemName} from '../src/world-ascension/aetherwilds-local-harvest.mjs';

const ordinaryShadowOverland=process.argv.includes('--ordinary-shadow-overland');
const ordinaryShadow=ordinaryShadowOverland||process.argv.includes('--ordinary-shadow');
const ordinaryCounterweight=process.argv.includes('--ordinary-counterweight');
const ordinaryTrial=ordinaryShadow||ordinaryCounterweight;
const shadowUploadFault=process.argv.includes('--shadow-upload-fault');
if(shadowUploadFault)assert.ok(ordinaryShadow&&!ordinaryShadowOverland&&!ordinaryCounterweight,
  'Use --ordinary-shadow with --shadow-upload-fault for the staged original gallery check');
const withDreadmireShadow=ordinaryShadow||process.argv.includes('--dreadmire-shadow');
const withPrismaticWildlife=process.argv.includes('--prismatic-wildlife');
const withElderwoodWildlife=process.argv.includes('--elderwood-wildlife');
const plainPreview=ordinaryTrial||process.argv.includes('--plain-preview');
const stockGatewayPath=process.env.AETHERWILDS_STOCK_GATEWAY;
const stockGatewayBytes=stockGatewayPath?await readFile(stockGatewayPath):null;
const stockGateway=stockGatewayBytes?JSON.parse(stockGatewayPath.endsWith('.gz')?gunzipSync(stockGatewayBytes):stockGatewayBytes):null;
const existingStockProfileOnly=process.argv.includes('--existing-stock-profile-only');
const verifyExistingStockProfile=existingStockProfileOnly||process.argv.includes('--verify-existing-stock-profile');
if(verifyExistingStockProfile)assert.ok(stockGateway,'Provide the exact native stock gateway fixture');
const seed=stockGateway?.seed??SURVEYED_AETHERWILDS_GATEWAY_SEED;
const gatewayClaim=stockGateway?.gateway??'aw:gateway:v2:-757:96:-28:155';
let stockPedestal;
if(stockGateway){
  assert.ok(plainPreview&&stockGateway.nativeForward.ok&&stockGateway.nativeBackward.ok&&stockGateway.originalRelicRay&&stockGateway.terrainSaveExact);
  const claim=gatewayClaim.match(/^aw:gateway:v2:(-?\d+):(-?\d+):(-?\d+):(-?\d+)$/);
  assert.ok(claim,'The native report must identify the original gateway claim');
  const [claimSeed,gateX,gateY,gateZ]=claim.slice(1).map(Number);
  assert.equal(claimSeed,seed);
  assert.deepEqual(stockGateway.route.at(-1),[gateX,gateY+1,gateZ+2]);
  assert.equal(stockGateway.nativeForward.reached,stockGateway.route.length);
  assert.equal(stockGateway.nativeBackward.reached,stockGateway.route.length);
  const {x,y,z}=gatewayBlueprint().pedestal;
  stockPedestal=[gateX+x+.5,gateY+y+.5,gateZ+z+.5];
  assert.equal(createHash('sha256').update(JSON.stringify(stockGateway.route)).digest('hex'),stockGateway.routeSha256);
}
const miningPath=process.env.AETHERWILDS_MINING_COHORT;
const miningCohort=miningPath?JSON.parse(await readFile(miningPath,'utf8')):null;
if(miningCohort)assert.ok(plainPreview);
const overlandPath=process.env.AETHERWILDS_OVERLAND_COHORT;
async function readOverlandFixture(path){
  const bytes=await readFile(path);
  return JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes);
}
const overlandCohort=overlandPath?await readOverlandFixture(overlandPath):null;
if(overlandCohort)assert.ok(plainPreview&&!miningCohort);
const harvestOverland=process.argv.includes('--overland-harvest');
const overlandCase=process.env.AETHERWILDS_OVERLAND_CASE;
const linkedOverland=process.argv.includes('--linked-overland');
const nativeProofFlag='--overland-native-proof=';
const overlandProofPaths=[process.env.AETHERWILDS_OVERLAND_NATIVE_PROOF,...process.argv
  .filter(arg=>arg.startsWith(nativeProofFlag)).map(arg=>arg.slice(nativeProofFlag.length))].filter(path=>path!==undefined);
const overlandProofs=await Promise.all(overlandProofPaths.map(readOverlandFixture));
const overlandProof=overlandProofs[0];
if(overlandProof)assert.ok(overlandCohort&&!stockGateway);
if(harvestOverland)assert.ok(overlandProof&&(overlandCase||linkedOverland));
const overlandCases=overlandCohort?.cases.filter(row=>!overlandCase||row.id===overlandCase)??[];
const overlandWitnesses=new Map();
for(const proof of overlandProofs){
  assert.deepEqual([proof.seed,proof.generator,proof.arrival],[seed,overlandProof.generator,overlandCohort.arrival]);
  for(const witness of proof.results){
    assert.ok(!overlandWitnesses.has(witness.id),'Duplicate native overland witness: '+witness.id);
    overlandWitnesses.set(witness.id,witness);
  }
}
if(linkedOverland){
  assert.ok(overlandCases.length>1&&!overlandCase);
  for(const [index,row] of overlandCohort.cases.entries()){
    if(!index)continue;
    const previous=overlandCohort.cases[index-1];
    assert.ok(row.path.length>previous.path.length);
    assert.deepEqual(row.path.slice(0,previous.path.length),previous.path);
  }
}
const withPrismAndMire=plainPreview&&!stockGateway&&!miningCohort&&!overlandCohort&&!ordinaryTrial||process.argv.includes('--prism-and-mire');
const floraCohortPath=process.env.AETHERWILDS_FLORA_COHORT;
const floraCohort=floraCohortPath?JSON.parse(await readFile(floraCohortPath,'utf8')):null;
const withRegionalWildlife=withPrismAndMire||withPrismaticWildlife||withElderwoodWildlife||process.argv.includes('--regional-wildlife');
const wildlifeRegion=withPrismAndMire?'prism-and-mire':withElderwoodWildlife?'elderwood':withPrismaticWildlife?'prismatic':null;
const withGoldenCounterweight=ordinaryCounterweight||process.argv.includes('--golden-counterweight');
const withPropagation=process.argv.includes('--seed-propagation');
const withFungal=process.argv.includes('--fungal-trial');
const withWind=process.argv.includes('--wind-reliquary');
const withWillow=process.argv.includes('--silver-willow');
const withStone=process.argv.includes('--verdant-stone');
const withDreamwood=process.argv.includes('--dreamwood');
const withFungalWildlife=process.argv.includes('--fungal-wildlife');
const withVerdantWildlife=withFungalWildlife||process.argv.includes('--verdant-wildlife');
const withWildlife=withRegionalWildlife||withVerdantWildlife||withDreamwood||process.argv.includes('--wildlife');
const generator=stockGateway?.generator??overlandProof?.generator??(withPrismAndMire||floraCohort||miningCohort||overlandCohort?WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR:
  ordinaryTrial?WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR:
  withElderwoodWildlife?WORLD_ASCENSION_AETHERWILDS_ELDERWOOD_WILDLIFE_GENERATOR:
  withPrismaticWildlife?WORLD_ASCENSION_AETHERWILDS_PRISMATIC_WILDLIFE_GENERATOR:
  withRegionalWildlife?WORLD_ASCENSION_AETHERWILDS_REGIONAL_WILDLIFE_GENERATOR:withDreadmireShadow?WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR:withGoldenCounterweight?WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR:withPropagation?WORLD_ASCENSION_AETHERWILDS_SEED_PROPAGATION_GENERATOR:withFungalWildlife?WORLD_ASCENSION_AETHERWILDS_FUNGAL_WILDLIFE_GENERATOR:withVerdantWildlife?WORLD_ASCENSION_AETHERWILDS_VERDANT_WILDLIFE_GENERATOR:withFungal?WORLD_ASCENSION_AETHERWILDS_FUNGAL_TRIAL_GENERATOR:withWind?WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR:withWillow?WORLD_ASCENSION_AETHERWILDS_SILVER_WILLOW_GENERATOR:withStone?WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR:withDreamwood?WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR:withWildlife?WORLD_ASCENSION_AETHERWILDS_WILDLIFE_GENERATOR:WORLD_ASCENSION_SURVEYED_AETHERWILDS_GENERATOR);
if(overlandCohort)assert.ok(overlandCases.length,'No original overland case matches the selection');
let ordinaryTrialProof, ordinaryShadowRoute;
if(ordinaryTrial){
  assert.ok(!stockGateway&&!miningCohort&&!overlandCohort&&!floraCohort&&!withWildlife&&
    withDreadmireShadow!==withGoldenCounterweight,'Use one ordinary regional trial per qualification');
  const inputs=ordinaryCounterweight?{
    report:'original-golden-counterweight-v121-native.json', source:'v575-golden-counterweight-native.json',
    route:'v575-golden-full-approach.json.gz',
  }:{
    report:'original-dreadmire-shadow-v121-native.json', source:'v580-dreadmire-shadow-native.json',
    route:'v580-dreadmire-full-approach.json.gz',
  };
  const readEvidence=(date,file)=>readFile(new URL('../docs/developer-checkpoints/evidence/'+date+'/'+file,import.meta.url));
  const [proofBytes,sourceBytes,routeBytes]=await Promise.all([
    readEvidence('2026-12-14',inputs.report),readEvidence('2026-12-12',inputs.source),readEvidence('2026-12-12',inputs.route),
  ]);
  const proof=JSON.parse(proofBytes),native=JSON.parse(sourceBytes);
  assert.equal(createHash('sha256').update(sourceBytes).digest('hex'),proof.originalEvidenceSha256);
  assert.equal(createHash('sha256').update(routeBytes).digest('hex'),proof.originalRouteSha256);
  assert.deepEqual([proof.seed,proof.generator,proof.site],[seed,generator,native.site]);
  const archived=JSON.parse(gunzipSync(routeBytes));
  assert.equal(proof.positions,archived.route.length);
  if(ordinaryShadowOverland){
    assert.deepEqual([archived.seed,archived.generator],[seed,native.generator]);
    assert.equal(proof.arrivalCourse.forward.reached,proof.positions);
    assert.equal(proof.arrivalCourse.reverse.reached,proof.positions);
    assert.deepEqual(archived.route[0],{x:Math.floor(proof.arrival.x),feet:proof.arrival.feet,z:Math.floor(proof.arrival.z)});
    assert.deepEqual(archived.route.at(-1),native.caveApproach.at(-1));
    ordinaryShadowRoute=archived.route.map(({x,feet,z})=>[x,feet,z]);
  }
  assert.ok(proof.arrivalCourse.forward.ok&&proof.arrivalCourse.reverse.ok&&proof.exactColdReceiptAndTerrain);
  assert.deepEqual(proof.receipts.map(row=>JSON.parse(row.outcome).action),
    ['regional-entry',...native.activations.map(()=> 'regional-device'),'regional-gallery','regional-sanctum']);
  if(ordinaryCounterweight)assert.equal(proof.physicalWeightRefusals,native.activations.length*2);
  ordinaryTrialProof={...proof,sha256:createHash('sha256').update(proofBytes).digest('hex')};
}
for(const {id,path,digest,resource,crossed} of overlandCases){
  assert.equal(createHash('sha256').update(JSON.stringify(path)).digest('hex'),digest);
  if(overlandProof){
    const witness=overlandWitnesses.get(id);
    assert.ok(witness?.forward.ok&&witness.reverse.ok&&witness.unharvested,'Missing exact native witness: '+id);
    assert.deepEqual([witness.digest,witness.positions,witness.forward.reached,witness.reverse.reached,
      witness.transitions,witness.unchangedOriginalObservation],[digest,path.length,path.length,path.length,crossed,resource.observation]);
  }
  if(harvestOverland)assert.equal(aetherwildsFloraRenewal(seed,resource.cell,resource.material,generator),undefined,
    'The finite overland fixture requires its original one-time flora policy: '+id);
}
const gliderHome=[315.5,31,1224.5];
const habitats=withVerdantWildlife?(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v564-verdant-wildlife-native.json',import.meta.url),'utf8').then(JSON.parse)).actors:[];
const fungalHabitats=withFungalWildlife?(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v571-fungal-native-habitats.json',import.meta.url),'utf8').then(JSON.parse)).actors:[];
const regionalHabitats=withRegionalWildlife?(await Promise.all((wildlifeRegion?[wildlifeRegion]:['golden','dreadmire']).map(async area=>{
  const name={
    prismatic:'v726-physical-section-prismatic-original-aetherwilds-habitats.json',
    elderwood:'v732-physical-section-elderwood-original-aetherwilds-habitats.json',
    'prism-and-mire':'v742-physical-section-prism-and-mire-original-aetherwilds-habitats.json',
  }[area]??'v612-'+area+'-original-aetherwilds-habitats.json';
  const file=new URL('../docs/developer-checkpoints/evidence/2026-12-12/'+name,import.meta.url);
  return JSON.parse(await readFile(file,'utf8')).observed.map(row=>({...row,area,
    flying:withPrismAndMire&&['aw:mirror-finch','aw:veil-moth'].includes(row.id),
    travel:row.travel.map(({x,feet,z})=>[x+.5,feet,z+.5])}));
}))).flat():[];
const readGlider=()=>page.evaluate(()=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife??'{}').meadowGlider);
const waitForGlider=()=>wait(home=>{
  const wildlife=JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife??'{}');
  const glider=wildlife.meadowGlider;
  return !wildlife.error&&glider?.species==='aw:meadow-glider'&&glider.clearance==='clear'&&
    glider.originalHome.every((value,index)=>value===home[index]);
},gliderHome);

const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
let shadowEnvironment;
if(ordinaryShadowOverland||shadowUploadFault){
  const response=await fetch(new URL('nonblock-stage-assets.json',origin),{signal:AbortSignal.timeout(15000)});
  assert.ok(response.ok,'The exact installation manifest is unavailable');
  const bytes=Buffer.from(await response.arrayBuffer());
  const manifestSha256=createHash('sha256').update(bytes).digest('hex');
  const expected=process.env.AETHERWILDS_EXPECTED_MANIFEST_SHA256;
  if(shadowUploadFault){
    assert.match(expected??'',/^[a-f0-9]{64}$/,'Pin the exact staged manifest for an upload-fault check');
    assert.ok(process.env.AETHERWILDS_EXPECTED_RELEASE,'Pin the exact staged release for an upload-fault check');
  }
  if(expected)assert.equal(manifestSha256,expected);
  shadowEnvironment={origin,node:process.version,manifestVersion:JSON.parse(bytes).version,manifestSha256};
}
const {chromium}=createRequire(import.meta.url)('playwright');
const browserArgs=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const viewport={width:720,height:360};
const started=performance.now();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:browserArgs});
const context=await browser.newContext({viewport,hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,browser:browser.version(),errors:[]};
if(shadowEnvironment)report.environment={...shadowEnvironment,viewport,browserArgs};
const reportPath=process.env.AETHERWILDS_SURVEY_REPORT??'aetherwilds-surveyed-gateway-browser.json';
async function saveReport(){
  const temporary=reportPath+'.tmp';
  await writeFile(temporary,JSON.stringify(report,null,2)+'\n');
  await rename(temporary,reportPath);
}
const exactTerrain=()=>page.evaluate(key=>localStorage.getItem(key),V8_STORAGE_PREFIX+worldSlotKey(seed));
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:180000,polling:120});
const menu=()=>page.locator('#menu').tap();
const readReceipt=()=>page.evaluate(({dbName,store,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(dbName);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
    const tx=db.transaction(store),request=tx.objectStore(store).get(key);
    tx.oncomplete=()=>{db.close();resolve(request.result);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  };
}),{dbName:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+seed,'private-aetherwilds',generator])});

async function readSettledGateway(previous,initial){
  const deadline=Date.now()+15000;
  while(Date.now()<deadline){
    const raw=await readReceipt();
    assert.ok(raw,'The exact installed gateway journal is missing');
    const current=JSON.parse(raw), state=JSON.parse(current.state);
    if(state.healthPending){
      await page.waitForTimeout(100);
      continue;
    }
    const {health,healthPending,...gatewayState}=state;
    assert.ok(validAetherwildsHealth(state));
    assert.deepEqual(gatewayState,JSON.parse(initial.state));
    assert.deepEqual(current.receipts.slice(0,previous.revision),previous.receipts);
    assert.equal(current.receipts.filter(row=>row.claim===gatewayClaim).length,1);
    const landed=gatewayReceiptExtension(initial,current);
    assert.ok(landed.every(isGatewayHealthReceipt),'Only original gameplay health settlements may extend the gateway journal');
    return {current,landed,health:health??null};
  }
  assert.fail('The live gameplay health reservation did not settle');
}

const waitForWorld=async()=>{
  await wait(({seed,generator})=>{
    const profile=window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed===seed&&profile.generator===generator;
  },{seed,generator});
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:180000});
};

async function verifyExistingSameSeed(origin){
  const previousGenerator=WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const existing=await browser.newContext({viewport:{width:720,height:360},hasTouch:true,isMobile:true});
  try{
    const historicalPage=await existing.newPage();
    historicalPage.on('pageerror',error=>report.errors.push(error.message));
    const icon=new URL('assets/icon.svg',origin).href;
    await historicalPage.goto(icon,{waitUntil:'domcontentloaded'});
    assert.equal(await historicalPage.evaluate(()=>document.documentElement.localName),'svg');
    const fixture=await historicalPage.evaluate(async ({root,seed,generator})=>{
      const [{createMountainV8IsolatedWorld},{saveM2World},{mountainV8Storage,setMountainV8Active,V8_STORAGE_PREFIX},
        {BIOME_PROFILE_SUFFIX},{worldSlotKey,SELECTED_SEED_KEY},{BLOCK}]=await Promise.all([
        import(root+'src/manual-biomes/mountain-v8-new-world-admission.mjs'),
        import(root+'src/manual-biomes/m2-runtime-bridge.mjs'),
        import(root+'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
        import(root+'src/manual-biomes/profile-storage.mjs'),import(root+'src/seeds.mjs'),import(root+'src/voxel.mjs'),
      ]);
      const {world}=await createMountainV8IsolatedWorld(String(seed),{confirmed:true,generator,storage:localStorage});
      const storage=mountainV8Storage(localStorage),edit=[42,240,-42,BLOCK.STONE];
      if(!world.set(...edit)||!saveM2World(storage,world,{select:false}).ok)throw Error('Could not stage the existing v48 save');
      storage.setItem(SELECTED_SEED_KEY,String(seed));
      setMountainV8Active(localStorage,true);
      const key=V8_STORAGE_PREFIX+worldSlotKey(seed),keys=[key,key+BIOME_PROFILE_SUFFIX];
      return {keys,bytes:keys.map(key=>localStorage.getItem(key)),edit};
    },{root:origin,seed,generator:previousGenerator});
    assert.ok(fixture.bytes.every(Boolean));
    const check=async()=>{
      await historicalPage.waitForFunction(({expected,seed})=>
        window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
        window.__mythwroughtTest?.m5ObservedPose()?.seed===seed&&document.querySelector('#scene')?.dataset.mobWriter==='active',
      {expected:previousGenerator,seed},{timeout:180000,polling:120});
      assert.deepEqual(await historicalPage.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),fixture.keys),fixture.bytes);
    };
    await historicalPage.goto(origin+'?alpha-preview',{waitUntil:'domcontentloaded',timeout:180000});
    await check();
    const build=await historicalPage.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(report.build??build,build);
    report.build=build;
    await historicalPage.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await existing.setOffline(true);
    assert.ok((await historicalPage.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    assert.equal(await historicalPage.evaluate(()=>navigator.onLine),false);
    await check();
    report.existingSameSeed={generator:previousGenerator,edit:fixture.edit,exactSaveAndProfileOffline:true};
  }finally{await existing.close();}
}

const approach=async()=>{
  await menu();
  await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(96,-27,157);
    game.aimAtStagedPoint(96.5,-24.5,155.5);
  });
  await page.locator('#closeHelp').tap();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround&&
    window.__mythwroughtTest.flightInfo().resident);
};
const status=expected=>wait(label=>document.querySelector('#status').textContent===label,expected);
const tap=name=>page.getByRole('button',{name,exact:true}).tap({timeout:90000});

const readPose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
async function followWildlifeTrail(points,afterStop=()=>{},timeoutPerBlock=0){
  await page.evaluate(()=>document.activeElement?.blur());
  for(const [x,feet,z] of points){
    const initial=await readPose();
    const dx=x-initial.x,dz=z-initial.z,range=Math.hypot(dx,dz);
    if(range<.12)continue;
    const timeout=Math.max(20000,range*timeoutPerBlock);
    await page.evaluate(heading=>window.__mythwroughtTest.setOrientation(heading,0),Math.atan2(dx,dz));
    await page.keyboard.down('w');
    try{
      const reached=await page.evaluate(({x,z,ux,uz,timeout})=>new Promise(resolve=>{
        const end=performance.now()+timeout;
        function sample(){
          const p=window.__mythwroughtTest.m5ObservedPose();
          const near=(x-p.x)*ux+(z-p.z)*uz<=.10;
          if(near||performance.now()>=end){
            document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
            resolve(near);
          }else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),{x,z,ux:dx/range,uz:dz/range,timeout});
      assert.ok(reached,JSON.stringify({x,feet,z,initial,timeout,actual:reached?undefined:await readPose()}));
      await page.waitForFunction(([x,feet,z])=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x,p.z-z)<.34;
      },[x,feet,z],{timeout:12000,polling:'raf'});
      await afterStop([x,feet,z]);
    }finally{await page.keyboard.up('w');}
  }
}
async function walkStockGateway(name){
  const { route,spawn }=stockGateway;
  const leg={name,stops:[]};
  report.stockGateway.legs.push(leg);
  report.stage='walk the original gateway route from the '+name+' spawn';
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  await wait(({x,feet,z})=>{
    const game=window.__mythwroughtTest,p=game.m5ObservedPose();
    return p.onGround&&!p.creative&&game.flightInfo().resident&&
      Math.hypot(p.x-x,p.feet-feet,p.z-z)<.06;
  },spawn);
  leg.spawn=await readPose();
  await saveReport();
  for(const target of overlandStops(route,[{p:stockGateway.surface}],true)){
    leg.target=target;
    leg.stops.push({target,pose:await walkStockStop(page,target)});
    if(leg.stops.length%16===0)await saveReport();
  }
  leg.end=await readPose();
  const [x,feet,z]=route.at(-1);
  assert.ok(leg.end.onGround&&!leg.end.creative&&Math.hypot(leg.end.x-x-.5,leg.end.feet-feet,leg.end.z-z-.5)<.34);
  await page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),stockPedestal);
  await saveReport();
}

async function sampleOverland({ready,entry,arrival}){
  assert.deepEqual([overlandCohort.seed,overlandCohort.arrival],[seed,entry]);
  assert.equal(overlandProof?.generator??overlandCohort.generator,generator);
  const results=[];
  report.overland={actualArrival:arrival,cases:results,groundedDestinationStaging:false};
  const slot=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const originalBefore=await page.evaluate(slot=>localStorage.getItem(slot),slot);
  const source=(...point)=>page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
  const originalReceipt=JSON.parse(await readReceipt()),itemName=id=>id.replace(/^aw:/,'').split('-')
    .map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
  const linkedLegs=[];
  if(linkedOverland)report.overland.sharedPath=true;
  const timeoutPerBlock=linkedOverland?5500:0;
  async function walkBack({route,crossed,start,result}){
    report.stage=linkedOverland?'walk back from '+result.id+' after the cold reopen':'walk back to the paired rod after the cold reopen';
    await followWildlifeTrail(overlandStops(route.toReversed(),crossed),async()=>{
      result.inward.push(await readPose());
      if(harvestOverland&&result.inward.length%32===0)await saveReport();
    },timeoutPerBlock);
    result.returned=await readPose();
    assert.ok(Math.hypot(result.returned.x-start.x,result.returned.feet-start.feet,result.returned.z-start.z)<.34);
  }
  let saved,previousPath;
  for(const {id,path,digest,resource,crossed} of overlandCases){
    const route=linkedOverland&&previousPath?path.slice(previousPath.length-1):path;
    const [x,feet,z]=route[0];
    const departure=route===path?entry:{x:x+.5,feet,z:z+.5};
    const start=await readPose();
    assert.ok(Math.hypot(start.x-departure.x,start.feet-departure.feet,start.z-departure.z)<.34);
    const result={id,digest,positions:path.length,start,outward:[],inward:[]};
    results.push(result);
    if(linkedOverland)result.segmentPositions=route.length;
    report.stage=(linkedOverland?'walk the original overland course to ':'walk from the original rod to ')+itemName(resource.material);
    await followWildlifeTrail(overlandStops(route,crossed),async()=>{
      result.outward.push(await readPose());
      if(harvestOverland&&result.outward.length%32===0)await saveReport();
    },timeoutPerBlock);
    await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
      physicalRegionAt(...resource.cell).key);
    await source(...resource.point);
    const plantLabel=itemName(resource.material)+' · Gather with Mine';
    await wait(label=>document.querySelector('#targetInfo').textContent.includes(label),plantLabel);
    const before=JSON.parse(await readReceipt());
    assert.deepEqual(before.receipts,(saved?JSON.parse(saved):originalReceipt).receipts);
    result.reached=await readPose();
    result.originalPlantLabel=await page.locator('#targetInfo').textContent();
    result.crossed=crossed;
    if(harvestOverland){
      report.stage='gather the original '+itemName(resource.material)+' from the grounded stance';
      await saveReport();
      const receipt=await gatherNaturalFlora(resource);
      const current=JSON.parse(await readReceipt());
      const beforeState=JSON.parse(before.state),state=JSON.parse(current.state);
      const record={cell:resource.cell,plant:resource.material,item:resource.item};
      const evidence=JSON.parse(receipt.request.evidence);
      assert.deepEqual(current.receipts,[...before.receipts,receipt]);
      assert.equal(current.revision,before.revision+1);
      assert.equal(receipt.claim,gatewayClaim+':flora:'+resource.cell.join(':'));
      assert.ok(Number.isSafeInteger(evidence.revision)&&evidence.revision>=0);
      assert.deepEqual(evidence,{...record,revision:evidence.revision});
      assert.equal(receipt.request.sourceRevision,'flora:'+evidence.revision);
      assert.deepEqual(state.harvestedFlora,[...(beforeState.harvestedFlora??[]),record]);
      assert.deepEqual(state.inventory,{...beforeState.inventory,[resource.item]:(beforeState.inventory[resource.item]??0)+1});
      result.harvest=receipt;
      await saveReport();
    }
    report.stage='save and cold reopen the original overland destination';
    await menu();
    const advanced=page.locator('#advancedMenu');
    if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await status('Aetherwilds position saved');
    saved=await readReceipt();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await ready();
    await status('Restored your Aetherwilds position');
    assert.equal(await readReceipt(),saved);
    const position=JSON.parse(JSON.parse(saved).state).aetherwildsPosition.pose;
    result.cold=await readPose();
    assert.ok(Math.hypot(result.cold.x-position.x,result.cold.feet-position.feet,result.cold.z-position.z)<.04);
    result.exactOfflineReadback=true;
    if(harvestOverland){
      await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
        physicalRegionAt(...resource.cell).key);
      await source(...resource.point);
      await wait(label=>!document.querySelector('#targetInfo').textContent.includes(label),plantLabel);
      result.depletedAfterReopen=true;
    }
    const leg={route,crossed,result,start:departure};
    if(linkedOverland){
      linkedLegs.push(leg);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
      report.stage='recovered the original '+itemName(resource.material)+' destination offline';
      await saveReport();
    }else await walkBack(leg);
    previousPath=path;
  }
  for(const leg of linkedLegs.toReversed())await walkBack(leg);
  report.stage='return to the original world through the paired rod';
  await source(entry.rod.x+.5,entry.rod.y+.72,entry.rod.z+.5);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returned=JSON.parse(await readReceipt()),before=JSON.parse(saved);
  assert.deepEqual(returned.receipts.slice(0,before.revision),before.receipts);
  assert.deepEqual(JSON.parse(returned.state).crossing.player,{dimension:'main',x:96,y:-27,z:153});
  assert.equal(await page.evaluate(slot=>localStorage.getItem(slot),slot),originalBefore);
  report.overland.exactMainTerrain=true;
  report.overland.returnReceipt=returned.receipts.at(-1);
  report.overland.originDisconnected=await page.evaluate(()=>!navigator.onLine);
  assert.equal(report.overland.originDisconnected,true);
}
async function stageNativePosition([x,feet,z]){
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,feet,z]);
  await wait(([x,feet,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x,p.z-z)<.15;
  },[x,feet,z]);
}
async function observeHabitat({id,home,flying=false}){
  return (await wait(({id,home,flying})=>{
    const scene=document.querySelector('#scene');
    const wildlife=JSON.parse(scene.dataset.aetherwildsWildlife??'{}');
    const actor=wildlife.surveyedAnimals?.find(row=>row.species===id);
    const moving=flying?actor?.motion==='fly'&&actor.position[1]>home[1]+.05:actor?.grounded;
    return moving&&actor.clearance==='clear'&&actor.modelVertices>0&&
      actor.originalHome.every((coordinate,i)=>coordinate===home[i])?actor:null;
  },{id,home,flying})).jsonValue();
}

async function walkVerdantShelf(x,feet){
  const before=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const direction=Math.sign(x-before.x);
  await page.evaluate(yaw=>window.__mythwroughtTest.setOrientation(yaw,0),direction*Math.PI/2);
  await page.keyboard.down('w');
  try{
    await wait(({x,direction})=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return (x-pose.x)*direction<=.13;
    },{x,direction});
  }finally{await page.keyboard.up('w');}
  await wait(({x,feet})=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.x-x)<.32&&Math.abs(p.feet-feet)<.03&&Math.abs(p.z-1225.5)<.08;
  },{x,feet});
}

const dreamwood={cell:[264,24,1224],material:'aw:dreamwood-trunk',resource:'verdant-timber',item:'dreamwood-log'};
const dreamwoodLabel='Dreamwood Log · Mine';
async function aimAtDreamwood(){
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.5,z+.5),dreamwood.cell);
}

async function collectDreamwood(){
  await walkVerdantShelf(267.5,24);
  await aimAtDreamwood();
  await wait(label=>document.querySelector('#targetInfo').textContent===label,dreamwoodLabel);
  const previous=JSON.parse(await readReceipt());
  await page.locator('#dig').tap();
  await status('Mined Dreamwood Log');
  const mined=JSON.parse(await readReceipt()),state=JSON.parse(mined.state);
  assert.equal(mined.revision,previous.revision+1);
  assert.deepEqual(mined.receipts.slice(0,previous.revision),previous.receipts);
  assert.deepEqual(state.minedResources,[dreamwood]);
  assert.equal(state.inventory[dreamwood.item],1);
  const receipt=mined.receipts.at(-1);
  assert.deepEqual(JSON.parse(receipt.outcome),{...dreamwood,quantity:1});
  console.log('Walked to the original Dreamwood trunk and mined one log');
  return {resource:dreamwood,receipt};
}


async function sampleVerdantStone({ready}){
  const deposit={cell:[24,41,1058],material:'aw:verdant-stone',resource:'verdant-stone',item:'verdant-stone'};
  const purePose=[24,40,1056],label='Verdant Stone · Mine';
  const aim=()=>page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.5,z+.5),deposit.cell);
  await page.evaluate(point=>window.__mythwroughtTest.teleportCave(...point),purePose);
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await aim();
  await wait(text=>document.querySelector('#targetInfo').textContent===text,label);
  const before=JSON.parse(await readReceipt());
  await page.locator('#dig').tap();
  await status('Mined Verdant Stone');
  const mined=JSON.parse(await readReceipt()),state=JSON.parse(mined.state);
  assert.equal(mined.revision,before.revision+1);
  assert.deepEqual(mined.receipts.slice(0,before.revision),before.receipts);
  assert.deepEqual(state.minedResources,[deposit]);
  assert.equal(state.inventory[deposit.item],1);
  const receipt=mined.receipts.at(-1);
  assert.deepEqual(JSON.parse(receipt.outcome),{...deposit,quantity:1});

  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await readReceipt();
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await status('Restored your Aetherwilds position');
  await aim();
  await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
    physicalRegionAt(...deposit.cell).key);
  await page.evaluate(()=>new Promise(resolve=>{
    let frames=0;
    const settled=()=>++frames===12?resolve():requestAnimationFrame(settled);
    requestAnimationFrame(settled);
  }));
  assert.notEqual(await page.locator('#targetInfo').textContent(),label);
  await page.locator('#dig').tap();
  assert.equal(await readReceipt(),saved);
  report.verdantStone={deposit,stagedCaveStance:purePose,receipt,exactOfflineDepletion:true};
  console.log('Mined the original exposed Verdant Stone, and reopened the exhausted cell offline');
}
async function walkWillowLeg(axis, target, feet) {
  const before = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const sign = Math.sign(target - before[axis]);
  const yaw = axis === 'x' ? sign * Math.PI / 2 : sign < 0 ? Math.PI : 0;
  await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), yaw);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(({axis,target,sign}) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return (target - pose[axis]) * sign < .105;
    }, {axis,target,sign}, {timeout:45000});
  } finally {
    await page.keyboard.up('w');
  }
  await wait(({axis,target,feet}) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && Math.abs(pose.feet - feet) < .04 && Math.abs(pose[axis] - target) < .32;
  }, {axis,target,feet});
}

async function sampleSilverWillow({ready}) {
  const cell = [310,30,1236], plant = 'aw:silver-willow-leaves', item = 'silver-willow-cutting';
  const label = 'Silver Willow Leaves · Cut with Mine';
  const aim = () => page.evaluate(([x,y,z]) => window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.5,z+.5), cell);
  const targetVisible = expected => wait(({label,expected}) =>
    (document.querySelector('#targetInfo').textContent === label) === expected, {label,expected});
  async function cut(previous, count) {
    await targetVisible(true);
    await page.locator('#dig').tap();
    await status('Cut Silver Willow Cutting');
    await targetVisible(false);
    const saved = JSON.parse(await readReceipt()), state = JSON.parse(saved.state);
    const receipt = saved.receipts.at(-1);
    const readyAt = JSON.parse(receipt.request.evidence).time + SKY_DAY_MS;
    assert.equal(saved.revision, previous.revision + 1);
    assert.deepEqual(saved.receipts.slice(0, previous.revision), previous.receipts);
    assert.deepEqual(state.willowCuttings, {cell,plant,item,count,readyAt});
    assert.equal(state.inventory[item], count);
    assert.deepEqual(JSON.parse(receipt.outcome), {cell,plant,item,quantity:1,readyAt});
    return {receipt,readyAt};
  }
  async function coldOpen() {
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await ready();
    await status('Restored your Aetherwilds position');
    await aim();
    await wait(key => JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners ?? '{}').keys?.includes(key),
      physicalRegionAt(...cell).key);
  }
  report.stage = 'walk from the rod to the original Silver Willow';
  await walkWillowLeg('x',308.5,27);
  await walkWillowLeg('z',1233.5,27);
  await aim();
  const first = await cut(JSON.parse(await readReceipt()), 1);
  await menu();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved = await readReceipt();
  report.stage = 'reopen the original unexpired cutting offline';
  await coldOpen();
  await targetVisible(false);
  await page.locator('#dig').tap();
  assert.equal(await readReceipt(), saved);
  report.stage = 'harvest the original leaf after one world day';
  await page.clock.setFixedTime(new Date(first.readyAt + 1000));
  await coldOpen();
  const second = await cut(JSON.parse(saved), 2);
  assert.notEqual(first.receipt.claim, second.receipt.claim);
  assert.equal(await page.locator('#scene').evaluate(scene=>scene.getContext('webgl2').getError()), 0);
  await walkWillowLeg('z',1225.5,27);
  await walkWillowLeg('x',296.5,23);
  report.silverWillow = {cell,first:first.receipt,second:second.receipt,walkedFromAndToRod:true,
    unexpiredHarvestRefused:true,exactOfflineRecovery:true,originalGrowthMs:SKY_DAY_MS};
  console.log('Walked to the original Silver Willow, recovered its unexpired cut offline and gathered a second cutting after one day');
}

async function sampleWindReliquary({ready}) {
  const site = 'aw:underground25:entry-trial:3009692879:1505:-39:1335:3';
  const gallery = [1586,-39,1335];
  const archive = [1586,-39,1399];
  const caveStance = [1504,-44,1312];
  const aim = point => page.evaluate(([x,y,z]) => window.__mythwroughtTest.aimAt(x,y,z), point);
  const zone = name => wait(text => document.querySelector('#targetInfo').textContent === text, name);
  async function walk(point) {
    await page.evaluate(([x,y,z]) => window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+1.55,z+.5), point);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(([x,y,z]) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.abs(pose.feet-y) < .04 && Math.hypot(pose.x-x-.5,pose.z-z-.5) < .24;
      }, point, {timeout:90000});
    } finally {
      await page.keyboard.up('w');
    }
  }
  async function follow(points) {
    for (const point of points) await walk(point);
  }
  const prior = JSON.parse(await readReceipt());
  let current = prior;
  async function action(button, feedback, expected, cell) {
    if (cell) await aim(cell);
    await tap(button);
    await status(feedback);
    const next = JSON.parse(await readReceipt());
    assert.equal(next.revision, current.revision + 1);
    assert.deepEqual(next.receipts.slice(0,current.revision), current.receipts);
    const outcome = JSON.parse(next.receipts.at(-1).outcome);
    assert.equal(outcome.action, expected);
    assert.equal(outcome.site, site);
    current = next;
  }
  async function coldSave(expectedZone) {
    await menu();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await status('Aetherwilds position saved');
    const saved = await readReceipt();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await ready();
    await status('Restored your Aetherwilds position');
    assert.equal(await readReceipt(), saved);
    if (expectedZone) await zone(expectedZone);
    current = JSON.parse(saved);
  }
  report.stage = 'walk from the original lower ramp to the Wind Reliquary gate';
  await page.evaluate(cell=>window.__mythwroughtTest.teleportCave(...cell), caveStance);
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await follow([[1505,-44,1312],[1505,-39,1335],[1529,-39,1335]]);
  await action('Open trial gate','Trial open · High bell · Low bell · Middle bell','entry',[1530,-38,1335]);

  report.stage = 'ring the three original wind bells and recover their progress offline';
  await walk([1550,-39,1335]);
  await action('Ring high bell','Wind bells · 1/3','bell',[1550,-38,1334]);
  await coldSave();
  await walk([1539,-39,1335]);
  await action('Ring low bell','Wind bells · 2/3','bell',[1539,-38,1334]);
  await walk([1545,-39,1335]);
  await action('Ring middle bell','Wind-bell trial complete','bell',[1545,-38,1334]);

  report.stage = 'inspect Cloud Gallery and walk through Gale Sanctum';
  await walk(gallery);
  await zone('Cloud gallery');
  await action('Inspect Cloud Gallery','Gale sanctum opened','gallery');
  const sanctum = [[1587,-39,1335],[1587,-39,1326],[1586,-39,1326],[1586,-39,1320],[1599,-39,1320],[1599,-39,1301]];
  await follow(sanctum);
  await zone('Gale sanctum');
  await follow([...sanctum.slice(0,-1).reverse(),gallery]);

  report.stage = 'walk the original Whisper Bridge and Wind Archive';
  await follow([[1587,-39,1335],[1587,-39,1344],[1586,-39,1344],[1586,-39,1345]]);
  await action('Open Whisper Bridge','Whisper Bridge opened','bridge',[1586,-38,1346]);
  await walk([1586,-39,1377]);
  await zone('Whisper bridge chamber');
  await walk([1586,-39,1389]);
  await action('Open Wind Archive','Wind Archive opened','archive',[1586,-38,1390]);
  await walk(archive);
  await zone('Wind archive');

  report.stage = 'open and walk the native sealed return, then cold reopen in Cloud Gallery';
  await walk([1586,-39,1408]);
  await action('Open Cloud Gallery return','Cloud Gallery return opened','return',[1586,-38,1409]);
  await follow([[1586,-39,1409],[1586,-39,1410],[1597,-39,1410],[1597,-39,1364],[1593,-39,1364],
    [1593,-39,1357],[1594,-39,1357],[1594,-39,1356],[1598,-39,1356],[1598,-39,1355],[1601,-39,1355],[1601,-39,1335]]);
  await zone('Cloud Gallery return passage');
  await walk([1599,-39,1335]);
  await zone('Cloud gallery');
  await coldSave('Cloud gallery');
  assert.equal(await page.locator('#scene').evaluate(scene=>scene.getContext('webgl2').getError()),0);
  const receipts = current.receipts.slice(prior.revision)
    .filter(row=>row.request.source==='aetherwilds:wind-reliquary');
  assert.deepEqual(receipts.map(row=>JSON.parse(row.outcome).action),
    ['entry','bell','bell','bell','gallery','bridge','archive','return']);
  report.windReliquary = {site,caveStance,receipts,trial:JSON.parse(current.state).windReliquary,
    recovered:await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose()),exactOfflineRecovery:true};
  console.log('Walked the original Wind Reliquary progression, solved its bells, and reopened the completed Cloud Gallery return offline');
}

async function walkOrdinaryShadowOverland(route,direction,boundary) {
  const targets=overlandStops(route,[],true);
  const [x,feet,z]=route[0];
  const start=await readPose();
  assert.ok(start.onGround&&!start.creative&&Math.hypot(start.x-x-.5,start.feet-feet,start.z-z-.5)<.34);
  report.stage=direction==='outbound'?'walk from the paired rod to the original Shadow cave':'walk from the original Shadow cave back to the paired rod';
  const leg={start,requiredStops:targets.length,stops:[]};
  report.shadowOverland[direction]=leg;
  await saveReport();
  for(const point of targets){
    leg.target=point;
    leg.stops.push({point,pose:await walkStockStop(page,point)});
    if(leg.stops.length%32===0)await saveReport();
  }
  leg.end=await readPose();
  const current=JSON.parse(await readReceipt());
  assert.ok(validAetherwildsHealth(JSON.parse(current.state)));
  const extension=gatewayReceiptExtension(boundary,current);
  assert.ok(extension.every(isGatewayHealthReceipt));
  leg.healthReceipts=extension;
  await saveReport();
  return current;
}

async function openGalleryWithUploadFault(native, tapLabel, statusLabel) {
  const {installShadowUploadObserver,originalShadowUploadPlan}=await import('./helpers/aetherwilds-shadow-upload-fault.mjs');
  const plan = originalShadowUploadPlan(native, generator);
  const check = { faultedOwner: plan.faulted, healthyOwner: plan.healthy, originalWarmPose: plan.warmPose,
    exactMeshes: plan.targets.map(({key,length,sha256})=>({key,length,sha256})) };
  report.shadowUploadRecovery = check;
  const priorBytes = await readReceipt(), prior = JSON.parse(priorBytes);
  const gatePose = native.galleryStation.map((value,axis)=>value+(axis===1?0:.5));
  await stageNativePosition(plan.warmPose);
  await stageNativePosition(gatePose);
  assert.equal(await readReceipt(),priorBytes,'Original warm stance must leave the journal unchanged');
  check.warmed = await page.waitForFunction(owners=>{
    const state = JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}');
    return owners.every(key=>state.keys?.includes(key)) ? state : null;
  },[plan.faulted,plan.healthy],{timeout:15000,polling:60}).then(handle=>handle.jsonValue());
  await page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),native.galleryAim);
  await page.evaluate(installShadowUploadObserver,{faulted:plan.faulted,targets:plan.targets});
  try {
    await tap(tapLabel);
    await status(statusLabel);
    check.whileFaulted = await page.waitForFunction(({faulted,healthy,refreshed})=>{
      const events = globalThis.__mythwroughtShadowUpload.snapshot();
      const stats = JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}');
      const fault = events.find(row=>row.key===faulted&&row.event==='result'&&row.injected&&row.code===1285&&row.actual===0);
      const deletion = fault && events.find(row=>row.event==='deleted'&&row.buffer===fault.buffer);
      const neighbor = fault && events.find(row=>row.key===healthy&&row.event==='result'&&row.code===0&&row.time>=fault.time);
      const repaired = events.some(row=>row.key===faulted&&row.event==='result'&&row.code===0);
      return deletion&&neighbor&&!repaired&&stats.refreshed>refreshed&&
        [faulted,healthy].every(key=>stats.keys?.includes(key)) ? {fault,deletion,neighbor,stats} : null;
    },{faulted:plan.faulted,healthy:plan.healthy,refreshed:check.warmed.refreshed},
    {timeout:30000,polling:50}).then(handle=>handle.jsonValue());
    const opened = JSON.parse(await readReceipt());
    assert.deepEqual(opened.receipts.slice(0,prior.revision),prior.receipts);
    assert.equal(opened.revision,prior.revision+1);
    check.triggerReceipt = opened.receipts.at(-1);
    assert.equal(check.triggerReceipt.request.source,'aetherwilds:regional-trial');
    const outcome = JSON.parse(check.triggerReceipt.outcome);
    assert.deepEqual([outcome.action,outcome.region,outcome.site],['regional-gallery','shadow',native.site]);

    await page.evaluate(()=>globalThis.__mythwroughtShadowUpload.release());
    check.recovered = await page.waitForFunction(({faulted,refreshed})=>{
      const events = globalThis.__mythwroughtShadowUpload.snapshot();
      const stats = JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}');
      const upload = events.find(row=>row.key===faulted&&row.event==='result'&&row.code===0);
      return upload&&stats.refreshed>refreshed&&stats.keys?.includes(faulted) ? {upload,stats} : null;
    },{faulted:plan.faulted,refreshed:check.whileFaulted.stats.refreshed},
    {timeout:30000,polling:50}).then(handle=>handle.jsonValue());
    assert.ok(check.recovered.upload.time>check.whileFaulted.neighbor.time);
  } finally {
    check.events = await page.evaluate(()=>{
      const probe = globalThis.__mythwroughtShadowUpload;
      const trace = probe?.snapshot();
      probe?.restore();
      return trace;
    }).catch(()=>null);
    await saveReport();
  }
  assert.ok(check.events?.length&&check.events.every(row=>row.event!=='result'||row.actual===0),
    'The matched WebGL buffers must have no native errors beyond the controlled injection');
}

async function sampleSurveyedRegionalTrial({ready,entry}) {
  const trial=withDreadmireShadow?{
    region:'shadow', name:'Shadow trial', status:'Shadow timing', action:ordinal=>'Pulse '+ordinal+' shadow rune',
    gallery:'Mourning Gallery', sanctum:'Eclipse Sanctum', stepsPerDevice:1, record:'dreadmireShadow',
    evidence:'v580-dreadmire-shadow-native.json',
  }:{
    region:'counterweight', name:'Sandstone trial', status:'Sun counterweights', action:ordinal=>'Set '+ordinal+' counterweight',
    gallery:'Bone Gallery', sanctum:'Sun Sanctum', stepsPerDevice:2, record:'goldenCounterweight',
    evidence:'v575-golden-counterweight-native.json',
  };
  const native=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/'+trial.evidence,
    import.meta.url),'utf8').then(JSON.parse);
  const roomMarker=native.rooms.at(-1).name;
  const positions=rows=>rows.map(([x,feet,z])=>[x+.5,feet,z+.5]);
  const cave=native.caveApproach.map(({x,feet,z})=>[x,feet,z]);
  const [gallery,sanctum]=native.chamberRoutes.map(route=>route.rows);
  const aim=point=>page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
  async function walk(rows){
    const stations=rows.filter((point,index)=>{
      if(!index||index===rows.length-1||index%5===0)return true;
      const previous=rows[index-1], next=rows[index+1];
      return point[1]!==previous[1]||point[1]!==next[1]||
        point.some((coordinate,axis)=>coordinate-previous[axis]!==next[axis]-coordinate);
    });
    await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
    await followWildlifeTrail(positions(stations.slice(1)));
  }
  const initial=JSON.parse(await readReceipt());
  const terrainBefore=ordinaryTrial?await exactTerrain():null;
  if(ordinaryTrial)assert.ok(terrainBefore);
  if(ordinaryShadowOverland){
    report.shadowOverland={originalRouteSha256:ordinaryTrialProof.originalRouteSha256,
      nativePositions:ordinaryShadowRoute.length,groundedDestinationStaging:false};
  }
  const before=ordinaryShadowOverland?await walkOrdinaryShadowOverland(ordinaryShadowRoute,'outbound',initial):initial;
  report.stage='reach the original '+trial.name+' gate through its native cave';
  if(!ordinaryShadowOverland){
    await stageNativePosition(positions(cave)[0]);
    await walk(cave);
  }
  await walk(native.entranceApproach);
  await aim(native.entryAim);
  await tap('Open '+trial.name+' gate');
  await status(trial.name+' gate opened');

  report.stage='solve the original '+trial.name+' devices';
  const ticks=[];
  let from=0;
  for(const [index,ordinal] of ['first','second','third'].entries()){
    const {station,aim:deviceAim}=native.activations[index*trial.stepsPerDevice];
    const at=native.walkTrial.findIndex(point=>point.every((coordinate,axis)=>coordinate===station[axis]));
    assert.ok(at>from);
    await walk(native.walkTrial.slice(from,at+1));
    from=at;
    await aim(deviceAim);
    for(const plan of native.activations.slice(index*trial.stepsPerDevice,(index+1)*trial.stepsPerDevice)){
      await tap(trial.action(ordinal));
      const progress=withDreadmireShadow?plan.state.progress+'/3':plan.state.values.join(' ');
      await status(trial.status+(plan.state.complete?' verified':' · '+progress));
      const accepted=JSON.parse(await readReceipt()).receipts.at(-1);
      const puzzle=JSON.parse(accepted.outcome).puzzle;
      if(withDreadmireShadow){
        assert.deepEqual({...puzzle,lastTick:plan.state.lastTick},plan.state);
        ticks.push(puzzle.lastTick);
      }else{
        assert.deepEqual(JSON.parse(accepted.request.evidence).target.weight,plan.weight);
        assert.deepEqual(puzzle,plan.state);
      }
    }
  }

  assert.ok(ticks.slice(1).every((tick,index)=>tick>ticks[index]&&tick-ticks[index]<=4));
  report.stage='open '+trial.gallery+' and traverse the original passage into '+trial.sanctum;
  await walk(native.walkTrial.slice(from));
  if(shadowUploadFault)await openGalleryWithUploadFault(native,'Open '+trial.gallery,trial.gallery+' opened');
  else{
    await aim(native.galleryAim);
    await tap('Open '+trial.gallery);
    await status(trial.gallery+' opened');
  }
  await walk(gallery);
  await tap('Inspect '+trial.gallery);
  await status(trial.sanctum+' opened');
  await walk(sanctum);
  await wait(label=>document.querySelector('#targetInfo').textContent===label,roomMarker);
  const reached=await readPose();
  assert.ok(reached.onGround&&!reached.creative);

  const completed=JSON.parse(await readReceipt()), state=JSON.parse(completed.state);
  const receipts=completed.receipts.slice(before.revision);
  assert.equal(receipts.length,native.activations.length+3);
  assert.ok(receipts.every(row=>row.request.source==='aetherwilds:regional-trial'));
  const record=state.regionalTrials[trial.region];
  assert.deepEqual(record.puzzle.values,native.activations.at(-1).state.values);
  assert.equal(record.puzzle.complete,true);
  assert.equal(record.site,native.site);
  assert.equal(record.gallery,'trial-verified');
  assert.equal(record.sanctum,'gallery-verified');
  if(ordinaryTrial){
    const outcomes=rows=>rows.map(row=>{
      const outcome=JSON.parse(row.outcome);
      if(outcome.puzzle.lastTick!==null)outcome.puzzle.lastTick=null;
      return outcome;
    });
    assert.deepEqual(receipts.map(row=>JSON.parse(row.request.evidence).target),
      ordinaryTrialProof.receipts.map(row=>JSON.parse(row.request.evidence).target));
    assert.deepEqual(outcomes(receipts),outcomes(ordinaryTrialProof.receipts));
  }

  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await readReceipt();
  report.stage='reopen the same original '+trial.sanctum+' and receipts offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await status('Restored your Aetherwilds position');
  assert.equal(await readReceipt(),saved);
  await wait(label=>document.querySelector('#targetInfo').textContent===label,roomMarker);
  const restored=await readPose();
  assert.ok(restored.onGround&&Math.hypot(restored.x-reached.x,restored.z-reached.z)<.1);
  await walk(sanctum.toReversed());
  await walk(gallery.toReversed());
  await walk(native.walkTrial.toReversed());
  await walk(native.entranceApproach.toReversed());
  if(!ordinaryShadowOverland)await walk(cave.toReversed());
  report[trial.record]={site:native.site,rooms:native.rooms,reached,restored,nativeReturn:true,ticks,
    receipts,exactOfflineRecovery:true};
  if(ordinaryTrial){
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    assert.equal(await exactTerrain(),terrainBefore);
    Object.assign(report[trial.record],{nativeProofSha256:ordinaryTrialProof.sha256,exactMainTerrain:true});
    if(!ordinaryShadowOverland)report[trial.record].stagedCaveStart=cave[0];
  }
  if(ordinaryShadowOverland){
    await walkOrdinaryShadowOverland(ordinaryShadowRoute.toReversed(),'inbound',JSON.parse(saved));
  }else await stageNativePosition([entry.x,entry.feet,entry.z]);
  await aim([entry.rod.x+.5,entry.rod.y+.72,entry.rod.z+.5]);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returned=JSON.parse(await readReceipt()), boundary=JSON.parse(saved);
  assert.deepEqual(returned.receipts.slice(0,boundary.revision),boundary.receipts);
  report.returnReceipt=returned.receipts.at(-1);
  report.offlineDestination=true;
  if(ordinaryShadowOverland){
    assert.equal(report.returnReceipt.request.source,'aetherwilds:crossing-settled');
    assert.deepEqual(JSON.parse(report.returnReceipt.outcome).destination,{dimension:'main',x:96,y:-27,z:153});
    assert.equal(await exactTerrain(),terrainBefore);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    report.shadowOverland.returnedThroughPairedRod=true;
  }
}

async function sampleSurveyedPropagation({ready,entry}) {
  const witness=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-12/v574-surveyed-native-propagation.json',
    import.meta.url),'utf8').then(JSON.parse);
  const crops=witness.sites;
  const label=text=>wait(text=>document.querySelector('#targetInfo').textContent===text,text);
  const aim=point=>page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
  async function walkNative(path){
    await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
    await followWildlifeTrail(path.slice(1).map(([x,feet,z])=>[x+.5,feet,z+.5]));
  }
  const priorBytes=await readReceipt(), prior=JSON.parse(priorBytes);
  const first=crops[0];
  report.stage='refuse to plant with no native seed';
  await aim(first.plot.aim);
  await label(first.name+' · Needs '+first.itemName);
  await page.locator('#place').tap();
  await status('Needs '+first.itemName);
  assert.equal(await readReceipt(),priorBytes);

  for(const crop of crops){
    report.stage='gather and sow the original '+crop.name;
    await walkNative(crop.original.native.path);
    await aim(crop.original.aim);
    await label(crop.name+' · Gather with Mine');
    await page.locator('#dig').tap();
    await status('Gathered '+crop.itemName);
    await walkNative(crop.original.native.path.toReversed());
    await aim(crop.plot.aim);
    await label(crop.name+' · Sow with Place');
    await page.locator('#place').tap();
    await status('Sowed '+crop.name);
    await label(crop.name+' · Growing');
  }
  const planted=JSON.parse(await readReceipt()), state=JSON.parse(planted.state);
  assert.equal(planted.revision,prior.revision+4);
  for(const [index,crop] of crops.entries()){
    assert.equal(state.inventory[crop.item],0);
    assert.deepEqual(state.seedPropagation[index].cell,crop.plot.cell);
  }
  const [soilX,soilY,soilZ]=crops[0].plot.cell;
  const station=await readPose();
  assert.ok(station.onGround&&!station.creative&&Math.hypot(station.x-entry.x,station.z-entry.z)<.25);
  assert.ok(Math.hypot(station.x-soilX,station.feet-soilY,station.z-soilZ)<5);
  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await readReceipt();
  async function reopen(){
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await ready();
    await status('Restored your Aetherwilds position');
  }
  report.stage='recover the two growing plots and inventory debits offline';
  await reopen();
  const last=crops.at(-1);
  await aim(last.plot.aim);
  await label(last.name+' · Growing');
  assert.equal(await readReceipt(),saved);

  report.stage='reap both mature crops after one original world day';
  await page.clock.setFixedTime(new Date(Math.max(...state.seedPropagation.map(crop=>crop.readyAt))+1000));
  await reopen();
  for(const crop of crops){
    await aim(crop.matureAim);
    await label(crop.name+' · Reap with Mine');
    await page.locator('#dig').tap();
    await status('Reaped '+crop.itemName);
  }
  const final=JSON.parse(await readReceipt()), restored=JSON.parse(final.state), boundary=JSON.parse(saved);
  assert.equal(final.revision,boundary.revision+2);
  assert.deepEqual(final.receipts.slice(0,boundary.revision),boundary.receipts);
  assert.deepEqual(restored.seedPropagation,crops.map(crop=>({
    cell:crop.plot.cell,plant:crop.plant,item:crop.item,cycles:1,readyAt:null,
  })));
  for(const crop of crops)assert.equal(restored.inventory[crop.item],1);
  report.seedPropagation={station,worldDayMs:witness.worldDayMs,growingRecords:state.seedPropagation,
    finalRecords:restored.seedPropagation,exactOfflineRecovery:true,
    actions:final.receipts.filter(row=>row.request.source==='aetherwilds:seed-propagation')};
  await aim([entry.rod.x+.5,entry.rod.y+.72,entry.rod.z+.5]);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returned=JSON.parse(await readReceipt());
  assert.deepEqual(returned.receipts.slice(0,final.revision),final.receipts);
  report.returnReceipt=returned.receipts.at(-1);
  report.offlineDestination=true;
}

async function sampleFungalTrial({ready}) {
  const proof = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v553-surveyed-fungal-native.json',import.meta.url)));
  const {site,gate,devices,caveApproach,portal,galleryRoute,bloomRoute}=proof;
  const [door]=gate;
  const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const zone=name=>wait(text=>document.querySelector('#targetInfo').textContent===text,name);
  const turns=route=>route.filter((point,index)=>index===0||index===route.length-1||
    point.some((value,axis)=>value-route[index-1][axis]!==route[index+1][axis]-value));
  async function walk(point){
    if(await page.evaluate(([x,y,z])=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&Math.abs(p.feet-y)<.04&&Math.hypot(p.x-x-.5,p.z-z-.5)<.19;
    },point))return;
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+1.55,z+.5),point);
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(([x,y,z])=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        if(p.onGround&&Math.abs(p.feet-y)<.04&&Math.hypot(p.x-x-.5,p.z-z-.5)<.21)return true;
        if(Math.hypot(p.x-x-.5,p.z-z-.5)>.15)window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+1.55,z+.5);
        return false;
      },point,{timeout:70000,polling:120});
    }catch(error){throw Error('Fungal route position '+point.join(',')+' from '+JSON.stringify(await pose()),{cause:error});}
    finally{await page.keyboard.up('w');}
  }
  async function follow(route){for(const point of turns(route))await walk(point);}
  const first=JSON.parse(await readReceipt());
  let current=first;
  async function action(button,feedback,kind,cell){
    if(cell)await page.evaluate(({x,y,z})=>window.__mythwroughtTest.aimAt(x,y,z),cell);
    await tap(button);
    await status(feedback);
    const next=JSON.parse(await readReceipt());
    assert.equal(next.revision,current.revision+1);
    assert.deepEqual(next.receipts.slice(0,current.revision),current.receipts);
    assert.equal(JSON.parse(next.receipts.at(-1).outcome).action,kind);
    assert.equal(JSON.parse(next.state).sporeTrial.site,site);
    current=next;
  }
  async function saveAndReopen(){
    await menu();
    const advanced=page.locator('#advancedMenu');
    if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
    await page.locator('#save').tap();
    await status('Aetherwilds position saved');
    const saved=await readReceipt();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await ready();
    await status('Restored your Aetherwilds position');
    assert.equal(await readReceipt(),saved);
    current=JSON.parse(saved);
  }
  report.stage='walk from the native ramp to the original Fungal gate';
  const stagedAt=caveApproach[0];
  await page.evaluate(cell=>window.__mythwroughtTest.teleportCave(...cell),stagedAt);
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  await follow(caveApproach);
  await walk([door.x-1,door.y,door.z]);
  await action('Open Spore Lantern gate','Spore Lantern gate opened','spore-entry',gate[1]);
  console.log('Walked to the original Spore Lantern gate and opened it');
  report.stage='operate both relays with offline recovery between them';
  for(const [ordinal,button,feedback] of [[0,'Toggle first spore relay','Spore relays · 1 1 0'],
    [1,'Toggle second spore relay','Spore relays aligned']]){
    const {approach,interaction}=devices[ordinal];
    await walk([approach.x,approach.y,approach.z]);
    await action(button,feedback,'spore-toggle',interaction);
    if(ordinal===0)await saveAndReopen();
  }
  report.stage='open and walk the protected Mycelial Gallery';
  await walk(galleryRoute[0]);
  await walk([portal.x,door.y,portal.fromZ]);
  await action('Open Mycelial Gallery','Mycelial Gallery opened','spore-gallery',{x:portal.x,y:door.y+1,z:portal.z});
  await follow(galleryRoute.slice(galleryRoute.findIndex(row=>row[2]===portal.z)));
  await zone('Mycelial gallery');
  report.stage='open, walk and cold reopen the original Bloom Sanctum';
  await action('Inspect Mycelial Gallery','Bloom Sanctum opened','spore-sanctum');
  await follow(bloomRoute);
  await zone('Bloom sanctum');
  await saveAndReopen();
  await zone('Bloom sanctum');
  assert.equal(await page.locator('#scene').evaluate(scene=>scene.getContext('webgl2').getError()),0);
  const receipts=current.receipts.slice(first.revision).filter(row=>row.request.source==='aetherwilds:spore-lantern');
  assert.deepEqual(receipts.map(row=>JSON.parse(row.outcome).action),
    ['spore-entry','spore-toggle','spore-toggle','spore-gallery','spore-sanctum']);
  report.fungalTrial={site,stagedAt,receipts,trial:JSON.parse(current.state).sporeTrial,
    reopened:await pose(),exactOfflineRecovery:true};
  console.log('Opened the original Fungal trial, walked both successor rooms and reopened Bloom Sanctum offline');
}

async function gatherNaturalFlora(site){
  await page.locator('#dig').tap();
  await status('Gathered '+aetherwildsItemName(site.item));
  const current=JSON.parse(await readReceipt());
  const receipt=current.receipts.at(-1);
  const state=JSON.parse(current.state);
  const renewal=aetherwildsFloraRenewal(seed,site.cell,site.material,generator);
  const outcome={cell:site.cell,plant:site.material,item:site.item,quantity:1};
  assert.equal(receipt.request.source,renewal?.source??'aetherwilds:natural-harvest');
  if(renewal){
    const readyAt=JSON.parse(receipt.request.evidence).time+SKY_DAY_MS;
    assert.deepEqual(aetherwildsRenewalRecords(state[renewal.field]),
      [{cell:site.cell,plant:site.material,item:site.item,count:1,readyAt}]);
    outcome.readyAt=readyAt;
  }
  assert.deepEqual(JSON.parse(receipt.outcome),outcome);
  assert.equal(state.inventory[site.item],1);
  return receipt;
}

async function sampleNaturalFlora({ready,entry}){
  assert.equal(floraCohort.seed,seed);
  assert.equal(floraCohort.generator,generator);
  assert.ok(floraCohort.qualifications.length>0);
  const itemName=id=>id.replace(/^aw:/,'').split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
  const pose=([x,y,z])=>[x+.5,y,z+.5];
  const aim=point=>page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
  const receipts=[];
  const before=JSON.parse(await readReceipt());
  report.flora={gathered:0,receipts};
  for(const site of floraCohort.qualifications){
    report.stage='gather '+site.material+' in '+site.biome;
    const [start,end]=site.approach.map(pose);
    await stageNativePosition(start);
    await followWildlifeTrail([end]);
    await aim(site.point);
    await page.waitForFunction(label=>document.querySelector('#targetInfo').textContent.includes(label),
      itemName(site.material)+' · Gather with Mine',{timeout:30000,polling:90});
    receipts.push(await gatherNaturalFlora(site));
    report.flora.gathered=receipts.length;
    console.log('Gathered',site.material,'in',site.biome);
  }
  const gathered=JSON.parse(await readReceipt());
  assert.deepEqual(gathered.receipts.slice(0,before.revision),before.receipts);
  report.stage='cold reopen the 24 flora receipts offline';
  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await readReceipt();
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await status('Restored your Aetherwilds position');
  assert.equal(await readReceipt(),saved);
  // This isolated target has no second natural plant behind the depleted cell.
  const depleted=floraCohort.qualifications.find(site=>site.material==='aw:dawn-cactus');
  assert.ok(depleted);
  report.stage='refuse the depleted Dawn Cactus after reopening';
  await stageNativePosition(pose(depleted.stance));
  await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
    physicalRegionAt(...depleted.cell).key);
  await aim(depleted.point);
  await page.locator('#dig').tap();
  assert.equal(await readReceipt(),saved);
  report.stage='return to the original world through the paired rod';
  await stageNativePosition([entry.x,entry.feet,entry.z]);
  await aim([entry.rod.x+.5,entry.rod.y+.72,entry.rod.z+.5]);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returned=JSON.parse(await readReceipt());
  const previous=JSON.parse(saved);
  assert.deepEqual(returned.receipts.slice(0,previous.revision),previous.receipts);
  report.flora={...report.flora,regions:[...new Set(floraCohort.qualifications.map(site=>site.biome))],
    exactOfflineRecovery:true,duplicateRefused:true,returned:true};
}

const miningPose=([x,y,z])=>[x+.5,y,z+.5];
const aimAtMiningPoint=point=>page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),point);
const miningLabel=site=>aetherwildsItemName(site.item)+' · Mine';

async function followMiningCourse(course){
  const points=[];
  let anchor=0;
  for(let index=1;index<course.length;index++){
    const prior=course[index-1],point=course[index],next=course[index+1];
    const straight=next&&[0,2].every(axis=>point[axis]-prior[axis]===next[axis]-point[axis]);
    if(!straight||index-anchor>=12){
      points.push(miningPose(point));
      anchor=index;
    }
  }
  await followWildlifeTrail(points);
  return points.length;
}

async function collectRegionalMining(){
  assert.equal(miningCohort.seed,seed);
  assert.equal(miningCohort.generator,generator);
  const resources=miningCohort.witnesses.map(site=>site.resource);
  assert.deepEqual(resources,resources.length===2?['elder-bark','prism-mineral']:
    ['elder-bark','prism-mineral','fungal-stone','mire-mineral','sun-stone']);
  report.regionalMining={deposits:[]};
  for(const site of miningCohort.witnesses){
    const name=aetherwildsItemName(site.item);
    report.stage='mine the original deposit in '+site.biome;
    if(site.route)console.log('Walking the original '+site.biome+' ramp to '+name);
    await stageNativePosition(miningPose(site.approach));
    const descent=await followMiningCourse(site.route??[site.approach,site.stance]);
    await aimAtMiningPoint(site.aim);
    await wait(label=>document.querySelector('#targetInfo').textContent===label,miningLabel(site));
    const reached=await readPose();
    const capture=process.env.AETHERWILDS_MINING_CAPTURE;
    let picture=null;
    if(capture){
      const {glError,contextLost}=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());
      assert.equal(glError,0);
      assert.equal(contextLost,false);
      const data=await page.screenshot({path:capture+'-'+site.resource+'.png'});
      picture={bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
    }
    const before=JSON.parse(await readReceipt());
    await page.locator('#dig').tap();
    await status('Mined '+name);
    const exact=await readReceipt(), after=JSON.parse(exact), outcome=after.receipts.at(-1);
    const deposit={cell:site.cell,material:site.material,resource:site.resource,item:site.item};
    assert.equal(after.revision,before.revision+1);
    assert.deepEqual(after.receipts.slice(0,before.revision),before.receipts);
    assert.equal(outcome.request.source,'aetherwilds:natural-mining');
    assert.deepEqual(JSON.parse(outcome.outcome),{...deposit,quantity:1});
    assert.equal(JSON.parse(after.state).inventory[site.item],1);
    assert.deepEqual(JSON.parse(after.state).minedResources.at(-1),deposit);
    await wait(label=>document.querySelector('#targetInfo').textContent!==label,miningLabel(site));
    await page.locator('#dig').tap();
    assert.equal(await readReceipt(),exact);
    const proof={deposit,receipt:outcome,duplicateRefused:true,reached,descent,
      ...(picture?{picture}:{}),...(site.route?{nativePositions:site.route.length,ramp:site.ramp}:{})};
    report.regionalMining.deposits.push(proof);
    console.log('Mined the original '+name+' at '+site.cell.join(','));
    if(site.route){
      report.stage='return up the original '+site.biome+' cave ramp';
      proof.ascent=await followMiningCourse(site.route.toReversed());
      proof.returnPose=await readPose();
      console.log('Returned to the original '+site.biome+' cave mouth');
    }
  }
}

async function verifyRegionalMining(saved, entry){
  report.stage='verify every original deposit remains depleted after the cold reopen';
  for(const site of miningCohort.witnesses){
    await stageNativePosition(miningPose(site.stance));
    await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
      physicalRegionAt(...site.cell).key);
    await aimAtMiningPoint(site.aim);
    await wait(label=>document.querySelector('#targetInfo').textContent!==label,miningLabel(site));
    await page.locator('#dig').tap();
    assert.equal(await readReceipt(),saved);
  }
  report.regionalMining.exactOfflineRecovery=true;
  await stageNativePosition([entry.x,entry.feet,entry.z]);
}

async function expedition(){
  report.stage='mine the original recipe materials';
  const ore=[
    {name:'Veil Metal',cell:[94,-21,152],from:[94,-27,152]},
    {name:'Veil Metal',cell:[98,-21,158],from:[98,-27,158]},
    {name:'Veil Metal',cell:[99,-21,152],from:[99,-27,152]},
    {name:'Luminal Stone',cell:[92,-27,154],from:[93,-27,155]},
    {name:'Luminal Stone',cell:[92,-27,155],from:[94,-27,155]}
  ];
  report.oreAttempts=[];
  for(const {name,cell,from} of ore){
    const item=name==='Veil Metal'?'veil-metal':'luminal-stone';
    const previous=JSON.parse(await readReceipt());
    report.stage='aim at '+name+' '+cell.join(',');
    await page.evaluate(({cell,from})=>{
      const game=window.__mythwroughtTest;
      game.teleportCave(...from);
      game.aimAt(...cell);
    },{cell,from});
    await page.waitForFunction(([x,y,z])=>{
      const game=window.__mythwroughtTest;
      const pose=game.m5ObservedPose();
      return pose.onGround&&!pose.creative&&game.flightInfo().resident&&
        document.querySelector('#scene').dataset.targetBlock===[x,y,z].join(',');
    },cell,{timeout:45000});
    report.stage='mine '+name+' '+cell.join(',');
    const attempt={cell,item,previousRevision:previous.revision};
    report.oreAttempts.push(attempt);
    await page.locator('#dig').tap();
    let current;
    const deadline=Date.now()+90000;
    while(Date.now()<deadline){
      current=JSON.parse(await readReceipt());
      if(current.revision>=previous.revision+2)break;
      await new Promise(resolve=>setTimeout(resolve,250));
    }
    attempt.revision=current?.revision;
    attempt.current=await page.evaluate(cell=>({block:window.__mythwroughtTest.block(...cell),
      target:document.querySelector('#scene').dataset.targetBlock,
      notices:window.surveyRelicMessages?.slice(-12)??[]}),cell);
    assert.equal(current?.revision,previous.revision+2,JSON.stringify(attempt));
    assert.deepEqual(current.receipts.slice(0,previous.revision),previous.receipts);
    const [reserved,settled]=current.receipts.slice(previous.revision);
    attempt.receipts=[reserved,settled];
    assert.equal(reserved.request.source,'aetherwilds:ore-reservation');
    assert.deepEqual(JSON.parse(reserved.outcome),{pending:true,cell});
    assert.equal(settled.request.source,'aetherwilds:ore-settlement');
    assert.deepEqual(JSON.parse(settled.outcome),{item,cell,quantity:1});
    const state=JSON.parse(current.state), before=JSON.parse(previous.state);
    assert.equal(state.inventory[item],(before.inventory[item]??0)+1);
    assert.deepEqual(state.ore,{mined:[...(before.ore?.mined??[]),cell.join(',')],pending:null});
    assert.equal(attempt.current.block,0);
    if(linkedOverland) await saveReport();
    console.log('Collected',name,'from',cell.join(','));
  }
  const mined=JSON.parse(await readReceipt());
  assert.equal(mined.revision,11);
  assert.deepEqual(JSON.parse(mined.state).inventory,{aetherheart:1,'veil-metal':3,'luminal-stone':2});
  report.ore=ore.map(({cell})=>cell);

  report.stage='craft, install and pair the original rod';
  await approach();
  await tap('Craft Lightning Rod');
  await status('Crafted Lightning Rod');
  await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(98,-27,156);
    game.aimAtStagedPoint(97.5,-26.28,154.5);
  });
  await tap('Place Lightning Rod');
  await status('Placed Lightning Rod');
  await tap('Pair Lightning Rod');
  await status('Paired Lightning Rod');
  console.log('Mined the five recipe cells, crafted, installed and paired the Lightning Rod');

  report.stage='enter and cold reopen the original surveyed destination';
  await tap('Enter Aetherwilds');
  const ready=()=>wait(()=>{
    const scene=document.querySelector('#scene');
    return scene.dataset.activeDimension==='aetherwilds_v1'&&Number(scene.dataset.aetherwildsRenderedVertices)>0;
  });
  await ready();
  const expected=await page.evaluate(async ({seed,generator})=>{
    const {createAetherwildsArrival}=await import('/src/world-ascension/aetherwilds-arrival.mjs');
    return createAetherwildsArrival(seed,{generator}).arrival;
  },{seed,generator});
  const arrival=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  assert.deepEqual([arrival.x,arrival.z],[expected.x,expected.z]);
  assert.ok(Math.abs(arrival.feet-expected.feet)<.03&&arrival.onGround);
  if(ordinaryTrial)assert.deepEqual(expected,ordinaryTrialProof.arrival);
  if(overlandCohort){
    await sampleOverland({ready,entry:expected,arrival});
    return;
  }
  if(floraCohort){
    await sampleNaturalFlora({ready,entry:expected});
    return;
  }
  if(withDreadmireShadow||withGoldenCounterweight){
    await sampleSurveyedRegionalTrial({ready,entry:expected});
    return;
  }
  if(withPropagation){
    await sampleSurveyedPropagation({ready,entry:expected});
    return;
  }
  if(withStone){
    report.stage='mine and recover the surveyed Verdant Stone';
    await sampleVerdantStone({ready});
    return;
  }
  if(withFungal){
    await sampleFungalTrial({ready});
    return;
  }
  if(withWind){
    await sampleWindReliquary({ready});
    return;
  }
  if(withWillow)await sampleSilverWillow({ready});
  if(miningCohort)await collectRegionalMining();
  if(withWildlife){
    report.stage='observe the resident Meadow Glider at its original generated habitat';
    await waitForGlider();
    report.glider=await readGlider();
    assert.ok(report.glider.modelVertices>0);
    console.log('Observed the resident Meadow Glider from the original arrival');
  }
  if(withVerdantWildlife){
    report.verdantWildlife={};
    for(const [index,habitat] of habitats.entries()){
      report.stage='walk the original '+habitat.id+' habitat route';
      await followWildlifeTrail(habitat.travel.slice(1));
      report.verdantWildlife[habitat.id]=await observeHabitat(habitat);
      console.log('Reached the rooted terrain and observed',habitat.id);
      if(index<habitats.length-1)await followWildlifeTrail(habitat.travel.slice(0,-1).reverse());
    }
  }
  if(withFungalWildlife){
    report.fungalWildlife={};
    for(const habitat of fungalHabitats){
      report.stage='walk the Fungal Expanse habitat route for '+habitat.id;
      await stageNativePosition(habitat.travel[0]);
      await followWildlifeTrail(habitat.travel.slice(1));
      report.fungalWildlife[habitat.id]=await observeHabitat(habitat);
      console.log('Reached the original Fungal habitat and observed',habitat.id);
    }
  }
  if(withRegionalWildlife){
    report.regionalWildlife={};
    for(const habitat of regionalHabitats){
      report.stage='walk the original '+habitat.area+' habitat route for '+habitat.id;
      await stageNativePosition(habitat.admission);
      await followWildlifeTrail(habitat.travel.slice(1));
      report.regionalWildlife[habitat.id]=await observeHabitat(habitat);
      console.log('Observed the original resident '+habitat.id+' in '+habitat.area);
    }
  }
  if(withDreamwood){
    report.stage='mine the original Dreamwood and save the depleted site';
    report.dreamwood=await collectDreamwood();
  }
  await menu();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await readReceipt();
  if(withWildlife){
    const {wildlife}=JSON.parse(JSON.parse(saved).state).aetherwildsPosition;
    if(withRegionalWildlife){
      assert.equal(new Set(wildlife.entities.map(row=>row.species)).size,wildlife.entities.length);
      for(const habitat of regionalHabitats){
        const actor=wildlife.entities.find(row=>row.species===habitat.id);
        assert.equal(actor?.id,report.regionalWildlife[habitat.id].id);
        assert.deepEqual(actor.origin,habitat.home);
      }
    }else assert.equal(wildlife.entities.length,1+habitats.length+fungalHabitats.length);
    for(const habitat of fungalHabitats){
      const actor=wildlife.entities.find(row=>row.species===habitat.id);
      assert.equal(actor.id,report.fungalWildlife[habitat.id].id);
      assert.deepEqual(actor.origin,habitat.home);
    }
    if(withVerdantWildlife)for(const habitat of habitats){
      const actor=wildlife.entities.find(row=>row.species===habitat.id);
      assert.equal(actor.id,report.verdantWildlife[habitat.id].id);
      assert.deepEqual(actor.origin,habitat.home);
    }
    const [glider]=wildlife.entities;
    assert.equal(glider.id,report.glider.id);
    assert.deepEqual(glider.origin,gliderHome);
    report.savedWildlife=wildlife;
  }
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await status('Restored your Aetherwilds position');
  assert.equal(await readReceipt(),saved);
  if(miningCohort)await verifyRegionalMining(saved,expected);
  if(withDreamwood){
    report.stage='verify the still-depleted Dreamwood offline and return to the rod';
    await aimAtDreamwood();
    await wait(key=>JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners??'{}').keys?.includes(key),
      physicalRegionAt(...dreamwood.cell).key);
    await page.evaluate(()=>new Promise(resolve=>{
      let frames=0;
      const settled=()=>++frames===12?resolve():requestAnimationFrame(settled);
      requestAnimationFrame(settled);
    }));
    assert.notEqual(await page.locator('#targetInfo').textContent(),dreamwoodLabel);
    await page.locator('#dig').tap();
    assert.equal(await readReceipt(),saved);
    assert.equal(JSON.parse(JSON.parse(saved).state).inventory[dreamwood.item],1);
    report.dreamwood.exactOfflineDepletion=true;
    await walkVerdantShelf(expected.x,expected.feet);
  }
  if(withRegionalWildlife){
    report.stage=withPrismAndMire?'recover the original Prismatic Valley and Dreadmire animals offline':
      withElderwoodWildlife?'recover the original Elderwood wildlife offline':
      withPrismaticWildlife?'recover the original Prismatic Valley wildlife offline':
      'recover the original Golden Savannah and Dreadmire wildlife offline';
    const last=regionalHabitats.at(-1);
    assert.equal((await observeHabitat(last)).id,report.regionalWildlife[last.id].id);
    await followWildlifeTrail(last.travel.slice(0,-1).reverse());
    for(const habitat of regionalHabitats.slice(0,-1)){
      await stageNativePosition(habitat.admission);
      await followWildlifeTrail(habitat.travel.slice(1));
      assert.equal((await observeHabitat(habitat)).id,report.regionalWildlife[habitat.id].id);
      await followWildlifeTrail(habitat.travel.slice(0,-1).reverse());
    }
    report.regionalWildlife.exactOfflineRecovery=true;
    await stageNativePosition([expected.x,expected.feet,expected.z]);
  }
  if(withFungalWildlife){
    report.stage='recover the original Fungal Expanse wildlife offline';
    const [first,last]=fungalHabitats;
    assert.equal((await observeHabitat(last)).id,report.fungalWildlife[last.id].id);
    await followWildlifeTrail(last.travel.slice(0,-1).reverse());
    await stageNativePosition(first.travel[0]);
    await followWildlifeTrail(first.travel.slice(1));
    assert.equal((await observeHabitat(first)).id,report.fungalWildlife[first.id].id);
    await followWildlifeTrail(first.travel.slice(0,-1).reverse());
    report.fungalWildlife.exactOfflineRecovery=true;
    await stageNativePosition(habitats.at(-1).stance);
  }
  if(withVerdantWildlife){
    report.stage='reobserve the original grounded animals after cold recovery';
    const last=habitats.at(-1);
    const restored=await observeHabitat(last);
    assert.equal(restored.id,report.verdantWildlife[last.id].id);
    await followWildlifeTrail(last.travel.slice(0,-1).reverse());
    const first=habitats[0];
    await followWildlifeTrail(first.travel.slice(1));
    assert.equal((await observeHabitat(first)).id,report.verdantWildlife[first.id].id);
    await followWildlifeTrail(first.travel.slice(0,-1).reverse());
    report.verdantWildlife.exactOfflineRecovery=true;
  }
  if(withWildlife){
    await waitForGlider();
    const restored=await readGlider();
    assert.equal(restored.id,report.glider.id);
    report.gliderRecoveredOffline=true;
  }

  report.stage='return through the paired rod';
  await page.evaluate(({x,y,z})=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.72,z+.5),expected.rod);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returned=JSON.parse(await readReceipt()),before=JSON.parse(saved);
  assert.deepEqual(returned.receipts.slice(0,before.revision),before.receipts);
  assert.deepEqual(JSON.parse(returned.state).crossing.player,{dimension:'main',x:96,y:-27,z:153});
  report.arrival=arrival;
  report.returnReceipt=returned.receipts.at(-1);
  report.offlineDestination=true;
  console.log('Entered the surveyed Aetherwilds, reopened the saved position offline and returned');
}
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
async function runQualification(){
  if(existingStockProfileOnly){
    report.stage='reopen the original existing v48 world on the same seed';
    await verifyExistingSameSeed(origin);
    assert.deepEqual(report.errors,[]);
    report.stage='complete';
    report.offline=true;
    report.pass=true;
    console.log('Recovered the original existing world and profile offline');
    return;
  }
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  const qualification=withPrismAndMire||floraCohort?'prism-and-mire':wildlifeRegion?wildlifeRegion+'-wildlife':
    withRegionalWildlife?'regional-wildlife':withDreadmireShadow?'dreadmire-shadow':withGoldenCounterweight?'golden-counterweight':withPropagation?'seed-propagation':withFungalWildlife?'fungal-wildlife':withVerdantWildlife?'verdant-wildlife':withFungal?'fungal-trial':withWind?'wind-reliquary':withWillow?'silver-willow':withStone?'verdant-stone':withDreamwood?'dreamwood':withWildlife?'wildlife':'surveyed';
  const entry=plainPreview?'?alpha-preview':'?alpha-preview&aetherwilds-qualification='+qualification;
  await page.goto(origin+entry,
    {waitUntil:'domcontentloaded',timeout:180000});
  await wait(()=>Boolean(window.__mythwroughtTest));
  if(stockGateway){
    assert.equal(await page.evaluate(async()=>{
      const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }),true);
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
  }
  report.entry=entry;
  report.stage='admit the original gateway through typed New World';
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await waitForWorld();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  if(plainPreview)assert.equal(new URL(page.url()).search,entry);
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const expectedRelease=process.env.AETHERWILDS_EXPECTED_RELEASE;
  if((ordinaryShadowOverland||shadowUploadFault)&&expectedRelease)assert.equal(report.build,expectedRelease);
  console.log('Created the surveyed Aetherwilds gateway world through the ordinary seed control');

  const terrain=stockGateway?await exactTerrain():null;
  if(stockGateway){
    assert.ok(terrain);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    report.stockGateway={digest:stockGateway.routeSha256,positions:stockGateway.route.length,legs:[]};
    await walkStockGateway('initial');
  }else await approach();
  const pedestal=page.getByRole('button',{name:'Claim Aetherheart',exact:true});
  await pedestal.tap({timeout:90000});
  report.stage='verify the original gateway relic receipt';
  let saved;
  const deadline=Date.now()+90000;
  while(Date.now()<deadline){
    saved=await readReceipt();
    if(saved&&JSON.parse(saved).revision>=1)break;
    await new Promise(resolve=>setTimeout(resolve,125));
  }
  assert.ok(saved,'The original relic receipt did not commit');
  const record=JSON.parse(saved);
  assert.equal(record.revision,1);
  assert.equal(record.receipts[0].claim,gatewayClaim);
  assert.deepEqual(JSON.parse(record.state).inventory,{aetherheart:1});
  if(stockGateway){
    report.receipt=record.receipts[0];
    await saveReport();
  }

  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await waitForWorld();
  let beforeInspect;
  if(stockGateway){
    assert.equal(await readReceipt(),saved);
    assert.equal(await exactTerrain(),terrain);
    report.stockGateway.exactJournalAtColdLaunch=true;
    await walkStockGateway('cold');
    beforeInspect=(await readSettledGateway(record,record)).current;
  }else await approach();
  await page.evaluate(()=>{
    const status=document.querySelector('#status');
    const log=[];
    window.surveyRelicMessages=log;
    new MutationObserver(records=>{
      for(const record of records) for(const node of record.addedNodes) log.push(node.textContent);
    }).observe(status,{childList:true});
  });
  await page.getByRole('button',{name:'Inspect pedestal',exact:true}).tap({timeout:90000});
  await wait(()=>window.surveyRelicMessages.includes('Aetherheart already collected'));
  if(stockGateway){
    const recovered=await readSettledGateway(beforeInspect,record);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    assert.equal(await exactTerrain(),terrain);
    Object.assign(report.stockGateway,{exactTerrain:true,originDisconnected:true,duplicateRefused:true,
      exactOriginalRelicReceipt:true,healthReceipts:recovered.landed,health:recovered.health});
    if(verifyExistingStockProfile){
      report.stage='reopen the original existing v48 world on the same seed';
      await verifyExistingSameSeed(origin);
    }
  }else{
    assert.equal(await readReceipt(),saved);
    if(floraCohort||miningCohort||overlandCohort||withDreadmireShadow||withGoldenCounterweight||withPropagation||withFungal||withWind||withWillow||withStone||withWildlife||process.argv.includes('--expedition'))await expedition();
    if(plainPreview&&!miningCohort&&!overlandCohort){report.stage='reopen existing v48 on the same seed';await verifyExistingSameSeed(origin);}
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.receipt=record.receipts[0];
  report.offline=true;
  report.pass=true;
  console.log('Claimed the native Aetherheart and recovered the exact receipt offline without a duplicate award');
}
try{
  await runQualification();
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({target:document.querySelector('#scene')?.dataset.targetBlock,
    label:document.querySelector('#targetInfo')?.textContent,status:document.querySelector('#status')?.textContent,
    wildlife:document.querySelector('#scene')?.dataset.aetherwildsWildlife,
    profile:window.__mythwroughtTest?.fourBiomeProfile(),pose:window.__mythwroughtTest?.m5ObservedPose()})).catch(()=>null);
  throw error;
}finally{
  if(shadowEnvironment)report.wallSeconds=Math.round((performance.now()-started)/10)/100;
  await saveReport();
  await browser.close();
}
