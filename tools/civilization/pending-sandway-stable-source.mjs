import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openApprovedLegacyStableFixtures} from './pending-approved-legacy-stable-fixtures.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const sandwaySource=Object.freeze({canonicalId:'r1:stable:desert:medium:002',sourceVersion:'7bb465fa62c3ab7c5b4c23497694a489b3c114df9c9689f71f90eb21b6b4ac6e',placementContractSha256:'95eb1a98bbe1faca5a820a98574c33f09f42850e496a9d8c6645af1ca1e2ad34'});
export async function openSandwayStable(builder,source){
 assert.deepEqual(source,sandwaySource);
 const s=await openApprovedLegacyStableFixtures(builder,source.canonicalId),{blueprint,mounted}=s;
 assert.deepEqual(s.source,sandwaySource);
 assert.equal(s.overlaySha256,'4bdd8eaa5c27b5fc6f2a52cdddad39bea96913fac222a7c328c82bdade1659f3');
 assert.deepEqual(mounted.doors.map(d=>d.portalAt),[[9,1,1],[9,1,11]]);
 const penNames=['west-front','east-front','west-rear','east-rear'];
 const cells=new Map(mounted.staticPlacements.map(c=>[c.at.join(),c]));
 const roofs=new Map(mounted.staticPlacements.filter(c=>c.role==='roof').map(c=>[[c.at[0],c.at[2]].join(),c]));
 const facings=['north','east','south','west'];
 const columnsByPen=penNames.map(name=>{
  const room=blueprint.rooms.find(r=>r.id===name);assert(room);
  assert(blueprint.portals.some(p=>p.from==='aisle'&&p.to===name&&p.passable&&p.opening==='open-stall-bay'));
  return blueprint.walkable.filter(p=>p.every((n,i)=>n>=room.min[i]&&n<room.max[i])).map(([x,y,z])=>{
   const roof=roofs.get([x,z].join()),yaw=facings.indexOf(roof?.orientation==='none'?'north':roof?.orientation);
   assert(y===1&&cells.get([x,0,z].join())?.asset==='live:stone'&&roof?.asset==='pack3:024'&&roof.at[1]>=3&&yaw>=0);
   return [x,z,roof.at[1],roof.asset,yaw];
  });
 });
 assert.deepEqual(columnsByPen.map(g=>g.length),[10,10,30,30]);
 assert.equal(new Set(columnsByPen.flat().map(([x,z])=>[x,z].join())).size,80);
 const policy={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,label:blueprint.title,turns:0,floor:3,linkedPenAisle:'aisle',penNames,columnsByPen,columns:columnsByPen.flat()};
 const {planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
 const entry=Object.freeze({canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,category:'stable',biome:'desert',size:'medium',placement:s.placement,settlements:Object.freeze(['village'])});
 const exact=(id,o)=>id===source.canonicalId&&o?.version===source.sourceVersion&&o.settlement==='village';
 return {policy,explicitPolicy:true,blueprint,fixture:s.fixture,sourceBindingSha256:hash({fixture:s.fixture,policy}),overlaySha256:s.overlaySha256,
  mount(value){assert.equal(hash(value),source.sourceVersion);return mounted;},
  catalog:Object.freeze({get:id=>id===source.canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===0?planBuildingPlacement(s.placement,{origin:o.origin,turns:0},ground):null})};
}
