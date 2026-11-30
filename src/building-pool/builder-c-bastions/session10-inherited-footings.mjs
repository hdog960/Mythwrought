// S10 bounded footing correction for continuously occupied inherited bulkheads only.
import {getBuilderCSession09InheritedRepairs} from './session9-inherited-barracks.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function reinforceInheritedBulkheadFootings(bp){
 const map=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),c]))),bottom=new Map(),replace=new Set(),review=[];
 const wall=bp.biome==='snow'?'pack1:002':'pack5:080',floor=bp.biome==='snow'?'pack5:081':'pack1:007';
 for(const [x,y,z] of bp.roofSuccessor.contacts){const k=[x,z].join(',');if(!bottom.has(k)||y-1<bottom.get(k)[1])bottom.set(k,[x,y-1,z]);}
 for(const [x,y,z] of bottom.values()){
  if(map.get(key(x,y-1,z))?.[3]!==wall)continue;
  let continuous=true;for(let yy=2;yy<y;yy++)if(map.get(key(x,yy,z))?.[3]!==wall)continuous=false;
  if(!continuous||map.get(key(x,1,z))?.[3]!==floor||map.get(key(x,0,z))?.[3]!=='builtin:stone'){review.push([x,y,z]);continue;}
  replace.add(key(x,1,z));
 }
 const expected=bp.biome==='snow'?148:188;
 if(replace.size!==expected||review.length!==12)throw Error('inherited footing scope changed');
 const out={...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>replace.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack1:002']:c)})),dependencies:[...new Set([...bp.dependencies,'pack1:002'])],bulkheadFootingSuccessor:{originalId:bp.id,quotaDelta:0,footings:[...replace],excludedInterruptedColumns:review,structuralStrengthQualified:false,terrainContactQualified:false}};
 validateBlueprint(out,ASSET_CATALOG);return out;
}
export function getBuilderCSession10InheritedRepairs(){return getBuilderCSession09InheritedRepairs().map(reinforceInheritedBulkheadFootings);}
