import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAbilityExecutor as m0} from '../src/age-of-valor/ability.mjs';
import {createAbilityAdmission as m1} from '../src/age-of-valor/ability-admission.mjs';
import {createCombatSimulation as m2} from '../src/age-of-valor/simulation.mjs';
import {resolveDamage as m3} from '../src/age-of-valor/damage.mjs';
import {createActionController as m4} from '../src/age-of-valor/controller.mjs';
import {createCombatScheduler as m5} from '../src/age-of-valor/scheduler.mjs';
import {createResourceLedger as m6} from '../src/age-of-valor/resources.mjs';
import * as m7 from '../src/age-of-valor/status.mjs';
import {createGuardDrain as m8} from '../src/age-of-valor/guard-drain.mjs';
import {createPoiseTracker as m9} from '../src/age-of-valor/poise.mjs';
import {createDodgeCommand as m10} from '../src/age-of-valor/dodge.mjs';
import {projectCombatStats as m11} from '../src/age-of-valor/statistics.mjs';
import {FAMILIES as m12} from '../src/age-of-valor/registry.mjs';
function exercise(assert,M){
 const [ability,admission,simulation,damage,controller,scheduler,ledger,status,guard,poise,dodge,stats,families]=M;
 const scope={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',fixture:true};
 function fixture(mode='channel',options={}){
  const ctx={...scope,worldEpoch:1,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false};
  let visible=true,unlocked=true,target='mob:1',events=[];
  const ctl=controller({makeScheduler:scheduler,makeLedger:ledger,worldEpoch:1,readContext:()=>ctx,authorize:()=>true,resourceOptions:{maximum:{stamina:10000,mana:10000},initial:{stamina:10000,mana:10000},regeneration:{combat:{stamina:0,mana:0},exploration:{stamina:0,mana:0}},delayMs:{stamina:0,mana:0}},definitions:{light:{windupMs:10,activeMs:10,recoveryMs:10,cost:{stamina:1000,mana:0}}}});
  const gd=guard({intervalMs:100,cost:100,breakMs:100,readState:()=>ctl.state().scheduler,charge:ctl.guardCharge});
  const ps=poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2});
  const ss=status.createStatusSession({registry:status.createStatusRegistry([]),worldEpoch:1,targetId:scope.sourceId,fixture:true});
  const def={id:'fixture:spell',scope:'fixture',type:'ability',delivery:mode==='channel'?'channel':options.target?'target':'self',cost:{stamina:0,mana:2},requirements:[],timing:{cooldownMs:1000,recoveryMs:100}};
  const policy={mode,windupMs:mode==='charged'?0:options.instant?0:100,minChargeMs:mode==='charged'?100:0,maxChargeMs:mode==='charged'?251:0,pulseMs:mode==='channel'?100:0,pulses:mode==='channel'?3:1};
  const registry={get:()=>def},policies={[def.id]:policy},bridge=admission({controller:ctl,identity:scope,registry,policies});
  const ab=ability({registry,identity:scope,policies,readContext:()=>ctx,readSkills:()=>({...scope,verified:true,unlocked,levels:{}}),admit:bridge.admit,validateAim:()=>visible?{verified:true,targetId:target,position:[1,1,1]}:null,authorizePulse:p=>options.deny?false:bridge.authorizePulse(p)});
  const sim=simulation({controller:ctl,guard:gd,poise:ps,status:ss,ability:ab,readContext:()=>ctx,worldEpoch:1,consumeProposal:e=>{events.push(e);return{confirmed:true,accepted:!options.reject}}});
  return {ctl,ab,sim,bridge,events,ctx,setTarget:v=>{target=v},setUnlocked:v=>{unlocked=v},start:()=>sim.startAbility({definitionId:def.id,sequence:1,aim:{targetId:target}}),pulse:extra=>({...scope,actionId:String(ctl.state().scheduler.actionId),definitionId:def.id,at:ctl.state().scheduler.clock,ordinal:1,final:false,chargeFraction:1,...extra})};
 }
 let f=fixture();assert.ok(f.start().ok);assert.equal(f.bridge.authorizePulse(f.pulse({})),false);assert.ok(f.sim.advance(100).ok);assert.equal(f.events.length,1);assert.equal(f.bridge.authorizePulse(f.pulse({})),false);assert.equal(f.bridge.authorizePulse(f.pulse({ordinal:3,final:true})),false);assert.ok(f.sim.advance(200).ok);assert.equal(f.events.map(e=>e.ordinal).join(','),'1,2,3');assert.equal(f.events.map(e=>e.at).join(','),'100,200,300');assert.equal(f.ctl.state().scheduler.state,'attack-recovery');assert.equal(f.ctl.state().resources.mana,8000);
 f=fixture('channel',{reject:true});assert.ok(f.start().ok);assert.ok(f.sim.advance(300).ok);assert.equal(f.events.length,1);assert.equal(f.ctl.state().scheduler.state,'idle');assert.equal(f.ab.snapshot().active,null);assert.equal(f.ctl.state().resources.mana,8000);assert.equal(f.ab.snapshot().cooldowns['fixture:spell'],1000);
 f=fixture('instant',{instant:true,deny:true});assert.equal(f.start().reason,'pulse-denied');assert.equal(f.ctl.state().scheduler.state,'idle');assert.equal(f.ctl.state().resources.mana,8000);assert.equal(f.events.length,0);
 f=fixture('instant',{target:true});assert.ok(f.start().ok);f.setTarget('mob:2');assert.ok(f.sim.advance(100).ok);assert.equal(f.events.length,0);assert.equal(f.ctl.state().scheduler.state,'idle');
 f=fixture('charged');assert.ok(f.start().ok);assert.ok(f.sim.advance(251).ok);assert.ok(f.sim.releaseAbility().ok);assert.equal(f.events.length,1);assert.equal(f.events[0].chargeFraction,1);
 f=fixture('charged');assert.ok(f.start().ok);assert.ok(f.sim.advance(252).ok);assert.equal(f.ctl.state().scheduler.state,'idle');assert.equal(f.ab.snapshot().active,null);assert.equal(f.sim.releaseAbility().ok,false);assert.equal(f.events.length,0);assert.equal(f.ctl.state().resources.mana,8000);
 const def={id:'fixture:hit',delivery:'melee',power:'physical',critical:true,damage:[{family:'crushing',amount:10,scaling:1}]},offense={physicalAttack:10,magicalAttack:0,criticalChance:.2,criticalDamage:2,accuracy:1},defense={mitigation:.2,blockReduction:.5,resistance:Object.fromEntries(families.map(k=>[k,0]))},hit={definition:def,offense,defense,roll:.1,blockable:true,parryable:true};
 assert.equal(damage(hit).amount,32);assert.equal(damage({...hit,accuracyPolicy:{baseChance:.75,hitRoll:.749}}).amount,32);const miss=damage({...hit,accuracyPolicy:{baseChance:.75,hitRoll:.75}});assert.equal(miss.amount,0);assert.equal(miss.hit,false);assert.equal(miss.critical,false);
 assert.equal(damage({...hit,offense:{...offense,accuracy:0},accuracyPolicy:{baseChance:1,hitRoll:0}}).amount,0);
 assert.equal(damage({...hit,offense:{...offense,accuracy:4},accuracyPolicy:{baseChance:.75,hitRoll:.999}}).hitChance,1);
 let misses=0,total=0;for(let i=0;i<100;i++){const v=damage({...hit,roll:.5,accuracyPolicy:{baseChance:.75,hitRoll:i/100}});if(!v.hit)misses++;total+=v.amount;}assert.equal(misses,25);assert.equal(total,1200);
 assert.equal(damage({...hit,guard:'block',accuracyPolicy:{baseChance:1,hitRoll:0}}).amount,16);assert.throws(()=>damage({...hit,accuracyPolicy:{baseChance:1,hitRoll:1}}));
}
test('AV12 channel rejection and exact pulse timing; AV3 accuracy balance',()=>exercise(assert,[m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12]));
