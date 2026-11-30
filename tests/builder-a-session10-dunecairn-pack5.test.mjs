import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession09} from '../src/building-pool/builder-a/session09-commerce.mjs';
import * as p2 from '../src/builder-assets/pack2.mjs';
import * as f from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
function qualify(bp,p2,f,shop,ok){
 const key=p=>p.join(','),at=v=>[v.x,v.y,v.z];
 const floors=bp.voxels.filter(v=>v.kind==='floor');
 const walls=bp.voxels.filter(v=>v.kind==='wall');
 const structure=p2.planPack2BuilderStructure([...floors,...walls].map(v=>({at:at(v),asset:v.material,orientation:'north'})),{maxCells:floors.length+walls.length});
 ok(structure.actualGeometry&&!structure.livePlaced&&!structure.saveWritten,'nonlive source contract');
 ok(structure.cells.length===floors.length+walls.length,'structural coverage');
 const byCell=new Map(structure.cells.map(c=>[key(c.at),c]));
 const families=shop.SHOP_FAMILIES;
 const fixture=f.makePack5Fixture(families),occupied=new Set(),choices=[],unresolved=[];
 const authored=bp.voxels.filter(v=>v.material.startsWith('pack5:'));
 const reserved=new Set(bp.voxels.filter(v=>!v.material.startsWith('pack5:')).map(v=>key(at(v))));
 for(const v of authored){
  const anchor=at(v),family=families.find(x=>x.symbolicId===v.material);
  ok(!!family,'missing actual fixture family');
  const variant=v.material==='pack5:086'?'ledger-service':'curio-arcade';
  const d=shop.SHOP_FIXTURES.find(x=>x.symbolicId===v.material&&x.variant===variant);
  ok(!!d&&f.validatePhysicalDescriptor(d),'invalid selected variant');
  const parts=f.orientedParts(d,0);
  let supported=true;
  for(const part of parts){
   const cell=part.cell.map((n,i)=>n+anchor[i]),below=[cell[0],cell[1]-1,cell[2]],base=byCell.get(key(below));
   // Require an actual full upper face at the precise floor cell, not a symbolic proxy.
   const solid=!!base&&base.asset==='pack2:013'&&base.shape.boxes.some(b=>b[0]===0&&b[2]===0&&b[3]===1&&b[4]===1&&b[5]===1);
   if(!solid||reserved.has(key(cell))||occupied.has(key(cell)))supported=false;
  }
  if(!supported){unresolved.push({at:anchor,ref:v.material,variant,reason:'missing full-face physical support or occupied physical cell'});continue}
  for(const part of parts){const c=part.cell.map((n,i)=>n+anchor[i]);fixture.setSupport([c[0],c[1]-1,c[2]]);occupied.add(key(c));}
  const placed=fixture.place(v.material,anchor,0,variant);ok(placed.ok,'fixture placement failure');ok(fixture.cell(anchor)?.variant===variant,'variant readback mismatch');
  for(const part of parts)for(const b of part.collisionBoxes){const c=part.cell.map((n,i)=>n+anchor[i]);const box=b.map((n,i)=>n+c[i%3]);ok(fixture.collides(box),'missing actual collider');}
  choices.push({at:anchor,ref:v.material,variant,rotation:0,orientationStatus:'provisional north',cells:placed.cells});
 }
 const snapshot=fixture.snapshot();ok(fixture.restore(snapshot),'restore failed');ok(JSON.stringify(snapshot)===JSON.stringify(fixture.snapshot()),'restore changed snapshot');
 return {id:bp.id,pack2Cells:structure.cells.length,pack2Boxes:structure.worldBoxes.length,floors:floors.length,walls:walls.length,pack5Requested:authored.length,pack5Placed:choices.length,choices,unresolved,pack2Assets:[...new Set(structure.cells.map(c=>c.asset))]};
}
test('S10 Dunecairn actual Pack2 structural plan and Pack5 commercial fixture assembly',()=>{for(const bp of getBuilderASession09()){const out=qualify(bp,p2,f,shop,(x,m)=>assert.ok(x,m));assert.equal(out.unresolved.length,0);}});
