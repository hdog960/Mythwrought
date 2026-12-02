// S16 provisional isolated material successor: seat each beacon mast directly on its backing.
// Original geometry, route, IDs and coordinate sets remain immutable.
import {getBuilder2Session15Lighthouses} from './session15-lighthouses.mjs';
const targets=new Map([['r1:lighthouse:desert:small:004',[34,15,24]],['r1:lighthouse:snow:medium:002',[49,17,33]]]);
export function getBuilder2Session16BeaconBearing(){
 return getBuilder2Session15Lighthouses().map(bp=>{
  const at=targets.get(bp.id),key=at.join(','),p=bp.placements.find(x=>x.at.join(',')===key);
  if(!p||p.role!=='roof'||!['pack3:023','pack3:025'].includes(p.asset))throw Error('beacon seat source drift');
  const below=bp.placements.find(x=>x.at.join(',')===[at[0],at[1]-1,at[2]].join(','));
  const above=bp.placements.find(x=>x.at.join(',')===[at[0],at[1]+1,at[2]].join(','));
  if(!below?.roofBacking||above?.role!=='support')throw Error('beacon bearing lineage drift');
  return {...bp,placements:bp.placements.map(x=>x===p?{...x,role:'support',asset:'live:stone',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},bearingSeat:true,predecessorAsset:p.asset}:x),architecturalIdentity:{...bp.architecturalIdentity,structuralApproval:false,weatherproofApproval:false},bearingSuccessor:{source:bp.id,changedCells:1,at,loadQualified:false,weatherQualified:false}};
 });
}
