import assert from 'node:assert/strict';
import {regionalDevices23,regionalDeviceStep23} from '../src/aetherwilds/regional-devices-twentythree.mjs';
import {regionalReach23} from '../src/aetherwilds/sealed-regional-twentythree.mjs';
import {puzzle22,puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,devices=0,actions=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const key=(x,y,z)=>[x,y,z].join(','),solutions=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
for(let b=0;b<6;b++){
 const a=regionalDevices23(b),p=puzzle22(b);ok(a);eq(a.devices.length,3);
 const room=a.rooms.find(r=>r.id===a.trialRoom),m=new Set(a.cells.map(v=>key(v.x,v.y,v.z)));
 for(const g of a.gates)for(const v of g.cells)m.add(key(v.x,v.y,v.z));
 const safe=new Set(a.cells.filter(v=>v.y===0&&!m.has(key(v.x,1,v.z))&&!m.has(key(v.x,2,v.z))).map(v=>key(v.x,1,v.z)));
 const q=[key(room.entry.x,room.entry.y,room.entry.z)],seen=new Set(q);
 for(let i=0;i<q.length;i++){const [x,y,z]=q[i].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(x+dx,y,z+dz);if(safe.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}}
 for(const d of a.devices){ok(seen.has(key(d.approach.x,d.approach.y,d.approach.z)));ok(m.has(key(d.interaction.x,d.interaction.y,d.interaction.z)));devices++;}
 eq(regionalReach23(a,[],room.id),[room.id]);eq(regionalReach23(a,a.gates.map(g=>g.id),room.id),a.rooms.map(r=>r.id));
 let s=puzzleStart22(b,23);
 for(let i=0;i<solutions[b].length;i++){const d=a.devices[solutions[b][i]],e={room:p.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:s.revision,device:d.id,marker:d.marker,position:d.approach,hit:d.interaction,observedMaterial:p.material,action:d.action,cueObserved:true,tick:i+1,weightObserved:true,weight:1};eq(regionalDeviceStep23({...a},s,e),null);eq(regionalDeviceStep23(a,s,{...e,hit:{...e.hit,x:e.hit.x+1}}),null);const n=regionalDeviceStep23(a,s,e);ok(n);s=n;actions++;}
 eq(s.complete,true);
}
console.log(JSON.stringify({checks,devices,actions}));
