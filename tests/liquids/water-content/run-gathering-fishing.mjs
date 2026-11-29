// Explicit external owner input, never a copied production activity or live host.
// HARVEST_ACTIVITY=/path/to/pinned/src/age-of-harvest/activity.mjs node --test this-file
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createFishingWaterObservation} from '../../../src/liquids/water/content/fishing-observation.mjs';
const path=process.env.HARVEST_ACTIVITY;
assert.ok(path,'Supply the exact Gathering owner source using HARVEST_ACTIVITY');
const bytes=readFileSync(resolve(path));
const sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
assert.equal(sha,'34a2e0bb7cb27d2fc09b2ea629d07f39b6e6a9d4','Gathering source identity');
const {createHarvestActivity,HARVEST_VERSION}=await import(pathToFileURL(resolve(path)).href);
const cell=Object.freeze([-10,6,22]);
const query=Object.freeze({world:'world-179',profile:'profile-179',cell});
function fixture(){
  const authority={...query,generation:'gen-179',revision:7,resident:true,allowed:true,protected:false};
  let natural={natural:true,placed:false,liquid:'water',generator:'environment',seed:179,units:8};
  const actor={actor:'player',attempt:'attempt-1',kind:'fishing',creative:false,toolEligible:true,baitEligible:true,obstructed:false,distance:4,biteDelayMs:500};
  const pending=[];
  const observeWater=createFishingWaterObservation({readAuthority:()=>authority,readNatural:()=>natural});
  const initial=observeWater(query);
  const request=Object.freeze({...query,source:initial.source,actor:actor.actor,attempt:actor.attempt,kind:actor.kind});
  const activity=createHarvestActivity({observe:a=>{
    const water=observeWater(a);
    // Only liquid-owned fields come from the water port. These explicit actor
    // fields are controlled fixture authority, NOT an implementation of GH/host.
    if(!water.eligible)return null;
    return {...water,...actor};
  },submit:r=>{pending.push(r);}});
  const changeNatural=p=>{natural=p===null?null:{...natural,...p};};
  return {activity,authority,actor,pending,request,observeWater,changeNatural,initial};
}
const start=f=>assert.deepEqual(f.activity.start(f.request,0),{ok:true,stage:'cast'});
const bite=f=>assert.deepEqual(f.activity.advance(500),{ok:true,stage:'bite'});
const stopped=(f,result)=>{assert.equal(result.ok,false);assert.equal(f.activity.snapshot(),null);assert.equal(f.pending.length,0);};

test('actual GH cast, wait, bite and reel preserve exact liquid source binding',()=>{
  const f=fixture();start(f);
  assert.deepEqual(f.activity.advance(499),{ok:true,stage:'cast'});bite(f);
  const r=f.activity.reel(501);assert.equal(r.ok,true);assert.equal(r.stage,'submitted');
  assert.equal(f.pending.length,1);
  assert.deepEqual(r.request,{...f.request,version:HARVEST_VERSION,expectedRevision:7,outcome:'catch-request'});
  assert.deepEqual(f.pending[0],r.request);assert.deepEqual(f.observeWater(query),f.initial);
  assert.equal(f.activity.reel(502).reason,'await-owner-recovery');assert.equal(f.pending.length,1);
});
test('liquid-side invalidation between cast and bite cancels without submit',()=>{
  for(const patch of [{resident:false},{resident:undefined},{allowed:false},{protected:true},{generation:'gen-180'},{world:'other'},{profile:'other'}]){
    const f=fixture();start(f);Object.assign(f.authority,patch);stopped(f,f.activity.advance(500));
  }
});
test('liquid-side invalidation between bite and reel cancels without submit',()=>{
  for(const patch of [null,{placed:true},{natural:false},{units:0},{liquid:'lava'},{liquid:'acid'},{liquid:'amber-sap'},{liquid:'liquid-resonance'}]){
    const f=fixture();start(f);bite(f);f.changeNatural(patch);stopped(f,f.activity.reel(501));
  }
});
test('unchanged source identity cannot hide a changed host revision',()=>{
  for(const afterBite of [false,true]){
    const f=fixture();start(f);if(afterBite)bite(f);f.authority.revision++;
    const r=afterBite?f.activity.reel(501):f.activity.advance(500);
    assert.equal(r.reason,'stale-source');stopped(f,r);
  }
});
test('restoration or unload/reload cannot resume a stale attempt when host reports new revision',()=>{
  const f=fixture();start(f);f.authority.resident=false;f.authority.revision++;f.authority.resident=true;f.authority.revision++;
  assert.equal(f.activity.advance(500).reason,'stale-source');assert.equal(f.activity.snapshot(),null);assert.equal(f.pending.length,0);
  f.actor.attempt='attempt-2';
  assert.deepEqual(f.activity.start({...f.request,attempt:'attempt-2'},600),{ok:true,stage:'cast'});
  assert.equal(f.activity.snapshot().revision,9);
  assert.deepEqual(f.activity.advance(1100),{ok:true,stage:'bite'});
  assert.equal(f.activity.reel(1101).request.expectedRevision,9);assert.equal(f.pending.length,1);
});
test('actual GH retains independent actor, equipment, bait and reach authority',()=>{
  for(const patch of [{creative:true},{toolEligible:false},{baitEligible:false},{obstructed:true},{distance:7},{distance:NaN},{actor:'other'},{attempt:'other'},{kind:'mining'}]){
    const f=fixture();Object.assign(f.actor,patch);stopped(f,f.activity.start(f.request,0));
  }
});
test('early reel and missed bite cannot submit even for valid water',()=>{
  const a=fixture();start(a);const e=a.activity.reel(499);assert.equal(e.reason,'early-reel');stopped(a,e);
  const b=fixture();start(b);const m=b.activity.advance(2501);assert.equal(m.reason,'missed-bite');stopped(b,m);
  const c=fixture();start(c);const n=c.activity.reel(500);assert.equal(n.reason,'bite-not-observed');stopped(c,n);
});
test('forged source or caller revision cannot authorize a catch',()=>{
  const f=fixture();stopped(f,f.activity.start({...f.request,source:'oasis:forged:179:-10:6:22'},0));
  const g=fixture();assert.equal(g.activity.start({...g.request,revision:999},0).ok,true);assert.equal(g.activity.snapshot().revision,7);bite(g);
  assert.equal(g.activity.reel(501).request.expectedRevision,7);
});
