import {BLOCK,worldKey} from '../voxel.mjs';
import {LIVE_DISTRICT_SIZE} from '../live-voxel-world.mjs';
import {settlementCellProtected} from './site-discovery.mjs';
const named=new Set(['court','rotunda','rotundaApproach','twinwood','canopyGate','archwood','fallenGiant']);
const branded=new WeakMap(),valid=at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger),distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
/** A genuine named feature stays entirely reserved for terrain writes and plot
 * ownership. This optional read-only face-neighbor proof is not a write permit. */
export function bindNamedFeatureFaceReservation(world,coarse,independent,claimRecords){
 if(typeof coarse!=='function'||typeof independent!=='function'||!(claimRecords instanceof Map)||world?.base?.generationProfile?.generator!=='mythwrought-world-ascension-v120')return coarse;
 const reservation=(x,y,z)=>coarse(x,y,z);branded.set(reservation,{seed:world.seed,independent,claims:claimRecords});return reservation;
}
export function namedFeatureOutsideFaceHalo(plans,at){
 return valid(at)&&Array.isArray(plans)&&plans.length>0&&plans.every(p=>named.has(p.kind)&&Array.isArray(p.plan?.cells)&&p.plan.cells.length>0&&p.plan.cells.every(r=>Array.isArray(r)&&r.length>=4&&valid(r.slice(0,3)))&&p.plan.cells.some(r=>r[0]===at[0]&&r[2]===at[2])&&p.plan.cells.every(r=>distance(r,at)>2));
}
/** Only when a fill target itself is unreserved, this *horizontal* adjacent AIR
 * observation may look past the vertical column mask. Actual source protection,
 * saved owners, fixture support, and water are still evaluated by stock caller. */
export function mayInspectNamedFeatureFaceNeighbor(world,target,neighbor,reservation){
 const row=branded.get(reservation),base=world?.base??world;
 if(!row||world?.seed!==row.seed||base?.generationProfile?.generator!=='mythwrought-world-ascension-v120'||!valid(target)||!valid(neighbor)||target[1]!==neighbor[1]||distance(target,neighbor)!==1||reservation(...target)!==false||reservation(...neighbor)!==true||row.independent(...neighbor)!==false)return false;
 try{
  const k=worldKey(...neighbor);if(world.get(...neighbor)!==BLOCK.AIR||base.naturalAndLandmarkBlock(...neighbor)!==BLOCK.AIR||base.edits.has(k)||world.edits.has(k)||world.getPack2State(...neighbor)!==null||settlementCellProtected(world,...neighbor))return false;
  const claims=row.claims.get(neighbor[0]+','+neighbor[2]);if(!namedFeatureOutsideFaceHalo(claims,neighbor))return false;
  // A record supplied by a caller is not provenance. Re-read the actual stock
  // district plans, including neighboring districts where the feature extends.
  const dx=Math.floor(neighbor[0]/LIVE_DISTRICT_SIZE),dz=Math.floor(neighbor[2]/LIVE_DISTRICT_SIZE),matching=[];
  for(let j=dz-1;j<=dz+1;j++)for(let i=dx-1;i<=dx+1;i++){
   const district=base.liveDistrictAt(i*LIVE_DISTRICT_SIZE,j*LIVE_DISTRICT_SIZE);
   if(!Array.isArray(district?.trees))return false;
   if(district.trees.some(p=>p.cells?.some(r=>r[0]===neighbor[0]&&r[2]===neighbor[2])))return false;
   for(const kind of named){const plan=district[kind];if(!Array.isArray(plan?.cells))continue;
    if(plan.cells.some(r=>distance(r,neighbor)<=2))return false;
    if(plan.cells.some(r=>r[0]===neighbor[0]&&r[2]===neighbor[2]))matching.push({kind,plan});
   }
  }
  const key=c=>c.kind+':'+JSON.stringify(c.plan.cells),actual=new Set(matching.map(key)),expected=new Set(claims.map(key));
  if(actual.size!==expected.size||[...expected].some(k=>!actual.has(k)))return false;
  // Exact live named owner, not an invented or obsolete column marker.
  return matching.every(c=>c.plan.cells.some(r=>r[0]===neighbor[0]&&r[2]===neighbor[2]&&base.naturalAndLandmarkBlock(r[0],r[1],r[2])===r[3]));
 }catch{return false;}
}
