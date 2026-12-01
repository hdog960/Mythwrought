import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33,optionalOverlay33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseReservoir36,reservoirOverlay36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
for(const [b,seed,x,y,z,rotation,side,offset] of [[0,2911,3912,-60,-680,1,1,-4],[2,2803,3896,-60,3496,3,1,-4],[3,2700,-2232,-63,88,1,1,-4],[5,2800,1224,-64,-3416,1,-1,-4]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation}).plan,a=reserveCompactApproach33(w,p,{experimental:true});
 const {reason,plan:q}=diagnoseReservoir36(w,p,a,{experimental:true,side,offset});assert.ok(q,reason);assert.equal(q.edge.from,p.roomIds[1]);assert.equal(q.edge.to,roomCatalog19(b)[6].id);
 const cross=diagnoseOptional33(w,p,a,{experimental:true,side,offset:2}).plan;assert.ok(cross);
 const get=(mainOpen,branchOpen)=>reservoirOverlay36(w,p,q,{experimental:true,mainOpen,branchOpen});assert.equal(get([0],true),null);
 const base=compactOverlay33(w,p,{experimental:true,open:[0,1,2]}),open=get([0,1,2],true);assert.ok(open);
 const door=new Set(q.door.map(key));for(const c of base.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
 for(const d of base.devices)for(const c of [...d.cells,d.approach,d.interaction,{...d.approach,y:d.approach.y+1},{...d.approach,y:d.approach.y-1}])assert.equal(open.cell(c.x,c.y,c.z),base.cell(c.x,c.y,c.z));
 const rot=(u,v)=>{for(let i=0;i<rotation;i++)[u,v]=[-v,u];return [u,v];};
 for(const c of roomCatalog19(b)[6].cells){const [dx,dz]=rot(side*c.z,c.x);assert.equal(open.cell(q.anchor.x+dx,q.anchor.y-1+c.y,q.anchor.z+dz),c.material);}
 for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
 for(const c of open.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
 const bounds={L:Math.min(p.bounds.L,q.bounds.L,cross.bounds.L),R:Math.max(p.bounds.R,q.bounds.R,cross.bounds.R),F:Math.min(p.bounds.F,q.bounds.F,cross.bounds.F),B:Math.max(p.bounds.B,q.bounds.B,cross.bounds.B)};
 const combine=(main,branch)=>{const v=get(main,branch),c=optionalOverlay33(w,p,cross,{experimental:true,mainOpen:main,branchOpen:branch});const m=new Map(v.changes.map(e=>[key(e),e.material]));for(const e of c.changes){assert.ok(!m.has(key(e))||m.get(key(e))===e.material,'wing conflict');m.set(key(e),e.material);}return {cell:(x,y,z)=>m.get([x,y,z].join(','))??v.cell(x,y,z)};};
 function flood(view){const queue=[p.route[0]],seen=new Set([key(queue[0])]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<bounds.L||n.x>bounds.R||n.z<bounds.F||n.z>bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
 const reaches=[];for(const [main,i,branch] of [[[],0,false],[[0],1,false],[[0,1],2,false],[[0,1],2,true],[[0,1,2],3,true]]){const seen=flood(combine(main,branch));for(let j=0;j<4;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i);assert.equal(seen.has(key(q.anchor)),branch);assert.equal(seen.has(key(cross.anchor)),branch);reaches.push(seen.size);}
 console.log(JSON.stringify({seed,changes:q.changes,route:q.route.length,door:q.door.length,reaches}));
}
