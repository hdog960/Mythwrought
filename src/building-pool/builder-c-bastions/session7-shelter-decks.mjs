// Bounded same-ID shelter deck support successor, derived only from S05 effective originals.
import {getBuilderCSession05WallSuccessors} from './session5-material-successors.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function reinforceShelterDeck(bp){
 const original=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[key(...c.slice(0,3)),c]))),replace=new Set(),stats=[];
 for(const m of bp.modules.filter(x=>/^(second-)?shelter-roof$/.test(x.role))){
  const deck=new Map(m.cells.map(c=>[key(...c.slice(0,3)),c])),supported=new Set(),queue=[],distance=new Map();
  for(const [x,y,z,ref] of m.cells){const k=key(x,y,z);if(ref!=='pack2:013')replace.add(k);if(original.has(key(x,y-1,z))){supported.add(k);distance.set(k,0);queue.push([x,y,z]);}}
  if(!supported.size)throw Error('no existing pillar under deck');
  for(let i=0;i<queue.length;i++){const [x,y,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,y,z+dz],k=key(...p);if(deck.has(k)&&!distance.has(k)){distance.set(k,distance.get(key(x,y,z))+1);queue.push(p);}}}
  if(distance.size!==deck.size)throw Error('disconnected deck');
  const affected=m.cells.filter(([x,y,z,ref])=>ref==='pack2:013'&&!original.has(key(x,y-1,z)));
  stats.push({role:m.role,deckCells:deck.size,pillarContacts:supported.size,affected:affected.length,maxAffectedDistance:Math.max(...affected.map(c=>distance.get(key(...c.slice(0,3))))),maxDeckDistance:Math.max(...distance.values())});
 }
 return {...bp,modules:bp.modules.map(m=>({...m,cells:m.cells.map(c=>replace.has(key(...c.slice(0,3)))?[...c.slice(0,3),'pack2:013']:c)})),spanSuccessor:{originalId:bp.id,quotaDelta:0,changedMaterials:replace.size,stats,structuralStrengthQualified:false,pillarPhysicalContactQualified:false}};
}
export function getBuilderCSession07ShelterSuccessors(){return getBuilderCSession05WallSuccessors().map(reinforceShelterDeck);}
