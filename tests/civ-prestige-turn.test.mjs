// Real approved originals, real recorded sites and one real native report. Detached storage only, no Builder, no writes.
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {housePositions} from '../src/civilization/hearth-materializer.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {lighthouseDoorway} from '../tools/civilization/pending-lighthouse.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
import {contractTurn,orientPrestigeContract,reportedTurn} from '../tools/civilization/prestige-turn.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'), hash=value=>sha(JSON.stringify(value));
const sides=['north','east','south','west'], outward=[[0,-1],[1,0],[0,1],[-1,0]];
const evidence=new URL('../docs/developer-checkpoints/evidence/',import.meta.url);
const lighthouses=new URL('2026-12-22/mountain-lighthouse002-catalog/artifacts/',evidence);
const nativePin='e563abc4893441200a4a9e4a2244e66cd30f492b36b814fbb1b0152b68712f45';
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
  fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
const load=async id=>{
  const entry=stock.catalog.get(id);
  return {...entry,blueprint:await stock.catalog.loadBlueprint(id,{version:entry.sourceVersion,settlement:'village'})};
};
const nativeReport=async()=>{
  const bytes=await readFile(new URL(nativePin,lighthouses));
  assert.equal(sha(bytes),nativePin);
  return JSON.parse(bytes);
};
const forest={canonicalId:'r1:lighthouse:enchanted-forest:medium:003',sourceVersion:'e11f8d17d6923aeccf5e0ad24839987298d5559aadb52de84aa93106df459516'};

test('every approved contract turns exactly as the stock house transform does',()=>{
  const seen=[0,0,0,0];
  for(const {canonicalId} of stock.catalog.query({})){
    const contract=stock.catalog.get(canonicalId)?.placement;
    if(contract?.entrances.length!==1)continue;
    const [width,,depth]=contract.dimensions,[{at,facing}]=contract.entrances;
    for(const turns of contract.orientations){
      const got=orientPrestigeContract(contract,turns);
      const {at:stockAt}=housePositions({original:{footprint:{width,depth}}},{origin:[0,0,0],turns,entrances:[{facing:sides[turns]}]});
      const flat=([x,z])=>{const [a,,b]=stockAt([x,0,z]);return [a,b];};
      assert.deepEqual(got.foundations,contract.foundations.map(flat),canonicalId);
      assert.deepEqual(got.column(got.inset),flat([at[0],at[2]]),canonicalId);
      const side=(sides.indexOf(facing)+turns)%4;
      assert.deepEqual([got.facing,got.out],[sides[side],outward[side]],canonicalId);
      // Every authored doorway column and its world column stay the same column.
      for(let step=0;step<=got.inset+1;step++)assert.deepEqual(got.column(step),flat(got.authored(step)),canonicalId);
      seen[turns]++;
    }
  }
  assert.ok(seen.every(n=>n>=10),JSON.stringify(seen));
});

test('the real Forest medium 003 report gives turn three, a west door and no other turn',async()=>{
  const report=await nativeReport(), row=report.results.find(r=>r.canonicalId===forest.canonicalId);
  assert.equal(reportedTurn(report,forest),3);
  assert.equal(contractTurn(row.placement),3);
  const {w,d,facing,out,column,inset,foundations}=orientPrestigeContract(row.placement,3);
  assert.deepEqual({w,d,facing,out,inset,contacts:foundations.length},{w:29,d:32,facing:'west',out:[-1,0],inset:1,contacts:508});
  assert.deepEqual([column(inset),column(0)],[[1,15],[0,15]]);
  for(const turns of [0,1,2,4,-1,'3',undefined])assert.throws(()=>orientPrestigeContract(row.placement,turns),/is not allowed/);
  // The approved Mountain lighthouse in the same report stays at turn zero.
  assert.equal(reportedTurn(report,{canonicalId:'r1:lighthouse:mountain:medium:002',
    sourceVersion:stock.catalog.get('r1:lighthouse:mountain:medium:002').sourceVersion}),0);
  assert.throws(()=>reportedTurn(report,{...forest,sourceVersion:sha('another source')}),/does not prove one turn/);
  assert.throws(()=>reportedTurn({results:[row,{...row,turns:1}]},forest),/does not prove one turn/);
});

test('no turn is invented and an unusable doorway refuses',async()=>{
  const {placement}=stock.catalog.get('r1:house:enchanted-forest:small:010');
  assert.equal(contractTurn(placement),3);
  assert.equal(contractTurn({...placement,orientations:[2,0,1]}),0);
  // Two proven turns without zero are an owner's choice. A malformed turn is no turn.
  for(const orientations of [[1,3],[],undefined,[4],['3'],[3,null]])assert.equal(contractTurn({...placement,orientations}),undefined);
  const outside={...placement,entrances:[{...placement.entrances[0],at:[placement.dimensions[0],1,1]}]};
  assert.throws(()=>orientPrestigeContract(outside,3),/outside its own footprint/);
  assert.throws(()=>orientPrestigeContract({...placement,entrances:[...placement.entrances,...placement.entrances]},3),/one authored entrance/);
});

