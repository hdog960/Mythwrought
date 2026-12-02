// Same-coordinate S10 lower support corrections restricted to the 32 S08 footing columns.
import {getBuilderCSession08EffectiveWalls} from './session8-pillar-footings.mjs';
import {validateBlueprint} from '../roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../roadmap-3b/assets.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
const inset=new Set(['biome130:094','biome130:096','biome130:101']);
export function reinforceFortificationLowerColumns(bp){
 const map=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),{c,role:m.role}]))),replace=new Set();
 for(const col of bp.footingSuccessor.columns){const [x,y,z]=col.at;for(let yy=1;yy<y;yy++){const k=key(x,yy,z),v=map.get(k);if(!v)throw Error('interrupted inherited column');if(yy===1){if(v.role!=='floor'||v.c[3]!=='pack1:007')throw Error('floor scope');replace.add(k);}else if(inset.has(v.c[3])){if(v.role!=='wall')throw Error('wall scope');replace.add(k);}else if(v.c[3]!=='pack3:069')throw Error('unknown lower column material');}}
 const expected={'enchanted-forest':208,temperate:8,snow:224,mountain:232}[bp.biome];
 if(replace.size!==expected)throw Error('correction scope changed '+bp.id);
 const out={...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>replace.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack1:002']:c)})),dependencies:[...new Set([...bp.dependencies,'pack1:002'])],lowerColumnSuccessor:{originalId:bp.id,quotaDelta:0,changedMaterials:replace.size,footingColumns:bp.footingSuccessor.columns.length,structuralStrengthQualified:false,terrainContactQualified:false,visualQualified:false}};
 validateBlueprint(out,ASSET_CATALOG);return out;
}
export function getBuilderCSession10EffectiveWalls(){return getBuilderCSession08EffectiveWalls().map(reinforceFortificationLowerColumns);}
