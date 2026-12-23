import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {encodeVillagePlacementStage,openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {desertTownPassiveOriginals,inspectDesertTownPassiveReview,isUntouchedTownSave,openDesertTownPassiveReview,
  verifyDesertTownPassiveStagePair} from '../tools/civilization/desert-town-passive-receiver.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=v=>sha(JSON.stringify(v));
const [suncistern]=desertTownPassiveOriginals,{canonicalId,sourceVersion,placementContractSha256}=suncistern;
const source={canonicalId,sourceVersion,placementContractSha256};
// An ordinary Desert Town that the archives name but nothing was ever built in, and an untouched save of the same world.
const site={id:'civ:surface-v1:2131249359:5:-1',classification:'town',biome:'desert',center:[4388,8,-436],radius:30,minY:6,maxY:12,
  bearingSamples:25,surfaceMaterials:[257,258,261],waterSamples:0};
const seed=2131249359,archive='docs/developer-checkpoints/evidence/2026-12-17/saffroncup-ordinary-town/native-stages.json.gz';
async function untouchedSave(){
  const {placement}=JSON.parse(gunzipSync(await readFile(join(root,archive))));
  return openVillagePlacementStage(placement,villagePlacementStageScope(placement)).stage.before;
}
const row={canonicalId,biome:'desert',category:'greenhouse',size:'large',settlements:[]};
const stock=(entry=row,accepts=true)=>({acceptsSite:()=>accepts,catalog:{get:()=>entry}});

test('only the exact original on an ordinary Desert Town gets as far as the Builder',async()=>{
  const open=change=>openDesertTownPassiveReview({builder:'not-read',stock:stock(),site,source,...change});
  await assert.rejects(open(),'the exact input goes on to read the Builder');
  for(const change of [
    {site:{...site,classification:'village'}},{site:{...site,classification:'city'}},{site:{...site,biome:'enchanted-forest'}},
    {site:{...site,id:'civ:surface-v1:2131249359:6:-1'}},{site:{...site,center:[0,8,0]}},{stock:stock(row,false)},
    {source:{...source,sourceVersion:'0'.repeat(64)}},{source:{...source,placementContractSha256:'0'.repeat(64)}},{source:{...source,turns:1}},
    {source:{...source,canonicalId:'r1:greenhouse:desert:large:003'}},{source:undefined},{heldLots:[[0,0,10,10]]},{heldLots:[[4400,-440,4390,-430]]},
    ...[{biome:'snow'},{category:'inn'},{size:'medium'},{sourceVersion},{placement:{}},{settlements:['town']}].map(o=>({stock:stock({...row,...o})})),
  ])assert.equal(await open(change),null,JSON.stringify(change));
});

// Yarrowcross, as stock discovery describes it. Ordinary production does not build Temperate Towns by itself yet.
const temperateTown={id:'civ:surface-v1:27193:-6:5',classification:'town',biome:'temperate',center:[-4225,9,4244],radius:30,minY:5,maxY:10,
  bearingSamples:24,surfaceMaterials:[1],waterSamples:0};
test('the Temperate greenhouse gets as far as the Builder in its own biome only',async()=>{
  const branchglass=desertTownPassiveOriginals.find(o=>o.canonicalId==='r1:greenhouse:temperate:large:001'),pending={...row,canonicalId:branchglass.canonicalId,biome:'temperate'};
  const exact={canonicalId:branchglass.canonicalId,sourceVersion:branchglass.sourceVersion,placementContractSha256:branchglass.placementContractSha256};
  const open=change=>openDesertTownPassiveReview({builder:'not-read',stock:stock(pending,false),site:temperateTown,source:exact,...change});
  await assert.rejects(open(),'the exact input goes on to read the Builder');
  for(const change of [
    {site},{site:{...temperateTown,biome:'desert'}},{site:{...temperateTown,classification:'village'}},{site:{...temperateTown,classification:'city'}},
    {site:{...temperateTown,id:'civ:surface-v1:27193:-6:4'}},{site:{...temperateTown,center:[0,9,0]}},{source},{source:{...exact,turns:1}},
    {source:{...exact,sourceVersion}},{source:{...exact,placementContractSha256}},{stock:undefined},{heldLots:[[0,0,10,10]]},
    ...[{biome:'desert'},{category:'inn'},{size:'medium'},{sourceVersion},{placement:{}},{settlements:['town']}].map(o=>({stock:stock({...pending,...o},false)})),
  ])assert.equal(await open(change),null,JSON.stringify(change));
});

test('a made-up review never reaches the world',async()=>{
  const world=new Proxy({},{get(){throw Error('world read past the gate');}});
  const fake={role:'passive-public-access',source,scope:{site:site.id,seed,generator:'mythwrought-world-ascension-v120'},grantsAuthority:false};
  assert.equal(inspectDesertTownPassiveReview(fake,{world,site,source}),null);
  assert.equal(verifyDesertTownPassiveStagePair(fake,{},'0'.repeat(64)),false);
  const bounds={radius:1,maxColumns:1,targetScores:1,maxChecks:1};
  assert.equal((await planInitialPrestigeFrontage({site,desertTownPassive:fake,bounds})).state,'unverified-desert-town-passive');
});

test('an untouched save means all six banks, with nothing built in any of them',async()=>{
  const save=await untouchedSave(),[primary,journal,backup]=save.base;
  assert(isUntouchedTownSave(save,seed));
  const dirty=primary.replace('[]','[[1,2,3,0]]');
  const {pack3,...five}=save;
  for(const [why,value] of Object.entries({
    'an edited world':{...save,base:[dirty,null,null]},'an edited backup':{...save,base:[primary,journal,dirty]},
    'an edited journal':{...save,base:[primary,JSON.stringify({...JSON.parse(journal),raw:dirty}),backup]},
    'a missing bank':five,'an extra bank':{...save,constructionFence:[null,null]},
    'another profile':{...save,profile:[JSON.stringify({raw:JSON.stringify({generator:'mythwrought-world-ascension-v119',seed})}),null]},
    ...Object.fromEntries(['pack2','pack3','manual14','pack5'].map(k=>[k+' in use',{...save,[k]:['{}',...save[k].slice(1)]}])),
  }))assert.equal(isUntouchedTownSave(value,seed),false,why);
  assert.equal(isUntouchedTownSave(save,seed+1),false);
});
test('the exact Thorncrown passive greenhouse is scoped to ordinary Forest Towns',async()=>{
  const thorn=desertTownPassiveOriginals.find(o=>o.canonicalId==='r1:greenhouse:enchanted-forest:large:001');
  const forestTown={id:'civ:surface-v1:1417612859:6:-5',classification:'town',biome:'enchanted-forest',center:[5125,8,-3559],radius:30,minY:5,maxY:11,bearingSamples:20,surfaceMaterials:[3,403,405],waterSamples:0};
  const pending={...row,canonicalId:thorn.canonicalId,biome:'enchanted-forest'};
  const exact={canonicalId:thorn.canonicalId,sourceVersion:thorn.sourceVersion,placementContractSha256:thorn.placementContractSha256};
  const open=change=>openDesertTownPassiveReview({builder:'not-read',stock:stock(pending,false),site:forestTown,source:exact,...change});
  await assert.rejects(open(),'exact Forest source reaches Builder');
  for(const change of [{site:temperateTown},{site:{...forestTown,classification:'village'}},{site:{...forestTown,center:[0,9,0]}},{source:{...exact,sourceVersion:'0'.repeat(64)}},{source:{...exact,placementContractSha256:'0'.repeat(64)}},{stock:stock({...pending,settlements:['town']},false)}])assert.equal(await open(change),null);
  assert.deepEqual(thorn.inert,['biomeMagic','plantsHarvestable','growthSimulation']);
});

test('legacy passive programs are exact, and enabled integration or switches are refused',async()=>{
  const {authoredPassiveTownDeclaration}=await import('../tools/civilization/desert-town-passive-receiver.mjs');
  const policy=desertTownPassiveOriginals.find(x=>x.canonicalId==='r1:greenhouse:snow:medium:002');
  const blueprint={liveIntegration:false,architecturalIdentity:{program:policy.passiveProgram}};
  assert(authoredPassiveTownDeclaration(policy,blueprint));
  assert(!authoredPassiveTownDeclaration(policy,{...blueprint,liveIntegration:true}));
  assert(!authoredPassiveTownDeclaration(policy,{...blueprint,architecturalIdentity:{program:'different'}}));
  const forest=desertTownPassiveOriginals.find(x=>x.canonicalId==='r1:greenhouse:enchanted-forest:medium:003');
  const flags=Object.fromEntries(forest.inert.map(x=>[x,false]));
  const b={liveIntegration:false,architecturalIdentity:{program:forest.passiveProgram,...flags}};
  assert(authoredPassiveTownDeclaration(forest,b));
  assert(!authoredPassiveTownDeclaration(forest,{...b,architecturalIdentity:{...b.architecturalIdentity,growingCrops:true}}));
});
