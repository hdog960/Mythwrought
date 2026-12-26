// Offline controls only. Stock combat in the existing test arena, simulated DOM notifications.
import test from 'node:test';
import assert from 'node:assert/strict';
import {arena} from './mobs/fixture.mjs';
import {FIXED_STEP} from '../src/mobs/engine.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {approachRisk,selectRetreat,trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';

function harness(t,status){
  const messages=[],inputs=[];
  const pose={x:-1.3,feet:-34,z:.5,onGround:true,creative:false};
  const env={
    window:{__mythwroughtTest:{mobStatus:status,m5ObservedPose:()=>({...pose}),setOrientation(){}}},
    document:{getElementById:()=>({dataset:{renderedFrames:'20'}}),dispatchEvent:e=>inputs.push(e.type)},
    MutationObserver:class {observe(){} takeRecords(){return messages.splice(0);}},
    KeyboardEvent:class {constructor(type){this.type=type;}},
    requestAnimationFrame:()=>1
  };
  for(const [name,value] of Object.entries(env)){
    const original=globalThis[name];globalThis[name]=value;
    t.after(()=>{if(original===undefined)delete globalThis[name];else globalThis[name]=original;});
  }
  return {player:trackShopPlayer(),pose,inputs,message:textContent=>messages.push({addedNodes:[{textContent}]})};
}

test('actual live mob health in the arena, then a real melee hit before any seat change',t=>{
  const hits=[],point=[-1.3,-34,.5];
  const session=createLiveMobSession({world:arena(),seed:179,storage:{getItem:()=>null,setItem(){throw Error('write');}},
    resident:()=>true,biomeAt:()=>'cave',skyAt:()=>.4,caveAt:()=>true,playerAt:()=>point,onPlayerDamage:e=>hits.push(e)});
  t.after(()=>session.dispose());
  const {player}=harness(t,()=>session.status());
  const roster=()=>session.drawEntities().map(({id,species,state,position})=>({id,species:species.id,state,position}));
  session.advance(FIXED_STEP);
  assert.equal(player.read().health,100);
  assert.equal(player.read().incident,undefined);
  assert.equal(approachRisk(roster(),[point]),undefined);
  const id=session.engine.spawn('goblin',[-2.5,-34,.5]);
  for(let i=0;i<160&&!hits.length;i++)session.advance(FIXED_STEP);
  assert.deepEqual(hits,[{health:93,amount:7,down:false}]);
  const hit=player.read().incident;
  assert.deepEqual([hit.reason,hit.prior,hit.health],['player-health-loss',100,93]);
  assert.equal(approachRisk(roster(),[point]).id,id);
  assert.equal(approachRisk(roster(),[[7,-34,.5]]),undefined);
});

test('both exact synchronous spawn messages survive a recovery and an unrelated later status',t=>{
  let health=100;
  const {player,pose,message}=harness(t,()=>({health}));
  health=4;
  assert.equal(player.read().incident.reason,'player-health-loss');
  health=100;
  Object.assign(pose,{x:.5,z:.5});
  assert.equal(player.read().incident.reason,'player-health-loss');
  message('Returned to a safe surface near spawn (prototype void recovery)');
  message('CREATURE ENCOUNTER · returned safely to spawn');
  message('other status');
  const fault=player.read().incident;
  assert.equal(fault.reason,'player-respawn');
  assert.match(fault.respawn.message,/CREATURE ENCOUNTER/);
  assert.equal(fault.loss.health,4);
  assert.deepEqual(player.read().incident,fault);
});

test('risk distinguishes active hostile, distant, passive, idle outside reach and dormant',()=>{
  const stop=[[0,0,0]],g={species:'goblin',state:'active',position:[0,0,7.9]};
  assert.equal(approachRisk([g],stop).reason,'hostile-near-route');
  for(const change of [{position:[8,0,0]},{species:'deer'},{state:'idle'},{state:'dormant',position:[0,0,1]}])
    assert.equal(approachRisk([{...g,...change}],stop),undefined);
});

test('retreat uses only pre-cleared two-step paths with the original protected owners',()=>{
  const left=[[7,6,8],[6,6,8]],right=[[9,6,8],[10,6,8]];
  const plan={counter:[8,6,8],aside:left,ranked:[left,right],owners:[{key:'0,0'}],
    point:[6.5,6,8.5],protectedKeys:['0,0']};
  const roster=[{id:'control',species:'goblin',state:'active',position:[-1,6,8.5]}];
  assert.equal(selectRetreat(plan,[]).plan,plan);
  const option=selectRetreat(plan,roster);
  assert.equal(option.plan.aside,right);
  assert.deepEqual(option.plan.point,[10.5,6,8.5]);
  assert.deepEqual(option.plan.protectedKeys,plan.protectedKeys);
  assert.equal(selectRetreat({...plan,ranked:[left]},roster).plan,undefined);
  assert.equal(selectRetreat({...plan,protectedKeys:['-1,0']},roster).plan,undefined);
  assert.equal(selectRetreat(plan,[{...roster[0],position:[8.5,6,8.5]}]).risk.reason,'hostile-near-route');
  assert.equal(plan.aside,left);
});

test('stock walk releases forward immediately on damage, no new stop credited',async t=>{
  let health=100;
  const {player,inputs}=harness(t,()=>({health}));
  const frames=[];
  globalThis.requestAnimationFrame=f=>frames.push(f);
  const result=walkStockStopBatch({evaluate:(fn,args)=>fn(args)},[[3,-34,.5]],0,null,false,player);
  frames.shift()();
  health=93;
  frames.shift()();
  const {completed,blocked}=await result;
  assert.deepEqual(inputs,['keydown','keyup']);
  assert.deepEqual(completed,[]);
  assert.equal(blocked.incident.reason,'player-health-loss');
});
