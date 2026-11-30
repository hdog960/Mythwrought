import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33,optionalOverlay33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34,archiveOverlay34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2803,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3896,-60,3496,{experimental:true,kind:'four',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,q=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan;
assert.ok(q);assert.equal(q.edge.from,wing.edge.to);assert.equal(q.edge.to,roomCatalog19(2)[5].id);
const get=(mainOpen,branchOpen,archiveOpen)=>archiveOverlay34(w,p,wing,q,{experimental:true,mainOpen,branchOpen,archiveOpen});assert.equal(get([0,1],false,true),null);assert.equal(get([0],true,true),null);assert.equal(archiveOverlay34(w,p,wing,{...q},{experimental:true}),null);
const key=v=>[v.x,v.y,v.z].join(','),bounds={L:Math.min(p.bounds.L,wing.bounds.L,q.bounds.L),R:Math.max(p.bounds.R,wing.bounds.R,q.bounds.R),F:Math.min(p.bounds.F,wing.bounds.F,q.bounds.F),B:Math.max(p.bounds.B,wing.bounds.B,q.bounds.B)};
function flood(view){const queue=[p.route[0]],seen=new Set([key(queue[0])]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<bounds.L||n.x>bounds.R||n.z<bounds.F||n.z>bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
const cases=[[[],false,false,0],[ [0],false,false,1],[[0,1],false,false,2],[[0,1],true,false,2],[[0,1],true,true,2],[[0,1,2],true,true,3]],reaches=[];
for(const [main,branch,archive,i] of cases){const view=get(main,branch,archive);assert.ok(view);const seen=flood(view);for(let j=0;j<4;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i);assert.equal(seen.has(key(wing.anchor)),branch);assert.equal(seen.has(key(q.anchor)),archive);reaches.push(seen.size);}
const base=optionalOverlay33(w,p,wing,{experimental:true,mainOpen:[0,1,2],branchOpen:true}),open=get([0,1,2],true,true),closed=get([0,1,2],true,false),door=new Set(q.door.map(key));
for(const c of compactOverlay33(w,p,{experimental:true,open:[0,1,2]}).changes)assert.equal(open.cell(c.x,c.y,c.z),base.cell(c.x,c.y,c.z));
for(const c of base.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of roomCatalog19(2)[5].cells)assert.equal(open.cell(q.anchor.x+c.x,q.anchor.y-1+c.y,q.anchor.z-c.z),c.material);
for(const v of q.route){assert.ok(open.cell(v.x,v.y-1,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');assert.equal(open.cell(v.x,v.y+1,v.z),'aw:air');}
for(const v of q.gate){assert.ok(closed.cell(v.x,v.y,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');}
for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of open.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
console.log(JSON.stringify({changes:q.changes,door:q.door.length,route:q.route.length,reaches}));
