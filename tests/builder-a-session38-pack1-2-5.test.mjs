import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession37} from '../src/building-pool/builder-a/session37-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import * as m from '../src/block-packs/pack-1/core-masonry.mjs';
import * as f from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
import * as workshop from '../src/block-packs/pack-5/workshop-fixtures.mjs';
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



function qualify(bp,p2,f,shop,workshop,ok){
 const key=p=>p.join(','),at=v=>[v.x,v.y,v.z];
 const floors=bp.voxels.filter(v=>v.kind==='floor');
 const walls=bp.voxels.filter(v=>v.kind==='wall');
 const structure=p2.planPack2BuilderStructure([...floors,...walls].map(v=>({at:at(v),asset:v.material,orientation:'north'})),{maxCells:floors.length+walls.length});
 ok(structure.actualGeometry&&!structure.livePlaced&&!structure.saveWritten,'nonlive source contract');
 ok(structure.cells.length===floors.length+walls.length,'structural coverage');
 const byCell=new Map(structure.cells.map(c=>[key(c.at),c]));
 const families=[...shop.SHOP_FAMILIES,...workshop.WORKSHOP_FAMILIES];
 const fixture=f.makePack5Fixture(families),occupied=new Set(),choices=[],unresolved=[];
 const authored=bp.voxels.filter(v=>v.material.startsWith('pack5:'));
 const reserved=new Set(bp.voxels.filter(v=>!v.material.startsWith('pack5:')).map(v=>key(at(v))));
 for(const v of authored){
  const anchor=at(v),family=families.find(x=>x.symbolicId===v.material);
  ok(!!family,'missing actual fixture family');
  const variant=({'pack5:086':'ledger-service','pack5:087':v.role==='bread-display'?'stepped-market-tray':'curio-arcade','pack5:088':'moonsteel-stake','pack5:089':'alchemists-spiral-stand','pack5:090':'ashstone-bake-oven'})[v.material];
  const d=[...shop.SHOP_FIXTURES,...workshop.WORKSHOP_FIXTURES].find(x=>x.symbolicId===v.material&&x.variant===variant);
  ok(!!d&&f.validatePhysicalDescriptor(d),'invalid selected variant');
  const specialist=['pack5:088','pack5:089','pack5:090'].includes(v.material);
  const rotation=specialist?[0,1,2,3].find(n=>{const [dx,dz]=[[0,1],[-1,0],[0,-1],[1,0]][n];return byCell.get(key([anchor[0]+dx,anchor[1]-1,anchor[2]+dz]))?.asset==='pack2:013'&&[0,1,2].every(y=>!reserved.has(key([anchor[0]+dx,anchor[1]+y,anchor[2]+dz]))&&!authored.some(w=>key(at(w))===key([anchor[0]+dx,anchor[1]+y,anchor[2]+dz]))); }):0;
  ok(rotation!==undefined,'no specialist front approach');
  const parts=f.orientedParts(d,rotation);
  if(specialist){const mesh=workshop.workshopBoxMesh(d,{rotation});ok(mesh.vertexCount>0&&mesh.triangles>0,'empty specialist mesh');ok(d.sourceOnly&&!d.integrated&&!d.craft&&!d.heat&&!d.liquid&&!d.inventory,'specialist gameplay leakage');}
  let supported=true;
  for(const part of parts){
   const cell=part.cell.map((n,i)=>n+anchor[i]),below=[cell[0],cell[1]-1,cell[2]],base=byCell.get(key(below));
   // Require an actual full upper face at the precise floor cell, not a symbolic proxy.
   const solid=!!base&&base.asset==='pack2:013'&&base.shape.boxes.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[4]===1&&b[5]===1);
   if(!solid||reserved.has(key(cell))||occupied.has(key(cell)))supported=false;
  }
  if(!supported){unresolved.push({at:anchor,ref:v.material,variant,reason:'missing full-face physical support or occupied physical cell'});continue}
  for(const part of parts){const c=part.cell.map((n,i)=>n+anchor[i]);fixture.setSupport([c[0],c[1]-1,c[2]]);occupied.add(key(c));}
  const placed=fixture.place(v.material,anchor,rotation,variant);ok(placed.ok,'fixture placement failure');ok(fixture.cell(anchor)?.variant===variant,'variant readback mismatch');
  for(const part of parts)for(const b of part.collisionBoxes){const c=part.cell.map((n,i)=>n+anchor[i]);const box=b.map((n,i)=>n+c[i%3]);ok(fixture.collides(box),'missing actual collider');}
  choices.push({at:anchor,ref:v.material,variant,rotation,orientationStatus:specialist?'clear adjacent approach, static only':'provisional north',cells:placed.cells});
 }
 const snapshot=fixture.snapshot();ok(fixture.restore(snapshot),'restore failed');ok(JSON.stringify(snapshot)===JSON.stringify(fixture.snapshot()),'restore changed snapshot');
 return {id:bp.id,pack2Cells:structure.cells.length,pack2Boxes:structure.worldBoxes.length,floors:floors.length,walls:walls.length,pack5Requested:authored.length,pack5Placed:choices.length,choices,unresolved,pack2Assets:[...new Set(structure.cells.map(c=>c.asset))]};
}

test('S38 actual S37 foundation, oak, specialist fixtures and static paired entrances',()=>{for(const bp of getBuilderASession37()){qualifyDeck(bp,p2,m,(x,msg)=>assert.ok(x,msg));const r=qualify(bp,p2,f,shop,workshop,(x,msg)=>assert.ok(x,msg));assert.deepEqual(r.unresolved,[]);assert.equal(r.pack5Requested,r.pack5Placed);const d=planPairedEntrance(bp,p2,{radius:.28,height:1.78});assert.ok(d.openClear&&d.closedBlocks&&d.largestClosedProjectedGap<.56);}});
