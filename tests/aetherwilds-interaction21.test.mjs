import assert from 'node:assert/strict';
import {occupationPreview21,regionalTrial21,regionalTrialPreview21} from '../src/aetherwilds/interaction-twentyone.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES} from '../src/aetherwilds/civilization-ten.mjs';
import {peacefulWorkRoute19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {occupationRoute20} from '../src/aetherwilds/occupation-twenty.mjs';
let checks=0,actions=0,steps=0,trialVisits=0;const orders=[];
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(const r of [...PEACEFUL_ROLES,...RAIDER_ROLES]){
 const o={resident:true,biome:r.kind==='peaceful'?'elderwood':'golden-savannah',targetVisible:true},a=peacefulWorkRoute19(r.id,o)??occupationRoute20(r.id,o);
 const v={...o,dimension:'aetherwilds_v1',pending:false,revision:21,expectedRevision:21,building:a.building,interaction:r.action,position:a.route[0]};
 eq(occupationPreview21(r.id,{...v,pending:true}),null);eq(occupationPreview21(r.id,{...v,expectedRevision:20}),null);eq(occupationPreview21(r.id,{...v,building:'wrong'}),null);
 for(let n=0;n<a.route.length-1;n++){const q=occupationPreview21(r.id,{...v,position:a.route[n]});eq(q.kind,'candidate-workplace-step');eq(q.destination,a.route[n+1]);steps++;}
 const end={...v,position:a.route.at(-1)},q=occupationPreview21(r.id,end);eq(q.action,r.action);eq(q.expectedRevision,21);eq(occupationPreview21(r.id,{...end,interaction:'wrong'}),null);
 if(r.kind==='peaceful'){eq(occupationPreview21(r.id,{...end,threat:true}).destination,a.route.at(-2));eq(occupationPreview21(r.id,{...v,threat:true}).kind,'request-owner-refuge');}else{eq(occupationPreview21(r.id,{...end,targetVisible:false}).destination,a.route.at(-2));eq(occupationPreview21(r.id,{...v,targetVisible:false}).destination,a.route[1]);}actions++;
}
for(let b=0;b<6;b++){const a=regionalTrial21(b);orders.push(a.objectives.map(o=>o.id.split(':').at(-1)).join(''));let state={room:a.id,index:0,revision:21};
 for(const o of a.objectives){const e={room:a.id,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision,objective:o.id,position:o.position,observedMaterial:a.material};
 eq(regionalTrialPreview21(b,state,{...e,objective:'wrong'}),null);eq(regionalTrialPreview21(b,state,{...e,pending:true}),null);eq(regionalTrialPreview21(b,state,{...e,observedMaterial:'aw:air'}),null);
 const q=regionalTrialPreview21(b,state,e);ok(q);eq(q.index,state.index+1);eq(regionalTrialPreview21(b,q,e),null);state=q;trialVisits++;}
 eq(state.kind,'request-owner-regional-trial-verification');
}eq(new Set(orders).size,6);console.log(JSON.stringify({checks,actions,steps,trialVisits,orders}));
