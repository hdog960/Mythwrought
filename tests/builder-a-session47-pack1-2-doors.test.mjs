import test from 'node:test';
import {getBuilderASession46} from '../src/building-pool/builder-a/session46-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import * as m from '../src/block-packs/pack-1/core-masonry.mjs';
import {planPairedEntrance} from '../src/building-pool/builder-a/session12-paired-entrance.mjs';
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



function run(){let assertions=0;const ok=(v,m)=>{assertions++;if(!v)throw Error(m)};const rows=[];for(const bp of getBuilderASession46()){const deck=qualifyDeck(bp,p2,m,ok);const d=planPairedEntrance(bp,p2,{radius:.28,height:1.78});ok(d.openClear&&d.closedBlocks&&d.largestClosedProjectedGap<.56,'door');rows.push({deck,door:{openClear:d.openClear,closedBlocks:d.closedBlocks,largestClosedProjectedGap:d.largestClosedProjectedGap}})}return {assertions,rows}}
test('S47 actual Pack1/2 and paired entrances',()=>run());
