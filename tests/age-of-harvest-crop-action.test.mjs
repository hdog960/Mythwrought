import test from 'node:test';
import assert from 'node:assert/strict';
import {requestCropAction} from '../src/age-of-harvest/crop-action.mjs';
const base={world:'w',profile:'p',plot:'plot-fixture',actor:'a',crop:'crop-fixture',revision:5,authorized:true,resident:true,reachable:true,protected:false,creative:false,descriptorApproved:true,soilEligible:true,seedEligible:true,seedItem:'seed-fixture',outputItem:'output-fixture',outputEligible:true,renewable:true,renewalReady:true,environmentKnown:true,moistureEligible:true,lightEligible:true};
const run=(kind,stage,patch={},actionPatch={})=>requestCropAction({...base,stage,...patch},{world:'w',profile:'p',plot:'plot-fixture',actor:'a',attempt:'t',expectedRevision:5,kind,...actionPatch});
test('plant requires approved seed and empty eligible soil; emits no award',()=>{
 const p=run('plant','empty');assert.equal(p.ok,true);assert.equal(p.reviewOnly,true);assert.equal(p.durable,false);assert.equal(p.request.seedItem,'seed-fixture');assert.equal(p.request.expectedStage,'empty');assert.equal(p.request.outputItem,undefined);
 for(const patch of [{seedEligible:false},{soilEligible:false},{seedItem:undefined},{descriptorApproved:false}])assert.equal(run('plant','empty',patch).ok,false);
 for(const stage of ['growing','mature','depleted'])assert.equal(run('plant',stage).ok,false);
});
test('harvest only mature approved output and no implicit seed or quantity',()=>{
 const p=run('harvest','mature');assert.equal(p.ok,true);assert.equal(p.request.outputItem,'output-fixture');assert.equal(p.request.seedItem,undefined);assert.equal(p.request.quantity,undefined);assert.equal(p.durable,false);
 for(const stage of ['empty','growing','depleted'])assert.equal(run('harvest',stage).ok,false);
 for(const patch of [{outputEligible:false},{outputItem:undefined},{descriptorApproved:false}])assert.equal(run('harvest','mature',patch).ok,false);
});
test('renew only depleted and owner-ready renewable crop in eligible environment',()=>{
 const p=run('renew','depleted');assert.equal(p.ok,true);assert.equal(p.request.expectedStage,'depleted');assert.equal(p.request.outputItem,undefined);
 for(const stage of ['empty','growing','mature'])assert.equal(run('renew',stage).ok,false);
 for(const k of ['renewable','renewalReady','soilEligible','environmentKnown','moistureEligible','lightEligible'])assert.equal(run('renew','depleted',{[k]:false}).ok,false);
});
test('all crop actions reject unauthorized, unresident, protected and stale scope',()=>{
 for(const [kind,stage] of [['plant','empty'],['harvest','mature'],['renew','depleted']]){
  for(const patch of [{authorized:false},{resident:false},{reachable:false},{protected:true},{creative:true},{revision:6},{crop:''},{world:'other'}])assert.equal(run(kind,stage,patch).ok,false);
  for(const patch of [{expectedRevision:4},{attempt:''},{profile:'other'},{plot:'other'},{actor:'other'}])assert.equal(run(kind,stage,{},patch).ok,false);
 }
});
