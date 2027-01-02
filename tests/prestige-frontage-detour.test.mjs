import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {buildHearthsDoorSuccessor} from '../assets/civilization/seed42/catalog-runtime.mjs';
import {fixtureOverlays} from '../assets/civilization/ordinary-desert-production/residential-receiving.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave,villagePlacementSaveKeys} from '../src/civilization/placement-save-repair.mjs';
import {consecutiveVillageRoadStages} from '../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../src/civilization/reviewed-hearth-overlay.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite} from '../src/civilization/site-discovery.mjs';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {BLOCK,baseBlock} from '../src/voxel.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
import {authoredCutDepth,clearOf,findHillWaysOut,findNaturalLane,meetsBrushRefusal} from '../tools/civilization/prestige-frontage-detour.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const file=name=>readFile(new URL('../'+name,import.meta.url));

test('a natural lane turns only on dry one-block steps, leaves the building and keeps later cells out of the yard',()=>{
  const footprint={min:[0,0],max:[9,9]},wall=new Set(['4,-2']);
  const find=(feetAt,open=(x,z)=>!wall.has(x+','+z))=>findNaturalLane({start:[4,-1],footprint,setback:1,feetAt,open});
  assert.deepEqual(findNaturalLane({start:[4,-1],footprint,setback:1,feetAt:()=>9,open:()=>true}).map(p=>p[2]),[-1,-2,-3,-4,-5,-6,-7]);
  const bent=find(()=>9);
  assert(bent.length>=5&&bent.length<=7&&clearOf(footprint,bent.at(-1)[0],bent.at(-1)[2])>=3);
  assert(!bent.some(([x,,z])=>wall.has(x+','+z)));
  assert(bent.slice(3).every(([x,,z])=>clearOf(footprint,x,z)>1),'a cell that may be paved is inside the yard');
  assert(bent.slice(1).every((p,i)=>Math.abs(p[0]-bent[i][0])+Math.abs(p[2]-bent[i][2])===1));
  assert.equal(find((x,z)=>z<-1?7:9),null,'a two-block step is not a way out');
  assert.equal(find((x,z)=>z<-2?null:9),null,'wet or unproven ground is not a way out');
  assert.equal(find(()=>9,()=>false),null);
});

test('a pad detour ends on level untouched ground, nearest first, and never leaves through a closed edge',()=>{
  const footprint={min:[0,0],max:[9,9]},level=x=>(a,z)=>a>=x||z>=0?9:2;
  const find=(feetAt,open=()=>true)=>findHillWaysOut({start:[4,-1],footprint,padFeet:9,feetAt,open});
  const near=find(level(6))[0],far=find((a,z)=>z>=4?9:2)[0];
  assert.equal(near.edge,3);assert.deepEqual(near.path[near.edge],[6,9,-2]);
  assert(far.edge>5&&far.path[far.edge][2]>=4,'the edge continues around the corner');
  assert.deepEqual(find(()=>2),[]);
  assert.deepEqual(find(level(6),(x,z)=>x!==5||z!==-1).filter(way=>way.path.some(p=>p[0]===5&&p[2]===-1)),[]);
  assert.deepEqual(find((a,z)=>a===5&&z===-1?12:level(6)(a,z)).filter(way=>way.path[1]?.[0]===5),[],'ground above the pad is no edge');
});

test('a cut deeper than the authored column is known to fail before it costs a check',()=>{
  const blueprint={placements:[{at:[0,0,0]},{at:[0,3,0]},{at:[1,0,0]}],footprintReservations:[{extraCells:[[1,1,0]]}],walkable:[[0,1,0]]};
  assert.deepEqual(authoredCutDepth(blueprint,[[0,0],[1,0],[2,0]]),[4,2,0]);
});

test('only an identical brush refusal is skipped',()=>{
  const pad=(x,padY)=>({footprint:{min:[x,0],max:[x+9,9]},padY,clearHeight:10});
  assert(meetsBrushRefusal({reason:'protected-fill',at:[4,5,4],padY:8},pad(0,8),'mountain'));
  assert(!meetsBrushRefusal({reason:'protected-fill',at:[4,5,4],padY:8},pad(6,8),'mountain'),'another place');
  assert(!meetsBrushRefusal({reason:'protected-fill',at:[4,5,4],padY:8},pad(0,4),'mountain'),'a lower pad never fills that cell');
  assert(meetsBrushRefusal({reason:'no-solid-contact',at:[4,-2,4],padY:8},pad(0,9),'mountain'));
  assert(!meetsBrushRefusal({reason:'no-solid-contact',at:[4,-2,4],padY:8},pad(0,7),'mountain'));
  assert(!meetsBrushRefusal({reason:'protrusion',at:[4,9,4],padY:8},pad(0,9),'mountain'),'a higher pad may clear it');
  assert(!meetsBrushRefusal({reason:'protrusion',at:[4,9,4],padY:8},pad(0,8),'snow'),'loose snow may be removable');
  assert(!meetsBrushRefusal({reason:'hillside-input',at:[4,5,4],padY:8},pad(0,8),'mountain'));
});

