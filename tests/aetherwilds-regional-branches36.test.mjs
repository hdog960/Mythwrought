import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReturn35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {diagnoseReservoir36,reservoirOverlay36} from '../src/aetherwilds/reservoir-wing-thirtysix.mjs';
import {issuedOverlay36} from '../src/aetherwilds/return-staging-thirtysix.mjs';
import {regionalBranches36} from '../src/aetherwilds/regional-branches-thirtysix.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2803,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3896,-60,3496,{experimental:true,kind:'four',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan,ret=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1}).plan,res=diagnoseReservoir36(w,p,a,{experimental:true,side:1,offset:-4}).plan;
assert.ok(ret&&res);const req={plan:p,variant:'compact-return',approach:a,wing,archive,returnPlan:ret,open:[0,1],branchOpen:true,archiveOpen:true,returnOpen:true};
const get=(r,open)=>regionalBranches36(w,r,{experimental:true,reservoir:res,reservoirOpen:open});
assert.equal(regionalBranches36(w,req,{experimental:true,reservoir:{...res},reservoirOpen:true}),null);
assert.equal(get({...req,open:[0],branchOpen:false,archiveOpen:false,returnOpen:false},true),null);
const closed=get(req,false),open=get(req,true);assert.ok(closed&&open);
function flood(view,blocked=new Set()){const queue=[p.route[0]],seen=new Set([key(queue[0])]),b=view.bounds;for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<b.L||n.x>b.R||n.z<b.F||n.z>b.B||seen.has(key(n))||blocked.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
const reaches=[];for(const [main,branch,ar,rt,resOpen,i] of [[[],false,false,false,false,0],[[0],false,false,false,false,1],[[0,1],false,false,false,false,2],[[0,1],true,false,false,false,2],[[0,1],true,true,false,false,2],[[0,1],true,true,true,true,2],[[0,1,2],true,true,true,true,3]]){const view=get({...req,open:main,branchOpen:branch,archiveOpen:ar,returnOpen:rt},resOpen);assert.ok(view);const f=flood(view);for(let j=0;j<4;j++)assert.equal(f.has(key(p.anchors[j])),j<=i);assert.equal(f.has(key(wing.anchor)),branch);assert.equal(f.has(key(archive.anchor)),ar);assert.equal(f.has(key(res.anchor)),resOpen);reaches.push(f.size);}
const blocked=new Set([key(wing.gate[0]),key(archive.gate[0])]);assert.ok(flood(open,blocked).has(key(archive.anchor)));assert.equal(flood(get({...req,returnOpen:false},true),blocked).has(key(archive.anchor)),false);
const base=issuedOverlay36(w,req),door=new Set(res.door.map(key));for(const c of base.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of reservoirOverlay36(w,p,res,{experimental:true,mainOpen:[0,1],branchOpen:true}).changes)assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
console.log(JSON.stringify({changes:open.changes.length,reaches}));
