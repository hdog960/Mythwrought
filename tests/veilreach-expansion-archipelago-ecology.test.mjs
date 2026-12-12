import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,VoxelWorld,meshChunk,worldKey} from '../src/voxel.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {disconnectedTreeCells,frontierTrees} from '../src/veilreach-expansion/frontier-trees.mjs';
import {frontierEcosystems,readArchipelagoEcosystem} from '../src/veilreach-expansion/frontier-ecosystems.mjs';
import {archipelagoTrees,openArchipelagoForest,planArchipelagoTrees} from '../src/veilreach-expansion/frontier-archipelago-trees.mjs';

const soil={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;

test('every ecosystem maps to a geological habitat and supports its original tree species',()=>{
  assert.equal(frontierEcosystems.length,12);
  assert.equal(frontierTrees.length+archipelagoTrees.length,24);
  assert.equal(new Set(archipelagoTrees.map(spec=>JSON.stringify(spec.wood))).size,21);
  const placed=new Set(),habitats=new Set(),stars=new Set();
  for(const {id} of archipelagoLayouts){
    const terrain=openFrontierArchipelago(seed,soil,id);
    assert.ok(terrain.archipelago,id);
    const plans=planArchipelagoTrees(terrain);
    const occupied=new Set();
    for(const tree of plans){
      const indexed=new Set(tree.cells.map(cell=>worldKey(...cell)));
      placed.add(tree.id);
      const [x,y,z]=tree.root;
      const habitat=readArchipelagoEcosystem(terrain,x,y+1,z);
      assert.equal(habitat.id,tree.ecosystem);
      habitats.add(habitat.id);
      assert.notEqual(terrain.get(...tree.root),BLOCK.AIR);
      for(const [px,py,pz,block] of tree.cells){
        const key=worldKey(px,py,pz);
        assert.equal(terrain.get(px,py,pz),BLOCK.AIR);
        assert.ok(block===BLOCK.WOOD||block===BLOCK.LEAVES);
        assert.ok(!occupied.has(key),key);
        occupied.add(key);
      }
      const reachable=[[x,y+1,z]];
      indexed.delete(worldKey(x,y+1,z));
      for(const [px,py,pz] of reachable)
        for(const [dx,dy,dz] of [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]]){
          const next=[px+dx,py+dy,pz+dz];
          if(indexed.delete(worldKey(...next)))reachable.push(next);
        }
      assert.equal(reachable.length,tree.cells.length,tree.id);
      assert.equal(disconnectedTreeCells(tree,x,y+1,z).length,tree.cells.length-1,tree.id);
      const leaf=tree.cells.findLast(cell=>cell[3]===BLOCK.LEAVES);
      assert.ok(leaf);
      // A distant cut must leave the trunk attached to the original rooted cell.
      assert.ok(!disconnectedTreeCells(tree,...leaf).some(cell=>cell[0]===x&&cell[1]===y+1&&cell[2]===z));
      stars.add(JSON.stringify(tree.cells.map(([px,py,pz,block])=>[px-x,py-y,pz-z,block])));
    }
  }
  assert.equal(habitats.size,12);
  assert.deepEqual([...placed].sort(),archipelagoTrees.map(tree=>tree.id).sort());
  assert.equal(stars.size,21);
});

test('forest provider preserves earlier profiles, records actual crowns and validates section ownership',()=>{
  const id='cloudwell-ring';
  const original=openFrontierArchipelago(seed,soil,id);
  const forest=openArchipelagoForest(seed,soil,id);
  assert.notEqual(forest.profile.sourceVersion,original.profile.sourceVersion);
  assert.deepEqual(forest.archipelagoTrees,planArchipelagoTrees(original));
  const makeWorld=()=>new class extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){return forest.get(x,y,z);}
    naturalSupportedCells(x,y,z){return forest.supportedCells(x,y,z);}
  }(seed);
  const world=makeWorld();
  for(const tree of forest.archipelagoTrees){
    const [x,y,z,block]=tree.cells[0];
    assert.equal(forest.get(x,y,z),block);
    assert.equal(original.get(x,y,z),BLOCK.AIR);
    assert.ok(forest.occupied(runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y))));
    assert.equal(forest.supportedCells(x,y,z).length,tree.cells.length-1);
    validateUpperSectionGeometry(meshChunk(world,Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y)),new Float32Array());
  }
});
