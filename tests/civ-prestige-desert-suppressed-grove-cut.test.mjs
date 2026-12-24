import test from 'node:test';import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';import {baseBlock,worldKey} from '../src/voxel.mjs';
test('ordinary Desert sand cut beside stock positively suppressed legacy grove',()=>{
 const seed=1417612859,at=[-375,10,11891],near=[-374,10,11891],base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),bank=new Map();mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const before=JSON.stringify(world.save()),d=base.liveDistrictAt(near[0],near[2]),generated=d.get(...near,baseBlock(...near,seed)),opts={reservedAt:()=>false};assert.equal(world.get(...at),258);assert.equal(world.get(...near),258);assert.equal(generated,4);assert.equal(base.suppressesOrdinaryGroveCell(...near,d,generated),true);
 assert.equal(inspectTerrainPreparationCell(world,at,'cut',opts).ok,true);assert.equal(inspectTerrainPreparationCell(world,near,'cut',opts).ok,true);
 for(const point of [at,near]){assert.equal(inspectTerrainPreparationCell(world,at,'cut',{reservedAt:(...p)=>p.join()===point.join()}).ok,false);base.edits.set(worldKey(...point),258);assert.equal(inspectTerrainPreparationCell(world,at,'cut',opts).ok,false);base.edits.delete(worldKey(...point));}
 assert.equal(JSON.stringify(world.save()),before);
});
