import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivalState,validSurvivalState,stepSurvival,CANDIDATE_RATES} from '../src/age-of-endurance/state.mjs';
const obs=(s,extra={})=>({sessionId:s.sessionId,expectedRevision:s.revision,active:true,creative:false,visible:true,environmentKnown:true,activity:'walk',startMs:0,endMs:1000,...extra});
test('historical neutral defaults and disabled by default',()=>{
  const s=createSurvivalState('s'); assert.equal(s.food,100000); assert.equal(s.water,100000); assert.equal(stepSurvival(s,obs(s)).state,s); assert.equal(validSurvivalState(s),true);
});
test('active activity rates and immutability',()=>{
  const s=createSurvivalState('s'); for(const [activity,[f,w]] of Object.entries(CANDIDATE_RATES)){const n=stepSurvival(s,obs(s,{activity}),true).state;assert.equal(n.food,100000-f);assert.equal(n.water,100000-w);assert.equal(n.revision,1);assert.equal(Object.isFrozen(n),true);} assert.equal(s.food,100000);
});
test('fractional intervals conserve depletion',()=>{
  const s=createSurvivalState('s'); let n=s; for(let i=0;i<100;i++)n=stepSurvival(n,obs(n,{startMs:i*10,endMs:(i+1)*10}),true).state; const full=stepSurvival(s,obs(s),true).state; for(const k of ['food','water','foodCarry','waterCarry'])assert.equal(n[k],full[k]);
});
test('paused, hidden, creative and unknown contexts freeze',()=>{
  const s=createSurvivalState('s'); for(const extra of [{active:false},{visible:false},{creative:true},{environmentKnown:false},{activity:'toString'},{activity:undefined},{creative:undefined}]){const r=stepSurvival(s,obs(s,extra),true);assert.equal(r.ok,false);assert.equal(r.state,s);}
});
test('bad intervals and stale identity deny',()=>{
  const s=createSurvivalState('s'); for(const extra of [{endMs:0},{endMs:1001},{startMs:-1},{endMs:NaN},{endMs:0.5},{sessionId:'other'},{expectedRevision:1}])assert.equal(stepSurvival(s,obs(s,extra),true).ok,false);
});
test('replay and overlap deny, gap not charged',()=>{
  const s=createSurvivalState('s'), o=obs(s), n=stepSurvival(s,o,true).state;assert.equal(stepSurvival(n,o,true).ok,false);assert.equal(stepSurvival(n,obs(n,{startMs:999,endMs:1001}),true).ok,false);const resumed=stepSurvival(n,obs(n,{startMs:100000,endMs:101000}),true).state;assert.equal(resumed.food,n.food-20);assert.equal(resumed.water,n.water-30);
});
test('bounded saturation and no severe penalties',()=>{
  const s={...createSurvivalState('s'),food:1,water:1};const n=stepSurvival(s,obs(s),true).state;assert.equal(n.food,0);assert.equal(n.water,0);assert.equal(n.foodCarry,0);assert.equal(n.waterCarry,0);assert.equal('health' in n,false);
});
test('malformed state and invalid session rejected',()=>{
  assert.throws(()=>createSurvivalState(''));const s=createSurvivalState('s');for(const extra of [{food:NaN},{water:-1},{food:100001},{foodCarry:1000},{revision:-1},{version:2},{lastEndMs:-1}])assert.throws(()=>stepSurvival({...s,...extra},obs(s),true));
});
test('restart isolation and revision exhaustion',()=>{
  const s=createSurvivalState('old'), n=createSurvivalState('new');assert.equal(stepSurvival(n,obs(s),true).ok,false);const max={...s,revision:Number.MAX_SAFE_INTEGER};assert.equal(stepSurvival(max,obs(max),true).ok,false);
});
