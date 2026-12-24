import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openApprovedLegacyStableFixtures} from './pending-approved-legacy-stable-fixtures.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const icepathSource=Object.freeze({canonicalId:'r1:stable:snow:medium:002',sourceVersion:'1a3a22744498f95c4abab5274138f97fd6f2c450d4542a7668248d5408376a0a',placementContractSha256:'52b3687df970ca0b5e3d8b6eb90302e4015499f6ca484ff014bf83751ecbe9c4'});
export async function openIcepathStable(builder,source){
 assert.deepEqual(source,icepathSource);
 const s=await openApprovedLegacyStableFixtures(builder,source.canonicalId),{blueprint,mounted}=s;
 assert.deepEqual(s.source,icepathSource);
 assert.equal(s.overlaySha256,'f18abd367a64e5b3e9d30d03a1d9004e2b9f820d16c2b8e59bec0e897154e41f');
 assert.deepEqual(mounted.doors.map(d=>d.portalAt),[[9,1,1],[9,1,13]]);
 const penNames=['west-front','east-front','west-rear','east-rear'];
 const cells=new Map(mounted.staticPlacements.map(c=>[c.at.join(),c]));
 const roofs=new Map(mounted.staticPlacements.filter(c=>c.role==='roof').map(c=>[[c.at[0],c.at[2]].join(),c]));
 const facings=['north','east','south','west'];
 const columnsByPen=penNames.map(name=>{
  const room=blueprint.rooms.find(r=>r.id===name);assert(room);
  assert(blueprint.portals.some(p=>p.from==='aisle'&&p.to===name&&p.passable&&p.opening==='open-stall-bay'));
  return blueprint.walkable.filter(p=>p.every((n,i)=>n>=room.min[i]&&n<room.max[i])).map(([x,y,z])=>{
   const roof=roofs.get([x,z].join()),yaw=facings.indexOf(roof?.orientation==='none'?'north':roof?.orientation);
   assert(y===1&&cells.get([x,0,z].join())?.asset==='live:wood'&&roof?.asset==='pack3:025'&&roof.at[1]>=3&&yaw>=0);
   return [x,z,roof.at[1],roof.asset,yaw];
  });
 });
 assert.deepEqual(columnsByPen.map(g=>g.length),[30,30,20,20]);
 assert.equal(new Set(columnsByPen.flat().map(([x,z])=>[x,z].join())).size,100);
 const policy={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,label:blueprint.title,turns:0,floor:4,linkedPenAisle:'aisle',penNames,columnsByPen,columns:columnsByPen.flat()};
 const {planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
 const entry=Object.freeze({canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,category:'stable',biome:'snow',size:'medium',placement:s.placement,settlements:Object.freeze(['village'])});
 const exact=(id,o)=>id===source.canonicalId&&o?.version===source.sourceVersion&&o.settlement==='village';
 return {policy,explicitPolicy:true,blueprint,fixture:s.fixture,sourceBindingSha256:hash({fixture:s.fixture,policy}),overlaySha256:s.overlaySha256,
  mount(value){assert.equal(hash(value),source.sourceVersion);return mounted;},
  catalog:Object.freeze({get:id=>id===source.canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===0?planBuildingPlacement(s.placement,{origin:o.origin,turns:0},ground):null})};
}
