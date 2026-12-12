import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {openNeedlewatchForestSource} from '../src/veilreach-expansion/needlewatch-source.mjs';
import {buildNeedlewatchWardenModel,planNeedlewatchWarden,readWardenHazard} from '../src/veilreach-expansion/needlewatch-warden.mjs';

test('the Needlewatch Warden has a supported arena, distinct stock attack lanes and a clear retreat',()=>{
  const source=openNeedlewatchForestSource(27206,{get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null});
  const plan=planNeedlewatchWarden(source);
  assert.ok(plan);
  assert.equal(plan.proposal.archetype,'miniboss');
  assert.ok(plan.retreat.every(point=>source.get(point[0],point[1]-1,point[2])!==BLOCK.AIR));
  assert.equal(planNeedlewatchWarden({...source,get:(x,y,z)=>
    x===plan.anchor[0]&&y===plan.anchor[1]-1&&z===plan.anchor[2]?BLOCK.AIR:source.get(x,y,z)}),null);
  const model=buildNeedlewatchWardenModel();
  assert.ok(model instanceof Float32Array&&model.length%7===0&&model.length<7*4096&&model.every(Number.isFinite));
  const areas=[];
  const observed={actorId:'warden-local',speciesId:plan.proposal.id,actionId:'first',revision:'frontier:1',
    origin:plan.anchor,facing:[1,0],phase:'strike',tick:75};
  for(const move of plan.proposal.moves){
    const event={...observed,ability:move.ability};
    const hit=readWardenHazard(plan,event,source.get,()=>event.revision);
    assert.ok(hit?.cells.length>=2);
    assert.equal(readWardenHazard(plan,event,source.get,()=>event.revision+'-stale'),null);
    assert.equal(readWardenHazard(plan,{...event,origin:[event.origin[0]+70,...event.origin.slice(1)]},
      source.get,()=>event.revision),null);
    areas.push(JSON.stringify(hit.cells));
  }
  assert.equal(new Set(areas).size,2);
});
