import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseFoldedSanctum35,foldedSanctumOverlay35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
import {diagnosePrismaticWing37,prismaticComposite37} from '../src/aetherwilds/prismatic-wings-thirtyseven.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
for(const [seed,x,y,z,co,ro] of [[2900,-712,-63,424,-3,-4],[2701,-712,-60,-680,-4,2]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'three',rotation:3}).plan,a=reserveCompactApproach33(w,p,{experimental:true}),f=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side:1,offset:2}).plan;
 const c=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'crossing',side:-1,offset:co}).plan,r=diagnosePrismaticWing37(w,p,f,a,{experimental:true,kind:'reservoir',side:1,offset:ro}).plan;assert.ok(c&&r);
 const get=(main,san,cr,re)=>prismaticComposite37(w,p,f,a,[{plan:c,open:cr},{plan:r,open:re}],{experimental:true,mainOpen:main,sanctumOpen:san});
 assert.equal(get([0],false,true,false),null);assert.equal(get([0],false,false,true),null);assert.equal(prismaticComposite37(w,p,f,a,[{plan:c,open:false},{plan:c,open:false}],{experimental:true}),null);assert.equal(prismaticComposite37(w,p,f,a,[{plan:{...c},open:false}],{experimental:true}),null);
 const reaches=[];for(const [main,san,cr,re,i] of [[[],false,false,false,0],[[0],false,false,false,1],[[0,1],false,false,false,2],[[0,1],true,false,false,2],[[0,1],true,true,false,2],[[0,1],true,true,true,2]]){const v=get(main,san,cr,re);assert.ok(v);const q=[p.route[0]],seen=new Set([key(q[0])]),b=v.bounds;for(let k=0;k<q.length;k++){const u=q[k];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:u.x+dx,y:u.y,z:u.z+dz};if(n.x<b.L||n.x>b.R||n.z<b.F||n.z>b.B||seen.has(key(n))||v.cell(n.x,n.y-1,n.z)==='aw:air'||v.cell(n.x,n.y,n.z)!=='aw:air'||v.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));q.push(n);}}for(let j=0;j<3;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i);assert.equal(seen.has(key(f.anchor)),san);assert.equal(seen.has(key(c.anchor)),cr);assert.equal(seen.has(key(r.anchor)),re);reaches.push(seen.size);}
 const open=get([0,1],true,true,true),base=foldedSanctumOverlay35(w,p,f,{experimental:true,mainOpen:[0,1],sanctumOpen:true}),door=new Set([...c.door,...r.door].map(key));
 for(const v of [...compactOverlay33(w,p,{experimental:true,open:[0,1]}).changes,...base.changes])if(!door.has(key(v)))assert.equal(open.cell(v.x,v.y,v.z),base.cell(v.x,v.y,v.z));
 for(const [plan,side,kind] of [[c,-1,4],[r,1,6]]){for(const v of roomCatalog19(4)[kind].cells)assert.equal(open.cell(plan.anchor.x+v.x,plan.anchor.y-1+v.y,plan.anchor.z-side*v.z),v.material);for(const v of plan.route){assert.ok(open.cell(v.x,v.y-1,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');assert.equal(open.cell(v.x,v.y+1,v.z),'aw:air');}}
 for(const d of compactOverlay33(w,p,{experimental:true,open:[0,1]}).devices)for(const v of [...d.cells,d.approach,d.interaction,{...d.approach,y:d.approach.y+1},{...d.approach,y:d.approach.y-1}])assert.equal(open.cell(v.x,v.y,v.z),base.cell(v.x,v.y,v.z));
 for(const v of a.cells)assert.equal(open.cell(v.x,v.y,v.z),v.material);for(const v of open.changes){assert.equal(w.cell(v.x,v.y,v.z),v.old);assert.equal(open.cell(v.x,v.y,v.z),v.material);}
 console.log(JSON.stringify({seed,changes:open.changes.length,crossing:c.changes,reservoir:r.changes,routes:[c.route.length,r.route.length],reaches}));
}
