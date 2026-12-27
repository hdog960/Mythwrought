import {resolveManualFivePackAsset} from '../builder-assets/manual-five-pack.mjs';

const source='r2:theater:enchanted-forest:medium:01';
const version='4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13';
const asset='pack1:008';
const receipts=new WeakMap();
export const requiresAuthoredStageStairs=blueprint=>blueprint?.id===source;
const cells=([x,y,z])=>({x,y,z});
const atCell=({x,y,z})=>[x,y,z];
const key=c=>String(atCell(c));

export async function prepareAuthoredStageStairs(blueprint,sourceVersion){
  if(!requiresAuthoredStageStairs(blueprint)||sourceVersion!==version||blueprint.category!=='theater'||
     !Array.isArray(blueprint.voxels))return null;
  const serialized=JSON.stringify(blueprint);
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(serialized)))]
    .map(v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!==version||JSON.stringify(blueprint)!==serialized)return null;
  const rows=blueprint.voxels.filter(v=>v.role==='stage-stair-candidate');
  if(rows.map(key).sort().join(';')!==['7,2,13','21,2,13'].sort().join(';'))return null;
  const choices=[];
  for(const row of rows){
    const {x,y,z,lowerLanding:lo,upperLanding:hi}=row;
    if(row.material!==asset||row.kind!=='fixture'||row.shapeRotationStatus!=='unresolved-symbolic'||row.intendedFacing!=='stage'||
       row.orientation!==undefined||row.physicalVariant!==undefined||!lo||!hi||
       key(lo)!==key(cells([x,y-1,z-1]))||hi.y!==y||hi.z!==z||Math.abs(hi.x-x)!==1)return null;
    const edge=hi.x>x?1:0,variant='lower';
    const yaw=[0,1,2,3].filter(orientation=>resolveManualFivePackAsset(asset,{orientation,variant}).collisionBoxes.some(
      r=>r[1]===.5&&r[4]===1&&r[2]===0&&r[5]===1&&r[edge?3:0]===edge));
    if(yaw.length!==1)return null;
    const standing=p=>[p.x+.5,p.y+1,p.z+.5];
    choices.push({at:[x,y,z],asset,variant,orientation:yaw[0],lowerTarget:standing(lo),upperTarget:standing(hi)});
  }
  receipts.set(blueprint,{sourceVersion,serialized,choices});
  return structuredClone(choices);
}

export function readPreparedAuthoredStageStairs(blueprint,sourceVersion){
  const row=receipts.get(blueprint);
  return row&&row.sourceVersion===sourceVersion&&JSON.stringify(blueprint)===row.serialized?structuredClone(row.choices):null;
}