test('a lighthouse keeps its real paired door or its real opening, never one for the other',async()=>{
  const id='r1:lighthouse:mountain:medium:002', {blueprint,placement}=await load(id);
  const row=(await nativeReport()).results.find(r=>r.canonicalId===id), mounted=stock.buildHearthsDoorSuccessor(blueprint);
  assert.deepEqual(row.placement,placement);
  const {door,cells}=lighthouseDoorway(mounted,placement,row,hash(mounted.doors));
  assert.equal(door.asset,'pack2:020');
  assert.deepEqual(cells,[[17,1,1],[17,2,1]]);
  // An opening. The row is a control in the shape the native run writes. The original and its opening are real.
  const bath=await load('r1:bathhouse:desert:small:001'), open=stock.buildHearthsDoorSuccessor(bath.blueprint);
  const none={nativeAccess:{doorPairsChecked:0}}, one={...row,nativeAccess:{...row.nativeAccess,doorPairsChecked:1}};
  assert.deepEqual(lighthouseDoorway(open,bath.placement,none,hash([])),{door:null,cells:[[8,1,1],[8,2,1]]});
  const filled=structuredClone(open);
  filled.original.placements.push({at:[8,2,1],asset:'live:stone',role:'wall'});
  for(const [overlay,contract,native,why] of [
    [{...mounted,doors:[]},placement,row,/different doorway/],[mounted,placement,none,/different doorway/],
    [{...open,doors:mounted.doors},bath.placement,one,/strictly deep-equal/],[filled,bath.placement,none,/not open/],
    [open,bath.placement,{...none,pairedDoorSha256:row.pairedDoorSha256},/saw a paired door/]])
    assert.throws(()=>lighthouseDoorway(overlay,contract,native,hash(overlay.doors)),why);
});

// The registered rooms of an approved house came from its own native run, already turned.


async function plan(id,recorded,bounds,prepare=()=>{}){
  const {seed,before,site}=JSON.parse(await readFile(new URL(recorded,evidence))), entry=stock.catalog.get(id);
  const storage=draftVillagePlacementStorage(seed,before),{world}=openM2World(storage,planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  prepare(world);
  return planInitialPrestigeFrontage({world,storage,site,siteSha256:hash(site),catalog:stock.catalog,beforeSha256:hash(before),
    source:{canonicalId:id,sourceVersion:entry.sourceVersion,placementContractSha256:hash(entry.placement)},bounds,
    buildHearthsDoorSuccessor:stock.buildHearthsDoorSuccessor});
}
const small=exactOrigin=>({radius:48,maxColumns:12000,targetScores:50,maxChecks:50,exactOrigin});
const reserve=(X,Z)=>world=>{
  const held=world.base.surfaceLandmarkReserved.bind(world.base);
  world.base.surfaceLandmarkReserved=(x,y,z)=>x===X&&z===Z||held(x,y,z);
};

test('turn zero still writes the published Mountain lighthouse pair, byte for byte',async()=>{
  const name='cd042971b0d95131b976e3fef8d56b873e04191faab558c31cd59249dc665a84';
  const {bounds}=JSON.parse(await readFile(new URL(name,lighthouses)));
  // The archived publication predates q1960's choice of a closer legal road.
  // Pin the whole current unconstrained result and separately replay the original pose.
  const source='r1:lighthouse:mountain:medium:002',recorded='2026-12-22/mountain-lighthouse002-catalog/artifacts/'+name;
  const current=await plan(source,recorded,bounds);
  assert.equal(sha(JSON.stringify(current.pair)+'\n'),'950490d977b3434dd275593a07867bab1b0abcf580f9c5b302ef47dfd294fdb1');
  const published=await readFile(new URL('e1ff49c25b6fcfdc11eb0f7ca7b5b6f9f45a6707c1621017aef639d1a32fd7f9',lighthouses),'utf8');
  const {origin,turns}=JSON.parse(published).proposal.pose;
  const got=await plan(source,recorded,{...bounds,exactOrigin:origin,exactTurns:turns});
  assert.equal(JSON.stringify(got.pair)+'\n',published);
});

test('protection follows the turned doorway, not the old north lane',async()=>{
  const id='r1:house:enchanted-forest:small:010', {placement}=stock.catalog.get(id), {column}=orientPrestigeContract(placement,3);
  const recorded='2026-12-20/glowglass-catalog/site-2/request.json', origin=[-1173,9,1783], [x,,z]=origin, [a,b]=column(-3);
  // The third westward column is avoidable. Both the actual approach and
  // stock paving must route around it without moving or rotating the house.
  const detour=await plan(id,recorded,small(origin),reserve(x+a,z+b));
  assert.equal(detour.ok,true,detour.state);
  const {pose,road,approach}=detour.pair.proposal;
  assert.deepEqual(pose,{origin,turns:3});
  const [u,v]=column(-1);
  assert.deepEqual([approach[0][0],approach[0][2]],[x+u,z+v]);
  assert.deepEqual(approach.at(-1),road.route[0]);
  const route=[...approach,...road.route.slice(1)];
  assert.ok(detour.metrics.detour.checks>0 && road.cells.length>0);
  assert.ok(route.some(([, ,j])=>j!==z+b));
  assert.ok(route.at(-1)[0]<x+a);
  for(const [i,,j] of [...route,...road.cells.map(c=>c.at)])
    assert.notDeepEqual([i,j],[x+a,z+b]);
  // The first step outside the turned door cannot be bypassed.
  const blocked=await plan(id,recorded,small(origin),reserve(x+u,z+v));
  assert.equal(blocked.pair,undefined);
  assert.equal(blocked.ok,false);
  // Three columns north of where the unturned door would stand. Nothing of this building is there.
  const [[c]]=placement.entrances.map(e=>e.at), free=await plan(id,recorded,small(origin),reserve(x+c,z-3));
  assert.equal(sha(JSON.stringify(free.pair)+'\n').slice(0,12),'bbb73eaab63a');
});
