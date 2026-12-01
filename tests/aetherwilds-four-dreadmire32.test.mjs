import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {deviceTrial23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
import {diagnoseSpine28,spineOverlay28} from '../src/aetherwilds/natural-spine-twentyeight.mjs';
import {spineController30} from '../src/aetherwilds/spine-interaction-thirty.mjs';
import {spineBody29,spineSweep29} from '../src/aetherwilds/spine-interaction-twentynine.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2700,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseSpine28(w,-2232,-63,88,{experimental:true,kind:'four',rotation:1}).plan;assert.ok(p);assert.equal(p.biome,'dreadmire');assert.equal(p.roomIds.length,4);
const all=[0,1,2],views=Array.from({length:4},(_,i)=>spineOverlay28(w,p,{experimental:true,open:all.slice(0,i)}));assert.ok(views.every(Boolean));
const key=v=>[v.x,v.y,v.z].join(','),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
function flood(view){const q=[p.route[0]],seen=new Set([key(q[0])]);for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<p.bounds.L||n.x>p.bounds.R||n.z<p.bounds.F||n.z>p.bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}return seen;}
const reaches=views.map(flood);for(let i=0;i<4;i++)for(let j=0;j<4;j++)assert.equal(reaches[i].has(key(p.anchors[j])),j<=i);
const original=roomCatalog19(3);original[1]=deviceTrial23(3);for(let i=0;i<4;i++)for(const c of original[i].cells)assert.equal(views[3].cell(p.anchors[i].x-c.z,p.anchors[i].y-1+c.y,p.anchors[i].z+c.x),c.material);
for(const d of views[3].devices)assert.ok(reaches[1].has(key(d.approach)));
const controller=spineController30(w,p,{experimental:true,revision:32});assert.ok(controller);let state=controller.snapshot();const event=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision}),gate=i=>({...event(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1]});
assert.equal(controller.advance(state,gate(1)),null);state=controller.advance(state,gate(0));assert.ok(state);assert.equal(controller.advance(state,gate(1)),null);
for(let i=0;i<3;i++){const d=views[3].devices[i];state=controller.advance(state,{...event(),kind:'puzzle',device:d.id,position:d.approach,origin:{...center(d.approach),y:d.approach.y+1.5},target:{...center(d.interaction),y:d.interaction.y+.5},action:d.action,cueObserved:true,tick:i+1,weightObserved:true,weight:1});assert.ok(state,d.id);}
assert.ok(state.puzzle.complete);for(let i=1;i<3;i++){state=controller.advance(state,gate(i));assert.ok(state);}assert.deepEqual(state.open,all);
const closed=spineBody29(w,p,{experimental:true}),open=spineBody29(w,p,{experimental:true,open:all});let gateSweeps=0,approachSweeps=0;
for(const g of views[0].gates){const a=center(g.cells[0]),s={...a,x:a.x-1},t={...a,x:a.x+1};for(const width of [.4,.6,.9])for(const dy of [0,.4,.8]){const u={...s,y:s.y+dy},v={...t,y:t.y+dy};assert.equal(spineSweep29(closed,u,v,{width}),false);assert.equal(spineSweep29(closed,v,u,{width}),false);assert.ok(spineSweep29(open,u,v,{width}));assert.ok(spineSweep29(open,v,u,{width}));gateSweeps+=4;}}
const stop=p.route.findIndex(v=>v.x===p.anchors[0].x&&v.z===p.anchors[0].z);assert.ok(stop>0);for(let i=1;i<=stop;i++){assert.ok(spineSweep29(closed,center(p.route[i-1]),center(p.route[i])));assert.ok(spineSweep29(closed,center(p.route[i]),center(p.route[i-1])));approachSweeps+=2;}
assert.ok(controller.close(state));console.log(JSON.stringify({volume:p.volume,carved:p.carved,lined:p.lined,reaches:reaches.map(v=>v.size),gateSweeps,approachSweeps,actions:3}));
