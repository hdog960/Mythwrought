import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MENDERS_SIGIL as item,reviewMendersSigil} from '../src/age-of-arcana/restoration-catalyst.mjs';
const context={enabled:true,mode:'survival',writable:true,interrupted:false,inCombat:false,hostileEngagement:false,target:'self',worldId:'world',profileId:'profile',generation:'legacy',attemptId:'attempt',now:1};
const status={enabled:true,readonly:false,damaged:false,health:75};
const readers=(c={},s={})=>({readContext:()=>({...context,...c}),readStatus:()=>({...status,...s})});
test('MA3 reserved catalyst is a single immutable v1 descriptor and original icon',()=>{
 assert.equal(item.schemaVersion,1);assert.equal(item.id,'artifice:consumable:menders-sigil');
 assert.equal(item.category,'healing');assert.equal(item.cost.quantity,1);assert.equal(item.candidateEffect.maxHealthPoints,20);
 assert.equal(item.acquisition.status,'pending-owner-mapping');assert.equal(item.authority,'candidate-only');
 for(const value of [item,item.tags,item.cost,item.candidateEffect,item.acquisition])assert.ok(Object.isFrozen(value));
 assert.equal(new Set(item.tags).size,item.tags.length);assert.ok(item.stackMax>=1&&item.stackMax<=999);
 const svg=readFileSync(new URL('../'+item.icon,import.meta.url),'utf8');
 assert.match(svg,/viewBox="0 0 48 48"/);assert.doesNotMatch(svg,/<(?:script|image|foreignObject)\b|href=/i);
});
test('MA3 catalyst request is capped to living deficit, never an accepted heal or debit',()=>{
 for(const [health,expected] of [[1,20],[50,20],[80,20],[95,5],[99.5,.5]]){
  const result=reviewMendersSigil(readers({}, {health}));
  assert.equal(result.requestedHealthPoints,expected);assert.equal(result.requestedUnits,1);assert.equal(result.itemId,item.id);
  assert.equal(result.ok,false);assert.equal(result.committed,false);assert.equal(result.authoritative,false);assert.equal(result.eligibleForXp,false);
  assert.equal(result.reason,'acquisition-and-owner-settlement-unavailable');assert.ok(Object.isFrozen(result));
 }
});
test('MA3 denied contexts and unhealthy or full health never produce a catalyst cost request',()=>{
 for(const c of [{mode:'creative'},{writable:false},{enabled:false},{interrupted:true},{inCombat:true},{hostileEngagement:true},{target:'other'},{worldId:''}]){
  const result=reviewMendersSigil(readers(c));assert.equal(result.reason,'context-ineligible');assert.equal('requestedUnits' in result,false);
 }
 for(const [s,reason] of [[{health:0},'downed'],[{health:100},'full-health'],[{health:-1},'health-unavailable'],[{health:101},'health-unavailable'],[{health:NaN},'health-unavailable'],[{readonly:true},'health-unavailable'],[{enabled:false},'health-unavailable'],[{damaged:true},'health-unavailable']]){
  const result=reviewMendersSigil(readers({},s));assert.equal(result.reason,reason);assert.equal('requestedUnits' in result,false);
 }
});
test('MA3 context or health races, exceptions and repeats cannot consume or commit',()=>{
 let calls=0;const stale=reviewMendersSigil({readContext:()=>context,readStatus:()=>({...status,health:75+calls++})});
 assert.equal(stale.reason,'stale-observation');assert.equal('requestedUnits' in stale,false);
 calls=0;assert.equal(reviewMendersSigil({readContext:()=>({...context,now:++calls}),readStatus:()=>status}).reason,'stale-observation');
 assert.equal(reviewMendersSigil({readContext:()=>{throw Error('unavailable');},readStatus:()=>status}).reason,'unavailable');
 const before=JSON.stringify([context,status]);const same={readContext:()=>context,readStatus:()=>status};
 for(let i=0;i<3;i++)assert.equal(reviewMendersSigil(same).committed,false);
 assert.equal(JSON.stringify([context,status]),before);
});