async function approved() {
  const {catalog}=await openOrdinaryDesertProduction({assets:new URL('http://localhost/assets/civilization/'),
    fetcher:async url=>{try{return new Response(await file(new URL(url).pathname.slice(1)));}catch{return new Response(null,{status:404});}}});
  return {catalog,original(canonicalId){const entry=catalog.get(canonicalId);
    return {canonicalId,sourceVersion:entry.sourceVersion,placementContractSha256:hash(entry.placement)};}};
}

// Synthetic ground under one exact approved original. The catalog, brush, hill route, protection, walk and paving are stock.
async function onGround({trench,obstacle,queueOwner}) {
  const {catalog,original}=await approved();
  const seed=-1763390187,district={trees:[],get:(_x,_y,_z,legacy)=>legacy};
  // The door stands at x 2748 behind z 1129 and faces falling z. The ground ahead of it drops five blocks for every x up to
  // `trench`, too steep for its own lane. A pit under the building rules out the ordinary shallow placement.
  const trenched=(x,z)=>z<=1128&&z>=1114&&x>=2725&&x<=trench,pit=(x,z)=>x>=2747&&x<=2755&&z>=1143&&z<=1147;
  const get=(x,y,z)=>y===18&&(obstacle==='pool'&&x===trench+2&&z===1125||obstacle==='stream'&&x>trench&&z===1127)?76:y<=(pit(x,z)?9:trenched(x,z)?13:18)?BLOCK.STONE:BLOCK.AIR;
  const base={seed,edits:new Map(),generationProfile:{generator:'mythwrought-world-ascension-v120'},naturalUnderworldCutAt:()=>false,
    environmentCaves:{get:()=>undefined},shatteredPeaksTerraceTopY:()=>undefined,shatteredPeaksDiscoveryReserves:()=>false,
    liveDistrictAt:()=>district,naturalAndLandmarkBlock:get,legacyBlockAt:(x,y,z)=>baseBlock(x,y,z,seed),
    surfaceLandmarkReserved:(x,y,z)=>obstacle==='owner'&&y>=17&&y<=20&&z>=1100&&z<=1127&&x>trench};
  const world={base,seed,get,edits:base.edits,pack2Cells:new Map(),getPack2State:(...at)=>get(...at)===76?{id:76,source:true}:null,
    pack2Snapshot:()=>({cells:[]}),save:()=>({edits:[],control:true})};
  const key=villagePlacementSaveKeys(seed).base[0],storage={getItem:k=>k===key?JSON.stringify(world.save()):null,
    setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('remove')};
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const beforeSha256=hash(readVillagePlacementSave(storage,seed,{includePack3:true})),site=discoverProceduralSettlementSite(world,3,1);
  const result=await planInitialPrestigeFrontage({catalog,world,storage,site,source:original('r1:house:snow:small:011'),siteSha256:hash(site),beforeSha256,
    ...(queueOwner&&{queueRevision:7,ownerSnapshot:{schema:'mythwrought.local-claim-snapshot.v1',queueRevision:7,
      claims:[{owner:'fixture',version:'0'.repeat(64),stage:'active',seed,origin:queueOwner,dimensions:[1,1,1],turns:0}],
      reservations:[],unknown:[]}}),
    bounds:{radius:1,maxColumns:2048,targetScores:4,maxChecks:4,exactOrigin:[2735,19,1129]},buildHearthsDoorSuccessor:()=>assert.fail('a hill preview cannot stage a placement')});
  assert.equal(beforeSha256,hash(readVillagePlacementSave(storage,seed,{includePack3:true})));
  if(queueOwner&&result.metrics.coarseParcelSurvivors===0)return {result,world};
  assert(result.metrics.brush.attempts.length<=3&&result.metrics.brush.partialChecks<=12&&result.metrics.brush.inspected<=4,'a stock limit moved');
  return {result,world};
}

test('a precise queue claim rejects the original before bearing, a distant claim leaves the detour open',async()=>{
  const {result}=await onGround({trench:2751,queueOwner:[2740,19,1133]});
  assert.equal(result.metrics.ownerObservation.queueRevision,7);
  assert.equal(result.metrics.coarseParcelSurvivors,0);
  assert.equal(result.metrics.checks,0);
  assert(!result.ok&&!result.pair&&!result.hillPreview);
  const other=await onGround({trench:2751,queueOwner:[2750,19,1200]});
  assert.equal(other.result.state,'hill-proposal-needs-independent-review');
});

