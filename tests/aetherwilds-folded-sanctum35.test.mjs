import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {diagnoseCompact33,compactOverlay33} from '../src/aetherwilds/compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from '../src/aetherwilds/compact-approach-thirtythree.mjs';
import {diagnoseFoldedSanctum35,foldedSanctumOverlay35} from '../src/aetherwilds/folded-sanctum-thirtyfive.mjs';
const key=v=>[v.x,v.y,v.z].join(',');
for(const [seed,x,y,z,rotation,side] of [[2900,-712,-63,424,3,1],[2701,-712,-60,-680,3,1]]){
 const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'three',rotation}).plan;assert.ok(p);assert.equal(p.biome,'prismatic-valley');
 const a=reserveCompactApproach33(w,p,{experimental:true});assert.ok(a);
 const {reason,plan:q}=diagnoseFoldedSanctum35(w,p,a,{experimental:true,side,offset:2});assert.ok(q,reason);assert.equal(q.edge.from,p.roomIds[2]);assert.equal(q.edge.to,roomCatalog19(4)[3].id);
 const get=(mainOpen,sanctumOpen)=>foldedSanctumOverlay35(w,p,q,{experimental:true,mainOpen,sanctumOpen});
 assert.equal(get([],true),null);assert.equal(get([0],true),null);assert.equal(foldedSanctumOverlay35(w,p,{...q},{experimental:true}),null);
 const base=compactOverlay33(w,p,{experimental:true,open:[0,1]}),closed=get([0,1],false),open=get([0,1],true);assert.ok(closed&&open);
 const bounds={L:Math.min(p.bounds.L,q.bounds.L),R:Math.max(p.bounds.R,q.bounds.R),F:Math.min(p.bounds.F,q.bounds.F),B:Math.max(p.bounds.B,q.bounds.B)};
 function flood(view){const queue=[p.route[0]],seen=new Set([key(queue[0])]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:v.x+dx,y:v.y,z:v.z+dz};if(n.x<bounds.L||n.x>bounds.R||n.z<bounds.F||n.z>bounds.B||seen.has(key(n))||view.cell(n.x,n.y-1,n.z)==='aw:air'||view.cell(n.x,n.y,n.z)!=='aw:air'||view.cell(n.x,n.y+1,n.z)!=='aw:air')continue;seen.add(key(n));queue.push(n);}}return seen;}
 const reaches=[];for(const [v,i,unlocked] of [[get([],false),0,false],[get([0],false),1,false],[closed,2,false],[open,2,true]]){const seen=flood(v);for(let j=0;j<3;j++)assert.equal(seen.has(key(p.anchors[j])),j<=i,'primary isolation');assert.equal(seen.has(key(q.anchor)),unlocked,'sanctum isolation');reaches.push(seen.size);}
 const door=new Set(q.door.map(key));for(const c of base.changes)if(!door.has(key(c)))assert.equal(open.cell(c.x,c.y,c.z),c.material);
 const rot=(u,v)=>{for(let i=0;i<rotation;i++)[u,v]=[-v,u];return [u,v];};
 for(const c of roomCatalog19(4)[3].cells){const [dx,dz]=rot(side*c.z,c.x);assert.equal(open.cell(q.anchor.x+dx,q.anchor.y-1+c.y,q.anchor.z+dz),c.material);}
 for(const v of q.route){assert.ok(open.cell(v.x,v.y-1,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');assert.equal(open.cell(v.x,v.y+1,v.z),'aw:air');}
 for(const v of q.gate){assert.ok(closed.cell(v.x,v.y,v.z)!=='aw:air');assert.equal(open.cell(v.x,v.y,v.z),'aw:air');}
 for(const c of a.cells)assert.equal(open.cell(c.x,c.y,c.z),c.material);
 for(const c of open.changes){assert.equal(w.cell(c.x,c.y,c.z),c.old);assert.equal(open.cell(c.x,c.y,c.z),c.material);}
 console.log(JSON.stringify({seed,baseVolume:p.volume,changes:q.changes,route:q.route.length,door:q.door.length,protected:a.cells.length,reaches}));
}
