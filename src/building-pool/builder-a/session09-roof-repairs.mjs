import {getBuilderASession08} from './session08-commerce.mjs';
// Same-ID physical roof successor, never register original and repair together.
export function repairRoof(bp){
 const k=(x,y,z)=>[x,y,z].join(','),ridgeSet=new Set(bp.voxels.filter(v=>v.kind==='roof'&&v.y===7).map(v=>k(v.x,v.y,v.z)));
 const ridgeOrientation=(x,z)=>{const ns=Number(ridgeSet.has(k(x,7,z-1)))+Number(ridgeSet.has(k(x,7,z+1))),ew=Number(ridgeSet.has(k(x-1,7,z)))+Number(ridgeSet.has(k(x+1,7,z)));if(ns===ew)throw Error('Ambiguous crown axis');return ew>ns?1:0;};
 const out=[];
 for(const v of bp.voxels){
  if(v.kind==='wall'){out.push({...v,material:'pack2:013',role:v.role});continue}
  if(v.kind!=='roof'){out.push({...v});continue}
  if(v.y===7){out.push({...v,material:'pack3:029',orientation:ridgeOrientation(v.x,v.z),role:'deck-backed physical crown ridge'});continue}
  if(v.y!==6)throw Error('Unexpected roof elevation');
  out.push({...v,material:'pack2:013',role:'continuous full-height oak roof deck'});
  if(!ridgeSet.has(k(v.x,7,v.z)))out.push({...v,y:7,orientation:0,role:'deck-backed regional roof covering'});
 }
 const voxels=out.sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const refs=[...new Set([...voxels.map(v=>v.material),...bp.openings.filter(o=>o.doorSymbol).map(o=>o.doorSymbol)])].sort();
 return {...bp,voxels,roof:{...bp.roof,form:'Continuous oak deck supporting regional shingles and oriented clay crowns',physicalSpanQualified:false},repair:{kind:'physical-roof-and-wall-contact',originalId:bp.id,quotaDelta:0,sourceSession:8,originalPreserved:true},unresolvedDependencies:refs.map(ref=>({ref,issue:'Full physical support, span, material orientation, mounting, WebGL2 and integration remain subject to qualification'}))};
}

export function getBuilderASession09RoofRepairs(){return getBuilderASession08().map(repairRoof);}
