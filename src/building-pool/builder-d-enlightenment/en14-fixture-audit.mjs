// EN14 actual fixture candidates and geometric support-contact classification.
import {getEn14Buildings} from './en14-buildings.mjs';
import {auditEn13Mixed} from './en13-mixed-audit.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../../block-packs/pack-5/shop-workshop.mjs';
const k=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]],eps=1e-6;
const positive=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>eps;
function contact(box,at,support){
 const delta=support.map((n,i)=>n-at[i]),axis=delta.findIndex(n=>n!==0);
 if(axis<0||Math.abs(delta[axis])!==1||delta.filter(n=>n!==0).length!==1)throw Error('invalid mount offset');
 const plane=delta[axis]>0?1:0,edge=delta[axis]>0?box[axis+3]:box[axis];
 return Math.abs(edge-plane)<eps&&[0,1,2].filter(i=>i!==axis).every(i=>positive(box[i],box[i+3],0,1));
}
export function auditEn14Mounts(bp){
 const voxels=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),floor=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>k(v.x,1,v.z))),out=[];
 for(const v of bp.voxels.filter(v=>/^pack[45]:/.test(v.material))){
  const at=[v.x,v.y,v.z];let boxes,supportAt,ref=v.material,rotation=0;
  if(ref.startsWith('pack4:')){
   if(v.kind==='window'){const faces=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(d=>!floor.has(k(v.x+d.dx,1,v.z+d.dz))&&floor.has(k(v.x-d.dx,1,v.z-d.dz)));if(faces.length!==1)throw Error('ambiguous window');rotation=faces[0].i;}
   const part=pack4BuilderPlacement({at,asset:ref,orientation:rotation});supportAt=part.supportAt;boxes=part.physical.collision;
  }else{
   const part=getShopFixture(ref,ref==='pack5:086'?'ledger-service':'curio-arcade');supportAt=[v.x,v.y-1,v.z];boxes=part.parts[0].collisionBoxes;
  }
  if(!supportAt){out.push({at,ref,rotation,status:'no-declared-support-offset',boxes:boxes.length});continue;}
  const s=voxels.get(supportAt.join(','));if(!s)throw Error('missing mount');
  const touching=s.material==='pack2:013'?boxes.filter(b=>contact(b,at,supportAt)).length:0;
  out.push({at,ref,rotation,supportAt,supportMaterial:s.material,touchingBoxes:touching,status:s.material!=='pack2:013'?'support-material-unqualified':touching?'source-collision-face-contact':'no-positive-area-collision-face-contact',boxes:boxes.length});
 }
 return out;
}
export function getEn14FixtureAudits(){return getEn14Buildings().map(bp=>{
 const piers=bp.voxels.filter(v=>v.role==='roof bearing pier');
 return {id:bp.id,mixed:auditEn13Mixed({...bp,reinforcement:{added:piers}}),mounts:auditEn14Mounts(bp)};
});}
