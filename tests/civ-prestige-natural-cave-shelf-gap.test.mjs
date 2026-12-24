import test from 'node:test';
import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {planPrestigeBearingGap,applyPrestigeBearingGap} from '../src/civilization/prestige-bearing-gap.mjs';
import {isPrestigeOrdinaryCaveStoneShelf} from '../src/civilization/terrain-preparation-protection.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
const seed=2131249359,x=-5021,site={biome:'temperate'};
test('three natural cave shelves remain intact, from real grade to paired ground',()=>{
 const base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const before=JSON.stringify(world.save());
 const noReserved={reservedAt:()=>false};
 for(const [z,depth,count,floor] of [[1218,10,9,-2],[1219,9,8,-1],[1220,9,8,-1]]){
  const p=planPrestigeBearingGap(world,site,x,z,noReserved);
  assert.ok(p.ok,JSON.stringify(p));
  assert.equal(p.cap,9);assert.equal(p.ground,floor);assert.equal(p.fills.length,count);
  assert.equal(Math.max(...p.fills.map(row=>p.cap-row.at[1])),depth);
  assert.ok(p.fills.every(row=>row.at[1]!==2&&row.material===BLOCK.AIR));
  assert.equal(world.get(x,2,z),BLOCK.STONE);
 }
 const z=1218,at=[x,2,z],ground=[x,-3,z],opt=point=>({reservedAt:(...a)=>a.join()===point.join()});
 assert.equal(planPrestigeBearingGap(world,site,x,z,{...noReserved,maxDepth:9}).ok,false);
 assert.equal(planPrestigeBearingGap(world,site,x,z,opt(at)).ok,false);
 assert.equal(planPrestigeBearingGap(world,site,x,z,opt(ground)).ok,false);
 assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,noReserved),true);
 const unknown=base.liveDistrictAt;
 base.liveDistrictAt=(...args)=>{const d=unknown.call(base,...args);return {...d,caveMaterialAt:()=>undefined};};
 assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,noReserved),false);
 base.liveDistrictAt=unknown;
 // Even the same value ceases to be natural when it carries a player owner.
 base.edits.set(worldKey(...at),BLOCK.STONE);
 assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,noReserved),false);
 assert.equal(planPrestigeBearingGap(world,site,x,z,noReserved).ok,false);
 base.edits.delete(worldKey(...at));
 assert.equal(JSON.stringify(world.save()),before);
 const p=planPrestigeBearingGap(world,site,x,z,noReserved);
 assert.equal(applyPrestigeBearingGap(world,site,x,z,p,noReserved).ok,false); // no detached authority
 assert.ok(world.placePack2(x-1,11,z,76,{level:0,flow:'still',source:true}));
 assert.equal(planPrestigeBearingGap(world,site,x,z,noReserved).reason,'protected-water-buffer');
});

test('original legacy stone shelf remains intact when cave cut separates it from ground',()=>{
 const seed=1417612859,x=995,z=3530,at=[x,1,z];
 const base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const options={reservedAt:()=>false},before=JSON.stringify(world.save());
 assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,options),true);
 const result=planPrestigeBearingGap(world,{biome:'temperate'},x,z,options);assert.ok(result.ok,JSON.stringify(result));assert.equal(result.cap,6);assert.equal(result.ground,-1);assert.deepEqual(result.fills.map(r=>r.at[1]),[5,4,3,2,0]);
 assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,{reservedAt:(...p)=>p.join()===at.join()}),false);
 base.edits.set(worldKey(...at),BLOCK.STONE);assert.equal(isPrestigeOrdinaryCaveStoneShelf(world,at,options),false);base.edits.delete(worldKey(...at));
 assert.equal(JSON.stringify(world.save()),before);
});
