// SE8: deterministic isolated balance scenarios; not actual exploration or approved tuning.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivalState,stepSurvival} from '../src/age-of-endurance/state.mjs';
import {newExposure,stepExposure} from '../src/age-of-endurance/exposure.mjs';
const context={active:true,visible:true,creative:false,environmentKnown:true};
function activity(s,seconds,kind,start=s.lastEndMs??0){
 for(let i=0;i<seconds;i++){
  const r=stepSurvival(s,{...context,sessionId:s.sessionId,expectedRevision:s.revision,activity:kind,startMs:start+i*1000,endMs:start+(i+1)*1000},true);
  assert.equal(r.ok,true);s=r.state;
 }return s;
}
function thermal(s,seconds,tempDeciC,coverRays=0,immersionPermille=0){
 const start=s.lastEndMs??0;let result;
 for(let i=0;i<seconds;i++){
  result=stepExposure(s,{...context,sessionId:s.sessionId,expectedRevision:s.revision,environmentRevision:'fixture-temperature',geometryRevision:'fixture-cover',tempDeciC,coverRays,immersionPermille,startMs:start+i*1000,endMs:start+(i+1)*1000},true);
  assert.equal(result.ok,true);s=result.state;
 }return result;
}
test('20 active minutes: idle, walking, strenuous mixed workload',()=>{
 let s=createSurvivalState('mixed');s=activity(s,480,'idle');s=activity(s,480,'walk');s=activity(s,240,'strenuous');
 assert.equal(s.food,77200);assert.equal(s.water,65200);assert.equal(s.revision,1200);
 console.log('SE8_MIXED_20_MIN',JSON.stringify({food:s.food,water:s.water}));
});
test('walking and strenuous first depletion time, without health effects',()=>{
 for(const [kind,seconds,food] of [['walk',3334,33320],['strenuous',1819,36335]]){
  let s=activity(createSurvivalState(kind),seconds-1,kind);assert.ok(s.water>0);s=activity(s,1,kind);
  assert.equal(s.water,0);assert.equal(s.food,food);assert.equal('health' in s,false);
  console.log('SE8_FIRST_EMPTY',JSON.stringify({kind,seconds,food:s.food,water:s.water}));
 }
});
test('long offline gap and hidden/creative time do not charge the next active second',()=>{
 let s=activity(createSurvivalState('pause'),600,'walk');const start=s.lastEndMs;
 for(const flags of [{active:false},{visible:false},{creative:true}]){
  const r=stepSurvival(s,{...context,...flags,sessionId:s.sessionId,expectedRevision:s.revision,activity:'strenuous',startMs:start,endMs:start+1000},true);assert.equal(r.state,s);
 }
 const next=activity(s,1,'walk',start+12*3600000);assert.equal(next.food,s.food-20);assert.equal(next.water,s.water-30);
});
test('candidate hot warning timing and cover mitigation',()=>{
 let s=newExposure('hot');let r=thermal(s,192,450);assert.equal(r.heatWarning,'normal');r=thermal(r.state,1,450);assert.equal(r.heatWarning,'warning');assert.equal(r.state.heat,25090);
 const covered=thermal(newExposure('covered'),193,450,5);assert.equal(covered.state.heat,12545);assert.equal(covered.heatWarning,'normal');
 console.log('SE8_HEAT',JSON.stringify({seconds:193,open:r.state.heat,covered:covered.state.heat}));
});
test('candidate wet cold severe threshold and neutral recovery',()=>{
 let r=thermal(newExposure('cold'),187,-100,0,1000);assert.equal(r.coldWarning,'warning');r=thermal(r.state,1,-100,0,1000);assert.equal(r.coldWarning,'severe');assert.equal(r.state.cold,75200);
 const recovered=thermal(r.state,376,200);assert.equal(recovered.state.cold,0);assert.equal(recovered.coldWarning,'normal');
 console.log('SE8_COLD',JSON.stringify({severeSeconds:188,recoverySeconds:376}));
});
