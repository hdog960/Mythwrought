import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {deviceTrial23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
import {diagnoseCompact33,compactOverlay33,startCompact33,advanceCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
const cases=[[1,2900,3896,-63,856,2,[1,2,0]],[2,2803,3896,-60,3496,3,[0,1]]],key=v=>[v.x,v.y,v.z].join(',');
for(const [b,seed,x,y,z,rotation,sol] of cases){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan;assert.ok(p);assert.equal(p.roomIds.length,4);assert.ok(p.volume<p.rectangularVolume);
 const all=[0,1,2],views=Array.from({length:4},(_,i)=>compactOverlay33(w,p,{experimental:true,open:all.slice(0,i)}));assert.ok(views.every(Boolean));
 const rot=(u,v)=>{for(let i=0;i<rotation;i++)[u,v]=[-v,u];return [u,v];};
 function flood(view){const q=[p.route[0]],seen=new Set([key(q[0])]);for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<p.bounds.L||n.x>p.bounds.R||n.z<p.bounds.F||n.z>p.bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}return seen;}
 const reaches=views.map(flood);for(let i=0;i<4;i++)for(let j=0;j<4;j++)assert.equal(reaches[i].has(key(p.anchors[j])),j<=i);
 const orig=roomCatalog19(b);orig[1]=deviceTrial23(b);for(let i=0;i<4;i++)for(const c of orig[i].cells){const [dx,dz]=rot(c.x,c.z);assert.equal(views[3].cell(p.anchors[i].x+dx,p.anchors[i].y-1+c.y,p.anchors[i].z+dz),c.material);}
 for(const c of views[3].changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.ok(c.old==='aw:air'||c.old===w.surface(c.x,c.z).stone);assert.equal(views[3].cell(c.x,c.y,c.z),c.material);}
 for(const d of views[3].devices)assert.ok(reaches[1].has(key(d.approach)));
 let state=startCompact33(w,p,33);assert.ok(state);const event=()=>({dimension:'aetherwilds_v1',resident:true,pending:false,expectedRevision:state.revision}),gate=i=>({...event(),kind:'gate',gate:i,from:p.roomIds[i],to:p.roomIds[i+1]});
 assert.equal(advanceCompact33(w,p,state,gate(1)),null);state=advanceCompact33(w,p,state,gate(0));assert.ok(state);assert.equal(advanceCompact33(w,p,state,gate(1)),null);
 for(let i=0;i<sol.length;i++){const d=views[3].devices[sol[i]];state=advanceCompact33(w,p,state,{...event(),kind:'puzzle',device:d.id,position:d.approach,hit:d.interaction,action:d.action,cueObserved:true,tick:i+1,weightObserved:true,weight:1});assert.ok(state,d.id);}
 assert.ok(state.puzzle.complete);for(let i=1;i<3;i++){state=advanceCompact33(w,p,state,gate(i));assert.ok(state);}assert.deepEqual(state.open,all);
 // The natural anchor remains exactly unchanged; preserve a connected external level approach.
 const anchor=p.route[0],q=[anchor],seen=new Set([key(anchor)]),prev=new Map();let far=anchor;
 for(let i=0;i<q.length;i++){const v=q[i];if(Math.abs(v.x-anchor.x)+Math.abs(v.z-anchor.z)>Math.abs(far.x-anchor.x)+Math.abs(far.z-anchor.z))far=v;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(Math.abs(n.x-anchor.x)>12||Math.abs(n.z-anchor.z)>12||seen.has(key(n))||(n.x>=p.bounds.L&&n.x<=p.bounds.R&&n.z>=p.bounds.F&&n.z<=p.bounds.B)||w.cell(n.x,n.y-1,n.z)==='aw:air'||w.cell(n.x,n.y,n.z)!=='aw:air'||w.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));prev.set(key(n),v);q.push(n);}}
 let approach=0;for(let v=far;v;v=prev.get(key(v))){for(const dy of [-1,0,1])assert.equal(views[3].cell(v.x,v.y+dy,v.z),w.cell(v.x,v.y+dy,v.z));approach++;}
 assert.ok(approach>1);
 console.log(JSON.stringify({b,volume:p.volume,rectangularVolume:p.rectangularVolume,carved:p.carved,lined:p.lined,reaches:reaches.map(v=>v.size),approach,actions:sol.length}));
}
