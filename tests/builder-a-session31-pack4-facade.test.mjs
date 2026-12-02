import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession31FacadeSuccessors} from '../src/building-pool/builder-a/session31-facade-successors.mjs';
import * as api from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as f from '../src/block-packs/pack-4/fixture.mjs';
function assemble(bp,api,f,ok){
 const coord=v=>[v.x,v.y,v.z],key=a=>a.join(',');
 const fixed=bp.voxels.filter(v=>['foundation','floor','wall','roof'].includes(v.kind)).map(coord),fixedSet=new Set(fixed.map(key));
 const floor=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>key([v.x,v.z])));
 const fixture=f.createPack4Fixture(fixed),choices=[],physical=[];
 for(const v of bp.voxels.filter(v=>v.material.startsWith('pack4:'))){
  const at=coord(v),variants=api.pack4BuildingVariants(v.material);let orientation=0;
  if(v.kind==='window'){
   const faces=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dz],rotation)=>({dx,dz,rotation})).filter(({dx,dz})=>!floor.has(key([v.x+dx,v.z+dz]))&&floor.has(key([v.x-dx,v.z-dz])));
   ok(faces.length===1,'ambiguous facade');orientation=faces[0].rotation;
  }
  ok(variants.length===1,'ambiguous numeric family');
  const p=api.pack4BuilderPlacement({at,asset:v.material,candidateId:variants[0].id,orientation});
  ok(p.physical.visible.length>0&&p.physical.selection.length>0,'missing shape');
  ok(!p.supportAt||fixedSet.has(key(p.supportAt)),'missing source support');
  if(v.kind==='window'){
   const boxes=p.physical.selection,span=[0,1,2].map(axis=>Math.max(...boxes.map(b=>b[axis+3]))-Math.min(...boxes.map(b=>b[axis])));
   ok(orientation%2===0?span[2]<span[0]:span[0]<span[2],'wrong pane axis');
  }
  ok(fixture.place(at,p.candidateId,orientation).ok,'fixture place rejected');
  ok(fixture.get(at).id===p.candidateId&&fixture.get(at).rotation===orientation,'fixture identity mismatch');
  choices.push({at,ref:v.material,id:p.candidateId,rotation:orientation,kind:v.kind,orientationStatus:v.kind==='window'?'facade-derived':'provisional north'});
  physical.push({at,boxes:p.physical.collision.map(b=>b.map((n,i)=>n+at[i%3]))});
 }
 let collisionPairs=0;for(let i=0;i<physical.length;i++)for(let j=0;j<i;j++){const overlap=physical[i].boxes.some(a=>physical[j].boxes.some(b=>[0,1,2].every(k=>a[k]<b[k+3]-1e-7&&a[k+3]>b[k]+1e-7)));ok(!overlap,'Pack4 cross-instance collision');collisionPairs++}
 const snapshot=fixture.save(),restored=f.createPack4Fixture(fixed);ok(restored.restore(snapshot)===choices.length,'fixture restore count');ok(JSON.stringify(restored.save())===JSON.stringify(snapshot),'fixture snapshot mismatch');
 for(const p of choices){ok(!restored.place(p.at,p.id,p.rotation).ok,'duplicate placement admitted');}
 return {id:bp.id,placements:choices.length,windows:choices.filter(c=>c.kind==='window').length,collisionPairs,choices};
}
test('S31 facade successor original Pack4 isolated fixture assembly and snapshot roundtrip',()=>{for(const bp of getBuilderASession31FacadeSuccessors())assemble(bp,api,f,(v,m)=>assert.ok(v,m));});
