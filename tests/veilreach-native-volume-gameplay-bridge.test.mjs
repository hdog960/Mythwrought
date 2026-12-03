import test from 'node:test';
import assert from 'node:assert/strict';
import {createVeilreachGameplayBridge} from '../src/veilreach/native-volume-gameplay-bridge.mjs';
test('bridge forwards stable actual authority, exact masks, and revision without a second renderer',()=>{
 let rev=1,physical=new Map(),offers=[],instances=0,invalidations=0,disposals=0;
 const world={upperNaturalOccupied:key=>key==='near'},readRevision=()=>rev,readPhysical=()=>({world,chunks:physical});
 const bridge=createVeilreachGameplayBridge(null,{readRevision,readPhysical,makeHost:()=>{instances++;return {offer:r=>{offers.push(r);return {accepted:true}},stats:()=>({}),hasVisual:k=>k==='near',pendingVisuals:()=>true,invalidate:()=>invalidations++,dispose:()=>disposals++};}});
 const rows=[{key:'near',values:[[2,0,0],[2,0,4],[2,4,4],[2,0,0],[2,4,4],[2,4,0]].flatMap(p=>[...p,1,1,1,0,0,513])}];
 const request={sourceIdentity:{},terrain:{},rows,focus:{x:0,z:2,feet:2},revision:1,eye:[0,2,2],rays:[[1,0,0]]};
 assert.deepEqual(bridge.offer(request).priorityOwners,['near']);assert.equal(bridge.stats().viewBytes,48);
 assert.equal(offers[0].readRevision,readRevision);assert.equal(offers[0].readPhysical,readPhysical);
 physical.set('near',{section:1});assert.deepEqual(bridge.offer(request).priorityOwners,[]);
 assert.equal(offers[1].rows,rows);assert.equal(instances,1);assert.ok(bridge.hasVisual('near'));assert.ok(bridge.pendingVisuals());
 rev=2;assert.equal(bridge.offer(request).reason,'stale');assert.equal(offers.length,2);
 bridge.invalidate(true);assert.equal(bridge.stats().viewBytes,0);assert.equal(invalidations,1);
 bridge.dispose();bridge.dispose();assert.equal(disposals,1);assert.equal(bridge.offer(request).reason,'disposed');
});

test('exact camera cache is bounded and invalidates on ray, mask, source or revision change',()=>{
 let rev=1,physical=new Map(),offers=[];
 const world={upperNaturalOccupied:k=>k==='near'},readRevision=()=>rev,readPhysical=()=>({world,chunks:physical});
 const bridge=createVeilreachGameplayBridge(null,{readRevision,readPhysical,makeHost:()=>({offer:r=>{offers.push(r);return {accepted:true}},stats:()=>({}),invalidate(){},dispose(){}})});
 const rows=[{key:'near',values:[[2,0,0],[2,0,4],[2,4,4],[2,0,0],[2,4,4],[2,4,0]].flatMap(p=>[...p,1,1,1,0,0,513])}];
 const request={sourceIdentity:{},terrain:{},rows,focus:{x:0,z:2,feet:2},revision:1,eye:[0,2,2],rays:[[1,0,0]]};
 const first=bridge.offer(request);first.priorityOwners.length=0;
 assert.deepEqual(bridge.offer(request).priorityOwners,['near']);assert.equal(bridge.stats().viewHits,1);assert.equal(bridge.stats().viewMisses,1);assert.equal(bridge.stats().viewCacheBytes,48);
 request.rays[0][1]=10;assert.deepEqual(bridge.offer(request).priorityOwners,[]);assert.equal(bridge.stats().viewMisses,2);
 request.rays[0][1]=0;physical.set('near',{section:1});assert.deepEqual(bridge.offer(request).priorityOwners,[]);
 physical.clear();assert.deepEqual(bridge.offer(request).priorityOwners,['near']);assert.equal(bridge.stats().viewMisses,4);
 bridge.offer({...request,sourceIdentity:{}});assert.equal(bridge.stats().viewMisses,5);
 rev=2;bridge.offer({...request,revision:2});assert.equal(bridge.stats().viewMisses,6);
 assert.throws(()=>bridge.offer({...request,revision:2,rays:Array.from({length:193},()=>[1,0,0])}));
 bridge.invalidate();assert.equal(bridge.stats().viewCacheBytes,0);bridge.dispose();
});
