import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createActionController as m0} from '../src/age-of-valor/controller.mjs';
import {createCombatScheduler as m1} from '../src/age-of-valor/scheduler.mjs';
import {createCombatSimulation as m2} from '../src/age-of-valor/simulation.mjs';
import * as m3 from '../src/age-of-valor/mobile-controls.mjs';
import {projectHudPresentation as m4} from '../src/age-of-valor/hud-presentation.mjs';
import {mountCombatHud as m5} from '../src/age-of-valor/hud-dom.mjs';
import {resolveDamage as m6} from '../src/age-of-valor/damage.mjs';
import {createMeleeExecution as m7} from '../src/age-of-valor/melee.mjs';
import {createResourceLedger as m8} from '../src/age-of-valor/resources.mjs';
import {createGuardDrain as m9} from '../src/age-of-valor/guard-drain.mjs';
import {createPoiseTracker as m10} from '../src/age-of-valor/poise.mjs';
import * as m11 from '../src/age-of-valor/status.mjs';
import {createAbilityExecutor as m12} from '../src/age-of-valor/ability.mjs';
function exercise(assert,M){
 const [controller,scheduler,simulation,mobile,present,mount,damage,melee,ledger,guard,poise,status,ability]=M;
 function fixture(){
  const identity={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',fixture:true};
  const ctx={...identity,worldEpoch:1,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false,landscape:true,overlay:false,graphicsLost:false};
  const ctl=controller({makeScheduler:scheduler,makeLedger:ledger,resourceOptions:{maximum:{stamina:10000,mana:10000},initial:{stamina:5000,mana:5000},regeneration:{combat:{stamina:0,mana:0},exploration:{stamina:0,mana:0}},delayMs:{stamina:0,mana:0}},definitions:{light:{windupMs:100,activeMs:100,recoveryMs:100,cost:{stamina:1000,mana:0}},heavy:{windupMs:100,activeMs:100,recoveryMs:100,cost:{stamina:3000,mana:0}},block:{cost:{stamina:0,mana:0}}},readContext:()=>ctx,authorize:()=>true,worldEpoch:1,chargePolicy:{minMs:350,maxMs:1000,maxMultiplier:2}});
  const gd=guard({intervalMs:100,cost:100,breakMs:100,readState:()=>ctl.state().scheduler,charge:ctl.guardCharge});
  const ps=poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2});
  const st=status.createStatusSession({registry:status.createStatusRegistry([]),worldEpoch:1,targetId:identity.sourceId,fixture:true});
  const ab=ability({registry:{get:()=>null},identity,policies:{},readContext:()=>ctx,readSkills:()=>null,admit:()=>null,validateAim:()=>null,authorizePulse:()=>false});
  const sim=simulation({controller:ctl,guard:gd,poise:ps,status:st,ability:ab,readContext:()=>ctx,worldEpoch:1,consumeProposal:()=>({confirmed:true,accepted:true})});
  const input=mobile.createMobileCombatInput({worldEpoch:1,readContext:()=>ctx,authoritativeCharge:true});
  input.dispatch({type:'mode',at:0,mode:'combat'});input.dispatch({type:'mode-ack',at:0,mode:'combat',generation:input.snapshot().generation});
  let wall=0;function down(id=1){const v=input.dispatch({type:'pointerdown',at:wall,id,zone:'attack',existingOwner:false});const q=v.intents[0];return {q,result:sim.attackInput(q)};}
  function up(q,dt=0,type='pointerup'){wall+=dt;const v=input.dispatch({type,at:wall,id:q.pointerId,captureToken:q.captureToken});return sim.attackInput(v.intents[0]);}
  return {ctl,sim,ctx,input,down,up};
 }
 const f=fixture();assert.equal(f.sim.request('heavy').reason,'charge-required');let q=f.down();assert.ok(q.result.ok);assert.equal(f.ctl.state().resources.stamina,5000);assert.equal(f.sim.request('block').ok,false);
 assert.ok(f.sim.advance(100).ok);assert.ok(f.up(q.q,10000).ok);assert.equal(f.ctl.state().scheduler.kind,'light');assert.equal(f.ctl.state().resources.stamina,4000);assert.equal(f.sim.attackInput({...q.q,kind:'attack-hold-release'}).ok,false);
 assert.ok(f.sim.advance(300).ok);q=f.down();assert.ok(q.result.ok);assert.ok(f.sim.advance(675).ok);let v=f.ctl.state();assert.equal(v.charge.heldMs,675);
 const hud=present(mobile.projectCombatHud({health:{current:10,max:10},resources:v.resources,mode:'combat',clock:v.scheduler.clock,status:[],charge:v.charge}));assert.equal(hud.attackCharge.percent,68);assert.equal(hud.attackCharge.heavyReady,true);
 assert.ok(f.up(q.q).ok);v=f.ctl.state();assert.equal(v.scheduler.kind,'heavy');assert.equal(v.scheduler.charge.damageMultiplier,1.5);assert.equal(v.resources.stamina,1000);assert.ok(f.sim.advance(100).ok);assert.equal(f.ctl.state().scheduler.state,'attack-active');
 const definition={id:'fixture:heavy',scope:'fixture',delivery:'melee',power:'physical',critical:false,damage:[{family:'crushing',amount:10,scaling:1}],reach:2,geometry:{shape:'sweep',radius:.1,maxTargets:1}};
 const off={physicalAttack:10,magicalAttack:0,criticalChance:0,criticalDamage:1},def={mitigation:.2,blockReduction:.5,resistance:Object.fromEntries(['slashing','piercing','crushing','fire','frost','lightning','poison','arcane','resonance'].map(x=>[x,0]))};
 const calc=(d,q)=>damage({definition:d,offense:off,defense:def,roll:.5,blockable:true,parryable:true,chargeMultiplier:q.chargeMultiplier});
 const id={worldId:'world:1',profileId:'profile:1',actionId:String(f.ctl.state().scheduler.actionId),sourceId:'player:1'};
 const at=f.ctl.state().scheduler.clock,auth=()=>({...id,definitionId:definition.id,fixture:true,active:f.ctl.state().scheduler.state==='attack-active',chargeMultiplier:f.ctl.state().scheduler.charge?.damageMultiplier});
 const frame={from:{at,eye:[0,1,0],forward:[1,0,0]},to:{at:at+50,eye:[0,1,0],forward:[1,0,0]},targets:[{id:'mob:1',from:[1,1,0],to:[1,1,0],radius:.3,alive:true,attackable:true,friendly:false,resident:true}],lineOfSight:()=>true};
 let amount=0;const ex=melee({definition,identity:id,activeFrom:at,activeUntil:at+100,readAuthority:auth,resolve:(d,h,q)=>calc(d,q),apply:q=>{amount=q.amount;return {...q,accepted:true}},validateReceipt:(q,r)=>r});assert.equal(ex.step(frame)[0].status,'accepted');assert.equal(amount,24);assert.equal(calc(definition,{chargeMultiplier:1}).amount,16);
 const bad=melee({definition,identity:id,activeFrom:at,activeUntil:at+100,readAuthority:auth,resolve:d=>calc(d,{chargeMultiplier:1}),apply:()=>{throw Error('must not write')},validateReceipt:(q,r)=>r});assert.equal(bad.step(frame)[0].status,'authority-uncertain');
 const x=fixture();q=x.down();assert.ok(q.result.ok);assert.ok(x.sim.advance(1000).ok);assert.ok(x.up(q.q).ok);assert.equal(x.ctl.state().scheduler.charge.damageMultiplier,2);
 const y=fixture();q=y.down();assert.ok(y.sim.advance(1000).ok);assert.ok(y.sim.advance(1).ok);assert.equal(y.up(q.q).ok,false);assert.equal(y.ctl.state().resources.stamina,5000);
 const z=fixture();q=z.down();assert.ok(z.up(q.q,20,'pointercancel').ok);assert.equal(z.ctl.state().charge,null);assert.equal(z.ctl.state().resources.stamina,5000);assert.equal(z.sim.attackInput(q.q).ok,false);
 const w=fixture();q=w.down();assert.ok(w.sim.impact({worldEpoch:1,at:0,sequence:1,accepted:true,force:1000,critical:false,resistance:0}).ok);assert.equal(w.ctl.state().charge,null);assert.equal(w.up(q.q).ok,false);
 const t=fixture();q=t.down();t.ctx.combatMode=false;assert.ok(t.sim.advance(100).ok);assert.equal(t.ctl.state().charge,null);assert.equal(t.ctl.state().resources.stamina,5000);
}
test('AV5 owned heavy charge, mobile hold and damage execution',()=>exercise(assert,[m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12]));
