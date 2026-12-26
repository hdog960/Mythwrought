// Read-only offline observer controls. No browser launches, installed evidence or writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {arena} from './mobs/fixture.mjs';
import {FIXED_STEP} from '../src/mobs/engine.mjs';
import {createLiveMobSession} from '../src/mobs/live-game.mjs';
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {checkCustomer} from '../tools/civilization/bakery-duty-watch.mjs';

const seed=29265, phase='before-cold-counter';
const healthy={health:100,elapsed:.09};
const refused=reason=>error=>error.dutyRefusal?.reason===reason && error.dutyRefusal.phase===phase &&
  error.dutyRefusal.decision==='fresh-candidate-required' && error.dutyRefusal.reusable===false;

function observer(t) {
  const state={mob:null,lease:true,pose:{seed,creative:false,x:.5,feet:7,z:.5},messages:[],reads:0};
  const game={mobStatus:()=>state.mob,m5ObservedPose:()=>({...state.pose}),
    ordinarySettlementStatus:()=>({saveLease:state.lease})};
  const env={window:{__mythwroughtTest:game},document:{querySelector:()=>({textContent:state.text}),
    getElementById:()=>({dataset:{renderedFrames:'1'}})},
    MutationObserver:class { observe(){} takeRecords(){return state.messages.splice(0);} },
    requestAnimationFrame:fn=>{state.frame=fn;}};
  for(const [key,value] of Object.entries(env)){
    const old=globalThis[key]; globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
  }
  const player=trackShopPlayer();
  state.handle={evaluate:async(fn,args)=>{
    state.reads++;
    state.before?.(state.reads);
    return fn(player,args);
  }};
  state.guard=()=>checkCustomer(state.handle,seed,phase);
  return state;
}

test('initial null mob session waits at spawn and accepts the first actual full reading',async t=>{
  const s=observer(t);
  s.before=n=>{if(n===2)s.mob=healthy;};
  const r=await s.guard();
  assert.deepEqual([r.reads,r.sample.health,r.sample.elapsed,r.sample.customer],[2,100,.09,s.pose]);
});

test('ready on arrival uses one read even at zero game time',async t=>{
  const s=observer(t);
  s.mob={health:100,elapsed:0};
  assert.equal((await s.guard()).reads,1);
});

for(const [label,change,reason] of [
  ['status before HP',s=>s.text='CREATURE ENCOUNTER — returned safely to spawn','player-respawn'],
  ['overwritten recovery',s=>s.messages.push({addedNodes:[{textContent:'Returned to a safe surface near spawn (prototype void recovery)'}]}),'player-respawn'],
  ['lost lease',s=>s.lease=false,'save-lease-lost'],
  ['wrong world',s=>s.pose.seed++,'player-context-changed'],
  ['creative mode',s=>s.pose.creative=true,'player-context-changed'],
  ['first HP injured',s=>s.mob={health:93,elapsed:.09},'player-health-unverified'],
  ['dead',s=>s.mob={health:0,elapsed:.09},'player-down'],
  ['invalid session',s=>s.mob={},'player-health-unverified'],
  ['null HP',s=>s.mob={health:null,elapsed:0},'player-health-unverified'],
  ['NaN',s=>s.mob={health:NaN,elapsed:0},'player-health-unverified'],
  ['gap after initial health',s=>{s.mob=healthy;s.frame();s.mob=null;},'player-health-unverified'],
  ['injured first frame then healed',s=>{s.mob={health:93,elapsed:0};s.frame();s.mob=healthy;},'player-health-unverified'],
  ['respawn with full HP',s=>{s.mob=healthy;s.text='CREATURE ENCOUNTER · returned safely to the lightning rod';},'player-respawn']
]) test(label+' refuses without another retry',async t=>{
  const s=observer(t);
  s.before=n=>{if(n===2)change(s);if(n===3)s.mob=healthy;};
  await assert.rejects(s.guard(),refused(reason));
  assert.equal(s.reads,2);
});

test('stock melee damage latched on a frame between reads cannot become readiness',async t=>{
  const s=observer(t),hits=[];
  const session=createLiveMobSession({world:arena(),seed:179,storage:{getItem:()=>null,setItem(){throw Error('write');}},
    resident:()=>true,biomeAt:()=>'cave',skyAt:()=>.4,caveAt:()=>true,playerAt:()=>[-1.3,-34,.5],onPlayerDamage:e=>hits.push(e)});
  t.after(()=>session.dispose());
  session.advance(FIXED_STEP);
  s.mob=session.status();s.frame();
  session.engine.spawn('goblin',[-2.5,-34,.5]);
  for(let n=0;n<160&&!hits.length;n++)session.advance(FIXED_STEP);
  assert.deepEqual(hits,[{health:93,amount:7,down:false}]);
  s.mob=session.status();s.frame();
  await assert.rejects(s.guard(),refused('player-health-loss'));
});

test('warm, Save and post-cold guards still reject absent HP on the first observation',async t=>{
  const s=observer(t);
  for(const label of ['before-customer-approach','before-save','after-save','after-cold-counter'])
    await assert.rejects(checkCustomer(s.handle,seed,label),e=>e.dutyRefusal.reason==='player-health-unverified');
  assert.equal(s.reads,4);
});

test('missing forever and hung renderer both stop within the single wall deadline',async t=>{
  const s=observer(t), start=performance.now();
  await Promise.all([
    assert.rejects(s.guard(),refused('cold-health-timeout')),
    assert.rejects(checkCustomer({evaluate:()=>new Promise(()=>{})},seed,phase),refused('observer-unavailable'))
  ]);
  const elapsed=performance.now()-start;
  assert.ok(elapsed>=2950 && elapsed<4500,String(elapsed));
  assert.ok(s.reads>1);
});
