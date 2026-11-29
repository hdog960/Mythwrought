import test from 'node:test';
import assert from 'node:assert/strict';
import {projectResourceRenewal as p} from '../src/age-of-harvest/renewal.mjs';
const s={world:'w',profile:'p',source:'s',revision:4,sequence:0,lastTick:0,stage:'depleted',elapsedMs:0,requiredMs:2000};
const o={world:'w',profile:'p',source:'s',revision:4,sequence:1,start:0,end:1000,authorized:true,descriptorApproved:true,renewable:true,natural:true,placed:false,protected:false,resident:true,active:true,environmentKnown:true,stage:'depleted',environmentEligible:true};
test('renewal advances bounded eligible time without restoring source',()=>{
 const a=p(s,o);assert.equal(a.elapsedMs,1000);assert.equal(a.ready,false);assert.equal(a.durable,false);assert.equal(s.elapsedMs,0);
 const b=p({...s,sequence:1,lastTick:1000,elapsedMs:1000},{...o,sequence:2,start:1000,end:2000});assert.equal(b.elapsedMs,2000);assert.equal(b.ready,true);assert.equal(b.reviewOnly,true);
 assert.equal(p(s,{...o,environmentEligible:false}).elapsedMs,0);
 assert.equal(p({...s,elapsedMs:2000},{...o,environmentEligible:false}).ready,false);
});
test('renewal denies stale scope, replay, gap, unknown and forbidden source',()=>{
 for(const patch of [{world:'x'},{profile:'x'},{source:'x'},{revision:5},{sequence:0},{start:1},{end:1001},{end:0},{authorized:false},{descriptorApproved:false},{renewable:false},{natural:false},{placed:true},{protected:true},{resident:false},{active:false},{environmentKnown:false},{stage:'available'},{environmentEligible:undefined}])assert.equal(p(s,{...o,...patch}).ok,false);
 for(const patch of [{stage:'available'},{elapsedMs:2001},{requiredMs:0}])assert.equal(p({...s,...patch},o).ok,false);
});
