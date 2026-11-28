import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as m0 from '../src/age-of-valor/recovery.mjs';
import * as m1 from '../src/age-of-valor/bound-restore.mjs';
import {createActionController as m2} from '../src/age-of-valor/controller.mjs';
import {createCombatSimulation as m3} from '../src/age-of-valor/simulation.mjs';
import * as m4 from '../src/age-of-valor/restore.mjs';
import {createResourceLedger as m5} from '../src/age-of-valor/resources.mjs';
import * as m6 from '../src/age-of-valor/status.mjs';
import {createAbilityExecutor as m7} from '../src/age-of-valor/ability.mjs';
import {createCombatScheduler as m8} from '../src/age-of-valor/scheduler.mjs';
import {createDodgeCommand as m9} from '../src/age-of-valor/dodge.mjs';
import {createGuardDrain as m10} from '../src/age-of-valor/guard-drain.mjs';
import {createPoiseTracker as m11} from '../src/age-of-valor/poise.mjs';
async function exercise(assert,M,digest){
 const [recovery,bound,controller,simulation,restore,ledger,status,ability,scheduler,dodge,guard,poise]=M;
 const identity={worldId:'world:1',profileId:'profile:1',sourceId:'player:1',worldEpoch:1,fixture:false};
 function lifecycle(mode='normal'){
  let owner={...identity,revision:1,alive:true},retired=0,created=0,requests=0,throwRead=false;
  const l=recovery.createCombatLifecycle({identity,readOwner:()=>{if(throwRead)throw Error('owner unavailable');return owner},retireSession:()=>{retired++},requestRespawn:q=>{requests++;owner={...owner,alive:true,revision:owner.revision+1};return {...q,...owner,accepted:true,safePlacement:true}},createSession:()=>{created++;return mode!=='partial'}});
  return {l,set:(x)=>{owner={...owner,...x}},fail:()=>{throwRead=true},counts:()=>[retired,created,requests].join(',')};
 }
 let f=lifecycle();assert.equal(f.l.observe().phase,'alive');f.set({alive:false});assert.equal(f.l.observe().phase,'uncertain');assert.equal(f.counts(),'1,0,0');f.l.observe();assert.equal(f.counts(),'1,0,0');
 f=lifecycle();f.l.observe();f.fail();assert.equal(f.l.observe().phase,'uncertain');assert.equal(f.counts(),'1,0,0');
 f=lifecycle();f.l.observe();f.set({alive:false,revision:2});assert.equal(f.l.observe().phase,'dead');f.set({revision:3});assert.equal(f.l.respawn().phase,'uncertain');assert.equal(f.counts(),'1,0,0');
 f=lifecycle();f.l.observe();f.set({alive:false,revision:2});f.l.observe();f.set({revision:3});assert.equal(f.l.observe().deathRevision,3);assert.equal(f.l.respawn().phase,'alive');assert.equal(f.counts(),'1,1,1');f.set({alive:false,revision:5});assert.equal(f.l.observe().phase,'dead');assert.equal(f.counts(),'2,1,1');
 f=lifecycle('partial');f.l.observe();f.set({alive:false,revision:2});f.l.observe();assert.equal(f.l.respawn().phase,'uncertain');assert.equal(f.counts(),'2,1,1');f.l.respawn();assert.equal(f.counts(),'2,1,1');
 const ctx={...identity,alive:true,playable:true,combatMode:true,creative:false,mounted:false,readOnly:false};
 const resourceOptions={maximum:{stamina:1000,mana:1000},initial:{stamina:800,mana:700},regeneration:{combat:{stamina:0,mana:0},exploration:{stamina:0,mana:0}},delayMs:{stamina:100,mana:100}};
 const statusOptions={registry:status.createStatusRegistry([]),worldEpoch:1,targetId:identity.sourceId,fixture:false};
 const abilityOptions={identity,registry:{get:()=>null},policies:{},readContext:()=>ctx,readSkills:()=>null,admit:()=>null,validateAim:()=>null,authorizePulse:()=>false};
 const ctl=controller({makeScheduler:scheduler,makeLedger:ledger,resourceOptions,definitions:{block:{cost:{stamina:0,mana:0}}},readContext:()=>ctx,authorize:()=>true,worldEpoch:1});
 const gd=guard({intervalMs:100,cost:100,breakMs:100,readState:()=>ctl.state().scheduler,charge:ctl.guardCharge});
 const ps=poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2});
 const st=status.createStatusSession(statusOptions),ab=ability(abilityOptions),sim=simulation({controller:ctl,guard:gd,poise:ps,status:st,ability:ab,readContext:()=>ctx,worldEpoch:1,consumeProposal:()=>({confirmed:true,accepted:true})});
 assert.ok(sim.request('block').ok);assert.equal(sim.close().closed,true);assert.equal(ctl.state().retired,true);assert.equal(ctl.state().resources.closed,true);assert.equal(ctl.request('block').ok,false);assert.equal(ctl.restoreResource({resource:'mana',amount:1,at:0}).ok,false);assert.equal(sim.close().closed,true);assert.equal(st.snapshot().closed,true);assert.equal(ab.snapshot().closed,true);
 const parts=()=>({ledger:ledger(resourceOptions),status:status.createStatusSession(statusOptions),ability:ability(abilityOptions)});
 const config={policy:'av:fixture'},settings={holdMs:350,leftHanded:false};
 const bind=(parts,d=digest)=>bound.bindCombatRestore({identity,revision:4,config,digest:d,...parts,settings,quiescent:true,makeEnvelope:restore.makeCombatRestoreEnvelope});
 const saved=await bind(parts());assert.equal(saved.balances.mana,700);
 const request={record:saved,identity,config,digest,restoreParts:restore.restoreCombatParts,options:{resourceOptions,statusOptions,abilityOptions,makeLedger:ledger,makeStatus:status.createStatusSession,makeAbility:ability}};
 assert.equal((await bound.restoreBoundCombat(request)).status,'restored');
 for(const p of ['ledger','status','ability']){const x=parts();let fail=false;try{await bind(x,async raw=>{x[p].close();return digest(raw)})}catch{fail=true}assert.ok(fail);}
 const x=parts();let fail=false;try{await bind(x,async raw=>{x.ledger.credit({sequence:1,expectedRevision:0,resource:'mana',amount:10});return digest(raw)})}catch{fail=true}assert.ok(fail);
 const mutable=JSON.parse(JSON.stringify(saved));assert.equal((await bound.restoreBoundCombat({...request,record:mutable,digest:async raw=>{mutable.balances.mana=999;return digest(raw)}})).status,'blocked');
 assert.equal((await bound.restoreBoundCombat({...request,minimumRevision:NaN})).status,'blocked');assert.equal((await bound.restoreBoundCombat({...request,minimumRevision:5})).status,'blocked');
 const id={...identity};assert.equal((await bound.restoreBoundCombat({...request,identity:id,digest:async raw=>{id.profileId='profile:2';return digest(raw)}})).status,'blocked');
 const restored=await bound.restoreBoundCombat(request);assert.equal(restored.ledger.snapshot().mana,700);assert.equal(restored.ledger.snapshot().stamina,800);
}
test('AV15 death authority, permanent controller retirement and async restore races',async()=>exercise(assert,[m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11],async raw=>'sha256:'+createHash('sha256').update(raw).digest('hex')));
