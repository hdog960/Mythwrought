import assert from 'node:assert/strict';
import {physicalDungeon25,continuousSweep25,gateIntent25,deviceMesh25,observedDeviceStep25} from '../src/aetherwilds/physical-interaction-twentyfive.mjs';
import {puzzleStart22} from '../src/aetherwilds/puzzles-twentytwo.mjs';
let checks=0,gates=0,sweeps=0,vertices=0,triangles=0,bytes=0,actions=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const solutions=[[2,0,1],[1,2,0],[0,1],[0,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
for(let b=0;b<6;b++){const closed=physicalDungeon25(b),open=physicalDungeon25(b,closed.layout.gates.map(g=>g.id));
 for(const g of closed.layout.gates){const i=Math.floor(g.path.length/2),c=g.path[i],p=g.path[i-1],n=g.path[i+1],pos=(v,y=1)=>({x:v.x+.5,y,z:v.z+.5});
 for(const y of [1,1.13,1.71,2.19]){eq(continuousSweep25(closed,pos(p,y),pos(c,y)),false);eq(continuousSweep25(closed,pos(n,y),pos(c,y)),false);sweeps+=2;}
 ok(continuousSweep25(open,pos(p),pos(c)));ok(continuousSweep25(open,pos(c),pos(n)));eq(continuousSweep25(open,pos(c),pos(c,3)),false);sweeps+=3;
 eq(gateIntent25(closed,g.id,g.from,g.to,2),null);eq(gateIntent25(open,g.id,g.to,g.from,2),null);eq(gateIntent25(open,g.id,g.from,g.to,2).expectedRevision,2);gates++;
 }
 for(const d of closed.layout.devices){const m=deviceMesh25(closed,d.id);ok(m);eq(m.vertices.length,m.faces*24);eq(m.indices.length,m.faces*6);eq(m.materials.length,m.faces*4);
 for(let j=0;j<m.indices.length;j+=3){const a=m.indices[j]*6,c=m.indices[j+1]*6,e=m.indices[j+2]*6,v=m.vertices,u=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]],w=[v[e]-v[a],v[e+1]-v[a+1],v[e+2]-v[a+2]],cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
 eq(cross[0]*v[a+3]+cross[1]*v[a+4]+cross[2]*v[a+5],1);triangles++;}
 vertices+=m.vertices.length/6;bytes+=m.bytes;}
 let state=puzzleStart22(b,25);for(let i=0;i<solutions[b].length;i++){const d=closed.layout.devices[solutions[b][i]],e={room:state.room,dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision,device:d.id,position:d.approach,origin:{x:d.approach.x+.5,y:d.approach.y+1.5,z:d.approach.z+.5},target:{x:d.interaction.x+.5,y:d.interaction.y+.5,z:d.interaction.z+.5},action:d.action,cueObserved:true,tick:i+1,weightObserved:true,weight:1};
 eq(observedDeviceStep25(closed,state,{...e,origin:{...e.origin,x:e.origin.x+2}}),null);eq(observedDeviceStep25(closed,state,{...e,target:{...e.target,y:99}}),null);const next=observedDeviceStep25(closed,state,e);ok(next,'device '+b+':'+i);state=next;actions++;}
 eq(state.complete,true);
}console.log(JSON.stringify({checks,gates,sweeps,vertices,triangles,bytes,actions}));
