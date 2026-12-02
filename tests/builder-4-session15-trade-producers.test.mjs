import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder4Session15Trade} from '../src/building-pool/builder-4/session15-trade.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import {PACK_2_ASSETS} from '../src/block-packs/pack-2/definitions.mjs';
import {joineryShape} from '../src/block-packs/pack-2/joinery.mjs';
import {PACK3_ROOFING_ASSETS} from '../src/block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {createPack4Fixture} from '../src/block-packs/pack-4/fixture.mjs';
import {getShopFixture,SHOP_FAMILIES} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {validatePhysicalDescriptor,orientedParts,makePack5Fixture} from '../src/block-packs/pack-5/fixture.mjs';
import {getResidentialFurniture,RESIDENTIAL_FAMILIES} from '../src/block-packs/pack-5/residential-furnishings.mjs';
const key=p=>p.join(','),shift=(b,p)=>b.map((v,i)=>v+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7),full=b=>JSON.stringify(b)==='[0,0,0,1,1,1]';
test('Builder 4 S15 Alderbrine and Fernfolio originals commercial five-pack source producers and static fixture and door clearance',()=>{
 const rows=[];
 for(const b of getBuilder4Session15Trade()){
  const map=new Map(b.voxels.map(v=>[key([v.x,v.y,v.z]),v])),solid=b.voxels.filter(v=>v.material.startsWith('pack1:')||v.material==='pack2:013').map(v=>[v.x,v.y,v.z]),ss=new Set(solid.map(key)),g=[],f4=createPack4Fixture(solid),f5=makePack5Fixture([...SHOP_FAMILIES,...RESIDENTIAL_FAMILIES]);for(const p of solid)f5.setSupport(p);
  let roof=0,roofBoxes=0,solidComp=0,inter=0,doorComp=0,pairComp=0,pc4=0,pc5=0,doors=0,mounts=0;
  for(const v of b.voxels){if(v.material.startsWith('pack1:'))assert.ok(CORE_MASONRY.find(x=>x.roster===+v.material.slice(6))?.collision.boxes.some(full));if(v.material==='pack2:013')assert.ok(PACK_2_ASSETS.find(x=>x.roster===13)?.boxes.some(full));if(v.material.startsWith('pack3:')){const q=PACK3_ROOFING_ASSETS.find(x=>x.roster===+v.material.slice(6));assert.ok(q?.boxes.some(x=>x[1]===0&&x[3]>x[0]&&x[5]>x[2]));assert.equal(map.get(key([v.x,v.y-1,v.z]))?.material,'pack2:013');roof++;roofBoxes+=q.boxes.length;}}
  for(const v of b.voxels.filter(v=>/^pack[45]:/.test(v.material))){
   const at=[v.x,v.y,v.z];let boxes;
   if(v.material.startsWith('pack4:')){const q=pack4BuilderPlacement({at,asset:v.material,orientation:v.orientation});assert.ok(q.physical.hasRealPhysicalGeometry&&!q.physical.registeredInLiveGame);if(q.supportAt){assert.ok(ss.has(key(q.supportAt)));mounts++;}assert.ok(f4.place(q.at,q.candidateId,q.rotation).ok);boxes=[...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,at));pc4++;}
   else{const q=(v.material==='pack5:084'?getResidentialFurniture(v.material,v.physicalVariant):getShopFixture(v.material,v.physicalVariant));assert.ok(validatePhysicalDescriptor(q));assert.ok(ss.has(key([v.x,v.y-1,v.z])));mounts++;assert.ok(f5.place(v.material,at,0,v.physicalVariant).ok);boxes=orientedParts(q).flatMap(p=>[...p.boxes,...p.collisionBoxes].map(bb=>shift(bb,p.cell.map((x,i)=>x+at[i]))));pc5++;}
   for(const a of boxes)for(const p of solid){solidComp++;assert.ok(!overlap(a,[...p,...p.map(x=>x+1)]));}
   for(const prev of g)for(const a of boxes)for(const c of prev){inter++;assert.ok(!overlap(a,c));}g.push(boxes);
  }
  const os=b.openings.filter(o=>o.doorSymbol),rotation=o=>(b.category==='butcher'?0:1),shape=(o,open)=>joineryShape(67,{rotation:rotation(o),variant:'standard',open});
  for(const o of os)for(const open of [false,true]){const d=shape(o,open);assert.equal(d.open,open);doors++;for(const bb of d.boxes){const a=shift(bb,[o.x,o.y,o.z]);for(const p of solid){doorComp++;assert.ok(!overlap(a,[...p,...p.map(x=>x+1)]));}for(const prev of g)for(const c of prev){doorComp++;assert.ok(!overlap(a,c));}}}
  for(let i=0;i<os.length;i+=2){const a=os[i],c=os[i+1];assert.equal(Math.abs(a.x-c.x)+Math.abs(a.z-c.z),1);assert.equal(rotation(a),rotation(c));for(const oa of [false,true])for(const oc of [false,true])for(const aa of shape(a,oa).boxes)for(const cc of shape(c,oc).boxes){pairComp++;assert.ok(!overlap(shift(aa,[a.x,a.y,a.z]),shift(cc,[c.x,c.y,c.z])));}}
  const snap=f4.save(),restored=createPack4Fixture(solid);assert.equal(restored.restore(snap),pc4);assert.deepEqual(restored.save(),snap);
  rows.push([b.id,roof,roofBoxes,pc4,pc5,mounts,solidComp,inter,doorComp,doors,pairComp]);
 }
 assert.deepEqual(rows,[["r2:butcher:temperate:small:02",559,5031,27,2,10,1388028,180321,34368,4,36],["r2:bookshop:enchanted-forest:small:03",678,6102,29,4,13,2494932,399225,43536,4,36]]);
});