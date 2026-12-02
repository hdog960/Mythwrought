// EN15: isolated source-space mount preview; fractional origin is NOT an authorized runtime placement ABI.
import {getEn14Sundial} from './en14-approach-repair.mjs';
import {getEn14Buildings} from './en14-buildings.mjs';
import {getEn15Buildings} from './en15-buildings.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture,shopBoxMesh} from '../../block-packs/pack-5/shop-workshop.mjs';
const eps=1e-6,k=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]],hit=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+eps&&a[i]<b[i+3]-eps),cube=v=>[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1],offset=(b,at)=>b.map((n,i)=>n+at[i%3]);
function fixtureItems(bp,seat){
 const floor=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>k(v.x,1,v.z))),map=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v]));
 return bp.voxels.filter(v=>/^pack[45]:/.test(v.material)).map(v=>{
  const at=[v.x,v.y,v.z],ref=v.material,pack=ref.slice(0,5);let boxes,mesh=null,delta=0,contacts=0,vertices=0;
  if(pack==='pack4'){
   let rotation=0;if(v.kind==='window'){const f=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(d=>!floor.has(k(v.x+d.dx,1,v.z+d.dz))&&floor.has(k(v.x-d.dx,1,v.z-d.dz)));if(f.length!==1)throw Error('ambiguous facade');rotation=f[0].i;}
   boxes=pack4BuilderPlacement({at,asset:ref,orientation:rotation}).physical.collision.map(b=>offset(b,at));
  }else{
   const descriptor=getShopFixture(ref,ref==='pack5:086'?'ledger-service':'curio-arcade'),part=descriptor.parts[0];
   if(descriptor.parts.length!==1||part.cell.some(n=>n!==0)||map.get(k(v.x,v.y-1,v.z))?.material!=='pack2:013')throw Error('unqualified floor');
   const gap=Math.min(...part.collisionBoxes.map(b=>b[1]));if(!(gap>0&&gap<=.04+eps))throw Error('unexpected mounting gap');
   delta=seat?-gap:0;const origin=[v.x,v.y+delta,v.z];
   boxes=part.collisionBoxes.map(b=>offset(b,origin));
   if(seat){
    contacts=boxes.filter(b=>Math.abs(b[1]-v.y)<eps&&b[3]>b[0]+eps&&b[5]>b[2]+eps&&b[0]>=v.x&&b[3]<=v.x+1&&b[2]>=v.z&&b[5]<=v.z+1).length;
    if(!contacts||boxes.some(b=>b[1]<v.y-eps))throw Error('invalid seat');
    mesh=shopBoxMesh(descriptor);const positions=new Float32Array(mesh.positions.length);for(let i=0;i<positions.length;i++)positions[i]=mesh.positions[i]+origin[i%3];
    vertices=mesh.vertexCount;let minY=Infinity;for(let i=1;i<positions.length;i+=3)minY=Math.min(minY,positions[i]);if(Math.abs(minY-v.y)>eps)throw Error('visual/collision seat disagreement');
    mesh={...mesh,positions};
   }
  }
  return {at,ref,pack,boxes,delta,contacts,vertices,mesh};
 });
}
export function auditEn15Enclosure(){
 const b=getEn14Sundial(),items=fixtureItems(b,false);let comparisons=0;
 for(const f of items)for(const a of f.boxes)for(const v of b.approachRepair.added){comparisons++;if(hit(a,cube(v)))throw Error('enclosure overlap');}
 return {id:b.id,fixtures:items.length,boxes:items.reduce((n,f)=>n+f.boxes.length,0),cells:b.approachRepair.added.length,comparisons};
}
export function seatEn15Fixtures(bp){
 const items=fixtureItems(bp,true),changed=items.filter(f=>f.delta!==0),solids=bp.voxels.filter(v=>!/^pack[45]:/.test(v.material)),mounts=[];let solidComparisons=0,fixtureComparisons=0;
 for(const f of changed){
  for(const a of f.boxes)for(const v of solids){solidComparisons++;if(hit(a,cube(v)))throw Error('seat intersects occupied source');}
  for(const other of items){if(other===f)continue;if(other.delta!==0&&items.indexOf(other)<items.indexOf(f))continue;for(const a of f.boxes)for(const b of other.boxes){fixtureComparisons++;if(hit(a,b))throw Error('seat intersects fixture');}}
  mounts.push({at:f.at,ref:f.ref,delta:f.delta,contacts:f.contacts,boxes:f.boxes,mesh:f.mesh,sourceOnly:true,runtimePlacement:false});
 }
 return {id:bp.id,mounts,solidComparisons,fixtureComparisons};
}
export function getEn15MountPreviews(){return [...getEn14Buildings(),...getEn15Buildings()].map(seatEn15Fixtures);}
