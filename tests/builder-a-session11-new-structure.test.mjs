import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession11} from '../src/building-pool/builder-a/session11-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import * as m from '../src/block-packs/pack-1/core-masonry.mjs';
function qualifyDeck(bp,p2,m,ok){
 const key=v=>v.join(','),at=v=>[v.x,v.y,v.z],full=b=>b.join(',')==='0,0,0,1,1,1';
 const fixed=new Map(bp.voxels.map(v=>[key(at(v)),v]));
 const oak=bp.voxels.filter(v=>v.material==='pack2:013');
 const plan=p2.planPack2BuilderStructure(oak.map(v=>({at:at(v),asset:v.material,orientation:0})),{maxCells:oak.length});
 const map=new Map(plan.cells.map(v=>[key(v.at),v]));
 let wallContacts=0,deckWallContacts=0,deckSpanCells=0,floorContacts=0,windowLintelHold=0;
 for(const v of oak){const row=map.get(key(at(v)));ok(row?.shape.boxes.some(full),'not actual full oak cube');const below=fixed.get(key([v.x,v.y-1,v.z]));
  if(v.kind==='floor'){const base=m.CORE_MASONRY.find(q=>'pack1:'+String(q.roster).padStart(3,'0')===below?.material);ok(base?.collision.boxes.some(full),'floor missing full foundation');floorContacts++}
  if(v.kind==='wall'){if(below?.kind==='window'||!below){windowLintelHold++;}else{ok(map.get(key([v.x,v.y-1,v.z]))?.shape.boxes.some(full),'wall missing oak support');wallContacts++;}}
  if(v.kind==='roof'){ok(v.y===6,'wrong deck level');if(below?.kind==='wall'){ok(map.get(key([v.x,v.y-1,v.z]))?.shape.boxes.some(full),'deck missing full top bearing face');deckWallContacts++}else deckSpanCells++;}
 }
 return {id:bp.id,oakCells:plan.cells.length,actualBoxes:plan.worldBoxes.length,floorContacts,wallContacts,deckWallContacts,deckSpanCells,windowOrDoorLintelSpan:windowLintelHold};
}



function inspectSpansAndDoors(bp,p2,ok){
 const key=(x,z)=>x+','+z,k=(x,y,z)=>[x,y,z].join(',');
 const fixed=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v]));
 const floors=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>key(v.x,v.z)));
 const deck=bp.voxels.filter(v=>v.y===6&&v.kind==='roof');
 const available=new Set(deck.map(v=>key(v.x,v.z)));
 const oak=p2.resolvePack2BuilderAsset('pack2:013',0);
 ok(oak.shape.boxes.some(b=>b.join(',')==='0,0,0,1,1,1'),'deck full face');
 const q=[],dist=new Map();
 for(const v of deck)if(fixed.get(k(v.x,5,v.z))?.material==='pack2:013'){const p=key(v.x,v.z);dist.set(p,0);q.push([v.x,v.z]);}
 for(let i=0;i<q.length;i++){const [x,z]=q[i],d=dist.get(key(x,z));for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(x+dx,z+dz);if(available.has(n)&&!dist.has(n)){dist.set(n,d+1);q.push([x+dx,z+dz]);}}}
 ok(dist.size===available.size,'deck disconnected from vertical contacts');
 const histogram={};for(const n of dist.values())histogram[n]=(histogram[n]??0)+1;
 const intersects=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]&&a[i+3]>b[i]);
 const doors=[];
 for(const o of bp.openings.filter(o=>o.type==='entrance')){
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]],out=dirs.filter(([dx,dz])=>!floors.has(key(o.x+dx,o.z+dz))&&floors.has(key(o.x-dx,o.z-dz)));
  ok(out.length===1,'ambiguous entry orientation');
  const yaw=dirs.findIndex(d=>d[0]===out[0][0]&&d[1]===out[0][1]);
  const closed=p2.resolvePack2BuilderAsset(o.doorSymbol,yaw,{open:false}),opened=p2.resolvePack2BuilderAsset(o.doorSymbol,yaw,{open:true});
  ok(JSON.stringify(closed.shape.boxes)!==JSON.stringify(opened.shape.boxes),'door state shape unchanged');
  // Static central .5-cell-wide straight traversal probe, height 1.8; not a player collider or hinge-sweep assertion.
  const probe=yaw%2===0?[.25,0,0,.75,1.8,1]:[0,0,.25,1,.8+1,.75];
  const translate=(asset)=>[0,1].flatMap(y=>asset.shape.boxes.map(b=>b.map((n,i)=>n+(i%3===1?y:0))));
  const cb=translate(closed),ob=translate(opened);
  const blocked=cb.some(b=>intersects(b,probe)),clear=!ob.some(b=>intersects(b,probe));
  ok(blocked,'closed central probe did not hit leaf');
  for(let dy=0;dy<3;dy++)ok(!fixed.has(k(o.x,o.y+dy,o.z)),'source opening not vacant');
  doors.push({at:[o.x,o.y,o.z],yaw,closedBlocksProbe:blocked,openClearsProbe:clear,probe,closedBoxes:cb.length,openBoxes:ob.length,proposedTwoPanelOnly:true});
 }
 return {id:bp.id,deckConnected:dist.size,verticalContactCount:histogram[0],maxCardinalDistance:Math.max(...dist.values()),histogram,doors,openProbeFailures:doors.filter(d=>!d.openClearsProbe).length};
}
test('S11 new originals actual masonry/oak and span/door diagnostics',()=>{for(const bp of getBuilderASession11()){qualifyDeck(bp,p2,m,(x,msg)=>assert.ok(x,msg));inspectSpansAndDoors(bp,p2,(x,msg)=>assert.ok(x,msg));}});
