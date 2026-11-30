import assert from 'node:assert/strict';
import {occupationRoute20} from '../src/aetherwilds/occupation-twenty.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES} from '../src/aetherwilds/civilization-ten.mjs';
const prior=new Set(['aw:root-archivist','aw:leaf-weaver','aw:seed-trader','aw:canopy-healer','aw:sky-cartographer']);
let checks=0,positions=0;const passed=[],missing=[];
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(const r of [...PEACEFUL_ROLES,...RAIDER_ROLES].filter(r=>!prior.has(r.id))){
 const biome=r.kind==='peaceful'?'elderwood':'golden-savannah',o={resident:true,biome,targetVisible:true},v=occupationRoute20(r.id,o);
 if(!v){missing.push(r.id);continue;}eq(v.intent.kind,r.action);eq(v.requiresOwner,true);eq(occupationRoute20(r.id,{...o,resident:false}),null);eq(occupationRoute20(r.id,{...o,biome:'verdant-highlands'}),null);
 if(r.kind==='peaceful')eq(occupationRoute20(r.id,{...o,threat:true}),null);else eq(occupationRoute20(r.id,{...o,targetVisible:false}).intent.kind,'patrol');
 for(let n=1;n<v.route.length;n++){const a=v.route[n-1],b=v.route[n];eq(Math.abs(a.x-b.x)+Math.abs(a.z-b.z),1);eq(a.y,b.y);}
 positions+=v.route.length;passed.push({id:r.id,building:v.building,positions:v.route.length});
}
eq(passed.length+missing.length,13);ok(passed.length>=10);console.log(JSON.stringify({checks,positions,passed,missing}));
