import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession08} from '../src/building-pool/builder-a/session08-commerce.mjs';
import * as p3 from '../src/builder-assets/pack3.mjs';
import * as m from '../src/block-packs/pack-1/core-masonry.mjs';
function qualify(bp,p3,m,ok){
 const key=p=>p.join(','),at=v=>[v.x,v.y,v.z],full=b=>b[0]===0&&b[1]===0&&b[2]===0&&b[3]===1&&b[4]===1&&b[5]===1;
 const fixed=new Map(bp.voxels.map(v=>[key(at(v)),v]));
 const foundations=bp.voxels.filter(v=>v.kind==='foundation'),roofs=bp.voxels.filter(v=>v.kind==='roof');
 const ground=new Set();
 for(const v of foundations){
  const row=m.CORE_MASONRY.find(d=>'pack1:'+String(d.roster).padStart(3,'0')===v.material);
  ok(!!row&&m.masonryDefinition(row.id)===row,'missing actual masonry');
  ok(row.shape.boxes.some(full)&&row.collision.boxes.some(full)&&row.selection.boxes.some(full),'foundation is not full cube');
  ok(v.y===0&&fixed.get(key([v.x,1,v.z]))?.kind==='floor','foundation/floor correspondence');
  ground.add(key(at(v)));
 }
 const plan=p3.planPack3BuilderStructure(roofs.map(v=>({at:at(v),asset:v.material,orientation:'north'})),{maxCells:roofs.length});
 ok(plan.actualGeometry&&!plan.livePlaced&&!plan.saveWritten,'nonlive roof plan');ok(plan.cells.length===roofs.length,'roof count');
 const roofMap=new Map(plan.cells.map(c=>[key(c.at),c]));
 let ridges=0,ridgeContact=0,roofAtWall=0,interiorSpan=0,unsupportedRidges=[];
 for(const c of plan.cells){
  const [x,y,z]=c.at,below=fixed.get(key([x,y-1,z]));
  ok(c.shape.boxes.length>0&&c.shape.boxes.every(b=>b.every(Number.isFinite)),'invalid roof shape');
  if(y===7){ridges++;const parent=roofMap.get(key([x,6,z]));
   ok(!!parent,'ridge missing source roof');
   const touches=parent.shape.boxes.some(a=>a[4]===1&&c.shape.boxes.some(b=>b[1]===0&&a[0]<b[3]&&a[3]>b[0]&&a[2]<b[5]&&a[5]>b[2]));
   if(touches)ridgeContact++;else unsupportedRidges.push(c.at);
  }else if(below?.kind==='wall')roofAtWall++;else interiorSpan++;
 }
 return {id:bp.id,foundations:foundations.length,foundationNumeric:m.CORE_MASONRY.find(d=>d.roster===2).id,roofCells:plan.cells.length,roofBoxes:plan.worldBoxes.length,roofSymbols:[...new Set(plan.cells.map(c=>c.asset))],roofAtWall,interiorSpan,ridges,ridgeContact,unsupportedRidges,roofShape:plan.cells[0].shape.boxes};
}
test('S08 actual Pack1 foundation and Pack3 roof source diagnostics',()=>{for(const bp of getBuilderASession08()){const result=qualify(bp,p3,m,(x,msg)=>assert.ok(x,msg));assert.equal(result.ridges,result.ridgeContact+result.unsupportedRidges.length);}});
