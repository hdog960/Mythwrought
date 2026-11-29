import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
function qualify(api,core,assert){
 let count=0;const ck=(ok,label)=>{assert(ok,label);count++};
 const scope="world:42:player:1";const ids=core.religions.map(r=>r.id);
 ck(api.catalog.length===8,"catalog");
 ck(new Set(api.catalog.flatMap(p=>p.benefits[4].map(b=>b.metric))).size===16,"distinct metrics");
 ck(new Set(api.catalog.flatMap(p=>p.rewards.map(r=>r.id))).size===24,"distinct rewards");
 ck(new Set(api.catalog.map(p=>p.prayer.id)).size===8,"distinct prayers");
 for(const p of api.catalog){
  ck(Object.isFrozen(p)&&Object.isFrozen(p.benefits[4][0]),"immutable policy");
  ck(p.activities.every(a=>core.religions.find(r=>r.id===p.covenant).activities.includes(a)),"activity identity");
  ck(p.benefits[0].length===0&&p.benefits.slice(1).every(a=>a.every(b=>b.basisPoints<=1000)),"bounded benefits");
  ck(p.prayer.costUnits>0&&p.prayer.cooldownSeconds>=45&&p.prayer.durationSeconds<p.prayer.cooldownSeconds,"bounded prayer");
  for(let i=0;i<5;i++){
   const s=api.validate({...api.initial(scope),core:core.snapshot({...core.initial(scope),active:p.covenant,records:[{id:p.covenant,joins:1,devotion:core.thresholds[i]}]})});
   ck(JSON.stringify(api.blessings(s))===JSON.stringify(p.benefits[i]),"rank blessing");
   ck(api.rewards(s).length===p.rewards.filter(r=>i>=r.rank).length,"rank rewards");
   ck(!!api.prayerPlan(s)===(i>=2),"prayer rank");ck(!!api.trialPlan(s)===(i>=2),"trial rank");ck(!!api.offeringPlan(s)===(i>=1),"offering rank");
  }
 }
 let s=api.initial(scope),a=ids[0],b=ids[1];
 ck(api.blessings(s).length===0&&api.rewards(s).length===0&&api.prayerPlan(s)===null&&api.offeringPlan(s)===null&&api.trialPlan(s)===null,"unaffiliated no benefits");
 const discovery=(id,seq)=>({scope,channel:"discovery",covenant:id,sequence:seq,kind:"shrine"});
 const identity=x=>x, authorize=()=>true;
 s=api.discover(s,discovery(a,1),identity).state;s=api.discover(s,discovery(b,2),identity).state;
 ck(!api.switchTo(s,a).changed,"switch authority");s=api.switchTo(s,a,authorize).state;
 const event=(sequence,target,patch={})=>({scope,covenant:a,activity:"smithing",sequence,tick:10,joinEpoch:1,quality:3,target,committed:true,...patch});
 ck(!api.earn(s,event(1,"t1")).changed,"no authority");ck(!api.earn(s,event(1,"t1",{committed:false}),identity).changed,"not committed");
 ck(!api.earn(s,event(2,"t2"),identity).changed,"gap");ck(!api.earn(s,event(1,"t1",{scope:"wrong"}),identity).changed,"scope");
 let r=api.earn(s,event(1,"t1"),identity);ck(r.credited===20,"first");s=r.state;
 ck(!api.earn(s,event(1,"t1"),identity).changed,"replay");
 r=api.earn(s,event(2,"t1"),identity);ck(r.credited===0&&r.state.core.cursors.activity===2,"duplicate target consumed");s=r.state;
 for(const [seq,target] of [[3,"t2"],[4,"t3"]]){r=api.earn(s,event(seq,target),identity);ck(r.credited===20,"budget grant");s=r.state}
 r=api.earn(s,event(5,"t4"),identity);ck(r.credited===0&&r.reason==="budget-or-rank-cap","cap");s=r.state;
 s=api.switchTo(s,b,authorize).state;ck(api.blessings(s).length===0,"no previous blessing stack");s=api.switchTo(s,a,authorize).state;
 r=api.earn(s,event(6,"t5"),identity);ck(r.reason==="inactive-or-old-allegiance","old join epoch");s=r.state;
 r=api.earn(s,event(7,"t5",{joinEpoch:2}),identity);ck(r.credited===0,"switch no reset");s=r.state;
 ck(!api.earn(s,event(8,"t5",{joinEpoch:2,tick:9}),identity).changed,"clock regression");
 r=api.earn(s,event(8,"t1",{joinEpoch:2,tick:600}),identity);ck(r.credited===20&&r.state.window===1,"new window");s=r.state;
 r=api.earn(s,event(9,"t6",{joinEpoch:2,tick:600,quality:1}),identity);ck(r.credited===4,"quality low");s=r.state;
 ck(JSON.stringify(api.validate(JSON.parse(JSON.stringify(s))))===JSON.stringify(s),"snapshot roundtrip");
 ck(s.core.records.find(r=>r.id===a).devotion===84,"devotion preserved");
 for(const bad of [{...s,window:9},{...s,lastTick:-1},{...s,budgets:[{...s.budgets[0],used:61}]},{...s,budgets:[{...s.budgets[0],targets:["t1","t1"]}]},{...s,budgets:[s.budgets[0],s.budgets[0]]}]){
  let denied=false;try{api.validate(bad)}catch{denied=true}ck(denied,"corrupt budget denied")
 }
 return count;
}
test('rank policies and bounded devotion receipts',()=>assert.equal(qualify(covenantPolicies,divinity,(ok,msg)=>assert.ok(ok,msg)),261));
