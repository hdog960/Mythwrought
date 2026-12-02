// S08 same-ID pillar footing successor. Retain prior source history and exact geometry.
import {getBuilderCSession07EffectiveWalls} from './session7-pillar-contacts.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function correctPillarFootings(bp){
 const map=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),{c,role:m.role}]))),bases=new Set(),columns=[];
 for(const m of bp.modules.filter(m=>/^(second-)?shelter-pillar$/.test(m.role)))for(const [x,y,z,ref] of m.cells){
  const below=map.get(key(x,y-1,z));if(below?.role===m.role)continue;
  if(below?.role!=='roof'||below.c[3]!=='pack1:007')throw Error('unexpected pillar base '+key(x,y,z));
  const k=key(x,y-1,z);if(bases.has(k))throw Error('duplicate footing');
  bases.add(k);let cy=y-2,depth=0,materials=new Set();while(map.has(key(x,cy,z))){materials.add(map.get(key(x,cy,z)).c[3]);depth++;cy--;}
  columns.push({at:[x,y-1,z],lowerOccupiedDepth:depth,lowestY:cy+1,lowerMaterials:[...materials].sort()});
 }
 if(bases.size!==8)throw Error('unexpected footing count '+bp.id);
 return {...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>bases.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack1:002']:c)})),footingSuccessor:{originalId:bp.id,quotaDelta:0,replacedCells:bases.size,columns,lowerMaterialContactQualified:false,structuralStrengthQualified:false}};
}
export function getBuilderCSession08EffectiveWalls(){return getBuilderCSession07EffectiveWalls().map(correctPillarFootings);}
