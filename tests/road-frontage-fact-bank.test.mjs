import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoadFrontageFactBank} from '../tools/civilization/road-frontage-fact-bank.mjs';
const binding = {world:{}, key:'pinned-pair', current:()=>true, boxes:[[0,3,-2,2]]};
test('facts (including absent bearing) reused only in exact scope, stale never revives',()=>{
  let current=true, calls=0;
  const control={...binding,current:()=>current};
  const bank=createRoadFrontageFactBank({maxReads:2});
  const read=()=>{calls++;return null;};
  const a=bank.bind(control);
  assert.equal(a.read(1,2,read),null);
  assert.equal(bank.bind(control).read(1,2,read),null);
  assert.equal(calls,1);
  assert.equal(bank.bind({...control,key:'different'}),null);
  assert.equal(bank.bind({...control,world:{}}),null);
  assert.equal(bank.bind({...control,boxes:[[1,3,-2,2]]}),null);
  current=false;assert.throws(()=>a.read(1,2,read),/stale/);
  current=true;assert.equal(bank.bind(control),null);
});
test('batch archive API fails closed without independently pinned pair and enforces six requests', async()=>{
  const {createArchivedRoadScreen}=await import('../tools/civilization/prestige-archived-road-screen.mjs');
  const screen=createArchivedRoadScreen({root:'.'});
  assert.throws(()=>screen.preflightBatch(Array(7).fill({}),{}),/1 to 6/);
  assert.deepEqual(await screen.preflightBatch([{},{}],{}),[
    {verdict:'refused',reason:'missing-exact-archive-scope-or-pins'},
    {verdict:'refused',reason:'missing-exact-archive-scope-or-pins'},
  ]);
});
test('storage bound keeps old facts and reads uncached without promoting them to a fit',()=>{
  const bank=createRoadFrontageFactBank({maxReads:1}).bind(binding);
  const observation={topY:4,water:false};
  const fact=bank.read(9,1,()=>observation);
  observation.topY=18;
  assert.deepEqual(bank.read(9,1,()=>assert.fail()),{topY:4,water:false});
  assert.ok(Object.isFrozen(fact));
  assert.deepEqual(bank.read(10,1,()=>({topY:5})),{topY:5});
  assert.deepEqual(bank.counts,{reads:1,hits:1,uncached:1});
});
test('quality-preserving reading continues after cache saturation',()=>{
  const bank=createRoadFrontageFactBank({maxReads:1}).bind(binding);
  let physicalReads=0;
  const actual=()=>({topY:++physicalReads});
  assert.deepEqual(bank.read(9,1,actual),{topY:1});
  assert.deepEqual(bank.read(10,1,actual),{topY:2});
  assert.deepEqual(bank.read(9,1,actual),{topY:1});
  assert.deepEqual(bank.read(11,1,actual),{topY:3});
  assert.deepEqual(bank.counts,{reads:1,hits:1,uncached:2});
});
