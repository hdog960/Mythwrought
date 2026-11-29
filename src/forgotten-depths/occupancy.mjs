import {ambushCell} from './ambush-geometry.mjs';
import {structureFor,structureCell,occupiedSignature} from './monuments.mjs';
import {pitCell,breakawayCell,falseFloorCell} from './structural-traps.mjs';
// Actual occupied authored cells, excluding higher-priority structural trap geometry and protected/gate cells.
export function occupiedStructure(base,furnished,q){
 const spec=structureFor(q,base.dungeonId);if(!spec)return null;
 const v=furnished.view(),pit=furnished.pits.find(p=>p.roomId===q.id),walkway=furnished.walkways.find(p=>p.roomId===q.id),falseFloor=furnished.falseFloors.find(p=>p.roomId===q.id),ambush=furnished.ambushes.find(p=>p.roomId===q.id),cells=new Map();
 for(const [a,b,c,d,e,f] of spec.boxes)for(let u=a;u<=d;u++)for(let w=b;w<=e;w++)for(let z=c;z<=f;z++){
  const p=[q.x+u,q.y+w,q.z+z];
  if(structureCell(q,spec,...p)&&base.cell(...p)===2&&pitCell(pit,...p)===null&&breakawayCell(walkway,...p)===null&&falseFloorCell(falseFloor,...p)===null&&ambushCell(ambush,...p)===null&&v.classify(...p)==="ordinary-interior")cells.set([u,w,z].join(","),[u,w,z]);
 }
 const actual=[...cells.values()];return {id:spec.id,signature:occupiedSignature(actual),count:actual.length};
}
