import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33,optionalOverlay33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {branchBody35,branchSweep35,branchPassage35} from '../src/aetherwilds/branch-interaction-thirtyfive.mjs';
const key=v=>[v.x,v.y,v.z].join(','),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
for(const [b,seed,x,y,z,rotation,side] of [[0,2911,3912,-60,-680,1,1],[3,2700,-2232,-63,88,1,1],[5,2800,1224,-64,-3416,1,-1]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true});
 const {reason,plan:q}=diagnoseOptional33(w,p,a,{experimental:true,side,offset:2});assert.ok(q,reason);assert.equal(q.edge.from,p.roomIds[2]);assert.equal(q.edge.to,roomCatalog19(b)[4].id);
 const get=(mainOpen,branchOpen)=>optionalOverlay33(w,p,q,{experimental:true,mainOpen,branchOpen});assert.equal(get([0],true),null);
 const base=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),closed=get([0,1],false),open=get([0,1],true),last=get([0,1,2],true);assert.ok(closed&&open&&last);
 const bounds={L:Math.min(p.bounds.L,q.bounds.L),R:Math.max(p.bounds.R,q.bounds.R),F:Math.min(p.bounds.F,q.bounds.F),B:Math.max(p.bounds.B,q.bounds.B)};
 function flood(view){const queue=[p.route[0]],seen=new Set([key(queue[0])]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<bounds.L||n.x>bounds.R||n.z<bounds.F||n.z>bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
 const reaches=[];for(const [v,i,branch] of [[get([],false),0,false],[get([0],false),1,false],[closed,2,false],[open,2,true],[last,3,true]]){const seen=flood(v);for(let j=0;j<4;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i);assert.equal(seen.has(key(q.anchor)),branch);reaches.push(seen.size);}
 const door=new Set(q.door.map(key));for(const c of base.changes)if(!door.has(key(c)))assert.equal(last.cell(c.x,c.y,c.z),c.material);
 const rot=(u,v)=>{for(let i=0;i<rotation;i++)[u,v]=[-v,u];return [u,v];};
 for(const c of roomCatalog19(b)[4].cells){const [dx,dz]=rot(side*c.z,c.x);assert.equal(last.cell(q.anchor.x+dx,q.anchor.y-1+c.y,q.anchor.z+dz),c.material);}
 for(const c of a.cells)assert.equal(last.cell(c.x,c.y,c.z),c.material);
 for(const c of last.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(last.cell(c.x,c.y,c.z),c.material);}
 const req={plan:p,variant:'compact-wing',wing:q,approach:a,open:[0,1],branchOpen:true},body=branchBody35(w,req,{experimental:true}),shut=branchBody35(w,{...req,branchOpen:false},{experimental:true});assert.ok(body&&shut);
 const i=q.route.findIndex(v=>key(v)===key(q.gate[0])),start=center(q.route[i-1]),end=center(q.route[i+1]);let sweeps=0;
 for(const width of [.4,.6,.9]){assert.equal(branchSweep35(shut,start,end,{width}),false);assert.ok(branchSweep35(body,start,end,{width}));assert.ok(branchPassage35(body,'crossing',start,end,{width}));sweeps+=2;for(let j=1;j<q.route.length;j++){assert.ok(branchSweep35(body,center(q.route[j-1]),center(q.route[j]),{width}));assert.ok(branchSweep35(body,center(q.route[j]),center(q.route[j-1]),{width}));sweeps+=2;}}
 console.log(JSON.stringify({seed,changes:q.changes,route:q.route.length,door:q.door.length,protected:a.cells.length,reaches,sweeps}));
}
