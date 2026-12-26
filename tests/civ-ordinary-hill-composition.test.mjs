import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BLOCK,chunkCoord,worldKey} from '../src/voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {settlementBiomeAt,settlementCellProtected} from '../src/civilization/site-discovery.mjs';
import {inspectExactTradePlotApproaches} from '../src/civilization/village-plot.mjs';
import {planGeneratedTreeClearance} from '../src/civilization/prestige-generated-trees.mjs';
import {readOrdinaryInstitutionHillTreeProbes,authorizeOrdinaryInstitutionHill,planInstitutionExteriorGrade} from '../src/civilization/ordinary-theater-hill.mjs';
import {createHillRefusalIndex} from '../tools/civilization/rank-ordinary-hill-parcels.mjs';

const contract={dimensions:[7,20,9],setbacks:1,orientations:[0,1,2,3],surfaceKinds:['enchanted'],
  entrances:[{at:[2,2,1],facing:'north',road:true}]};
test('Forest projection finds a second exposed crown below the pad and stops at water or a retained cap',()=>{
 const pose={origin:[0,15,0],turns:0}, column=new Map([[21,G.aetherBark],[20,G.aetherBark],[12,G.moonLeaves],[3,G.aetherLeaves]]);
 const read=()=>readOrdinaryInstitutionHillTreeProbes({get:(x,y,z)=>column.get(y)??0},'enchanted-forest',contract,pose,2,1);
 assert.deepEqual(read(),[[2,21,1],[2,12,1]]);
 for(const id of [76,BLOCK.STONE]){column.set(13,id);assert.deepEqual(read(),[[2,21,1]]);}
 column.set(24,76);assert.deepEqual(read(),[]);
});

test('admitted Wilds crystal and its cached owner survive lookup, including negative chunks',()=>{
 const seed=1417612859,base=new FourRegionWorld(seed,fourRegionProfile(seed,'mythwrought-world-ascension-v120'));
 const world=new Pack2LiveWorld(base), at=[-3513,13,-1914];
 const cells=()=>base.wildsLandmarkCellsInChunk(chunkCoord(at[0]),chunkCoord(at[2]));
 const entry=cells().find(q=>worldKey(...q)===worldKey(...at));
 assert.deepEqual(entry,at);entry[0]=0;
 assert(cells().some(q=>worldKey(...q)===worldKey(...at)));
 assert.equal(world.get(...at),BLOCK.CRYSTAL);
 assert.equal(base.wildsCanopyCellAt(...at),undefined);
 const reservedAt=(...q)=>settlementCellProtected(world,...q);
 assert.equal(planGeneratedTreeClearance(world,{probes:[at],reservedAt}).ok,false);
 assert.equal(world.get(...at),BLOCK.CRYSTAL);assert.equal(base.edits.size,0);
});

test('refusal reuse respects the exact contact, base, rotated clearance, and survey lifetime',()=>{
 const pose={origin:[3398,11,-2786],turns:0},at=[3469,11,-2737],dims=[80,11,60];
 const dry=createHillRefusalIndex('desert');
 dry.remember({reason:'not-ordinary-solid',at},pose,[]);
 assert(dry.blocked({origin:[3394,11,-2785],turns:0},dims));
 assert(!dry.blocked({...pose,turns:1},dims));
 assert(!dry.blocked({origin:[3398,12,-2786],turns:0},dims));
 assert(!dry.blocked({origin:[3460,11,-2800],turns:0},dims));
 assert(!createHillRefusalIndex('desert').blocked(pose,dims));
 const snow=createHillRefusalIndex('snow'),q=[14178,10,-3511];
 snow.remember({reason:'snow-tree-clearance-budget',at:q},pose,[q]);
 assert(!snow.blocked(pose,dims,[q]));
 snow.remember({reason:'Snow candidate intersects protected or unreviewed terrain (district-feature) at 14179,3,-3510',at:q},pose,[q]);
 assert(snow.blocked(pose,dims,[q]));
 assert(!snow.blocked(pose,dims,[[14178,11,-3511]]));
});

test('turned threshold and exterior ray follow the approved road entrance, including setbacks',()=>{
 const origin=[-3513,10,-1914],world={seed:1417612859,get:()=>BLOCK.AIR},site={biome:settlementBiomeAt(origin[0],origin[2],world.seed)};
 for(const [turns,x,z,facing] of [[0,2,1,'north'],[1,7,2,'east'],[2,4,7,'south'],[3,1,4,'west']]){
   const [info]=inspectExactTradePlotApproaches(world,site,contract,{origin,turns},{isReserved:()=>true});
   assert.deepEqual(info.anchor,{at:[origin[0]+x,12,origin[2]+z],facing});
   assert.deepEqual(info.route,[]);
 }
 assert.equal(inspectExactTradePlotApproaches(world,site,{...contract,orientations:[0]},{origin,turns:1}),null);
});

test('Desert grade is defined but cannot cross water or replace a player block',()=>{
 const options={course:[[4,5,6],[4,4,5],[4,3,4]],facing:'north',current:()=>true,reservedAt:()=>false};
 for(const [id,reason] of [[76,'institution-road-water-halo'],[BLOCK.WOOD,'institution-road-would-overwrite']]){
   const world={get:(x,y,z)=>x===4&&y===3&&z===5?id:BLOCK.AIR};
   assert.equal(planInstitutionExteriorGrade(world,world,{biome:'desert'},options).reason,reason);
 }
});
