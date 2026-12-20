import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {BLOCK,baseBlock} from '../src/voxel.mjs';
import {markMobSourceMutation} from '../src/mobs/source-edit-epoch.mjs';
import {readVillagePlacementSave,villagePlacementSaveKeys} from '../src/civilization/placement-save-repair.mjs';
import {planPrestigeHillBrush} from '../src/civilization/prestige-hill-brush.mjs';
import {openPrestigeHillComposed} from '../src/civilization/prestige-hill-composed.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const seed=17666723,x=-1148,z=-339,g='mythwrought-world-ascension-v120';
function fixture({water=false,occupiedShoulder=false,unmountedOwner=false,reservedColumns=[],tight=false}={}){
 const base={seed,generationProfile:{generator:g},edits:new Map(),naturalUnderworldCutAt:()=>false,
  environmentCaves:{get:()=>undefined},shatteredPeaksTerraceTopY:()=>undefined,shatteredPeaksDiscoveryReserves:()=>false};
 const raw=(a,b,c)=>water&&a===x+1&&b===6&&c===z+1?76:
  b<=6||b===7&&(a>=x+2||occupiedShoulder&&a===x+1&&c===z)?BLOCK.STONE:BLOCK.AIR;
 Object.assign(base,{naturalAndLandmarkBlock:raw,legacyBlockAt:(a,b,c)=>baseBlock(a,b,c,seed),
  surfaceLandmarkReserved:()=>false,liveDistrictAt:()=>({trees:[],get:(_x,_y,_z,legacy)=>legacy})});
 const before={base,seed,edits:base.edits,pack2Cells:new Map(),get:raw,getPack2State:(a,b,c)=>raw(a,b,c)===76?{source:true}:null,
  save:()=>({syntheticControl:true}),pack2Snapshot:()=>({cells:[]})};
 const rows=new Map([[villagePlacementSaveKeys(seed).base[0],JSON.stringify(before.save())]]);
 const storage={getItem:k=>rows.get(k)??null};
 if(unmountedOwner)rows.set(villagePlacementSaveKeys(seed).manual14[0],'unmounted-owner');
 const beforeSha256=hash(JSON.stringify(readVillagePlacementSave(storage,seed,{includePack3:true})));
 const site={id:'civ:surface-v1:17666723:-2:-1',classification:'village',biome:'enchanted-forest'};
 const entry={at:[x-2,8,z],facing:'east'},dock=[x,8,z];
 const spec={scope:{site:site.id,seed,generator:g},beforeSha256,biome:site.biome,classification:site.classification,
  footprint:{min:[x-9,z-4],max:[x,z+5]},padY:7,clearHeight:2,shoulders:[[x+1,z]],maxEdits:4096,
  door:{entry,dock,candidate:{plan:{entrances:[entry]},approaches:[[[x-1,8,z],dock]]}},
  outlet:{kind:'natural-outlet',at:[x+2,8,z]}};
 const reservationBytes=JSON.stringify({schema:'mythwrought.prestige-hill-retained-reservations.v1',scope:spec.scope,beforeSha256,
  coverage:tight?{min:[x-1,z-1],max:[x+3,z+2]}:{min:[x-18,z-16],max:[x+10,z+16]},
  evidence:[hash('synthetic-control-custody')],reservedColumns});
 const reservationSha256=spec.reservationSha256=hash(reservationBytes);
 const specBytes=JSON.stringify(spec);
 const brushPlan=planPrestigeHillBrush({...spec,scope:{...spec.scope,beforeSha256},readCell:(a,b,c)=>{
  const id=raw(a,b,c);return {id,kind:id===76?'water':id?'solid':'empty'};},current:()=>true});
 return {before,storage,site,beforeSha256,specBytes,specSha256:hash(specBytes),brushPlan,reservationBytes,reservationSha256};
}
const reserved=(a,b)=>b!==z||a<x||a>x+2;
test('actual hill geometry composes into stock grounded dock and two-way paving, without setters',async()=>{
 const input=fixture(),o=await openPrestigeHillComposed(input);
 assert.equal(o.ok,true,JSON.stringify(o));assert.equal(o.world.set,undefined);assert.equal(o.world.placePack2,undefined);
 assert.equal(o.world.base,input.before.base);assert.equal(o.world.getPack2State(x+1,7,z),null);
 assert.deepEqual(o.readOwnedSupport(x+1,z),{at:[x+1,7,z],ring:1,id:405});
 const r=await o.planRoad({reserved});
 assert.equal(r.ok,true,JSON.stringify(r));assert.deepEqual(r.paving.map(p=>p.at),[[x+1,7,z]]);
 assert.deepEqual(r.route,[[x,8,z],[x+1,8,z],[x+2,8,z]]);
 assert.equal(input.before.get(x+1,7,z),BLOCK.AIR);assert.equal(o.world.get(x+1,7,z),405);
 markMobSourceMutation(input.before);
 assert.equal(o.readOwnedSupport(x+1,z),null);assert.throws(()=>o.world.get(x+1,7,z),/stale-composed-world/);
 assert.equal((await o.planRoad({reserved})).state,'stale-or-unproved-road-context');
});
test('wrong frozen input, tampered plan, water halo and previously occupied shoulder cannot produce paving',async()=>{
 const f=fixture(),w=fixture({water:true}),q=fixture({occupiedShoulder:true});
 assert.equal((await openPrestigeHillComposed({...f,specSha256:'0'.repeat(64)})).ok,false);
 assert.equal((await openPrestigeHillComposed({...f,beforeSha256:'1'.repeat(64)})).ok,false);
 const plan=structuredClone(f.brushPlan);plan.edits[0].state.id=3;
 assert.equal((await openPrestigeHillComposed({...f,brushPlan:plan})).state,'brush-did-not-rederive');
 assert.equal((await openPrestigeHillComposed(w)).ok,false);
 const retained=await openPrestigeHillComposed(q);assert.equal(retained.ok,true);
 assert.equal(retained.readOwnedSupport(x+1,z),null);assert.equal((await retained.planRoad({reserved})).ok,false);
});

