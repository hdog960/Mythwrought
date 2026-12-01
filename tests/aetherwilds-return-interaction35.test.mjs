import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseOptional33,optionalOverlay33} from '../src/aetherwilds/compact-optional-thirtythree.mjs';
import {diagnoseArchive34,archiveOverlay34} from '../src/aetherwilds/compact-archive-thirtyfour.mjs';
import {diagnoseReturn35,returnOverlay35} from '../src/aetherwilds/archive-return-thirtyfive.mjs';
import {diagnoseFoldedSanctum35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {branchBody35,branchSweep35,branchPassage35} from '../src/aetherwilds/branch-interaction-thirtyfive.mjs';
const key=v=>[v.x,v.y,v.z].join(','),center=v=>({x:v.x+.5,y:v.y,z:v.z+.5});
const w=createComposedWorld(createAetherwildsProvider({worldSeed:2803,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,3896,-60,3496,{experimental:true,kind:'four',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),wing=diagnoseOptional33(w,p,a,{experimental:true,side:1,offset:2}).plan,archive=diagnoseArchive34(w,p,wing,a,{experimental:true,gap:5}).plan;
const {reason,plan:q}=diagnoseReturn35(w,p,wing,archive,a,{experimental:true,side:-1,offset:2,clearance:3,width:1});assert.ok(q,reason);assert.equal(q.edge.from,archive.edge.to);assert.equal(q.edge.to,p.roomIds[2]);
const get=(mainOpen,branchOpen,archiveOpen,returnOpen)=>returnOverlay35(w,p,wing,archive,q,{experimental:true,mainOpen,branchOpen,archiveOpen,returnOpen});assert.equal(get([0,1],true,false,true),null);assert.equal(get([0,1],false,true,true),null);
const bounds={L:Math.min(p.bounds.L,wing.bounds.L,archive.bounds.L,q.bounds.L),R:Math.max(p.bounds.R,wing.bounds.R,archive.bounds.R,q.bounds.R),F:Math.min(p.bounds.F,wing.bounds.F,archive.bounds.F,q.bounds.F),B:Math.max(p.bounds.B,wing.bounds.B,archive.bounds.B,q.bounds.B)};
function flood(view,start=p.route[0],blocked=new Set()){const queue=[start],seen=new Set([key(start)]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<bounds.L||n.x>bounds.R||n.z<bounds.F||n.z>bounds.B||seen.has(key(n))||blocked.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
const reaches=[];for(const [main,branch,ar,ret,i] of [[[],false,false,false,0],[[0],false,false,false,1],[[0,1],false,false,false,2],[[0,1],true,false,false,2],[[0,1],true,true,false,2],[[0,1],true,true,true,2],[[0,1,2],true,true,true,3]]){const view=get(main,branch,ar,ret);assert.ok(view);const seen=flood(view);for(let j=0;j<4;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i,'primary');assert.equal(seen.has(key(wing.anchor)),branch,'crossing');assert.equal(seen.has(key(archive.anchor)),ar,'archive');reaches.push(seen.size);}
const open=get([0,1],true,true,true),closed=get([0,1],true,true,false),blocked=new Set([key(wing.gate[0]),key(archive.gate[0])]);
assert.ok(flood(open,p.anchors[2],blocked).has(key(archive.anchor)),'independent alternate connection');assert.equal(flood(closed,p.anchors[2],blocked).has(key(archive.anchor)),false);
const base=archiveOverlay34(w,p,wing,archive,{experimental:true,mainOpen:[0,1],branchOpen:true,archiveOpen:true}),door=new Set(q.door.map(key));
for(const c of [...compactOverlay33(w,p,{experimental:true,open:[0,1]}).changes,...optionalOverlay33(w,p,wing,{experimental:true,mainOpen:[0,1],branchOpen:true}).changes,...base.changes])if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),base.cell(c.x,c.y,c.z));
for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
for(const c of open.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
const req={plan:p,variant:'compact-archive',approach:a,open:[0,1],wing,archive,returnPlan:q,branchOpen:true,archiveOpen:true,returnOpen:true};let sweeps=0,passes=0;
function qualify(w,r,kind,g,closedReq){
 const c=branchBody35(w,closedReq,{experimental:true}),o=branchBody35(w,r,{experimental:true});assert.ok(c&&o);
 const v=g.gate[0],i=g.route.findIndex(vv=>key(vv)===key(v));assert.ok(i>0);const start=center(g.route[i-1]),end=center(g.route[i+1]);
 for(const width of [.4,.6,.9]){assert.equal(branchSweep35(c,start,end,{width}),false);assert.equal(branchSweep35(c,end,start,{width}),false);assert.ok(branchSweep35(o,start,end,{width}));assert.ok(branchSweep35(o,end,start,{width}));sweeps+=4;
 assert.equal(branchPassage35(c,kind,start,end,{width}),null);assert.equal(branchPassage35(o,kind,end,start,{width}),null);assert.ok(branchPassage35(o,kind,start,end,{width}));passes++;}
 for(let j=1;j<g.route.length;j++)for(const width of [.4,.6,.9]){assert.ok(branchSweep35(o,center(g.route[j-1]),center(g.route[j]),{width}));assert.ok(branchSweep35(o,center(g.route[j]),center(g.route[j-1]),{width}));sweeps+=2;}
}
qualify(w,req,'crossing',wing,{...req,branchOpen:false,archiveOpen:false,returnOpen:false});
qualify(w,req,'archive',archive,{...req,archiveOpen:false,returnOpen:false});
qualify(w,req,'return',q,{...req,returnOpen:false});
const pw=createComposedWorld(createAetherwildsProvider({worldSeed:2701,isolatedCandidate:true}),{expandedMorphology:true}),pp=diagnoseCompact33(pw,-712,-60,-680,{experimental:true,kind:'three',rotation:3}).plan,pa=reserveCompactApproach33(pw,pp,{experimental:true}),ps=diagnoseFoldedSanctum35(pw,pp,pa,{experimental:true,side:1,offset:2}).plan,pr={plan:pp,variant:'folded-sanctum',approach:pa,open:[0,1],wing:ps,sanctumOpen:true};
qualify(pw,pr,'sanctum',ps,{...pr,sanctumOpen:false});
console.log(JSON.stringify({returnChanges:q.changes,door:q.door.length,route:q.route.length,reaches,sweeps,passes}));
