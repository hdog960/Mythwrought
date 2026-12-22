import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Owner design decision: retain Dustglass's existing sealed west side pocket.
// This is not permission to waive disconnected floors for another original.
const decision=Object.freeze({
 canonicalId:'r2:theater:desert:small:02',
 sourceSha256:'7836273aa46e977b6ffefd186c4d3457c74f05bfa3096e9fddb896a3296b260e',
 label:'dustglass-alpha-keep-west-pocket-sealed',
 standing:Object.freeze(['6,2,24','7,2,24','8,2,24','9,2,24','7,2,25','8,2,25']),
 expectedReachable:553,
});
const key=(x,y,z)=>[x,y,z].join(',');
const sides=[[1,0],[-1,0],[0,1],[0,-1]];

export function reviewedTheaterClosedPocket(blueprint){
 if(blueprint.id!==decision.canonicalId)return undefined;
 const hash=createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
 assert.equal(hash,decision.sourceSha256,'Changed exact source for sealed pocket');
 return decision;
}

export function traceReviewedTheaterCirculation({blueprint,targets,clear,trace}){
 if(!reviewedTheaterClosedPocket(blueprint))return trace({...blueprint,routeTargets:targets},clear);
 const cells=new Map(blueprint.voxels.map(v=>[key(v.x,v.y,v.z),v]));
 const standing=new Set(decision.standing), floors=new Set();
 const atFoot=(x,y,z)=>cells.get(key(x,y-1,z))?.kind==='floor';
 const bare=(x,y,z)=>!cells.has(key(x,y,z))&&!cells.has(key(x,y+1,z));
 for(const opening of blueprint.openings)assert(!standing.has(key(opening.x,opening.y,opening.z)));
 for(const target of targets)assert(!standing.has(key(target.x,target.y,target.z)));
 for(const p of standing){
  const [x,y,z]=p.split(',').map(Number);
  assert(atFoot(x,y,z)&&bare(x,y,z)&&clear([x+.5,y,z+.5]),'Approved pocket is not the exact six physical standing cells');
  floors.add(key(x,y-1,z));
  for(const [dx,dz] of sides){
   const u=x+dx,v=z+dz;
   if(standing.has(key(u,y,v)))continue;
   assert(!atFoot(u,y,v)||!bare(u,y,v),'Open standing adjacency at approved sealed pocket');
  }
 }
 assert.equal(floors.size,6);
 // Mark only the floor kind in the temporary navigation input. The original
 // voxel coordinates, occupancy and mounted collision remain unchanged.
 const view={...blueprint,routeTargets:targets,voxels:blueprint.voxels.map(v=>
  floors.has(key(v.x,v.y,v.z))?{...v,kind:'reviewed-nonplayable-floor'}:v)};
 const result=trace(view,clear);
 assert.equal(result.reachedPositions,decision.expectedReachable,'Changed reachable authored standing positions outside the sealed pocket');
 return {...result,reviewedClosedPocket:decision};
}
