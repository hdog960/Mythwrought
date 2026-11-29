import test from 'node:test';
import assert from 'node:assert/strict';
import {starterConsumables,starterDescriptor} from '../src/age-of-endurance/starter-consumables.mjs';
import {reduceOrdinaryRecovery} from '../src/age-of-endurance/player-health.mjs';
test('reserved starter items, bounded distinct effects and no acquisition claim',()=>{
 assert.equal(starterConsumables.length,2);
 assert.equal(new Set(starterConsumables.map(x=>x.id)).size,2);
 for(const x of starterConsumables){assert.equal(x.acquisition.status,'pending-owner-mapping');assert.equal(x.effect.units,1);assert.equal(x.effect.food+x.effect.water,25000);assert.equal(x.effect.sourceId,x.id);assert.ok(Object.isFrozen(x.effect));}
 assert.equal(starterDescriptor('artifice:consumable:menders-sigil'),null);
 assert.equal(starterDescriptor('artifice:consumable:trail-ration').water,0);
 assert.equal(starterDescriptor('artifice:consumable:sealed-water-flask').food,0);
});
const scope={worldId:'w',profileId:'p',actorId:'a',sessionId:'s',attemptId:'t',sourceId:'rest'};
const current={health:92.5,healthMax:100,healthRevision:'h1'};
const proposal={ok:true,reviewOnly:true,committed:false,kind:'ordinary-rest',scope,healthRevision:'h1',policyRevision:'p1',requestedRecovery:10};
const context={...scope,healthRevision:'h1',policyRevision:'p1',maxRecovery:10,active:true,visible:true,creative:false,inCombat:false,ownerDecision:'eligible',replayStatus:'unused',cancelled:false};
test('fractional canonical health bounded by actual deficit, no mutation or receipt',()=>{
 const x=reduceOrdinaryRecovery(current,proposal,context,true);
 assert.equal(x.healthAfter,100);assert.equal(x.appliedRecovery,7.5);assert.equal(x.committed,false);assert.equal(current.health,92.5);
});
test('dead, full, stale, replay, wrong actor, creative, interrupted and excessive recovery denied',()=>{
 for(const c of [{...current,health:0},{...current,health:100},{...current,healthRevision:'h2'}])assert.equal(reduceOrdinaryRecovery(c,proposal,context,true).ok,false);
 for(const c of [{...context,replayStatus:'used'},{...context,actorId:'b'},{...context,creative:true},{...context,cancelled:true},{...context,inCombat:true},{...context,maxRecovery:5}])assert.equal(reduceOrdinaryRecovery(current,proposal,c,true).ok,false);
 assert.equal(reduceOrdinaryRecovery(current,proposal,context).ok,false);
});
