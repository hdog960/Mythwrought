import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,collides,worldKey} from '../src/voxel.mjs';
import {openGleamstepLensSource,openNeedlewatchForestSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {observeGleamstepLens,planGleamstepLens} from '../src/veilreach-expansion/gleamstep-lens.mjs';

test('Gleamstep Lens forms a supported east-terrace cave with two reachable mouths',()=>{
  const source=openNeedlewatchForestSource(27206,{get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null});
  const {x,z,floor}=source.ravine;
  const cave=planGleamstepLens(source);
  assert.ok(cave);
  assert.deepEqual(cave,planGleamstepLens(source));
  assert.ok(cave.cells.length>=100);
  const carved=new Set(cave.cells.map(cell=>worldKey(...cell)));
  assert.equal(carved.size,cave.cells.length);
  const terrain={get:(px,py,pz)=>carved.has(worldKey(px,py,pz))?BLOCK.AIR:source.get(px,py,pz)};
  assert.notEqual(source.get(x+12,floor+1,z),BLOCK.AIR);
  assert.equal(terrain.get(x+12,floor+1,z),BLOCK.AIR);
  assert.notEqual(terrain.get(x+15,floor+1,z-2),BLOCK.AIR);
  assert.notEqual(terrain.get(x+12,floor+5,z),BLOCK.AIR);
  assert.notEqual(terrain.get(x+12,floor,z),BLOCK.AIR);
  assert.equal(planGleamstepLens({...source,get:(px,py,pz)=>
    px===x+12&&py===floor&&pz===z?BLOCK.AIR:source.get(px,py,pz)}),null);

  const feet=floor+1,player={x:x+.5,z:z-6.5,feet,yaw:0,onGround:true,vX:0,vY:0,vZ:0};
  function walk(axis,target){
    const direction=Math.sign(target-player[axis]);
    player.yaw=axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI;
    for(let frame=0;frame<650&&direction*(player[axis]-target)<-.02;frame++){
      const result=stepPlayer(terrain,player,{forward:1},1/60);
      assert.equal(result.hitWall,false);
      assert.equal(collides(terrain,player.x,player.feet,player.z),false);
      assert.ok(player.onGround&&Math.abs(player.feet-feet)<.03);
    }
    assert.ok(Math.abs(player[axis]-target)<.1);
  }
  walk('x',x+12.5);
  walk('z',z+6.5);
  walk('x',x+.5);
  assert.ok(player.onGround);
});

test('the separate Lens source supplies the first grounded chamber observation',()=>{
  const ground={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const lens=openGleamstepLensSource(27206,ground);
  const previous=openNeedlewatchForestSource(27206,ground);
  assert.equal(lens.profile.sourceVersion,'celestial-frontier-gleamstep-lens-v1');
  assert.deepEqual(lens.lens,planGleamstepLens(previous));
  const [x,feet,z]=lens.lens.chamber;
  const player={x:x+.5,feet,z:z+.5,onGround:true};
  assert.notEqual(previous.get(x,feet,z),BLOCK.AIR);
  assert.equal(lens.get(x,feet,z),BLOCK.AIR);
  assert.deepEqual(observeGleamstepLens(lens,lens,player,()=>true),{
    id:'gleamstep-lens',point:[x,feet,z]
  });
  assert.equal(observeGleamstepLens(lens,lens,player,(_x,y)=>y===feet),null);
  const edited={...lens,edits:new Map([[worldKey(x,feet-1,z),lens.get(x,feet-1,z)]])};
  assert.equal(observeGleamstepLens(lens,edited,player,()=>true),null);
});
