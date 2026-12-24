import {sourcePairedRecess} from '../../src/civilization/deep-paired-recess.mjs';
import {authoredBareRecessFacing} from '../../src/civilization/authored-bare-recess.mjs';
export {authoredBareRecessFacing};
// Strict subset of the frozen openPortalPlacement constructor. This only derives
// a candidate. The native path must still match the independent intrinsic report.
export function isOpenRecess(blueprint) {
  if(sourcePairedRecess(blueprint))return true;
  if(authoredBareRecessFacing(blueprint)){
    // A mislabeled three-high paired aperture must not fall through as a one-lane bare opening.
    const pairedGeometry=sourcePairedRecess({...blueprint,portals:blueprint.portals.map(p=>p.from==='outside'?{...p,opening:'three-high paired aperture'}:p)});
    return !pairedGeometry;
  }
  if(!Array.isArray(blueprint.placements)||!Array.isArray(blueprint.walkable))return false;
  const doors=blueprint.portals?.filter(p=>p.from==='outside');
  if(doors?.length!==1 || doors[0].passable!==true ||
     doors[0].opening!=='two-high-physical-opening')return false;
  const [x,y,z]=doors[0].at;
  if(y!==1 || ![2,3].includes(z))return false;
  const inside=blueprint.rooms.find(r=>r.id===doors[0].to);
  const inward=[x,y,z+1];
  if(!inside || !inward.every((n,i)=>n>=inside.min[i]&&n<inside.max[i]) ||
    !blueprint.walkable.some(at=>at.join()===inward.join()))return false;
  // A north-facing opening is eligible only when the other three facings
  // cannot also lead into the named room along an unobstructed shaft.
  const {width,depth}=blueprint.footprint;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1]]){
    const step=[x-dx,y,z-dz];
    if(!step.every((n,i)=>n>=inside.min[i]&&n<inside.max[i]) ||
       !blueprint.walkable.some(at=>at.join()===step.join()) ||
       blueprint.walkable.some(at=>at.join()===[x+dx,y,z+dz].join()))continue;
    let clear=true;
    for(let a=x+dx,b=z+dz;a>=0&&a<width&&b>=0&&b<depth;a+=dx,b+=dz)
      if(blueprint.placements.some(({at})=>at[0]===a&&at[2]===b&&[1,2].includes(at[1]))){clear=false;break}
    if(clear)return false;
  }
  if(blueprint.placements.some(({at:[a,h,b]})=>a===x&&[z,z+1].includes(b)&&[1,2].includes(h)))return false;
  const inRecess=([a,,b])=>a===x&&b<z;
  if(blueprint.placements.some(p=>inRecess(p.at)) ||
     blueprint.footprintReservations?.some(r=>r.extraCells.some(inRecess)) ||
     blueprint.walkable.some(inRecess))return false;
  return [z,z+1].every(b=>blueprint.placements.some(p=>p.at[0]===x&&p.at[1]===0&&p.at[2]===b&&
    ['floor','foundation'].includes(p.role)&&p.occupancy?.kind==='full-cell'));
}

export function openRecessPlacement(blueprint,sourceVersion,createPlacementContract,turns=0) {
  if(!isOpenRecess(blueprint))throw Error('unverified open recess');
  const {width,height,depth}=blueprint.footprint;
  const foundations=blueprint.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);
  const {at}=blueprint.portals.find(p=>p.from==='outside');
  return createPlacementContract({canonicalId:blueprint.id,sourceVersion,dimensions:[width,height,depth],
    foundations,orientations:[turns],surfaceKinds:[blueprint.biome==='enchanted-forest'?'enchanted':blueprint.biome],
    entrances:[{at,facing:authoredBareRecessFacing(blueprint)?.facing??'north',road:true}],setbacks:1,
    maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4});
}



