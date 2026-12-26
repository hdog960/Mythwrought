import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitizenWorkday} from '../src/civilization/workplace-citizen.mjs';
import {watchtowerLookoutIntents} from '../src/civilization/original-watchtower-lookout.mjs';
import {observeLookoutOwners,planLookoutRetreat} from '../tools/civilization/lookout-retreat.mjs';

test('control only: next owner, not current position, governs the boundary command',()=>{
  const base=[.5,21,.5],next=[.5,21,1.5],start=[.5,21,-.5];
  const day=createCitizenWorkday([[next,start],[next,base]],base,watchtowerLookoutIntents,
    {shift:1,waypoint:0,wait:0,position:start},null);
  const mob={position:start};
  const seen=[];
  assert.equal(day.command(mob,1/30,p=>{seen.push(p);return false;}),undefined);
  assert.deepEqual(seen,[next]);
  assert.equal(day.intent,'descend-to-entry-chamber');
  assert.deepEqual(day.command(mob,1/30,p=>p===next).direction,[0,1]);
  assert.deepEqual(mob.position,start);
  assert.throws(()=>planLookoutRetreat({},null,{},[start]),/Unverified/);
});

test('control only: a nearby mesh cannot substitute for an observed physical owner',()=>{
  const owners=[{key:'sky:0,-1,0',cell:[0,21,-1]},{key:'sky:0,0,0',cell:[0,21,0]}];
  const rows=owners.map((o,i)=>({...o,resident:!i,nearbyResident:true}));
  const read=observeLookoutOwners;
  const original=globalThis.window;
  try{
    globalThis.window={__mythwroughtTest:{frontierFormationResidency:()=>rows}};
    assert.deepEqual(read(owners).missing,[owners[1].key]);
    rows[1].resident=true;
    assert.deepEqual(read(owners).missing,[]);
    rows.reverse();
    assert.throws(()=>read(owners),/residency/);
    rows.pop();
    assert.throws(()=>read(owners),/residency/);
    assert.throws(()=>read([]),/owner list/);
  }finally{if(original===undefined)delete globalThis.window;else globalThis.window=original;}
});
