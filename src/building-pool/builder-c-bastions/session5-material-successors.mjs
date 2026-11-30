// Same-ID source-only successors; preserve original wall and shop source bytes.
import {getBuilderCSession1CityWalls} from './session1-city-wall.mjs';
import {getBuilderCSession2CityWalls} from './session2-city-walls.mjs';
import {getBuilderCSession3CityWalls} from './session3-city-wall.mjs';
import {getBuilderCSession05Commerce} from './session5-commerce.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function correctShelterBearing(bp){
 const cells=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),c])));
 const backing=new Set();
 for(const m of bp.modules.filter(m=>/shelter-crest|shelter-ridge/.test(m.role)))for(const [x,y,z,ref] of m.cells){
  const k=key(x,y-1,z),lower=cells.get(k);
  if(lower&&ref.startsWith('pack3:')&&lower[3].startsWith('pack3:'))backing.add(k);
 }
 if(!backing.size)throw Error('No diagnosed shelter backing coordinates');
 return {...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>backing.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack2:013']:c)})),materialSuccessor:{originalId:bp.id,quotaDelta:0,source:'S05 shelter bearing contact',replacedCells:backing.size,physicalSpanQualified:false}};
}
export function correctBookshelves(bp){
 if(bp.id!=='r2:bookshop:desert:medium:01')throw Error('Incorrect successor ID');
 const voxels=bp.voxels.map(v=>v.material==='pack5:083'&&v.role==='bookshelf'?{...v,material:'pack5:084',orientation:0}:v);
 if(voxels.filter(v=>v.material==='pack5:084').length!==2)throw Error('Unexpected bookshelf count');
 const refs=[...new Set([...voxels.map(v=>v.material),'pack2:020'])].sort();
 return {...bp,voxels,unresolvedDependencies:refs.map(ref=>({ref,issue:'Actual physical variant, orientation, occupied offsets, collision, support, span, mounting, WebGL2 and integration subject to qualification'})),materialSuccessor:{originalId:bp.id,quotaDelta:0,source:'S05 actual bookshelf family correction',replacedCells:2,variant:'scholar-oak-stack'}};
}
export function getBuilderCSession05WallSuccessors(){return [...getBuilderCSession1CityWalls(),...getBuilderCSession2CityWalls(),...getBuilderCSession3CityWalls()].map(correctShelterBearing);}
export function getBuilderCSession05BookshopSuccessor(){return correctBookshelves(getBuilderCSession05Commerce()[0]);}
