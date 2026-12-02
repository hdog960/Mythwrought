import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilder3Session04Commerce} from '../src/building-pool/builder-3/session04-commerce.mjs';
import {CORE_MASONRY} from '../src/block-packs/pack-1/core-masonry.mjs';
import {PACK_2_ASSETS} from '../src/block-packs/pack-2/definitions.mjs';
import {joineryShape} from '../src/block-packs/pack-2/joinery.mjs';
import {PACK3_ROOFING_ASSETS} from '../src/block-packs/pack-3/roofing-materials.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {createPack4Fixture} from '../src/block-packs/pack-4/fixture.mjs';
import {getShopFixture,SHOP_FAMILIES} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {validatePhysicalDescriptor,orientedParts,makePack5Fixture} from '../src/block-packs/pack-5/fixture.mjs';
const key=p=>p.join(','),shift=(b,p)=>b.map((v,i)=>v+p[i%3]),overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-7),full=b=>JSON.stringify(b)==='[0,0,0,1,1,1]';
test('B3 S05 Rimewillow/Mossgrain original commercial five-pack source producers and static fixture and door clearance',()=>{
 const rows=[];
 for(const b of getBuilder3Session04Commerce()){
  const map=new Map(b.voxels.map(v=>[key([v.x,v.y,v.z]),v])),solid=b.voxels.filter(v=>v.material.startsWith('pack1:')||v.material==='pack2:013').map(v=>[v.x,v.y,v.z]),ss=new Set(solid.map(key)),g=[],f4=createPack4Fixture(solid),f5=makePack5Fixture(SHOP_FAMILIES);for(const p of solid)f5.setSupport(p);
  let roof=0,roofBoxes=0,solidComp=0,inter=0,doorComp=0,pairComp=0,pc4=0,pc5=0,doors=0,mounts=0;
  for(const v of b.voxels){if(v.material.startsWith('pack1:'))assert.ok(CORE_MASONRY.find(x=>x.roster===+v.material.slice(6))?.collision.boxes.some(full));if(v.material==='pack2:013')assert.ok(PACK_2_ASSETS.find(x=>x.roster===13)?.boxes.some(full));if(v.material.startsWith('pack3:')){const q=PACK3_ROOFING_ASSETS.find(x=>x.roster===+v.material.slice(6));assert.ok(q?.boxes.some(x=>x[1]===0&&x[3]>x[0]&&x[5]>x[2]));assert.equal(map.get(key([v.x,v.y-1,v.z]))?.material,'pack2:013');roof++;roofBoxes+=q.boxes.length;}}
  for(const v of b.voxels.filter(v=>/^pack[45]:/.test(v.material))){
   const at=[v.x,v.y,v.z];let boxes;
   if(v.material.startsWith('pack4:')){const q=pack4BuilderPlacement({at,asset:v.material,orientation:v.orientation});assert.ok(q.physical.hasRealPhysicalGeometry&&!q.physical.registeredInLiveGame);if(q.supportAt){assert.ok(ss.has(key(q.supportAt)));mounts++;}assert.ok(f4.place(q.at,q.candidateId,q.rotation).ok);boxes=[...q.physical.collision,...q.physical.visible.map(x=>x.bounds)].map(bb=>shift(bb,at));pc4++;}
   else{const q=getShopFixture(v.material,v.physicalVariant);assert.ok(validatePhysicalDescriptor(q));assert.ok(ss.has(key([v.x,v.y-1,v.z])));mounts++;assert.ok(f5.place(v.material,at,0,v.physicalVariant).ok);boxes=orientedParts(q).flatMap(p=>[...p.boxes,...p.collisionBoxes].map(bb=>shift(bb,p.cell.map((x,i)=>x+at[i]))));pc5++;}
   for(const a of boxes)for(const p of solid){solidComp++;assert.ok(!overlap(a,[...p,...p.map(x=>x+1)]));}
   for(const prev of g)for(const a of boxes)for(const c of prev){inter++;assert.ok(!overlap(a,c));}g.push(boxes);
  }
  const os=b.openings.filter(o=>o.doorSymbol),rotation=o=>({north:0,east:1,south:2,west:3}[o.intendedFacing]),shape=(o,open)=>joineryShape(67,{rotation:rotation(o),variant:'standard',open});
  for(const o of os)for(const open of [false,true]){const d=shape(o,open);assert.equal(d.open,open);doors++;for(const bb of d.boxes){const a=shift(bb,[o.x,o.y,o.z]);for(const p of solid){doorComp++;assert.ok(!overlap(a,[...p,...p.map(x=>x+1)]));}for(const prev of g)for(const c of prev){doorComp++;assert.ok(!overlap(a,c));}}}
  for(let i=0;i<os.length;i+=2){const a=os[i],c=os[i+1];assert.equal(Math.abs(a.x-c.x)+Math.abs(a.z-c.z),1);assert.equal(a.intendedFacing,c.intendedFacing);for(const oa of [false,true])for(const oc of [false,true])for(const aa of shape(a,oa).boxes)for(const cc of shape(c,oc).boxes){pairComp++;assert.ok(!overlap(shift(aa,[a.x,a.y,a.z]),shift(cc,[c.x,c.y,c.z])));}}
  const snap=f4.save(),restored=createPack4Fixture(solid);assert.equal(restored.restore(snap),pc4);assert.deepEqual(restored.save(),snap);
  rows.push([b.id,roof,roofBoxes,pc4,pc5,mounts,solidComp,inter,doorComp,doors,pairComp]);
 }
 assert.deepEqual(rows.map(r=>r[0]),["r2:potion-shop:snow:medium:03","r2:bakery:enchanted-forest:medium:02"]);
 for(const row of rows){const [id,roof,roofBoxes,pc4,pc5,mounts,solidComp,inter,doorComp,doors,pairComp]=row;assert.ok(roof>0&&roofBoxes>=roof&&pc4>0&&pc5>0&&mounts>0&&solidComp>0&&inter>0&&doorComp>0&&pairComp>0,id);assert.equal(doors,id.includes('bakery')?28:24,id+' exact declared paired identities');}
});

test('Mossgrain authored Pack4 oven has actual wall support, not a substituted Pack5 090 fixture',()=>{const b=getBuilder3Session04Commerce().find(x=>x.category==='bakery');const v=b.voxels.find(v=>v.role==='oven');assert.equal(v.material,'pack4:064');const q=pack4BuilderPlacement({at:[v.x,v.y,v.z],asset:v.material,orientation:v.orientation});assert.deepEqual(q.supportAt,[v.x,v.y,v.z+1]);assert.ok(b.voxels.some(p=>p.x===q.supportAt[0]&&p.y===q.supportAt[1]&&p.z===q.supportAt[2]&&p.kind==='wall'));});
