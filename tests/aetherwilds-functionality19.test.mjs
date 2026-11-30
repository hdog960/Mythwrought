import assert from 'node:assert/strict';
import {roomCatalog19,dungeonTraversal19,trialObjectives19,trialPreview19,peacefulWorkRoute19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES} from '../src/aetherwilds/civilization-ten.mjs';
let checks=0,rooms=0,positions=0,edges=0,trialSteps=0,workSteps=0;const work=[],unmapped=[];
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++){
 const layout=dungeonTraversal19(b),catalog=roomCatalog19(b);ok(layout,'layout '+b);eq(layout.rooms.length,12);eq(layout.transitions.length,15);
 for(const r of layout.rooms){const a=catalog.find(q=>q.id===r.id),solid=new Set(a.cells.map(c=>[c.x,c.y,c.z].join(',')));eq(r.route[0],a.entrances[0]);eq(r.route.at(-1),a.entrances[1]);
 for(let i=0;i<r.route.length;i++){const {x,y,z}=r.route[i];ok(solid.has([x,y-1,z].join(',')));ok(!solid.has([x,y,z].join(','))&&!solid.has([x,y+1,z].join(',')));if(i){const q=r.route[i-1];eq(Math.abs(x-q.x)+Math.abs(z-q.z),1);eq(y,q.y);}}
 rooms++;positions+=r.route.length;}
 for(const e of layout.transitions){ok(catalog.some(r=>r.id===e.from));ok(catalog.some(r=>r.id===e.to));edges++;}
 const objectives=trialObjectives19(b),room=catalog[1].id;eq(objectives.length,3);let state=Object.freeze({room,index:0,revision:0});
 for(const o of objectives){const event={room,dimension:'aetherwilds_v1',resident:true,expectedRevision:state.revision,objective:o.id,position:o.position};
 eq(trialPreview19(b,state,{...event,resident:false}),null);eq(trialPreview19(b,state,{...event,expectedRevision:state.revision+1}),null);eq(trialPreview19(b,state,{...event,position:{...o.position,x:o.position.x+1}}),null);
 const next=trialPreview19(b,state,event);ok(next);eq(next.index,state.index+1);eq(next.revision,state.revision+1);eq(trialPreview19(b,next,event),null);eq(next.kind,next.index===3?'request-owner-trial-verification':'candidate-trial-progress');state=next;trialSteps++;}
}
for(const role of [...PEACEFUL_ROLES,...RAIDER_ROLES]){const r=peacefulWorkRoute19(role.id,{resident:true,biome:'elderwood'});if(!r){unmapped.push(role.id);continue;}eq(r.intent.kind,role.action);eq(r.requiresOwner,true);eq(r.route.at(-1),r.station.approach);eq(peacefulWorkRoute19(role.id,{resident:true,biome:'elderwood',threat:true}),null);eq(peacefulWorkRoute19(role.id,{resident:false,biome:'elderwood'}),null);workSteps+=r.route.length;work.push(role.id);}
eq(work.length,5);eq(unmapped.length,13);
console.log(JSON.stringify({checks,rooms,positions,edges,trialSteps,workSteps,work,unmapped}));
