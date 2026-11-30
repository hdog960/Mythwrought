import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createActionController as controller} from '../src/age-of-valor/controller.mjs';
import {createCombatSimulation as simulation} from '../src/age-of-valor/simulation.mjs';
import {createAbilityExecutor as ability} from '../src/age-of-valor/ability.mjs';
import {createCombatScheduler as scheduler} from '../src/age-of-valor/scheduler.mjs';
import {createResourceLedger as ledger} from '../src/age-of-valor/resources.mjs';
import {createGuardDrain as guard} from '../src/age-of-valor/guard-drain.mjs';
import {createPoiseTracker as poise} from '../src/age-of-valor/poise.mjs';
import * as status from '../src/age-of-valor/status.mjs';
function exercise(assert,make){
 function fixture(){
  const identity={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',fixture:true},ctx={...identity,worldEpoch:1,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false},events=[];
  let admitted=0,skills=0;
  const controller=make.controller({makeScheduler:make.scheduler,makeLedger:make.ledger,resourceOptions:{maximum:{stamina:10000,mana:10000},initial:{stamina:6000,mana:6000},regeneration:{combat:{stamina:1000,mana:500},exploration:{stamina:2000,mana:1000}},delayMs:{stamina:500,mana:500}},definitions:{light:{windupMs:100,activeMs:100,recoveryMs:100,cost:{stamina:2000,mana:1000}},block:{cost:{stamina:100,mana:0}}},readContext:()=>ctx,authorize:()=>true,worldEpoch:1});
  const guard=make.guard({intervalMs:100,cost:100,breakMs:100,readState:()=>controller.state().scheduler,charge:controller.guardCharge});
  const poise=make.poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2});
  const registry=make.status.createStatusRegistry([{id:'fixture:burn',version:1,scope:'fixture',kind:'burning',durationMs:300,stacking:'refresh',maxStacks:1,resistanceFamily:'fire',tickKind:'damage',tickAmount:1,tickMs:100,resource:null,modifiers:[]}]);
  const status=make.status.createStatusSession({registry,worldEpoch:1,targetId:identity.sourceId,fixture:true});
  const def={id:'fixture:cast',scope:'fixture',type:'ability',delivery:'self',cost:{stamina:0,mana:0},timing:{cooldownMs:600},requirements:[]};
  const ability=make.ability({registry:{get:()=>def},identity,policies:{[def.id]:{mode:'instant',windupMs:200,minChargeMs:0,maxChargeMs:0,pulseMs:0,pulses:1}},readContext:()=>ctx,readSkills:()=>{skills++;return {...identity,verified:true,unlocked:true,levels:{}}},admit:q=>{admitted++;return {...q,accepted:true,actionId:'a:'+q.sequence}},validateAim:()=>null,authorizePulse:()=>true});
  const sim=make.simulation({controller,guard,poise,status,ability,readContext:()=>ctx,worldEpoch:1,consumeProposal:e=>{events.push(e);return {confirmed:true,accepted:true}}});
  return {ctx,controller,sim,events,counts:()=>[admitted,skills],effect:{worldEpoch:1,targetId:identity.sourceId,sourceId:'mob:1',effectId:'fixture:burn',at:0,verified:true,sequence:1,resistance:0}};
 }
 const f=fixture();assert.ok(f.sim.request('light').ok);assert.equal(f.sim.snapshot().controller.resources.stamina,4000);
 f.ctx.combatMode=false;assert.ok(f.sim.advance(400).ok);assert.equal(f.sim.snapshot().controller.scheduler.state,'idle');assert.equal(f.sim.snapshot().controller.resources.stamina,4000);
 assert.equal(f.sim.request('light').ok,false);assert.equal(f.sim.request('block').ok,false);assert.equal(f.sim.startAbility({definitionId:'fixture:cast',sequence:1}).ok,false);assert.equal(f.controller.request('light').ok,false);assert.equal(f.counts().join(','),'0,0');
 assert.ok(f.sim.advance(600).ok);let v=f.sim.snapshot();assert.equal(v.controller.resources.stamina,5000);assert.equal(v.controller.resources.mana,5500);assert.equal(v.clock,1000);assert.equal(v.ability.clock,1000);assert.equal(v.status.clock,1000);assert.equal(v.poise.clock,1000);
 f.ctx.combatMode=true;assert.ok(f.sim.request('light').ok);assert.equal(f.sim.snapshot().controller.resources.stamina,3000);
 const g=fixture();assert.ok(g.sim.startAbility({definitionId:'fixture:cast',sequence:1}).ok);g.ctx.combatMode=false;assert.ok(g.sim.applyStatus(g.effect).ok);assert.ok(g.sim.advance(300).ok);assert.equal(g.events.filter(e=>e.type==='tick-proposal').length,3);assert.equal(g.events.filter(e=>e.type==='ability-execution-proposal').length,0);assert.equal(g.sim.snapshot().ability.active,null);assert.equal(g.sim.snapshot().ability.cooldowns['fixture:cast'],600);assert.equal(g.sim.snapshot().status.effects.length,0);
 assert.ok(g.sim.impact({worldEpoch:1,sequence:1,at:300,accepted:true,force:1000,critical:false,resistance:0}).ok);assert.equal(g.sim.snapshot().controller.scheduler.state,'stagger');assert.ok(g.sim.advance(300).ok);assert.equal(g.sim.snapshot().controller.scheduler.state,'idle');g.ctx.combatMode=true;assert.ok(g.sim.startAbility({definitionId:'fixture:cast',sequence:2}).ok);
 const p=fixture();p.ctx.combatMode=false;for(const key of ['playable','creative','mounted','readOnly']){const prev=p.ctx[key];p.ctx[key]=!prev;assert.equal(p.sim.advance(100).ok,false);assert.equal(p.sim.snapshot().clock,0);p.ctx[key]=prev;}delete p.ctx.combatMode;assert.equal(p.sim.advance(100).ok,false);assert.equal(p.sim.snapshot().clock,0);p.ctx.combatMode=false;assert.ok(p.sim.advance(100).ok);p.ctx.alive=false;assert.equal(p.sim.advance(100).ok,false);assert.equal(p.sim.snapshot().closed,true);
 const x=fixture(),y=fixture();x.ctx.combatMode=y.ctx.combatMode=false;assert.ok(x.sim.advance(1000).ok);for(let i=0;i<10;i++)assert.ok(y.sim.advance(100).ok);assert.equal(x.sim.snapshot().controller.resources.stamina,y.sim.snapshot().controller.resources.stamina);assert.equal(x.sim.snapshot().controller.resources.mana,y.sim.snapshot().controller.resources.mana);
}
test('AV6 exploration recovery, no action admission, status and cooldown continuity',()=>exercise(assert,{controller,simulation,ability,scheduler,ledger,guard,poise,status}));
