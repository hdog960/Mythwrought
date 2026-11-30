import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReservoir36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {diagnoseCouncil37,councilOverlay37} from '../src/aetherwilds/council-wing-thirtyseven.mjs';
import {regionalBranches36} from '../src/aetherwilds/regional-branches-thirtysix.mjs';
import {regionalComposite37} from '../src/aetherwilds/regional-composite-thirtyseven.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2911,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3912,-60,-680,{experimental:true,kind:'four',rotation:1}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,council=diagnoseCouncil37(w,p,res,a,{experimental:true,gap:5}).plan;
assert.ok(archive&&council);assert.equal(council.edge.from,res.edge.to);assert.equal(council.edge.to,roomCatalog19(0)[7].id);
const req={plan:p,variant:'compact-archive',approach:a,wing,archive,open:[0,1],branchOpen:true,archiveOpen:true},get=(r,ro,co)=>regionalComposite37(w,r,{experimental:true,reservoir:res,reservoirOpen:ro,council,councilOpen:co});
assert.equal(get(req,false,true),null);assert.equal(regionalComposite37(w,req,{experimental:true,reservoir:res,reservoirOpen:true,council:{...council},councilOpen:true}),null);
const key=v=>[v.x,v.y,v.z].join(',');
function flood(view){const queue=[p.route[0]],seen=new Set([key(queue[0])]),b=view.bounds;for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<b.L||n.x>b.R||n.z<b.F||n.z>b.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
const reaches=[];for(const [main,branch,ar,ro,co,i] of [[[],false,false,false,false,0],[[0],false,false,false,false,1],[[0,1],false,false,false,false,2],[[0,1],true,false,false,false,2],[[0,1],true,true,false,false,2],[[0,1],true,true,true,false,2],[[0,1],true,true,true,true,2],[[0,1,2],true,true,true,true,3]]){const view=get({...req,open:main,branchOpen:branch,archiveOpen:ar},ro,co);assert.ok(view);const seen=flood(view);for(let j=0;j<4;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i);assert.equal(seen.has(key(wing.anchor)),branch);assert.equal(seen.has(key(archive.anchor)),ar);assert.equal(seen.has(key(res.anchor)),ro);assert.equal(seen.has(key(council.anchor)),co);reaches.push(seen.size);}
const base=regionalBranches36(w,req,{experimental:true,reservoir:res,reservoirOpen:true}),open=get(req,true,true),closed=get(req,true,false),door=new Set(council.door.map(key));for(const c of base.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of roomCatalog19(0)[7].cells)assert.equal(open.cell(council.anchor.x-c.x,council.anchor.y-1+c.y,council.anchor.z+c.z),c.material,'original council');
for(const v of council.route){assert.ok(open.cell(v.x,v.y-1,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');assert.equal(open.cell(v.x,v.y+1,v.z),'aw:air');}
for(const v of council.gate){assert.ok(closed.cell(v.x,v.y,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');}
for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of open.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
console.log(JSON.stringify({changes:open.changes.length,council:council.changes,archive:archive.changes,route:council.route.length,door:council.door.length,reaches}));
