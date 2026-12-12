import assert from 'node:assert/strict';
import test from 'node:test';
import {applyBlockAction} from '../src/blocks.mjs';
import {BLOCK,VoxelWorld,meshChunk,worldKey} from '../src/voxel.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {runtimeMeshKey,runtimeSectionForY} from '../src/world-height.mjs';
import {openNeedlewatchForestSource,openNeedlewatchSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {frontierTrees,planFrontierTrees,planFrontierTreeRenewal} from '../src/veilreach-expansion/frontier-trees.mjs';

test('three Frontier trees use connected, supported volumes on different native terrain',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const source=openNeedlewatchSource(27206,ground);
  const plans=planFrontierTrees(source);
  assert.deepEqual(plans,planFrontierTrees(source));
  assert.deepEqual(plans.map(plan=>plan.id),frontierTrees.map(plan=>plan.id));
  const silhouettes=new Set(),allCells=new Set();
  for(const {root,id,cells} of plans){
    assert.notEqual(source.get(...root),BLOCK.AIR,id);
    const cellMap=new Map(cells.map(cell=>[worldKey(...cell.slice(0,3)),cell]));
    assert.equal(cellMap.size,cells.length,id);
    assert.ok(cells.some(cell=>cell[3]===BLOCK.WOOD)&&cells.some(cell=>cell[3]===BLOCK.LEAVES),id);
    const rooted=worldKey(root[0],root[1]+1,root[2]);
    assert.equal(cellMap.get(rooted)?.[3],BLOCK.WOOD,id);
    const connected=new Set([rooted]);
    const offsets=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for(const key of connected){
      const [x,y,z]=cellMap.get(key);
      for(const [dx,dy,dz] of offsets){
        const next=worldKey(x+dx,y+dy,z+dz);
        if(cellMap.has(next))connected.add(next);
      }
    }
    assert.equal(connected.size,cells.length,id);
    for(const [x,y,z] of cells){
      const key=worldKey(x,y,z);
      assert.ok(!allCells.has(key));
      allCells.add(key);
      assert.equal(source.get(x,y,z),BLOCK.AIR,id);
    }
    silhouettes.add(JSON.stringify(cells.map(([x,y,z,id])=>[x-root[0],y-root[1],z-root[2],id])));
  }
  assert.equal(silhouettes.size,3);
});

test('the separate forest source mounts trees under the native section and support contracts',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const previous=openNeedlewatchSource(27206,ground);
  const forest=openNeedlewatchForestSource(27206,ground);
  assert.equal(forest.profile.sourceVersion,'celestial-frontier-needlewatch-forest-v1');
  assert.deepEqual(forest.trees,planFrontierTrees(previous));
  for(const {root,cells} of forest.trees){
    const positions=cells.map(row=>row.slice(0,3));
    assert.deepEqual(forest.supportedCells(...root),positions);
    const basal=[root[0],root[1]+1,root[2]];
    assert.deepEqual(forest.supportedCells(...basal),positions.filter(cell=>cell.join(',')!==basal.join(',')));
    for(const [x,y,z,id] of cells){
      assert.equal(previous.get(x,y,z),BLOCK.AIR);
      assert.equal(forest.get(x,y,z),id);
      assert.ok(forest.occupied(runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y))));
    }
  }
});

test('mining a mounted basal trunk removes native dependents and keeps player-authored replacements',()=>{
  const seed=27206,ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const source=openNeedlewatchForestSource(seed,ground);
  class TreeWorld extends VoxelWorld{
    constructor(){super(seed);}
    naturalAndLandmarkBlock(x,y,z){return source.get(x,y,z);}
    upperSupportedCells(x,y,z){
      return source.supportedCells(x,y,z).filter(cell=>!this.edits.has(worldKey(...cell)));
    }
  }
  const world=new TreeWorld();
  const {root,cells}=source.trees[0];
  const trunk=[root[0],root[1]+1,root[2]];
  const custom=cells.find(row=>row[3]===BLOCK.LEAVES).slice(0,3);
  assert.ok(world.set(...custom,BLOCK.STONE));
  const keys=new Set(cells.map(([x,y,z])=>[Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y)].join(',')));
  for(const key of keys)
    validateUpperSectionGeometry(meshChunk(world,...key.split(',').map(Number)),new Float32Array());
  const eye=[trunk[0]+.5,trunk[1]+.5,trunk[2]-1.5];
  const result=applyBlockAction(world,eye,[0,0,1],'mine',BLOCK.STONE,
    {x:eye[0],feet:eye[1]-1.55,z:eye[2]});
  assert.ok(result.ok,result.reason);
  assert.deepEqual(result.cell,trunk);
  for(const [x,y,z] of cells)
    assert.equal(world.get(x,y,z),[x,y,z].join(',')===custom.join(',')?BLOCK.STONE:BLOCK.AIR);
  const restored=new TreeWorld();
  for(const row of world.save().edits)assert.ok(restored.set(...row));
  assert.deepEqual(restored.save(),world.save());
});

test('tree renewal needs the original supported, clear footprint and an owner-verified harvest',()=>{
  const seed=27206,ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const source=openNeedlewatchForestSource(seed,ground);
  const tree=source.trees[0];
  const edits=new Map(tree.cells.map(([x,y,z])=>[worldKey(x,y,z),BLOCK.AIR]));
  const world={edits,get:(x,y,z)=>edits.get(worldKey(x,y,z))??source.get(x,y,z)};
  const receipt={id:tree.id,root:tree.root,profile:source.profile,harvestedAt:1200};
  const due=receipt.harvestedAt+tree.renewDays*SKY_DAY_MS;
  const request={source,world,now:due,receipt,verifyHarvest:record=>record===receipt,canPlace:()=>true};
  assert.equal(planFrontierTreeRenewal({...request,now:due-1}),null);
  assert.equal(planFrontierTreeRenewal({...request,verifyHarvest:()=>false}),null);
  assert.equal(planFrontierTreeRenewal({...request,canPlace:()=>false}),null);
  assert.deepEqual(planFrontierTreeRenewal(request),{id:tree.id,root:tree.root,cells:tree.cells,due});
  const blocked=worldKey(...tree.cells[0].slice(0,3));
  edits.set(blocked,BLOCK.STONE);
  assert.equal(planFrontierTreeRenewal(request),null);
  edits.set(blocked,BLOCK.AIR);
  edits.set(worldKey(...tree.root),BLOCK.AIR);
  assert.equal(planFrontierTreeRenewal(request),null);
});
