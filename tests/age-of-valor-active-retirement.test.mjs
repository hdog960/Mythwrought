import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSimulation as m0} from '../src/age-of-valor/simulation.mjs';
import {createTargetLock as m1} from '../src/age-of-valor/target-lock.mjs';
import {createProjectilePool as m2} from '../src/age-of-valor/projectile-pool.mjs';
import {createProjectile as m3} from '../src/age-of-valor/projectile.mjs';
import {createActionController as m4} from '../src/age-of-valor/controller.mjs';
import {createCombatScheduler as m5} from '../src/age-of-valor/scheduler.mjs';
import {createResourceLedger as m6} from '../src/age-of-valor/resources.mjs';
import * as m7 from '../src/age-of-valor/status.mjs';
import {createAbilityExecutor as m8} from '../src/age-of-valor/ability.mjs';
import {createGuardDrain as m9} from '../src/age-of-valor/guard-drain.mjs';
import {createPoiseTracker as m10} from '../src/age-of-valor/poise.mjs';
import {createDodgeCommand as m11} from '../src/age-of-valor/dodge.mjs';
import {projectCombatStats as m12} from '../src/age-of-valor/statistics.mjs';
function exercise(assert,M){
 const [simulation,target,pool,projectile,controller,scheduler,ledger,status,ability,guard,poise]=M;
 const scope={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',fixture:true};
 function fixture(assist=true){
  const ctx={...scope,worldEpoch:1,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false};let at=0,visible=true,targets=[{id:'mob:1',center:[2,1,0],alive:true,resident:true,attackable:true,friendly:false},{id:'mob:2',center:[3,1,0],alive:true,resident:true,attackable:true,friendly:false}],projectiles=[],reads=0,events=[];
  const lock=target({identity:scope,maxRange:10,minimumDot:0,graceMs:0,readFrame:()=>({...ctx,at,eye:[0,1,0],forward:[1,0,0],targets}),lineOfSight:()=>visible});
  const ctl=controller({makeScheduler:scheduler,makeLedger:ledger,worldEpoch:1,readContext:()=>ctx,authorize:()=>true,resourceOptions:{maximum:{stamina:1000,mana:1000},initial:{stamina:1000,mana:1000},regeneration:{combat:{stamina:0,mana:0},exploration:{stamina:0,mana:0}},delayMs:{stamina:0,mana:0}},definitions:{block:{cost:{stamina:0,mana:0}}}});
  const gd=guard({intervalMs:100,cost:100,breakMs:100,readState:()=>ctl.state().scheduler,charge:ctl.guardCharge}),ps=poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2}),ss=status.createStatusSession({registry:status.createStatusRegistry([]),worldEpoch:1,targetId:scope.sourceId,fixture:true}),ab=ability({registry:{get:()=>null},identity:scope,policies:{},readContext:()=>ctx,readSkills:()=>null,admit:()=>null,validateAim:()=>null,authorizePulse:()=>false});
  const pp=pool({capacity:4,makeProjectile:options=>{const p=projectile(options);projectiles.push(p);return p;},authorizeLaunch:()=>true});
  const sim=simulation({controller:ctl,guard:gd,poise:ps,status:ss,ability:ab,readContext:()=>ctx,worldEpoch:1,consumeProposal:e=>{events.push(e);return{confirmed:true,accepted:true}},targetLock:lock,projectilePool:pp,targetAssist:assist});
  const launch=(seq,hook)=>{const identity={...scope,actionId:'action:1',projectileId:'p:'+seq,definitionId:'fixture:bolt'};return pp.launch({sequence:seq,options:{identity,origin:[0,1,0],velocity:[10,0,0],radius:.1,range:10,lifeMs:1000,readAuthority:()=>({...identity,active:true}),traceTerrain:()=>{reads++;hook?.();return{complete:true,fraction:null}},readTargets:()=>[]}})};
  return {ctx,sim,pp,lock,projectiles,launch,events,reads:()=>reads,advance:ms=>{at+=ms;return sim.advance(ms)},hide:()=>{visible=false},show:()=>{visible=true},clearTargets:()=>{targets=[]},input:(sequence,kind='target-toggle')=>sim.targetInput({version:1,worldEpoch:1,sequence,kind})};
 }
 let f=fixture();assert.equal(f.lock.snapshot().targetId,null);assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,'mob:1');assert.ok(f.input(1).ok);assert.equal(f.lock.snapshot().targetId,null);assert.ok(f.advance(100).ok);assert.equal(f.lock.snapshot().targetId,null);assert.ok(f.input(2).ok);assert.equal(f.lock.snapshot().targetId,'mob:1');f.hide();assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,null);f.show();assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,null);f.ctx.combatMode=false;assert.ok(f.advance(10).ok);f.ctx.combatMode=true;assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,'mob:1');
 f=fixture(false);assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,null);assert.ok(f.input(1).ok);assert.equal(f.lock.snapshot().targetId,'mob:1');
 f=fixture();assert.ok(f.input(1).ok);assert.ok(f.input(2).ok);assert.ok(f.advance(10).ok);assert.equal(f.lock.snapshot().targetId,null);
 for(const mode of ['death','world','close']){
  f=fixture();assert.ok(f.launch(1));assert.ok(f.launch(2));assert.ok(f.pp.advance(20).ok);assert.equal(f.pp.snapshot().count,2);assert.equal(f.projectiles[0].snapshot().clock,20);assert.equal(f.projectiles[0].snapshot().terminal,null);
  if(mode==='death'){f.ctx.alive=false;assert.equal(f.advance(10).ok,false);}else if(mode==='world'){f.ctx.worldEpoch=2;assert.equal(f.advance(10).ok,false);}else f.sim.close();
  assert.equal(f.pp.snapshot().closed,true);assert.equal(f.pp.snapshot().count,0);assert.equal(f.projectiles[0].snapshot().terminal.type,'retired');assert.equal(f.projectiles[1].snapshot().terminal.type,'retired');const reads=f.reads();assert.equal(f.pp.advance(10).ok,false);assert.equal(f.projectiles[0].step(10).ok,false);assert.equal(f.reads(),reads);assert.equal(f.launch(3),false);assert.equal(f.events.length,0);
 }
 f=fixture();assert.ok(f.launch(1,()=>f.sim.close()));assert.ok(f.launch(2));const result=f.pp.advance(10);assert.equal(result.ok,false);assert.equal(result.events.length,0);assert.equal(f.pp.snapshot().count,0);assert.equal(f.projectiles[0].snapshot().terminal.type,'retired');assert.equal(f.projectiles[1].snapshot().terminal.type,'retired');assert.equal(f.reads(),1);
 let lock;lock=target({identity:scope,maxRange:10,minimumDot:0,graceMs:0,readFrame:()=>({...scope,alive:true,playable:true,combatMode:true,at:0,eye:[0,1,0],forward:[1,0,0],targets:[{id:'mob:1',center:[2,1,0],alive:true,resident:true,attackable:true,friendly:false}]}),lineOfSight:()=>{lock.close();return true}});assert.equal(lock.update('acquire').closed,true);assert.equal(lock.snapshot().targetId,null);
}
test('AV14 optional combat-entry targeting and AV15 active projectile retirement',()=>exercise(assert,[m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12 ]));
