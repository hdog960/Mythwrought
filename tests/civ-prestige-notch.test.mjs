import { test } from 'node:test';
import { screenRoadFooting } from '../tools/civilization/rank-road-ready-parcels.mjs';
import assert from 'node:assert/strict';
import { baseBlock, BLOCK, collides, worldKey } from '../src/voxel.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { createColumnBearingMemo, screenPrestigeFooting } from '../src/civilization/prestige-footing-scout.mjs';
import { createPlotClearanceCache } from '../src/civilization/village-plot.mjs';
import { readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../src/civilization/terrain-preparation-protection.mjs';

// Synthetic control with the regular temperate baseBlock, no site or authority.
const x=-1600, z=-1600, seed=180, site={biome:'temperate',center:[x,7,z]};
const origin=[x,8,z], reserve=()=>false;
function fixture() {
  const leaf=[x,12,z,BLOCK.LEAVES];
  const tree={origin:[x-1,8,z],cells:[leaf]};
  const district={seed,trees:[tree],get:(a,y,b,raw)=>a===x && b===z && y===12?BLOCK.LEAVES:raw};
  const edits=new Map(), legacyBlockAt=(a,y,b)=>baseBlock(a,y,b,seed);
  const base={seed,edits,generationProfile:{generator},legacyBlockAt,liveDistrictAt:()=>district,
    naturalAndLandmarkBlock:(a,y,b)=>district.get(a,y,b,legacyBlockAt(a,y,b)),
    naturalUnderworldCutAt:reserve,environmentCaves:new Map(),surfaceLandmarkReserved:reserve,
    shatteredPeaksDiscoveryReserves:reserve,shatteredPeaksTerraceTopY:()=>undefined};
  const world={seed,base,edits,pack2Cells:new Map(),getPack2State:()=>null,get:(...at)=>base.naturalAndLandmarkBlock(...at)};
  const contract={canonicalId:'control',dimensions:[3,8,2],foundations:[[1,1]],orientations:[0,1],
    setbacks:0,surfaceKinds:['temperate'],maxFoundationDepth:4,maxFoundationCells:4,maxSurfaceRise:4,
    entrances:[{at:[1,1,1],facing:'north',road:true}]};
  const blueprint={schema:'mythwrought.building-pool.roadmap-1.v1',id:'control',biome:'temperate',
    footprint:{width:3,height:8,depth:2},placements:[{at:[1,0,1]}],walkable:[[1,1,1]],
    rooms:[],portals:[{at:[1,1,1]}],footprintReservations:[],architecturalIdentity:{exteriorNotches:[[0,0,0,0]]}};
  const options={blueprint,reservedAt:reserve,knownEmptyOwners:['manual14','pack3','pack5']};
  const memo=()=>createColumnBearingMemo(world, site, contract,undefined,options);
  const screen=()=>screenPrestigeFooting(site,contract,origin,0,memo(),reserve);
  return {world,base,contract,blueprint,options,district,tree,memo,screen};
}

test('unused exterior leaf changes only the pose-specific height observation',()=>{
  const {world,contract,screen,memo,options}=fixture(), strict=memo(), view=strict.forPose(origin,0);
  assert.equal(strict.read(x,z),null);
  assert.equal(view.read(x,z).topY,7);
  assert.equal(view.read(x,z).id,BLOCK.GRASS);
  assert.equal(screen().ok,true);
  const clearance=createPlotClearanceCache(world);
  assert.equal(clearance.isColumnClear(x,z,8,16),false);
  assert.equal(view.clearance(clearance).isColumnClear(x,z,8,16),true);
  assert.equal(strict.forPose(origin,1).read(x,z),null);
  assert.equal(strict.forPose([x-1,8,z-1],0).read(x,z),null);
  assert.equal(screenPrestigeFooting(site,contract,origin,0,createColumnBearingMemo(world,site,contract),reserve).reason,'no-bearing');
  assert.equal(readSettlementPlotBearing(world,x,z,'temperate'),null);
  assert(collides(world,x+.5,12,z+.5));
  assert.equal(inspectTerrainPreparationCell(world,[x,12,z],'cut',options).reason,'district-feature');
  assert.equal(world.edits.size,0);
});

test('real contacts, clearance, protected canopy, edits, water halo and unknowns still stop the pose',()=>{
  const controls={
    contact:({contract})=>contract.foundations.push([0,0]),
    roof:({blueprint:b})=>b.placements.push({at:[0,5,0]}),
    reservedWing:({blueprint:b})=>{b.architecturalIdentity.roofWings=[{rect:[0,0,0,0]}];},
    walk:({blueprint:b})=>b.walkable.push([0,1,0]),
    fixture:({blueprint:b})=>b.footprintReservations.push({anchor:[1,1,0],extraCells:[[0,1,0]]}),
    room:({blueprint:b})=>b.rooms.push({min:[0,1,0],max:[1,3,1]}),
    door:({contract:c})=>c.entrances[0].at=[0,1,1],
    landmark:({district:d,tree})=>{d.twinwood=tree;},
    ambiguous:({district:d,tree})=>d.trees.push(tree),
    unowned:({district:d})=>{d.trees=[];},
    noFloor:({world:w})=>{const get=w.get;w.get=(a,y,b)=>y===6?0:get(a,y,b);},
    saved:({world:w})=>w.edits.set(worldKey(x,12,z),7),
    pack2:({world:w})=>w.pack2Cells.set(worldKey(x,11,z),{id:70}),
    pack5:({world:w})=>{w.pack5Layer={cell:([,y])=>y===12?{}:null,supportsLegacyCell:reserve};},
    diagonalWater:({world:w})=>{w.getPack2State=(a,y,b)=>a===x-1&&b===z-1&&y===6?{id:76}:null;},
    solid:({world:w})=>{const get=w.get;w.get=(a,y,b)=>y===10?BLOCK.STONE:get(a,y,b);},
    unknown:({options:o})=>{o.knownEmptyOwners=[];},
    foreign:({district:d})=>{d.seed++;},
    reserved:({options:o})=>{o.reservedAt=()=>true;}
  };
  for(const [name,change] of Object.entries(controls)){
    const control=fixture();change(control);
    assert.equal(control.screen().reason,'no-bearing',name);
  }
});

test('the normal road screen keeps the same pose mask with diagnostics on and off and rejects a real footing gap',()=>{
  const {world,contract,memo}=fixture();
  const request={site,contract,projection:{x,z,box:[x,x+3,z,z+2]},turns:0,memo:memo(),pavers:new Set()};
  const result=screenRoadFooting(request);
  assert.equal(result.ok,true);
  assert.deepEqual(screenRoadFooting(request,{foundation:[],setback:[]}),result);
  const get=world.get;
  world.get=(a,y,b)=>a===x+1&&b===z+1?BLOCK.AIR:get(a,y,b);
  assert.deepEqual(screenRoadFooting({...request,memo:memo()}),{reason:'no-bearing',at:[x+1,z+1]});
  assert.deepEqual(screenRoadFooting({...request,memo:memo(),pavers:new Set([x+','+z])}),
    {reason:'plot-reserved',at:[x,z]});
});

test('only untouched setback leaves beyond every legal connector can be observed',()=>{
  function control(distance,change=()=>{}) {
    const f=fixture(),{contract:c,blueprint:b}=f;
    c.dimensions[0]=52; c.setbacks=1;
    c.entrances[0].at=[distance-1,1,0];
    b.footprint.width=52;
    b.portals=[{at:[...c.entrances[0].at],from:'outside',passable:true}];
    b.architecturalIdentity={};
    change(f);
    return f.memo().forPose?.([x+1,8,z],0)?.preservedSetback(x,z)??false;
  }
  assert.ok(control(51));
  assert.equal(control(50),false);
  for(const change of [
    ({options:o})=>o.reservedAt=()=>true,
    ({district:d,tree})=>d.archwood=tree,
    ({district:d,tree})=>d.trees.push(tree),
    ({world:w})=>w.edits.set(worldKey(x,12,z),7),
    ({world:w})=>w.getPack2State=(a,y,b)=>a===x-1&&b===z-1&&y===6?{id:76}:null,
    ({blueprint:b})=>b.placements.push({at:[-1,4,0]}),
    ({blueprint:b})=>b.walkable.push([-1,1,0]),
    ({blueprint:b})=>b.portals.push({...b.portals[0]}),
    ({contract:c})=>c.foundations.push([-1,0]),
  ]) assert.equal(control(51,change),false);
});
