import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BLOCK} from '../src/voxel.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {bindLighthouseRouteSource,compareArchivedLighthouseRoute,assertLighthouseMountedAnchors,replayStockLighthouseStops} from '../tools/civilization/native-lighthouse-route-replay.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const dir=new URL('../docs/developer-checkpoints/evidence/2026-12-22/briarwatch-forest-towns-260/artifacts/',import.meta.url);
const raw=p=>{const b=readFileSync(new URL(p,dir));assert.equal(sha(b),p);return b;};
const sourceVersion='d228b347a329887337269b0ddde9d6d364095962f7ed576abdd3b2170862b98e',original=JSON.parse(raw(sourceVersion)),
 intrinsicSha256='1bf7ea237ab4ca20ee1643065ac6fcba2a65aa8a08fa55b9cb9871faf1b5f100',intrinsicBytes=raw(intrinsicSha256),
 contract=JSON.parse(intrinsicBytes).results[0].placement,placementContractSha256=hash(contract);
// Read from the actual frozen Builder paired-door fixture used by both archived browser tapes; its exact
// bytes are independently bound by the original intrinsic evidence and both actual report door pins.
const door={id:original.id+'#portal:16,1,1',portalAt:[16,1,1],cells:[[16,1,1],[16,2,1]],axis:[0,1],yaw:0,openOffset:.1,asset:'pack2:020',initialOpen:true,from:'outside',to:'keeper-hall'};
assert.equal(hash([door]),'c73cdb3d980f5dc1116f532cc400b7ae4c4e4c1b44be2bf0817aa02852d7518f');
const groundStops=[[16.5,1,5.5],[16.5,1,9.5],[16.5,1,13.5],[16.5,1,15.5],[19.5,1,15.5],[22.5,1,15.5]];
const sites=[
 ['06568b76704f4f1ca635edcc7384bb549466cb5aa5a1bcc5c745d69115b479ca','44c2005e4d60883c9851e42c25af3ac48cb4f712ffedcbe0189d4dd39ac47390'],
 ['7ca607b83a4d65bad39d349a425365156bc2ee065767240661c62a7e78f9f86d','9e0b08bd6cda72c22724856290a43b4559812c86d6b3fe6989fefc5061e5a1a7']
];
function input(pairSha256){return {original,contract,door,pairBytes:raw(pairSha256),pairSha256,groundStops,intrinsicBytes,intrinsicSha256,placementContractSha256};}
test('both actual immutable admitted route tapes match exact rotated 3D authored suffix and all 39 real stops',()=>{
 for(const [pair,report] of sites){const b=bindLighthouseRouteSource(input(pair)),r=compareArchivedLighthouseRoute(b,raw(report),report);assert.equal(r.stops,39);assert.equal(r.authority,false);}
});
test('altered source/door/origin-stair route/contract never binds as a retained historical route',()=>{
 const [pair,report]=sites[0],params=input(pair),b=bindLighthouseRouteSource(params);
 for(const change of [{door:{...door,initialOpen:false}},{placementContractSha256:'f'.repeat(64)},{groundStops:groundStops.slice(0,-1)},{original:{...original,category:'house'}}])
  assert.throws(()=>bindLighthouseRouteSource({...params,...change}));
 const r=JSON.parse(raw(report));r.route.at(-2)[1]++;const bytes=Buffer.from(JSON.stringify(r));assert.throws(()=>compareArchivedLighthouseRoute(b,bytes,sha(bytes)));
});
// Tiny exact saved-cell map, NOT a live world or a substitute for mounted terrain proof. Used only to
// show that source-bound physical anchor checks refuse real altered pack2 states and tread cells.
function cellFixture(b){
 const {stage}=openVillagePlacementStage(b.pair.paving,b.pair.scope),base=new Map(JSON.parse(stage.staged.base[0]).edits.map(([x,y,z,id])=>[[x,y,z].join(),id]));
 const packs=new Map(JSON.parse(stage.staged.pack2[0]).cells.map(([x,y,z,id,state])=>[[x,y,z].join(),{id,state}]));
 return {base,packs,get(x,y,z){const k=[x,y,z].join();return packs.get(k)?.id??base.get(k)??BLOCK.AIR;},getPack2State(x,y,z){return packs.get([x,y,z].join())?.state??null;}};
}
test('actual saved anchor cells pass; shut door, wrong rotated stair and absent deck tread each refuse',()=>{
 for(const [pair] of sites){const b=bindLighthouseRouteSource(input(pair)),w=cellFixture(b),a=assertLighthouseMountedAnchors(w,b);
  assert.equal(a.stairs,15);assert.equal(a.deck.length,8);
  const d=a.doors[0].join(),state=w.packs.get(d);w.packs.set(d,{...state,state:{...state.state,open:false}});assert.throws(()=>assertLighthouseMountedAnchors(w,b),/Shut or wrong/);w.packs.set(d,state);
  const pos=b.pose.globalAt(original.architecturalIdentity.upperRoute.stairs[0].at).join(),stair=w.packs.get(pos);w.packs.set(pos,{...stair,state:{...stair.state,rotation:(stair.state.rotation+1)%4}});assert.throws(()=>assertLighthouseMountedAnchors(w,b),/Wrong authored stair rotation/);w.packs.set(pos,stair);
  const [x,y,z]=a.deck.at(-1),key=[x,y-1,z].join(),id=w.base.get(key);w.base.delete(key);assert.throws(()=>assertLighthouseMountedAnchors(w,b),/Missing beacon deck tread/);w.base.set(key,id);
 }
});
test('stock movement controller retains continuous fractional stops and rejects hole/wall in lightweight unit fixture',()=>{
 const map=new Map();const key=(x,y,z)=>[x,y,z].join();for(let x=-2;x<=6;x++)for(let z=-2;z<=3;z++)map.set(key(x,0,z),BLOCK.STONE);
 const world={get(x,y,z){return map.get(key(x,y,z))??BLOCK.AIR;}};
 const points=[[.5,1,.5],[1.5,1,.6],[4.5,1,.6],[4.5,1,1.5]],r=replayStockLighthouseStops(world,points);
 assert(r.ok);assert(r.frames>0);assert.equal(r.outward.completed.length,4);assert.equal(r.installed,false);
 for(let y=1;y<=3;y++)for(let z=-2;z<=3;z++)map.set(key(3,y,z),BLOCK.STONE);
 assert.equal(replayStockLighthouseStops(world,points).ok,false);
 for(let y=1;y<=3;y++)for(let z=-2;z<=3;z++)map.delete(key(3,y,z));
 for(let x=2;x<=4;x++)for(let z=-2;z<=3;z++)map.delete(key(x,0,z));
 assert.equal(replayStockLighthouseStops(world,points).ok,false);
});
