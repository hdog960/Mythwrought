import assert from 'node:assert/strict';
import test from 'node:test';
import {stepPlayer} from '../src/physics.mjs';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {qualifyArchipelagoSegment} from '../src/veilreach-expansion/frontier-archipelago-receipts.mjs';

test('a native steep span needs continuous verified Survival movement and original resident support',()=>{
  const terrain={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
  const source=openFrontierArchipelago(27206,terrain,'terrace-pilgrimage');
  const [a,b]=source.archipelago.islands.slice(1,3);
  for(const [from,to] of [[a,b],[b,a]]){
    const player={x:from.x+.5,z:from.z+.5,feet:from.floor+1,yaw:to.z>from.z?0:Math.PI,
      onGround:true,vX:0,vY:0,vZ:0};
    const trace=[],committed=new Set();
    const push=()=>{
      const pose={x:player.x,z:player.z,feet:player.feet,onGround:player.onGround,mode:'survival',tick:trace.length+7};
      trace.push(pose);committed.add(pose);
    };
    push();
    for(let i=0;i<1500&&Math.abs(player.z-to.z-.5)>.065;i++){
      stepPlayer(source,player,{forward:1},1/60);
      push();
    }
    assert.ok(Math.abs(player.z-to.z-.5)<.10);
    const verifyPose=pose=>committed.has(pose);
    const request={source,world:source,trace,isResident:()=>true,verifyPose};
    assert.deepEqual(qualifyArchipelagoSegment(request),{
      kind:'frontier-route-segment-completed',sourceRef:from.id+':'+to.id,quantity:1,
      beginTick:trace[0].tick,endTick:trace.at(-1).tick
    });
    assert.equal(qualifyArchipelagoSegment({...request,verifyPose:()=>false}),null);
    assert.equal(qualifyArchipelagoSegment({...request,trace:trace.filter((_,index)=>index!==8)}),null);
    assert.equal(qualifyArchipelagoSegment({...request,isResident:()=>false}),null);
    const changed={...source,edits:new Map([[worldKey(to.x,to.floor,to.z),source.get(to.x,to.floor,to.z)]])};
    assert.equal(qualifyArchipelagoSegment({...request,world:changed}),null);
  }
});
