import {ENVIRONMENT_GROUND as material} from '../environment-ground.mjs';
import {PHYSICAL_MAX_Y} from '../world-height.mjs';
import {BLOCK,worldKey} from '../voxel.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';

const rootRock=new Set([BLOCK.GRASS,material.gneiss,material.slate,material.scree]);

function describe(slug,name,site,anchors,wood,canopy,renewDays){
  const freezeRows=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
  return Object.freeze({
    id:'veilreach:tree:'+slug,name,site,anchors:freezeRows(anchors),
    wood:freezeRows(wood),canopy:freezeRows(canopy),renewDays
  });
}

export const frontierTrees=Object.freeze([
  describe('windcut-shelf-juniper','Windcut Shelf Juniper','gate',
    [[-14,-4],[-15,-6],[-12,5],[-16,0],[-11,-9],[-13,8],[-17,1],[-14,10]],
    [[0,1,0],[0,2,0],[1,2,0],[1,3,0],[2,3,0],[3,3,0],[3,4,0]],
    [[1,3,-1,4,3,1],[2,4,-2,5,4,1],[3,5,-1,4,5,0]],3),
  describe('gleamstep-fan-pine','Gleamstep Fan Pine','ravine',
    [[14,-9],[16,-7],[13,-5],[15,-5],[12,-8],[18,-9],[16,-6],[19,-12]],
    [[0,1,0],[0,2,0],[0,3,0],[0,4,0],[0,4,1],[0,4,2],[0,5,2],[0,5,3]],
    [[-2,4,1,2,4,4],[-3,5,2,3,5,5],[-1,6,3,1,6,5]],4),
  describe('needlewalk-fork-cedar','Needlewalk Fork Cedar','needlewalk',
    [[-7,14],[-8,15],[-6,16],[-9,15],[-7,16],[-10,14],[-6,13],[-5,14]],
    [[0,1,0],[0,2,0],[0,3,0],[-1,3,0],[-1,4,0],[-1,5,0],[-2,5,0],
      [1,3,0],[1,4,0],[1,5,0],[1,6,0],[1,7,0]],
    [[-3,5,-1,-1,6,1],[-2,7,0,-1,7,0],[0,6,-1,2,7,1],[1,8,0,1,8,0]],5)
]);

export function buildFrontierTreeCells(spec,x,y,z){
  const cells=new Map();
  function put(dx,dy,dz,id){
    const cell=[x+dx,y+dy,z+dz];
    const key=worldKey(...cell);
    if(!cells.has(key))cells.set(key,Object.freeze([...cell,id]));
  }
  for(const [dx,dy,dz] of spec.wood)put(dx,dy,dz,BLOCK.WOOD);
  for(const [x0,y0,z0,x1,y1,z1] of spec.canopy)
    for(let dx=x0;dx<=x1;dx++)for(let dy=y0;dy<=y1;dy++)for(let dz=z0;dz<=z1;dz++)
      put(dx,dy,dz,BLOCK.LEAVES);
  return [...cells.values()];
}

export function planFrontierTrees(source){
  const plans=[],occupied=new Set();
  for(const spec of frontierTrees){
    const site=source[spec.site];
    if(!site)continue;
    const anchors=spec.anchors.map(([dx,dz])=>[site.x+dx,site.z+dz])
      .map(([x,z])=>[x,z,veilreachSeedRoll(source.profile.seed,x,z,655)])
      .sort((a,b)=>a[2]-b[2]);
    for(const [x,z] of anchors){
      let rootY=site.floor+29;
      while(rootY>=site.floor&&source.get(x,rootY,z)===BLOCK.AIR)rootY--;
      if(rootY<site.floor||!rootRock.has(source.get(x,rootY,z))||
         source.get(x,rootY-1,z)===BLOCK.AIR)continue;
      const cells=buildFrontierTreeCells(spec,x,rootY,z);
      if(cells.some(([px,py,pz])=>py>PHYSICAL_MAX_Y||source.get(px,py,pz)!==BLOCK.AIR||
         occupied.has(worldKey(px,py,pz))))continue;
      for(const [px,py,pz] of cells)occupied.add(worldKey(px,py,pz));
      plans.push(Object.freeze({
        id:spec.id,root:Object.freeze([x,rootY,z]),cells:Object.freeze(cells),renewDays:spec.renewDays
      }));
      break;
    }
  }
  return Object.freeze(plans);
}

const adjacent=Object.freeze([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]);

// The terrain edit owner uses these cells to drop dependent geometry. A cut
// within the canopy keeps branches with a continuous connection to the root.
export function disconnectedTreeCells(tree,x,y,z){
  const target=worldKey(x,y,z);
  if(target===worldKey(...tree.root))return tree.cells.map(cell=>cell.slice(0,3));
  const indexed=new Map(tree.cells.map(([px,py,pz])=>[worldKey(px,py,pz),[px,py,pz]]));
  if(!indexed.delete(target))return [];
  const [rx,ry,rz]=tree.root,basal=worldKey(rx,ry+1,rz);
  if(!indexed.has(basal))return [...indexed.values()];
  const supported=new Set([basal]);
  for(const key of supported){
    const [px,py,pz]=indexed.get(key);
    for(const [dx,dy,dz] of adjacent){
      const next=worldKey(px+dx,py+dy,pz+dz);
      if(indexed.has(next))supported.add(next);
    }
  }
  return [...indexed].filter(([key])=>!supported.has(key)).map(([,cell])=>cell);
}

export function planFrontierTreeRenewal({source,world,receipt,now,verifyHarvest,canPlace}){
  if(!Number.isSafeInteger(now)||!Number.isSafeInteger(receipt?.harvestedAt)||receipt.harvestedAt<0||
     !['generator','sourceVersion','seed'].every(key=>receipt.profile?.[key]===source.profile[key])||
     !Array.isArray(receipt.root)||receipt.root.length!==3||!verifyHarvest(receipt))return null;
  const tree=source.trees?.find(candidate=>candidate.id===receipt.id&&
    candidate.root.every((value,index)=>value===receipt.root[index]));
  if(!tree)return null;
  const due=receipt.harvestedAt+tree.renewDays*SKY_DAY_MS;
  const root=tree.root;
  if(!Number.isSafeInteger(due)||now<due||world.edits?.has(worldKey(...root))||
     world.get(...root)!==source.get(...root))return null;
  for(const [x,y,z] of tree.cells){
    const cell=[x,y,z];
    if(world.edits?.get(worldKey(...cell))!==BLOCK.AIR||world.get(...cell)!==BLOCK.AIR||
       world.getPack2State?.(...cell)||world.pack3Runtime?.get?.(cell)||
       world.manual14Layer?.get?.(cell)||world.pack5Layer?.cell?.(cell)||!canPlace(cell))return null;
  }
  return Object.freeze({id:tree.id,root,cells:tree.cells,due});
}
