import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createActionController as controller} from '../src/age-of-valor/controller.mjs';
import {createCombatScheduler as scheduler} from '../src/age-of-valor/scheduler.mjs';
import {createDodgeCommand as dodge} from '../src/age-of-valor/dodge.mjs';
import {resolveDamage as damage} from '../src/age-of-valor/damage.mjs';
import * as mobile from '../src/age-of-valor/mobile-controls.mjs';
import {projectHudPresentation as present} from '../src/age-of-valor/hud-presentation.mjs';
import {createResourceLedger as ledger} from '../src/age-of-valor/resources.mjs';
function exercise(assert,M){
 const [controller,scheduler,dodge,damage,mobile,present,ledger]=M;
 const identity={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',fixture:true};
 const commit=q=>({...q,accepted:true,blocked:false,collisionVerified:true,displacement:[2,0]});
 function fixture(move=commit,stamina=5000,extraPolicy={}){
  const ctx={...identity,worldEpoch:1,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false};let calls=0;
  const c=controller({makeScheduler:scheduler,makeLedger:ledger,worldEpoch:1,readContext:()=>ctx,authorize:()=>true,resourceOptions:{maximum:{stamina:10000,mana:10000},initial:{stamina,mana:5000},regeneration:{combat:{stamina:0,mana:0},exploration:{stamina:0,mana:0}},delayMs:{stamina:0,mana:0}},definitions:{dodge:{durationMs:100,cost:{stamina:1000,mana:0}},block:{cost:{stamina:0,mana:0}}},dodgePolicy:{...identity,maxDistance:4,recoveryMs:80,protectFromMs:20,protectUntilMs:70,reduction:.75,move:q=>{calls++;return move(q)},...extraPolicy}});
  return {ctx,c,calls:()=>calls,impact:(extra={})=>c.dodgeDefense({worldEpoch:1,worldId:identity.worldId,profileId:identity.profileId,targetId:identity.sourceId,fixture:true,at:c.state().scheduler.clock,kind:'direct-attack',dodgeable:true,...extra})};
 }
 const f=fixture();assert.equal(f.c.request('dodge').reason,'movement-required');assert.equal(f.c.requestDodge([0,0]).ok,false);assert.equal(f.calls(),0);assert.equal(f.c.requestDodge([1,0]).reason,'dodge-committed');assert.equal(f.calls(),1);assert.equal(f.c.state().resources.stamina,4000);assert.equal(f.impact().reduction,0);
 f.c.advance(19);assert.equal(f.impact().reduction,0);f.c.advance(1);assert.equal(f.impact().reduction,.75);assert.equal(f.impact({kind:'status'}).reduction,0);assert.equal(f.impact({dodgeable:false}).reduction,0);assert.equal(f.impact({at:19}).reduction,0);assert.equal(f.impact({worldEpoch:2}).reduction,0);
 const def={id:'fixture:hit',delivery:'melee',power:'physical',critical:false,damage:[{family:'crushing',amount:20,scaling:0}]},off={physicalAttack:0,magicalAttack:0,criticalChance:0,criticalDamage:1},defense={mitigation:.2,blockReduction:.5,resistance:Object.fromEntries(['slashing','piercing','crushing','fire','frost','lightning','poison','arcane','resonance'].map(k=>[k,0]))};
 const hit={definition:def,offense:off,defense,roll:.5,blockable:true,parryable:true,dodgeable:true};
 assert.equal(damage(hit).amount,16);assert.equal(damage({...hit,dodgeReduction:f.impact().reduction}).amount,4);assert.equal(damage({...hit,dodgeReduction:1}).amount,0);assert.throws(()=>damage({...hit,dodgeReduction:1,dodgeable:false}));assert.throws(()=>damage({...hit,dodgeReduction:1,guard:'block'}));
 f.c.advance(49);assert.equal(f.impact().reduction,.75);f.c.advance(1);assert.equal(f.impact().reduction,0);f.c.advance(30);assert.equal(f.c.state().scheduler.state,'attack-recovery');assert.equal(f.c.request('block').ok,false);f.c.advance(79);assert.equal(f.c.requestDodge([1,0]).ok,false);f.c.advance(1);assert.equal(f.c.state().scheduler.state,'idle');
 const b=fixture(q=>({...q,accepted:false,blocked:true,collisionVerified:true,displacement:[0,0]}));assert.equal(b.c.requestDodge([1,0]).reason,'dodge-no-protection');b.c.advance(20);assert.equal(b.impact().reduction,0);
 const x=fixture(()=>({status:'accepted',pose:{x:2},displacement:{x:2,z:0}}));assert.equal(x.c.requestDodge([1,0]).reason,'movement-uncertain');assert.equal(x.c.state().retired,true);assert.equal(x.impact().reduction,0);
 const y=fixture(commit,500);assert.equal(y.c.requestDodge([1,0]).ok,false);assert.equal(y.calls(),0);assert.equal(y.c.state().resources.stamina,500);
 const z=fixture();z.c.requestDodge([1,0]);z.c.advance(20);z.c.reactToPoise(100);assert.equal(z.impact().reduction,0);
 const w=fixture();w.c.requestDodge([1,0]);w.c.advance(20);w.ctx.combatMode=false;assert.equal(w.impact().reduction,0);
 assert.throws(()=>fixture(commit,5000,{maxDistance:.001}));
 const scope=fixture();scope.c.requestDodge([1,0]);scope.c.advance(20);assert.equal(scope.impact({targetId:'player:2'}).reduction,0);assert.equal(scope.impact({fixture:false}).reduction,0);scope.ctx.profileId='profile:2';assert.equal(scope.impact().reduction,0);assert.equal(scope.c.state().retired,true);
 const untagged=fixture(q=>({...commit(q),fixture:false}));assert.equal(untagged.c.requestDodge([1,0]).reason,'movement-uncertain');
 let during;const reentrant=fixture(q=>{during=reentrant.impact();return commit(q)});assert.equal(reentrant.c.requestDodge([1,0]).ok,true);assert.equal(during.reduction,0);
 const impact={verified:true,worldEpoch:1,at:100,towardAttacker:[0,-1],applied:4};
 const tele=(sourceId,towardAttacker,impactAt,extra={})=>({verified:true,worldEpoch:1,at:100,sourceId,towardAttacker,impactAt,...extra});
 const feedback={worldEpoch:1,forward:[1,0],impact,telegraphs:[tele('mob:a',[-1,0],700),tele('mob:b',[0,1],400),tele('mob:c',[1,0],200,{verified:false}),tele('mob:d',[1,0],100)]};
 const v=mobile.projectCombatFeedback({...feedback,clock:100});assert.equal(v.incoming.direction,'left');assert.equal(v.telegraphs.length,2);assert.equal(v.telegraphs[0].direction,'right');assert.equal(v.telegraphs[1].direction,'rear');assert.equal(v.telegraphs[0].remainingMs,300);assert.equal(mobile.projectCombatFeedback({...feedback,clock:1101}).incoming,null);assert.equal(mobile.projectCombatFeedback({...feedback,clock:100,worldEpoch:2}).telegraphs.length,0);assert.throws(()=>mobile.projectCombatFeedback({...feedback,clock:100,forward:[0,0]}));
 const hud=present(mobile.projectCombatHud({health:{current:10,max:10},resources:f.c.state().resources,mode:'combat',clock:100,status:[],feedback}));assert.equal(hud.combatFeedback.incoming.amount,4);assert.equal(hud.combatFeedback.telegraphs.length,2);
}
test('AV8 verified dodge protection/recovery and AV14 direction feedback',()=>exercise(assert,[controller,scheduler,dodge,damage,mobile,present,ledger]));
