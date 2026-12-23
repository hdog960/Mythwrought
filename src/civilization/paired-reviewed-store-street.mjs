import {collides} from '../voxel.mjs';
import {settlementRegionContains} from './site-discovery.mjs';
import {hasWalkableSettlementEntrance,verifyPavedVillageConnections} from './village-connection.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],outward={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},key=p=>p.join(',');
/** Exact source-specific recessed lanes from source-only authenticated declaration.
 * Does not place, clear terrain, or create a road. Checks both real mounted leaves.
 * Only called with an authenticated registered source row. */
export function pairedReviewedStoreStreet(world,scope,plot,roads,source){
 if(!source||plot?.canonicalId!==source.canonicalId||plot.sourceVersion!==source.sourceVersion||plot.turns!==0||!Array.isArray(source.paired?.corridors)||source.paired?.corridors.length!==2||!Array.isArray(roads)||!roads.length||roads.length>4096)return false;
 const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number),inside=(x,z)=>settlementRegionContains(rx,rz,x,z);if(seed!==scope.seed)return false;
 const [ox,oy,oz]=plot.origin,[width,,depth]=source.contractDimensions,foot=(x,z)=>x>=ox&&z>=oz&&x<ox+width&&z<oz+depth;
 const clearCorridor=new Set(source.paired.corridors.flatMap(c=>c.clearSourceColumns.map(([x,z])=>key([x+ox,z+oz]))));
 const pavers=new Map();for(const row of roads){if(typeof row!=='string'||!/^[-]?\d+,[-]?\d+,[-]?\d+$/.test(row))return false;const [x,y,z]=row.split(',').map(Number);if(![x,y,z].every(Number.isSafeInteger)||!inside(x,z))return false;if(world.get(x,y,z)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(x,y,z)?.id===VILLAGE_ROAD_PAVING_ID)pavers.set(key([x,z]),[x,y+1,z]);}
 return source.paired.corridors.every(c=>{
  const [sx,sy,sz]=c.entry.map((v,i)=>v+plot.origin[i]),entrance={at:[sx,sy,sz],facing:c.facing},dir=outward[c.facing];if(!dir||!inside(sx,sz))return false;
  const extent=c.clearSourceColumns.length+1,bound=extent+16,dist=(x,z)=>Math.abs(x-sx)+Math.abs(z-sz);
  const allowed=(x,z)=>inside(x,z)&&dist(x,z)<=bound&&(x-sx)*dir[0]+(z-sz)*dir[1]>0&&(!foot(x,z)||clearCorridor.has(key([x,z])));
  const walk=approach=>hasWalkableSettlementEntrance(world,{plan:{entrances:[entrance]},approaches:[approach]},entrance),queue=[],seen=new Set();
  for(const h of [sy,sy-1,sy+1]){const pt=[sx+dir[0],h,sz+dir[1]];if(allowed(pt[0],pt[2])&&walk([pt])){queue.push([pt]);seen.add(key(pt));}}
  for(const path of queue){const [x,y,z]=path.at(-1),p=pavers.get(key([x,z]));
   if(p&&p[1]===y)for(const [dx,dz] of dirs){const n=pavers.get(key([x+dx,z+dz]));if(n&&allowed(n[0],n[2])&&walk(path.concat([n])))return true;}
   if(path.length>=extent+24)continue;
   for(const [dx,dz] of dirs)for(const h of [y,y+1,y-1]){const nx=x+dx,nz=z+dz,n=[nx,h,nz];if(seen.has(key(n))||!allowed(nx,nz))continue;
    if(!pavers.has(key([nx,nz]))&&(collides(world,nx+.5,h,nz+.5)||!collides(world,nx+.5,h-.002,nz+.5)))continue;
    if(!verifyPavedVillageConnections(world,[[path.at(-1),n]]).ok)continue;seen.add(key(n));queue.push(path.concat([n]));}
  }
  return false;
 });
}