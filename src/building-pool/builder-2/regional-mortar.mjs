// S02 regional-core alternative: preserve every original regional producer box,
// add only disjoint mortar in the centre prism. Not a registered asset, visual,
// structural-capacity, or material approval. No original blueprint edits.
import {BIOME_ARCHITECTURE_094_096,physicalBoxes} from '../../auto-block-catalog/biome130/architecture-094-096.mjs';
import {NATURAL_STONE_101_103,stoneBoxes} from '../../auto-block-catalog/biome130/stone-101-103.mjs';
const EPS=1e-8,LO=.45,HI=.55;
export const REGIONAL_WALLS=Object.freeze({'r3:city-wall:snow:large:1':'biome130:094','r3:city-wall:mountain:large:3':'biome130:101'});
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>EPS);
const inside=(b,p)=>[0,1,2].every(i=>p[i]>b[i]-EPS&&p[i]<b[i+3]+EPS);
export function regionalMortarCandidate(id,ref,yaw){
 if(REGIONAL_WALLS[id]!==ref||!Number.isInteger(yaw)||yaw<0||yaw>3)throw Error('ownership/material/orientation fence');
 const original=ref==='biome130:094'?physicalBoxes(BIOME_ARCHITECTURE_094_096.find(a=>a.ordinal===94),yaw):stoneBoxes(NATURAL_STONE_101_103.find(a=>a.ordinal===101),yaw);
 const axis=(i,lo,hi)=>[...new Set([lo,hi,...original.flatMap(b=>[b[i],b[i+3]]).filter(x=>x>lo&&x<hi)])].sort((a,b)=>a-b);
 const xs=axis(0,LO,HI),ys=axis(1,0,1),zs=axis(2,LO,HI),mortar=[];
 let originalCoreVolume=0,mortarVolume=0,atoms=0;
 for(let x=0;x<xs.length-1;x++)for(let y=0;y<ys.length-1;y++)for(let z=0;z<zs.length-1;z++){
  const b=[xs[x],ys[y],zs[z],xs[x+1],ys[y+1],zs[z+1]],mid=[0,1,2].map(i=>(b[i]+b[i+3])/2),volume=(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2]);atoms++;
  if(original.some(o=>inside(o,mid)))originalCoreVolume+=volume;else{mortar.push(b);mortarVolume+=volume;}
 }
 if(Math.abs(originalCoreVolume+mortarVolume-(HI-LO)**2)>EPS)throw Error('core coverage');
 if(mortar.some(b=>original.some(o=>overlap(b,o)))||mortar.some((b,i)=>mortar.slice(i+1).some(o=>overlap(b,o))))throw Error('mortar overlap');
 return {id,ref,yaw,originalBoxes:original,mortarBoxes:mortar,mortarMaterial:'pack1:002',core:[LO,0,LO,HI,1,HI],originalCoreVolume,mortarVolume,atoms,renderRegistration:false,loadQualified:false};
}