for(const [name,options,kind] of [['a few cells along the pad: paves original ground only',{trench:2751},'natural-road'],
  ['further along the pad: the stock hill route draws and walks it',{trench:2757},'stock-hill-route'],
  ['behind a pool: goes around it outside the stock water halo',{trench:2757,obstacle:'pool'},'stock-hill-route']])
test('level ground '+name,async()=>{
  const {result,world}=await onGround(options),p=result.hillPreview;
  assert.equal(result.state,'hill-proposal-needs-independent-review',JSON.stringify(result.metrics));
  assert(!result.ok&&!result.pair&&p.grantsAuthority===false&&p.mounted===false);
  assert.equal(p.detour.kind,kind);
  assert(p.walk.forward.ok&&p.walk.reverse.ok&&p.road.cells.length>0);
  const raised=new Set(p.brush.edits.map(e=>e.at.join())),floor=([x,y,z])=>[x,y-1,z].join();
  assert(p.road.cells.every(c=>raised.has(c.at.join())===(kind==='stock-hill-route')));
  assert(p.brush.edits.every(e=>world.get(...e.at)===BLOCK.AIR));
  // The outlet and everything past it is the ground that was already there.
  for(const at of [p.detour.outlet.at,...p.detour.beyond])assert(!raised.has(floor(at))&&world.get(at[0],at[1]-1,at[2])===BLOCK.STONE);
  for(const [x,y,z] of [...p.approach,...p.road.route,...p.detour.beyond])for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])
    assert.notEqual(world.get(x+i,y-1,z+j),76,'the way out touches water');
});

for(const [name,options] of [['no level ground anywhere near the pad',{trench:2775}],
  ['a stream along the only level edge',{trench:2757,obstacle:'stream'}],
  ['a protected owner on the only outlet',{trench:2757,obstacle:'owner'}]])
test('refused: '+name,async()=>{
  const {result}=await onGround(options);
  assert(!result.ok&&!result.pair&&!result.hillPreview,JSON.stringify(result.hillPreview?.detour));
  assert.equal(result.metrics.brush.noWayOut,1);
  assert.deepEqual(result.metrics.brush.attempts,[],'a known dead end must not use up a brush attempt');
});

// Real Village, real pristine banks, real approved original, real receiver and stage chain. Nothing is written.
test('a real Mountain Village accepts a bent natural lane as an ordinary detached pair',async()=>{
  const q=JSON.parse(await file('docs/developer-checkpoints/evidence/2026-12-20/keystone-catalog/site-2/request.json')),{seed,before,site}=q;
  const {catalog,original}=await approved(),source=original('r1:house:mountain:medium:018');
  const storage=draftVillagePlacementStorage(seed,before),{world}=openM2World(storage,planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const result=await planInitialPrestigeFrontage({world,storage,site,siteSha256:hash(site),source,catalog,beforeSha256:hash(before),
    // The unrestricted q1960 survey can accept a straight road first. Pin the
    // native mountain pose whose outlet actually requires this detour.
    bounds:{radius:48,maxColumns:12000,targetScores:50,maxChecks:50,exactOrigin:[-314,16,377]},
    buildHearthsDoorSuccessor:b=>buildReviewedHearthOverlay(b,source.sourceVersion,{fixtureOverlays},buildHearthsDoorSuccessor)});
  assert(result.ok,result.state);
  const {proposal,placement,paving,scope}=result.pair,lane=[...proposal.approach,...proposal.road.route.slice(1)];
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  assert(new Set(lane.map(p=>p[0])).size>1&&new Set(lane.map(p=>p[2])).size>1,'the accepted lane was expected to turn');
  assert(result.metrics.detour.checks>0);
  assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
});

test('turn 3 keeps raised ways outside the west doorway in rotated world coordinates',()=>{
  const north={start:[4,-1],footprint:{min:[0,0],max:[9,9]},padFeet:10,feetAt:()=>10,open:()=>true};
  const toWest=([x,y,z])=>[z+100,y,208-x];
  const rotated=findHillWaysOut({start:[99,204],footprint:{min:[100,200],max:[109,209]},
    padFeet:10,feetAt:()=>10,open:()=>true,out:[-1,0]});
  assert(rotated.length);
  assert.deepEqual(rotated,findHillWaysOut(north).map(way=>({...way,path:way.path.map(toWest)})));
  assert(rotated.every(way=>way.path[0][0]===99&&way.path[0][2]===204));
});
