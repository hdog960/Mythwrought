// Actual Pack4/5 candidate collision proposal audit; no runtime placement.
import {getEn13ReinforcedBuildings} from './en13-physical-overlays.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {getShopFixture} from '../../block-packs/pack-5/shop-workshop.mjs';
const k=(x,y,z)=>[x,y,z].join(','),dirs=[[0,-1],[1,0],[0,1],[-1,0]],hit=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]+1e-5&&a[i]<b[i+3]-1e-5);
const offset=(b,v)=>b.map((n,i)=>n+v[i%3]),cube=v=>[v.x,v.y,v.z,v.x+1,v.y+1,v.z+1];
export function auditEn13Mixed(bp){
 const map=new Map(bp.voxels.map(v=>[k(v.x,v.y,v.z),v])),floor=new Set(bp.voxels.filter(v=>v.kind==='floor').map(v=>k(v.x,1,v.z)));
 const items=[],gaps=[];let mounts=0,windows=0,fixtureBoxes=0,comparisons=0,mixed=0,pierComparisons=0,solidComparisons=0;
 for(const v of bp.voxels.filter(v=>/^pack[45]:/.test(v.material))){
  let at=[v.x,v.y,v.z],pack=v.material.slice(0,5),boxes;
  if(pack==='pack4'){
   let rotation=0;
   if(v.kind==='window'){const faces=dirs.map(([dx,dz],i)=>({dx,dz,i})).filter(d=>!floor.has(k(v.x+d.dx,1,v.z+d.dz))&&floor.has(k(v.x-d.dx,1,v.z-d.dz)));if(faces.length!==1)throw Error('ambiguous window');rotation=faces[0].i;windows++;}
   const p=pack4BuilderPlacement({at,asset:v.material,orientation:rotation});
   if(v.kind==='window'&&p.candidateId!==159)throw Error('window variant');
   if(p.supportAt&&!map.has(p.supportAt.join(',')))throw Error('missing proposed mount cell '+v.material+' '+at);mounts++;
   boxes=p.physical.collision.map(b=>offset(b,at));
  }else{
   const f=getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade');
   if(f.parts.length!==1||f.parts[0].cell.some(n=>n!==0)||!map.has(k(v.x,v.y-1,v.z)))throw Error('invalid fixture anchor');
   boxes=f.parts[0].collisionBoxes.map(b=>offset(b,at));gaps.push({at,ref:v.material,gap:Math.min(...boxes.map(b=>b[1]))-v.y});mounts++;
  }
  fixtureBoxes+=boxes.length;items.push({at,pack,boxes});
 }
 let overlaps=[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)for(let a of items[i].boxes)for(let b of items[j].boxes){comparisons++;if(items[i].pack!==items[j].pack)mixed++;if(hit(a,b))overlaps.push({kind:'fixture',a:items[i].at,b:items[j].at});}
 for(const item of items)for(const a of item.boxes)for(const v of bp.reinforcement.added){pierComparisons++;if(hit(a,cube(v)))overlaps.push({kind:'pier',a:item.at,b:[v.x,v.y,v.z]});}
 for(const item of items)for(const a of item.boxes)for(let x=Math.floor(a[0]);x<=Math.floor(a[3]);x++)for(let y=Math.floor(a[1]);y<=Math.floor(a[4]);y++)for(let z=Math.floor(a[2]);z<=Math.floor(a[5]);z++){
   const v=map.get(k(x,y,z));if(!v||!/^pack[12]:/.test(v.material))continue;solidComparisons++;if(hit(a,cube(v)))overlaps.push({kind:'solid-cell',a:item.at,b:[x,y,z]});
 }
 return {id:bp.id,pack4:items.filter(i=>i.pack==='pack4').length,pack5:items.filter(i=>i.pack==='pack5').length,windows,mounts,fixtureBoxes,comparisons,mixed,pierComparisons,solidComparisons,overlaps,gaps,scope:'actual fixture collision shapes, conservative full source cubes; proposed orientation and support only'};
}
export function getEn13MixedAudits(){return getEn13ReinforcedBuildings().map(auditEn13Mixed);}