test('claimed retained outlet fails closed before interpreting unpinned stage bytes',async()=>{
 const input=fixture(),spec=JSON.parse(input.specBytes);
 spec.outlet.kind='retained-road';spec.outlet.stageSha256='f'.repeat(64);
 input.specBytes=JSON.stringify(spec);input.specSha256=hash(input.specBytes);
 const o=await openPrestigeHillComposed(input);assert.equal(o.ok,true);
 assert.equal((await o.planRoad({reserved,retainedPavingBytes:'{}'})).state,'wrong-retained-road-stage');
});

test('independent reservation raw pin, closed coverage, protected face and unknown owners refuse',async()=>{
 const f=fixture();
 assert.equal((await openPrestigeHillComposed({...f,reservationBytes:f.reservationBytes+' '})).state,'unproved-or-stale-reservations');
 for(const f of [fixture({tight:true}),fixture({reservedColumns:[[x+2,z]]}),fixture({unmountedOwner:true})])
  assert.equal((await openPrestigeHillComposed(f)).ok,false);
});

test('a true computed but unreviewed natural outlet cannot enter the joint retained-road lane',async()=>{
 const input=fixture(),o=await openPrestigeHillComposed(input);
 assert.equal((await o.planRoad({reserved})).ok,true);
 const reviewBytes=JSON.stringify({schema:'mythwrought.dev-composed-hill-joint-road.v1',specSha256:input.specSha256});
 assert.equal((await o.planJointRoad({reviewBytes,reviewSha256:hash(reviewBytes)})).state,'unreviewed-joint-hill-road');
 const spec=JSON.parse(input.specBytes);
 spec.outlet={kind:'retained-road',at:spec.outlet.at,stageSha256:'f'.repeat(64)};
 const specBytes=JSON.stringify(spec);
 const retained=await openPrestigeHillComposed({...input,specBytes,specSha256:hash(specBytes)});
 assert.equal((await retained.planJointRoad({reviewBytes,reviewSha256:hash(reviewBytes)})).state,'unverified-joint-hill-road-scope');
});
