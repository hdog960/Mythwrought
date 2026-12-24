import test from 'node:test';
import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {inspectPrestigeCaveFoundationColumn} from '../src/civilization/prestige-bearing-gap.mjs';
import {inspectTerrainPreparationCell,inspectPrestigeOrdinaryCaveFill} from '../src/civilization/terrain-preparation-protection.mjs';
import {readSettlementPlotBearing} from '../src/civilization/site-discovery.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
test('ordinary clear Forest footing beside a natural cave is source verified, not protected by proximity',()=>{
 const seed=1417612859,x=-7256,z=-2668,site={biome:'enchanted-forest'},at=[x,6,z],floor=[x,5,z],column={x,z,fromY:6,toYExclusive:10};
 const base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120')),world=new Pack2LiveWorld(base),bank=new Map();
 mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
 const before=JSON.stringify(world.save()),opts={reservedAt:()=>false,maxDepth:10};
 assert.deepEqual(readSettlementPlotBearing(world,x,z,site.biome),{topY:5,id:403});
 assert.equal(inspectTerrainPreparationCell(world,at,'fill',opts).reason,'district-feature');assert.equal(inspectPrestigeOrdinaryCaveFill(world,at,opts).ok,true);
 assert.deepEqual(inspectPrestigeCaveFoundationColumn(world,site,column,opts),{...column,floor});
 assert.equal(inspectPrestigeCaveFoundationColumn(world,site,column,{...opts,maxDepth:3}),null);
 for(const point of [floor,at,[-7257,6,-2668]]){assert.equal(inspectPrestigeCaveFoundationColumn(world,site,column,{...opts,reservedAt:(...p)=>p.join()===point.join()}),null)}
 base.edits.set(worldKey(...floor),403);assert.equal(inspectPrestigeCaveFoundationColumn(world,site,column,opts),null);base.edits.delete(worldKey(...floor));
 base.edits.set(worldKey(...at),BLOCK.AIR);assert.equal(inspectPrestigeCaveFoundationColumn(world,site,column,opts),null);base.edits.delete(worldKey(...at));
 assert.equal(JSON.stringify(world.save()),before);
});
