import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {smallBarracksSource,smallBarracksSurfaces,hasBarracksPaving} from '../src/civilization/small-barracks-sources.mjs';
import {VILLAGE_ROAD_PAVING_ID} from '../src/civilization/village-road.mjs';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {deriveGuardPost,createGuardRoutine,createGuardDutyCheck} from '../src/civilization/barracks-guard-post.mjs';
import {openPlacedBarracksGuard} from '../src/civilization/original-barracks-guard.mjs';
import {requireNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';

const bytes=gunzipSync(readFileSync(new URL('./fixtures/barracks/mountain-small-2.json.gz',import.meta.url)));
const sourceVersion=createHash('sha256').update(bytes).digest('hex');
const b=JSON.parse(bytes),canonicalId=b.id;
const plot={canonicalId,sourceVersion,origin:[-4994,13,-1285],turns:0};

test('Mountain small 2 pins the equipment brick, loaded stone slabs and concealed roof seats',()=>{
  requireNewAlphaBuilding(plot);
  assert.equal(canonicalId,'r3:barracks:mountain:small:2');
  assert(smallBarracksSource(canonicalId,sourceVersion,'mountain'));
  const mounted=originalModuleStaticPlacements(b,sourceVersion);
  const original=b.modules.flatMap(m=>m.cells);
  assert.deepEqual(mounted.map(({at,asset,originalAsset})=>[...at,originalAsset??asset]),original.map(c=>c.slice(0,4)));
  const byPosition=new Map(mounted.map(p=>[p.at.join(),p]));
  const seats=mounted.filter(c=>c.originalAsset);
  assert.equal(seats.length,2545);
  for(const {at:[x,y,z],asset,originalAsset,role} of seats){
    assert.equal(originalAsset,'pack3:025');
    assert.equal(asset,'pack2:013');
    assert(['roof','source-bearing-roof-mass'].includes(role));
    assert(byPosition.has([x,y+1,z].join()));
  }
  assert.deepEqual(b.openings,[{id:'main-guard-door',facing:'south',x:20,y:2,z:43,width:2,height:3}]);
  const trim=mounted.filter(c=>c.asset==='pack5:080');
  assert.equal(trim.length,4);
  assert(trim.every(c=>c.role==='equipment-store'&&c.variant==='hearth-running-bond'&&c.orientation==='north'));
  const paired=mounted.filter(c=>c.variant==='paired-stone-slab');
  assert.equal(paired.length,480);
  assert(paired.every(c=>c.asset==='pack1:007'&&c.role==='floor'));
  const floors=new Map(mounted.filter(c=>c.at[1]===1).map(c=>[c.at.join(),c]));
  for(const [x,z] of deriveGuardPost(b).cells){
    const floor=floors.get([x,1,z].join());
    assert.equal(floor.asset,'pack1:007');
    assert.equal(floor.variant,undefined);
  }
});

test('No fallback for missing version, version drift, foreign biome or changed equipment',()=>{
  for(const v of [undefined,'0'.repeat(64)]){
    assert(!smallBarracksSource(canonicalId,v,'mountain'));
    assert.equal(smallBarracksSurfaces(b,v),null);
    assert.throws(()=>originalModuleStaticPlacements(b,v),/verified material and orientation: pack5:080/);
  }
  assert(!smallBarracksSource(canonicalId,sourceVersion,'enchanted-forest'));
  const changed=structuredClone(b);
  changed.modules.flatMap(m=>m.cells).find(c=>c[3]==='pack5:080').push({orientation:'north'});
  assert.throws(()=>originalModuleStaticPlacements(changed,sourceVersion),/Foreign barracks surface/);
  for(const mutate of [
    q=>q.modules.find(m=>m.role==='roof').cells.pop(),
    q=>q.openings[0].width++,
    q=>q.navigation.nodes[0].x++,
  ]){
    const q=structuredClone(b);
    mutate(q);
    assert.throws(()=>originalModuleStaticPlacements(q,sourceVersion),/Barracks source changed/);
  }
});

test('Grounded guard reports from muster and stays on duty only at the exact authored post',()=>{
  const post=deriveGuardPost(b),guardId='guard',registrationRevision=1;
  assert.deepEqual([post.musterSpace,post.postRoom,post.course.length],['main-muster','granite-command',20]);
  const routine=createGuardRoutine(post,{playerAt:([x,y,z])=>[x-4994,y+12.5,z-1285]},{guardId,placementDigest:'fixture'});
  assert.equal(routine.assignment.occupation,'barracks-guard');
  assert.deepEqual(routine.station,[-4962.5,14.5,-1275.5]);
  const actor={position:routine.station,state:'idle',grounded:true};
  const guard={actor,registrationRevision,intent:'report-to-post'};
  const duty=createGuardDutyCheck({guardId,registrationRevision,routine,readCitizen:id=>id===guardId?guard:null});
  assert(!duty());
  guard.intent='on-duty';
  assert(duty());
  actor.position=routine.home;
  assert(!duty());
  actor.position=routine.station;
  actor.grounded=false;
  assert(!duty());
});

test('Missing paving and empty or malformed roads fail closed',()=>{
  const cells=new Set(['-4975,11,-1237','-4976,11,-1237']);
  const roads=[...cells],world={get:(...xyz)=>cells.has(xyz.join())?VILLAGE_ROAD_PAVING_ID:0};
  assert(hasBarracksPaving(world,roads));
  cells.delete(roads[1]);
  for(const row of [roads,null,[],['1,2'],['-4975,11,-1237',{}]])assert(!hasBarracksPaving(world,row));
});

test('Duplicate placement, rotated plot and catalog drift refuse before loading a guard',async()=>{
  const scope={site:'civ:surface-v1:1417612859:-7:-2',seed:1417612859,generator:'mythwrought-world-ascension-v120'};
  const row={category:'barracks',sourceVersion,biome:'mountain',settlements:['village'],placement:{orientations:[0]}};
  const catalog={get:()=>row,loadBlueprint:()=>assert.fail('No blueprint load for refused plot')};
  const receive=plots=>openPlacedBarracksGuard({isCurrent:()=>true},{scope},plots,catalog);
  for(const plots of [[plot,plot],[{...plot,turns:1}],[{...plot,sourceVersion:'0'.repeat(64)}]])assert.equal(await receive(plots),null);
  row.biome='desert';
  assert.equal(await receive([plot]),null);
  row.biome='mountain';
  row.sourceVersion='0'.repeat(64);
  assert.equal(await receive([plot]),null);
});
