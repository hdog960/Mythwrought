import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {smallBarracksSource,smallBarracksSurfaces,hasBarracksPaving} from '../src/civilization/small-barracks-sources.mjs';
import {VILLAGE_ROAD_PAVING_ID} from '../src/civilization/village-road.mjs';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {deriveGuardPost,createGuardRoutine,createGuardDutyCheck} from '../src/civilization/barracks-guard-post.mjs';
import {requireNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';
import {isSettlementSizeEligible} from '../src/civilization/settlement-catalog-offer.mjs';

const bytes=gunzipSync(readFileSync(new URL('./fixtures/barracks/temperate-medium-1.json.gz',import.meta.url)));
const sourceVersion=createHash('sha256').update(bytes).digest('hex');
const b=JSON.parse(bytes),canonicalId=b.id;
const plot={canonicalId,sourceVersion,origin:[-1972,8,343],turns:0};

test('Temperate medium 1 preserves openings, roof outline, stone slabs and the six equipment surfaces',()=>{
  requireNewAlphaBuilding(plot);
  assert.equal(canonicalId,'r3:barracks:temperate:medium:1');
  assert(isSettlementSizeEligible('village',b.size));
  assert(smallBarracksSource(canonicalId,sourceVersion,'temperate'));
  const mounted=originalModuleStaticPlacements(b,sourceVersion);
  const original=b.modules.flatMap(m=>m.cells);
  assert.deepEqual(mounted.map(({at,asset,originalAsset})=>[...at,originalAsset??asset]),original.map(c=>c.slice(0,4)));
  const byPosition=new Map(mounted.map(p=>[p.at.join(),p]));
  assert.equal(byPosition.size,10179);
  const seats=mounted.filter(c=>c.originalAsset==='pack3:023');
  assert.equal(seats.length,1519);
  for(const {at:[x,y,z],asset,role} of seats){
    assert.equal(asset,'pack2:013');
    assert(['roof','source-bearing-roof-mass'].includes(role));
    assert(byPosition.has([x,y+1,z].join()));
  }
  const posts=mounted.filter(c=>c.originalAsset==='pack2:015');
  assert.equal(posts.length,70);
  assert(posts.every(p=>p.asset==='pack2:022'&&['regional-eave-pier','roof-watch-spur'].includes(p.role)));
  assert.equal(mounted.filter(p=>p.originalAsset).length,seats.length+posts.length);
  assert.deepEqual(b.openings,[{id:'main-guard-door',facing:'south',x:24,y:2,z:52,width:2,height:3}]);
  const trim=mounted.filter(c=>c.asset==='pack5:079');
  assert.equal(trim.length,6);
  assert(trim.every(c=>c.role==='equipment-store'&&c.variant==='chalk-lime-oak-backed'&&c.orientation==='east'));
  const paired=mounted.filter(c=>c.variant==='paired-stone-slab');
  assert.equal(paired.length,558);
  assert(paired.every(c=>c.asset==='pack1:007'&&c.role==='floor'));
  const route=deriveGuardPost(b).course.map(([x,y,z])=>[Math.floor(x),y,Math.floor(z)]);
  route.push([24,2,52],[25,2,52]);
  for(const [x,y,z] of route){
    const floor=byPosition.get([x,y-1,z].join());
    assert.equal(floor.asset,'pack1:007');
    assert.equal(floor.variant,undefined);
    for(let h=0;h<3;h++)assert(!byPosition.has([x,y+h,z].join()));
  }
});

test('Temperate medium 1 rejects different source versions, a moved equipment slot or an altered door',()=>{
  for(const v of [null,undefined,'0'.repeat(64)]){
    assert(!smallBarracksSource(canonicalId,v,'temperate'));
    assert.equal(smallBarracksSurfaces(b,v),null);
    assert.throws(()=>originalModuleStaticPlacements(b,v),/verified finish/);
  }
  assert(!smallBarracksSource(canonicalId,sourceVersion,'mountain'));
  for(const mutate of [
    q=>q.modules.flatMap(m=>m.cells).find(c=>c[3]==='pack5:079')[0]++,
    q=>q.openings[0].width++,
    q=>q.navigation.nodes[0].x++,
  ]){
    const q=structuredClone(b);
    mutate(q);
    assert.throws(()=>originalModuleStaticPlacements(q,sourceVersion),/Barracks source changed|Foreign barracks surface/);
  }
});

test('The medium guard reports from muster to river command only on a grounded duty shift',()=>{
  const post=deriveGuardPost(b),guardId='guard',registrationRevision=1;
  assert.deepEqual([post.musterSpace,post.postRoom,post.course.length],['main-muster','river-command-post',54]);
  const routine=createGuardRoutine(post,{playerAt:([x,y,z])=>[x-1972,y+7.5,z+343]},{guardId,placementDigest:'fixture'});
  assert.equal(routine.assignment.occupation,'barracks-guard');
  assert.deepEqual(routine.station,[-1938.5,9.5,388.5]);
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

test('Temperate medium 1 requires every paver in the actual inlet',()=>{
  const roads=['-1949,8,400','-1950,7,400','-1951,7,400'];
  const cells=new Set(roads),world={get:(...xyz)=>cells.has(xyz.join())?VILLAGE_ROAD_PAVING_ID:0};
  assert(hasBarracksPaving(world,roads));
  cells.delete(roads[1]);
  assert(!hasBarracksPaving(world,roads));
});
