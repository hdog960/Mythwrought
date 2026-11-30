import assert from 'node:assert/strict';
import {deviceTrial23,deviceStep23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
import {markedTrial20} from '../src/aetherwilds/dungeon-function-twenty.mjs';
import {puzzle22,puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,devices=0,additions=0,actions=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const key=(x,y,z)=>[x,y,z].join(','),solutions=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
for(let b=0;b<6;b++){const a=deviceTrial23(b),old=markedTrial20(b);ok(a,'region '+b);eq(a.id,old.id);eq(a.devices.length,3);const m=new Map(a.cells.map(v=>[key(v.x,v.y,v.z),v.material]));
 for(const v of old.cells)eq(m.get(key(v.x,v.y,v.z)),v.material);
 const safe=new Set(a.cells.filter(v=>v.y===0&&!m.has(key(v.x,1,v.z))&&!m.has(key(v.x,2,v.z))).map(v=>key(v.x,1,v.z))),s0=a.entrances[0],q=[key(s0.x,s0.y,s0.z)],seen=new Set(q);
 for(let i=0;i<q.length;i++){const [x,y,z]=q[i].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(x+dx,y,z+dz);if(safe.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}}
 const end=a.entrances[1];ok(seen.has(key(end.x,end.y,end.z)));
 for(const d of a.devices){ok(seen.has(key(d.approach.x,d.approach.y,d.approach.z)));ok(m.has(key(d.interaction.x,d.interaction.y,d.interaction.z)));ok(Math.abs(d.interaction.x-d.approach.x)+Math.abs(d.interaction.z-d.approach.z)===1);devices++;}
 let state=puzzleStart22(b,23);const p=puzzle22(b);
 for(let n=0;n<solutions[b].length;n++){const d=a.devices[solutions[b][n]],e={room:p.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision,device:d.id,marker:d.marker,position:d.approach,hit:d.interaction,observedMaterial:p.material,action:d.action,cueObserved:true,tick:n+1,weightObserved:true,weight:1};
 eq(deviceStep23(b,state,{...e,hit:{x:999,y:2,z:0}}),null);eq(deviceStep23(b,state,{...e,device:'wrong'}),null);const next=deviceStep23(b,state,e);ok(next);state=next;actions++;}
 eq(state.complete,true);additions+=a.additions.length;
}
console.log(JSON.stringify({checks,devices,additions,actions}));
