import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorSpatialIndex} from '../src/duplicative-rpg/replay.mjs';
test('sparse large viewport reads only nearby actor poses without changing exact clipping or traversal order',()=>{
 const ix=new ActorSpatialIndex(), reads=new Map();
 const add=(id,x,z,dimension='world')=>{
  const state={x,y:0,z};const a={id,dimension,get pose(){reads.set(id,(reads.get(id)??0)+1);return state;}};
  ix.insert(a);return a;
 };
 const remote=add(8,-300,0);add(7,-1,0);add(6,1,1);add(5,-.25,1);add(4,0,0,'other');add(3,80,0);
 reads.clear();
 assert.deepEqual([...ix.within('world',-.5,-2,64,64)].map(a=>a.id),[5,6]);
 const seen=[];ix.visit('world',-.5,-2,64,64,(_,id)=>seen.push(id));
 assert.deepEqual(seen,[5,6]);assert.equal(reads.has(remote.id),false);assert.equal(reads.has(3),false);
 ix.remove(remote);assert.equal(ix.size,5);
});
test('dense small viewport retains current x/z bucket and actor insertion order',()=>{
 const ix=new ActorSpatialIndex();
 const add=(id,x,z)=>{const a={id,dimension:'world',pose:{x,y:0,z}};ix.insert(a);return a;};
 add(8,16,0);add(5,0,0);const mover=add(2,17,0);add(7,80,80);add(6,96,80);add(4,112,80);add(3,128,80);
 const ids=()=>[...ix.within('world',0,0,32,16)].map(a=>a.id);
 assert.deepEqual(ids(),[5,8,2]);
 ix.move(mover,'world',{x:12,y:0,z:0});assert.deepEqual(ids(),[5,2,8]);
 ix.move(mover,'other',{x:12,y:0,z:0});assert.deepEqual(ids(),[5,8]);
});
