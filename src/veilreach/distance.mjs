import {createSkylands,VEILREACH_SOURCE_V2} from './generation.mjs';
import {BLOCK,voxelTerrainAppearance} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../environment-ground.mjs';
import {runtimeMeshKey,runtimeSectionBounds,runtimeSectionForY} from '../world-height.mjs';
import {GpuUploadRetry} from '../gpu-recovery.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';

export const VEILREACH_DISTANCE_OFFSET=512;
export const VEILREACH_DISTANCE_MAX_BYTES=24_576*36;
const standardVertices=VEILREACH_DISTANCE_MAX_BYTES/36;
const uploadBytes=65_536;
// Store each quad as four vertices and reuse its two triangle indices.
// Retain the existing vertex count and per-transfer limits.
const vertexBytes=28;
const faceIndexBytes=6*Uint16Array.BYTES_PER_ELEMENT;
const indexFaces=standardVertices/4;
const indexBytes=indexFaces*faceIndexBytes;
const indexedVertices=indexFaces*6;
const quadCorners=[0,1,2,5];
const radius=420;
const handoffRadius=112;
const atlasMoveThreshold=64;
const localCoverageVertices=3072;
const localSectionVertices=384;
const light=[[.73,.77],[.48,1],[.67,.85]];
const planes=[
  {axis:0,axes:[1,2]}, {axis:1,axes:[0,2]}, {axis:2,axes:[0,1]}
];
const leaves=new Set([BLOCK.LEAVES,G.coldNeedles,G.moonLeaves]);
const trunks=new Set([BLOCK.WOOD,G.aetherBark]);

function appearance(id){
  const value=voxelTerrainAppearance(id);
  return leaves.has(id)?{...value,tag:18}:trunks.has(id)?{...value,tag:4}:value;
}

function pushFace(vertices,axis,positive,plane,[u0,v0,u1,v1],id){
  const [u,v]=planes[axis].axes;
  const {rgb,tag}=appearance(id);
  const color=rgb.map(n=>n*light[axis][Number(positive)]);
  const indices=positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1];
  const corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  for(const index of indices){
    const [a,b]=corners[index],position=[];
    position[axis]=plane;
    position[u]=a;
    position[v]=b;
    const [x,y,z]=position;
    // World-space geology keeps its continuous grain. Legacy block artwork
    // repeats the same local UV orientation as each physical cube face.
    const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
      axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
    vertices.push(...position,...color,...uv,tag+VEILREACH_DISTANCE_OFFSET);
  }
}

// Merge only faces with identical material, normal and physical plane.
// Two directional passes preserve every exposed sample and its world UV.
function mergeRectangles(rects,axis){
  const other=1-axis;
  const sorted=rects.sort((a,b)=>a[other]-b[other]||a[other+2]-b[other+2]||a[axis]-b[axis]);
  const merged=[];
  for(const rect of sorted){
    const last=merged.at(-1);
    if(last&&last[other]===rect[other]&&last[other+2]===rect[other+2]&&last[axis+2]===rect[axis]){
      last[axis+2]=rect[axis+2];
    }else merged.push(rect);
  }
  return merged;
}

function* editSnapshot(world,x,z){
  const rows=new Map();
  let scanned=0;
  for(const [key,id] of world?.edits??[]){
    if(++scanned%256===0)yield;
    const [px,py,pz]=key.split(',').map(Number);
    if(runtimeSectionForY(py)<=0||Math.abs(px-x)>radius+32||Math.abs(pz-z)>radius+32)continue;
    const cx=Math.floor(px/16),cz=Math.floor(pz/16),chunk=cx+','+cz;
    if(!rows.has(chunk))rows.set(chunk,{cells:new Map(),columns:new Map()});
    const tile=rows.get(chunk),column=px+','+pz;
    tile.cells.set(key,id);
    if(!tile.columns.has(column))tile.columns.set(column,[]);
    tile.columns.get(column).push([py,id]);
  }
  return rows;
}

// One proxy column samples one actual physical column. Use every occupied
// layer and material along that column, so cliffs, undercuts and strata are
// sourced from voxels. Grid footprints still simplify horizontal detail.
// One immutable sampled-column cache per atlas job, shared by candidate tiers
// and seam transactions. No rows, GPU buffers or world edits are cached here.
// Include the source edit column owner in the key; a new snapshot/revision
// always creates a new cache. The fixed 192-entry ceiling is 98,688 bytes of
// typed cell data, plus bounded key/map overhead.
export function createVeilreachColumnCache(stats={},limit=192){
  if(!Number.isInteger(limit)||limit<1||limit>192)throw Error('Invalid Veilreach column cache limit');
  const samples=new Map();
  return Object.freeze({
    read(key,build){
      if(samples.has(key)){
        stats.columnCacheHits=(stats.columnCacheHits??0)+1;
        return samples.get(key);
      }
      stats.columnCacheMisses=(stats.columnCacheMisses??0)+1;
      const value=build();
      if(samples.size>=limit)samples.delete(samples.keys().next().value);
      samples.set(key,value);
      stats.columnCachePeak=Math.max(stats.columnCachePeak??0,samples.size);
      return value;
    },
    size:()=>samples.size
  });
}

// A visual-only column joins fine surface geology to the existing coarse
// deep rock at a common solid interval. Preserve every upper fine cell,
// including exposed cliff strata; never invent a bridge across an air gap.
// If a safe solid join does not exist, retain the full fine column.
export function veilreachSurfaceBandColumn(fine,coarse,depth=8){
  if(!Number.isInteger(depth)||depth<4||depth>16)throw Error('Invalid Veilreach surface band');
  if(fine.minY>fine.maxY||coarse.minY>coarse.maxY)return fine;
  const highest=Math.min(fine.maxY,coarse.maxY)-depth;
  let join=-1;
  for(let y=highest;y>=Math.max(fine.minY,coarse.minY)+2;y--){
    if(fine.values[y]&&coarse.values[y]&&fine.values[y-1]&&coarse.values[y-1]&&
      fine.values[y-2]&&coarse.values[y-2]){join=y;break;}
  }
  if(join<0)return fine;
  const values=new Uint16Array(fine.values);
  values.set(coarse.values.subarray(0,join),0);
  return {values,minY:Math.min(coarse.minY,join),maxY:fine.maxY};
}

export function* chunkMesh(terrain,cx,cz,step,edits,{sectionMask=-1,foliageGrid=0,stepAt,neighborSampling,interiorBaseStep=0,columnCache=null,surfaceBand=0,surfaceBandDeepStep=0}={}){
  const x0=cx*16,z0=cz*16;
  const columns=new Map(),owners=new Map();
  // Per-mesh immutable occupancy runs, bounded by actual sampled arrays.
  // Use only for side rejection; never change material or exposed face order.
  const solidEnds=new WeakMap();
  let memoizedRuns=0;
  function occupiedEnd(cells,y){
    let ends=solidEnds.get(cells);
    if(!ends){
      if(memoizedRuns>=64){let i=y+1;while(cells[i])i++;return i;}
      memoizedRuns++;
      ends=new Uint16Array(cells.length);
      let end=cells.length;
      for(let i=cells.length-1;i>=0;i--){
        if(!cells[i])end=i;
        else ends[i]=end;
      }
      solidEnds.set(cells,ends);
    }
    return ends[y];
  }
  const readEdits=edits.get(cx+','+cz);
  function column(x,z,width=step){
    const key=x+','+z+','+width;
    if(columns.has(key))return columns.get(key);
    // Keep the original sampled column on the outside ring of a protected
    // tile. Subdivide only its interior, without altering neighboring faces.
    if(interiorBaseStep&&width===step&&x>=x0&&x<x0+16&&z>=z0&&z<z0+16&&
      (x===x0||x+step===x0+16||z===z0||z+step===z0+16)){
      width=interiorBaseStep;
      x=Math.floor(x/width)*width;z=Math.floor(z/width)*width;
    }
    const half=Math.floor(width/2);
    let sampleX=x+half,sampleZ=z+half;
    let span=terrain.rockSpan(sampleX,sampleZ);
    // Prefer the native root column of a tree shown in this detail tier.
    // A nearby tree that the tier skips cannot keep that crown grounded.
    const sampleGrid=neighborSampling?.get(Math.floor(x/16)+','+Math.floor(z/16))??foliageGrid;
    const rootFocused=Boolean(interiorBaseStep&&width<interiorBaseStep&&
      x>=x0&&x<x0+16&&z>=z0&&z<z0+16);
    if(stepAt&&(width>=4||rootFocused)){
      const representative=sampleGrid?terrain.treeSample(x,z,width,sampleGrid):null;
      const trunk=representative??(width<=8&&!rootFocused?terrain.treeSample(x,z,width):null)??
        (rootFocused&&!sampleGrid?terrain.treeSample(x,z,width):null);
      if(trunk&&(rootFocused||!span||trunk.top-span.maxY>=3)){
        sampleX=trunk.x;
        sampleZ=trunk.z;
        span=terrain.rockSpan(sampleX,sampleZ);
      }
    }
    const outsideKey=Math.floor(x/16)+','+Math.floor(z/16);
    const outside=edits.get(outsideKey),sampleKey=sampleX+','+sampleZ;
    const build=()=>{
      const values=new Uint16Array(257);
      let minY=span?.minY??257,maxY=span?.maxY??19;
      if(span)for(let y=minY;y<=maxY;y++)values[y]=terrain.rock(sampleX,y,sampleZ);
      for(const [y,id] of outside?.columns.get(sampleKey)??[]){
        minY=Math.min(minY,y);
        maxY=Math.max(maxY,y);
        values[y]=id;
      }
      return {values,minY,maxY};
    };
    const raw=columnCache?columnCache.read(outsideKey+'|'+sampleKey,build):build();
    // Never cache the composed representation in the raw source cache.
    // Only the natural interior is eligible; outer ring and edited columns
    // retain their original exact sampling context.
    let result=raw;
    if(surfaceBand&&rootFocused&&!readEdits&&width===step){
      // A successor must not discard the intermediate band's deep detail.
      // Reconstruct its original outer ring before taking the deep sample.
      let coarseWidth=surfaceBandDeepStep||interiorBaseStep;
      let a=Math.floor(x/coarseWidth)*coarseWidth,b=Math.floor(z/coarseWidth)*coarseWidth;
      if(surfaceBandDeepStep&&(a===x0||b===z0||a+coarseWidth===x0+16||b+coarseWidth===z0+16)){
        coarseWidth=interiorBaseStep;a=Math.floor(x/coarseWidth)*coarseWidth;b=Math.floor(z/coarseWidth)*coarseWidth;
      }
      const coarse=column(a,b,coarseWidth);
      result=veilreachSurfaceBandColumn(raw,coarse,surfaceBand);
    }
    columns.set(key,result);
    return result;
  }
  function face(y,axis,positive,plane,rect,id){
    const section=runtimeSectionForY(y);
    if(!(sectionMask&1<<(section-1)))return;
    if(!owners.has(section))owners.set(section,new Map());
    const groups=owners.get(section);
    const key=[axis,positive,plane,id].join('|');
    if(!groups.has(key))groups.set(key,{axis,positive,plane,id,rects:[]});
    groups.get(key).rects.push(rect);
  }

  // Merge collinear side faces within an owner. Keep real Y planes instead
  // of rounding elevations or painting the whole vertical interval a color.
  for(let x=x0;x<x0+16;x+=step)for(let z=z0;z<z0+16;z+=step){
    if((step===1||surfaceBand)&&z===z0&&x!==x0&&(x-x0)%4===0)yield;
    const {values:cells,minY,maxY}=column(x,z);
    if(minY>maxY)continue;
    for(let y=minY;y<=maxY;y++){
      const id=cells[y];
      if(!id)continue;
      if(!cells[y-1])face(y,1,false,y,[x,z,x+step,z+step],id);
      if(!cells[y+1])face(y,1,true,y+1,[x,z,x+step,z+step],id);
    }
    for(const [axis,positive,dx,dz] of [[0,false,-1,0],[0,true,step,0],[2,false,0,-1],[2,true,0,step]]){
      const plane=(axis===0?x:z)+(positive?step:0),start=axis===0?z:x;
      const neighborWidth=stepAt?.(Math.floor((x+dx)/16),Math.floor((z+dz)/16))??step;
      const span=Math.min(step,neighborWidth);
      for(let along=start;along<start+step;along+=span){
        const nx=axis===0?x+dx:along,nz=axis===0?along:z+dz;
        const neighbor=column(Math.floor(nx/neighborWidth)*neighborWidth,
          Math.floor(nz/neighborWidth)*neighborWidth,neighborWidth).values;
        if(cells===neighbor)continue;
        for(let y=minY;y<=maxY;){
          const id=cells[y];
          if(neighbor[y]){y=occupiedEnd(neighbor,y);continue;}
          if(!id){y++;continue;}
          const section=runtimeSectionForY(y);
          const end=runtimeSectionBounds(section).maxY+1;
          let top=y+1;
          while(top<end&&cells[top]&&!neighbor[top]&&(foliageGrid||cells[top]===id))top++;
          const rect=axis===0?[y,along,top,along+span]:[along,y,along+span,top];
          face(y,axis,positive,plane,rect,foliageGrid?cells[Math.floor((y+top-1)/2)]:id);
          y=top;
        }
      }
    }
  }

  // Group only resolved native trunk/canopy cells. With a two-band canopy,
  // tree XZ, top Y and bottom Y remain tied to the actual tree. Split at
  // owner boundaries before batching so physical publication can hide the
  // matching part of a tree without a second mesh upload.
  const plants=new Map();
  const samples=new Map();
  const native=terrain.vegetationCells(cx,cz);
  const fallbackTrees=new Map();
  // Repeated native and canopy-box visits ask the same immutable rock question.
  // One tile-local byte cache; 0 unknown, 1 air, 2 rock. No edit/source mutation.
  let plantRock=null;
  function rockAtPlant(x,y,z){
    if(y<0||y>256||x<x0||x>=x0+16||z<z0||z>=z0+16)return Boolean(terrain.rock(x,y,z));
    plantRock??=new Uint8Array(256*257);
    const i=((x-x0)*16+z-z0)*257+y;
    return (plantRock[i]||(plantRock[i]=terrain.rock(x,y,z)?2:1))===2;
  }
  if(foliageGrid&&stepAt){
    // A sparse canopy can occupy the entire upper section with its trunk
    // rooted in the owner below. Retain a real canopy in an otherwise empty
    // visual owner so the last branches cannot vanish at physical retirement.
    const represented=new Set(owners.keys());
    for(const {cell:[,y],id,owner:key} of native){
      if(!leaves.has(id)&&!trunks.has(id))continue;
      if(!samples.has(key))samples.set(key,terrain.treeRepresentative(key,foliageGrid));
      const section=runtimeSectionForY(y);
      if(samples.get(key))represented.add(section);
      else if(!fallbackTrees.has(section))fallbackTrees.set(section,key);
    }
    for(const section of represented)fallbackTrees.delete(section);
  }
  for(const {cell:[x,y,z],id,owner:key} of native){
    if(!leaves.has(id)&&!trunks.has(id))continue;
    const section=runtimeSectionForY(y);
    if(foliageGrid){
      if(!samples.has(key))samples.set(key,terrain.treeRepresentative(key,foliageGrid));
      if(!samples.get(key)&&fallbackTrees.get(section)!==key)continue;
    }
    if(readEdits?.cells.has(`${x},${y},${z}`)||rockAtPlant(x,y,z))continue;
    const leaf=leaves.has(id);
    const group=key+'|'+section+'|'+id+(leaf?'':'|'+x+','+z);
    if(!plants.has(group))plants.set(group,{section,id,leaf,cells:[]});
    plants.get(group).cells.push([x,y,z]);
  }
  // Resolve neighboring canopies as one opaque volume. Overlapping summaries
  // no longer draw coincident outer surfaces or leaves through an authored cell.
  const vegetation=new Map();
  const plantAt=(x,y,z)=>{
    if(x<x0||x>=x0+16||z<z0||z>=z0+16)return 0;
    return vegetation.get(y)?.[(x-x0)*16+z-z0]??0;
  };
  function addPlant(x,y,z,id){
    if(readEdits?.cells.has(`${x},${y},${z}`)||rockAtPlant(x,y,z))return;
    if(!vegetation.has(y))vegetation.set(y,new Uint16Array(256));
    const slice=vegetation.get(y),index=(x-x0)*16+z-z0;
    if(!slice[index]||trunks.has(id))slice[index]=id;
  }
  for(const {id,leaf,cells} of plants.values()){
    if(readEdits){
      for(const [x,y,z] of cells)addPlant(x,y,z,id);
      continue;
    }
    const bottom=Math.min(...cells.map(c=>c[1])),top=Math.max(...cells.map(c=>c[1]));
    const middle=Math.floor((bottom+top)/2);
    const bands=!foliageGrid&&leaf&&top-bottom>=2?
      [cells.filter(c=>c[1]<=middle),cells.filter(c=>c[1]>middle)]:[cells];
    for(const band of bands){
      const min=[0,1,2].map(axis=>Math.min(...band.map(c=>c[axis])));
      const max=[0,1,2].map(axis=>Math.max(...band.map(c=>c[axis]))+1);
      for(let x=min[0];x<max[0];x++)for(let y=min[1];y<max[1];y++)for(let z=min[2];z<max[2];z++)
        addPlant(x,y,z,id);
    }
  }
  for(const [y,slice] of vegetation){
    for(let i=0;i<slice.length;i++){
      const id=slice[i];
      if(!id)continue;
      const x=x0+Math.floor(i/16),z=z0+i%16,at=[x,y,z];
      for(const {axis,axes:[u,v]} of planes)for(const d of [-1,1]){
        const adjacent=at.slice();
        adjacent[axis]+=d;
        if(plantAt(...adjacent))continue;
        face(y,axis,d>0,at[axis]+Number(d>0),[at[u],at[v],at[u]+1,at[v]+1],id);
      }
    }
  }
  return [...owners].map(([section,groups])=>{
    const values=[];
    for(const {axis,positive,plane,rects,id} of groups.values()){
      for(const rect of mergeRectangles(mergeRectangles(rects,0),1))
        pushFace(values,axis,positive,plane,rect,id);
    }
    return {key:runtimeMeshKey(cx,cz,section),section,cx,cz,values};
  });
}

function islandChunks(island,x,z){
  const span=(island.reach??Math.max(island.rx,island.rz)*1.34)+6;
  const tiles=[];
  for(let cx=Math.floor((island.x-span)/16);cx<=Math.floor((island.x+span)/16);cx++)
    for(let cz=Math.floor((island.z-span)/16);cz<=Math.floor((island.z+span)/16);cz++)
      tiles.push({cx,cz});
  return tiles.sort((a,b)=>Math.hypot(a.cx*16+8-x,a.cz*16+8-z)-
    Math.hypot(b.cx*16+8-x,b.cz*16+8-z));
}

function* fillLocalCoverage(terrain,x,z,rows,edits,budget,monumentY,columnCache){
  const ownership=new Map(),missingOwners=[];
  for(const {cx,cz,section} of rows){
    const key=cx+','+cz;
    ownership.set(key,(ownership.get(key)??0)|1<<(section-1));
  }
  const compact=monumentY!==undefined;
  // Keep part of the allowance for the fringe reached before recentering.
  let edgeBudget=compact?0:Math.min(2*localSectionVertices,Math.floor(budget/24)*6);
  // A section one chunk beyond the center-change threshold can enter and
  // leave the physical window while this atlas is still current.
  const reach=compact?handoffRadius:atlasMoveThreshold+16;
  for(let cx=Math.floor((x-reach)/16);cx<=Math.floor((x+reach)/16);cx++)
    for(let cz=Math.floor((z-reach)/16);cz<=Math.floor((z+reach)/16);cz++){
      const distance=Math.hypot(cx*16+8-x,cz*16+8-z);
      if(distance>reach)continue;
      const key=cx+','+cz,mask=terrain.sectionMask(cx,cz)&~(ownership.get(key)??0);
      yield;
      if(!mask)continue;
      const tile={cx,cz,mask,replicas:new Map(),authored:edits.has(key),atEdge:!compact&&distance>atlasMoveThreshold};
      for(let section=1;(1<<(section-1))<=mask;section++){
        if(!(mask&1<<(section-1)))continue;
        const {minY,maxY}=runtimeSectionBounds(section);
        const vertical=compact?Math.max(minY-monumentY,0,monumentY-maxY):0;
        missingOwners.push({tile,section,distance:Math.hypot(distance,vertical)});
      }
    }
  missingOwners.sort((a,b)=>a.distance-b.distance||a.tile.cx-b.tile.cx||a.tile.cz-b.tile.cz||a.section-b.section);
  for(const {tile,section} of missingOwners){
    if(budget<6)break;
    const {cx,cz,mask,replicas,authored,atEdge}=tile;
    // Restore the owners closest to the flight path first. Compact samples
    // leave room for more sections. Authored owners keep their exact cells.
    const sample=compact&&!authored;
    const steps=sample?[8,4,2,1]:[1];
    for(const step of steps){
      if(!replicas.has(step)){
        replicas.set(step,yield* chunkMesh(terrain,cx,cz,step,edits,{sectionMask:mask,columnCache}));
        yield;
      }
      const row=replicas.get(step).find(row=>row.section===section);
      if(!row)continue;
      const count=row.values.length/9;
      const limit=atEdge?budget:budget-edgeBudget;
      if(count>limit||!authored&&(sample||atEdge)&&count>localSectionVertices)continue;
      rows.push(row);
      budget-=count;
      if(atEdge)edgeBudget=Math.max(0,edgeBudget-count);
      break;
    }
  }
}

// V2 only: choose detail by distance to the actual chunk footprint.
export function veilreachNearFieldStep(step,detailRadius,transitionBand,x,z,cx,cz){
  if(!detailRadius)return step;
  const distance=Math.hypot(Math.max(cx*16-x,0,x-(cx+1)*16),
    Math.max(cz*16-z,0,z-(cz+1)*16));
  if(distance<=Math.min(16,detailRadius))return Math.min(2,step);
  if(distance<=detailRadius)return Math.min(4,step);
  if(distance<=detailRadius+transitionBand)return Math.min(8,step);
  return step;
}

// Do not continually cancel a bounded preparation/upload as the player crosses
// chunk boundaries. Source revisions always supersede the pending candidate.
// A published section bounds witness keeps close flight at the original tight
// refresh band. Distant flight does not need a complete new contour every
// 24 blocks. No visual witness on cold boot means fail closed to near mode.
export function veilreachVisualNear(owners,player){
  if(!owners.length)return true;
  for(const {cx,cz,minY,maxY} of owners){
    if(![cx,cz,minY,maxY].every(Number.isFinite))return true;
    const dx=Math.max(cx*16-player.x,0,player.x-(cx+1)*16);
    const dz=Math.max(cz*16-player.z,0,player.z-(cz+1)*16);
    if(dx*dx+dz*dz>32*32)continue;
    const dy=Math.max(minY-player.feet,0,player.feet-maxY-1);
    if(dx*dx+dy*dy+dz*dz<=32*32)return true;
  }
  return false;
}

export function veilreachAtlasAnchor(center,player,pending=false,lead=null,near=true){
  const drift=center?Math.max(Math.abs(player.x-center.x),Math.abs(player.z-center.z),
    Math.abs(player.feet-center.feet)):Infinity;
  const threshold=near?(pending?48:24):(pending?64:56);
  if(center&&drift<=threshold)return center;
  const snap=n=>Math.floor(n/16)*16+8;
  return {x:snap(player.x+(lead?.x??0)),z:snap(player.z+(lead?.z??0)),feet:snap(player.feet+(lead?.feet??0))};
}

// A short measured velocity sample is visual-only, never collision authority.
// Ignore stale frames and teleports; cap the 3-D prediction to eight blocks.
// Detail focus has its own lifetime, independent of the broad contour
// anchor. A pending atlas must not be canceled just to change its focus.
export function veilreachDetailFocus(anchor,player){
  if(!anchor||!player||![anchor.x,anchor.z,anchor.feet,player.x,player.z,player.feet].every(Number.isFinite))return anchor;
  const snap=n=>Math.floor(n/16)*16+8;
  const candidate={x:snap(player.x),z:snap(player.z),feet:snap(player.feet)};
  if(Math.max(Math.abs(candidate.x-anchor.x),Math.abs(candidate.z-anchor.z),Math.abs(candidate.feet-anchor.feet))>48)return anchor;
  return candidate;
}
export function veilreachDetailRefresh(published,player,pending,near){
  if(!published||pending||!near)return false;
  return Math.max(Math.abs(player.x-published.x),Math.abs(player.z-published.z),
    Math.abs(player.feet-published.feet))>16;
}
// Report the owners that survive actual physical-mesh exclusion. Cumulative
// admissions are not equivalent to detail delivered to the player.
export function veilreachVisibleNative(owners,detailed,player){
  let sections=0,vertices=0,nearSections=0,nearVertices=0,masked=0,cliffSections=0,cliffGain=0,nearCliffSections=0,nearCliffGain=0;
  const tiles=new Set(),nearTiles=new Set();
  for(const o of owners){
    if(!o.nativeShell)continue;
    if(detailed.has(o.key)){masked++;continue;}
    sections++;vertices+=o.count;tiles.add(o.cx+','+o.cz);
    if(o.nativeCliffGain>0){cliffSections++;cliffGain+=o.nativeCliffGain;}
    if(!player)continue;
    const dx=Math.max(o.cx*16-player.x,0,player.x-(o.cx+1)*16),
      dz=Math.max(o.cz*16-player.z,0,player.z-(o.cz+1)*16),
      dy=Math.max(o.minY-player.feet,0,player.feet-o.maxY-1);
    if(dx*dx+dy*dy+dz*dz<=32*32){
      nearSections++;nearVertices+=o.count;nearTiles.add(o.cx+','+o.cz);
      if(o.nativeCliffGain>0){nearCliffSections++;nearCliffGain+=o.nativeCliffGain;}
    }
  }
  return {sections,vertices,tiles:tiles.size,nearSections,nearVertices,nearTiles:nearTiles.size,masked,cliffSections,cliffGain,nearCliffSections,nearCliffGain};
}
export function veilreachFlightLead(previous,player,now){
  if(!previous)return null;
  const dt=now-previous.at;
  if(!Number.isFinite(dt)||dt<8||dt>250)return null;
  const x=player.x-previous.x,z=player.z-previous.z,feet=player.feet-previous.feet;
  const distance=Math.hypot(x,z,feet);
  if(!Number.isFinite(distance)||distance>8||distance<.01)return null;
  const scale=Math.min(250/dt,8/distance);
  return {x:x*scale,z:z*scale,feet:feet*scale};
}

const cardinal=[[0,0],[-1,0],[1,0],[0,-1],[0,1]];
const tileKey=(cx,cz)=>cx+','+cz;
function meshVertexCount(rows){return rows.reduce((sum,row)=>sum+row.values.length/9,0);}

// Exact oriented, material/color-bearing unit face multiset on all four
// outer planes. Includes vegetation; merge partitioning may change, not faces.
export function veilreachEdgeFaces(rows,cx,cz){
  const faces=new Map();
  for(const {section,values:v} of rows)for(let i=0;i<v.length;i+=54){
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
    for(const axis of [0,2]){
      const plane=p[axis],lo=(axis===0?cx:cz)*16;
      if(plane!==lo&&plane!==lo+16||q[axis]!==plane||r[axis]!==plane)continue;
      const n=axis===0?(q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]):
        (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      if(!n)continue;
      const a=axis===0?2:0;
      const color=v.slice(i+3,i+6).join(','),tag=v[i+8];
      const u0=Math.min(p[a],q[a],r[a]),u1=Math.max(p[a],q[a],r[a]);
      const y0=Math.min(p[1],q[1],r[1]),y1=Math.max(p[1],q[1],r[1]);
      for(let u=u0;u<u1;u++)for(let y=y0;y<y1;y++){
        const key=[section,axis,plane,Math.sign(n),u,y,tag,color].join('|');
        faces.set(key,(faces.get(key)??0)+1);
      }
    }
  }
  return faces;
}
function equalFaceMaps(a,b){return a.size===b.size&&[...a].every(([key,count])=>b.get(key)===count);}

// Root contacts are derived from the actual source trunk base and emitted
// horizontal faces, not from canopy counts or guessed heights.
export function veilreachRootContacts(terrain,cx,cz,rows){
  const roots=new Map();
  for(const {cell:[x,y,z],id,owner} of terrain.vegetationCells(cx,cz)){
    if(!trunks.has(id)||!owner.startsWith('tree:'))continue;
    const [rx,rz]=owner.slice(5).split(',').map(Number);
    if(rx!==x||rz!==z)continue;
    const old=roots.get(owner);
    if(!old||y<old.y)roots.set(owner,{x,y,z});
  }
  if(!roots.size)return new Map();
  const visible=new Set(),ground=new Set();
  for(const {values:v} of rows)for(let i=0;i<v.length;i+=54){
    const x=v[i],y=v[i+1],z=v[i+2],qx=v[i+9],qy=v[i+10],qz=v[i+11],
      rx=v[i+18],ry=v[i+19],rz=v[i+20];
    if(y!==qy||y!==ry)continue;
    const normal=(qz-z)*(rx-x)-(qx-x)*(rz-z);
    const tag=v[i+8]-VEILREACH_DISTANCE_OFFSET;
    if(!(normal<0&&tag===4||normal>0&&tag!==4&&tag!==18))continue;
    const x0=Math.min(x,qx,rx),x1=Math.max(x,qx,rx),
      z0=Math.min(z,qz,rz),z1=Math.max(z,qz,rz);
    for(const [key,p] of roots)if(y===p.y&&p.x>=x0&&p.x<x1&&p.z>=z0&&p.z<z1)
      (normal<0?visible:ground).add(key);
  }
  return new Map([...visible].map(key=>[key,ground.has(key)]));
}
function retainsRootContacts(before,after){
  return [...before].every(([key,grounded])=>after.has(key)&&(!grounded||after.get(key)));
}



// Refine already admitted terrain after base contour/coverage selection. Each
// transaction rebuilds the target and its visible cardinal neighbors, with a
// single shared target step. Keep the old rows if any owner or budget is lost.
export function veilreachMiddleFieldEligible(horizontal,distance,step){
  return horizontal<=80&&distance>64&&distance<=96&&step>=8;
}

// Score actual native top surfaces inside a tile, excluding proxy vegetation.
// Missing and phantom columns are counted separately from height errors.
export function veilreachTileTopFidelity(terrain,cx,cz,rows){
  const x0=cx*16,z0=cz*16,top=new Int16Array(256);
  top.fill(-1);
  for(const {values:v} of rows)for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const y=v[i+1],x=v[i],z=v[i+2];
    if(v[i+10]!==y||v[i+19]!==y)continue;
    const ny=(v[i+11]-z)*(v[i+18]-x)-(v[i+9]-x)*(v[i+20]-z);
    if(ny<=0)continue;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let j=0;j<6;j++){
      minX=Math.min(minX,v[i+j*9]);maxX=Math.max(maxX,v[i+j*9]);
      minZ=Math.min(minZ,v[i+j*9+2]);maxZ=Math.max(maxZ,v[i+j*9+2]);
    }
    for(let a=Math.max(x0,minX);a<Math.min(x0+16,maxX);a++)
      for(let b=Math.max(z0,minZ);b<Math.min(z0+16,maxZ);b++){
        const index=(a-x0)*16+b-z0;
        top[index]=Math.max(top[index],y);
      }
  }
  let missing=0,phantom=0,error=0,severe=0;
  for(let a=0;a<16;a++)for(let b=0;b<16;b++){
    const native=terrain.rockSpan(x0+a,z0+b)?.maxY,proxy=top[a*16+b];
    if(native===undefined){if(proxy>=0)phantom++;continue;}
    if(proxy<0){missing++;continue;}
    const e=Math.abs(proxy-native-1);
    error+=e;if(e>=8)severe++;
  }
  return {missing,phantom,error,severe,score:error+16*(missing+phantom)};
}

// Independent lowest exposed rock face raster, using native bottom height.
export function veilreachTileBottomFidelity(terrain,cx,cz,rows){
  const x0=cx*16,z0=cz*16,bottom=new Int16Array(256);
  bottom.fill(32767);
  for(const {values:v} of rows)for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const y=v[i+1],x=v[i],z=v[i+2];
    if(v[i+10]!==y||v[i+19]!==y)continue;
    const ny=(v[i+11]-z)*(v[i+18]-x)-(v[i+9]-x)*(v[i+20]-z);
    if(ny>=0)continue;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let j=0;j<6;j++){
      minX=Math.min(minX,v[i+j*9]);maxX=Math.max(maxX,v[i+j*9]);
      minZ=Math.min(minZ,v[i+j*9+2]);maxZ=Math.max(maxZ,v[i+j*9+2]);
    }
    for(let a=Math.max(x0,minX);a<Math.min(x0+16,maxX);a++)
      for(let b=Math.max(z0,minZ);b<Math.min(z0+16,maxZ);b++){
        const index=(a-x0)*16+b-z0;
        bottom[index]=Math.min(bottom[index],y);
      }
  }
  let missing=0,phantom=0,error=0,severe=0;
  for(let a=0;a<16;a++)for(let b=0;b<16;b++){
    const native=terrain.rockSpan(x0+a,z0+b)?.minY,proxy=bottom[a*16+b];
    if(native===undefined){if(proxy!==32767)phantom++;continue;}
    if(proxy===32767){missing++;continue;}
    const e=Math.abs(proxy-native);error+=e;if(e>=8)severe++;
  }
  return {missing,phantom,error,severe,score:error+16*(missing+phantom)};
}
function noFidelityRegression(before,after){
  return after.score<=before.score&&after.missing<=before.missing&&
    after.phantom<=before.phantom&&after.severe<=before.severe;
}


// Native shell: unit source occupancy in the interior, exact old perimeter
// and vegetation outside it. Unlike sampled columns, each interior face is
// emitted only where an occupied source voxel borders air. The 1-cell seam
// collar reconstructs the old solid intervals from its oriented horizontal
// faces. An ambiguous/non-closed collar rejects the transaction, not terrain.
// One tile is staged at a time; the original atlas remains the fallback.
// Exact owner-plane rectangle cover. Two greedy sweeps may repartition
// partial overlaps that the old collinear passes cannot merge. Keep the
// smallest exact cover, so this never costs additional triangles.
// Scratch is at most three 16x16 byte masks, independent of island size.
export function veilreachShellRectangles(rects){
  if(rects.length<2)return rects;
  let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity;
  for(const [a,b,c,d] of rects){minU=Math.min(minU,a);minV=Math.min(minV,b);maxU=Math.max(maxU,c);maxV=Math.max(maxV,d);}
  const w=maxU-minU,h=maxV-minV;
  const baseline=mergeRectangles(mergeRectangles(rects.map(r=>r.slice()),0),1);
  if(w<=0||h<=0||w>16||h>16)return baseline;
  const mask=new Uint8Array(w*h);
  for(const [a,b,c,d] of rects)for(let u=a;u<c;u++)for(let v=b;v<d;v++){
    const i=(u-minU)*h+v-minV;
    if(mask[i])return baseline; // never silently erase duplicate input faces
    mask[i]=1;
  }
  function cover(transpose){
    const cells=mask.slice(),out=[],width=transpose?h:w,height=transpose?w:h;
    const idx=(a,b)=>transpose?b*h+a:a*h+b;
    for(let b=0;b<height;b++)for(let a=0;a<width;a++){
      if(!cells[idx(a,b)])continue;
      let c=a+1,d=b+1;
      while(c<width&&cells[idx(c,b)])c++;
      outer:while(d<height){
        for(let i=a;i<c;i++)if(!cells[idx(i,d)])break outer;
        d++;
      }
      for(let i=a;i<c;i++)for(let j=b;j<d;j++)cells[idx(i,j)]=0;
      out.push(transpose?[b+minU,a+minV,d+minU,c+minV]:[a+minU,b+minV,c+minU,d+minV]);
    }
    return out;
  }
  const a=cover(false),b=cover(true);
  return a.length<baseline.length&&a.length<=b.length?a:b.length<baseline.length?b:baseline;
}

// Decode only canonical axis-aligned quads with constant material/color and
// exact original world UV. Unrecognized faces stay byte-for-byte unchanged.
function shellQuad(v,i){
  const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
  const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const axis=n.findIndex(k=>k!==0);
  if(axis<0||n.some((k,j)=>j!==axis&&k!==0))return null;
  const positive=n[axis]>0,plane=p[axis],[u,w]=planes[axis].axes;
  const color=v.slice(i+3,i+6),material=v[i+8],tag=material-VEILREACH_DISTANCE_OFFSET;
  const rect=[Math.min(p[u],q[u],r[u]),Math.min(p[w],q[w],r[w]),Math.max(p[u],q[u],r[u]),Math.max(p[w],q[w],r[w])];
  if(![plane,...rect].every(Number.isSafeInteger)||rect[0]>=rect[2]||rect[1]>=rect[3])return null;
  const decoded={axis,positive,plane,rect,color,material,tag};
  const canonical=[];
  writeShellQuad(canonical,decoded,rect);
  if(canonical.some((n,j)=>n!==v[i+j]))return null;
  return decoded;
}
function writeShellQuad(out,{axis,positive,plane,color,material,tag},[u0,v0,u1,v1]){
  const [u,v]=planes[axis].axes,corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  for(const j of positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1]){
    const p=[];p[axis]=plane;p[u]=corners[j][0];p[v]=corners[j][1];
    const [x,y,z]=p;
    const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
      axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
    out.push(x,y,z,...color,...uv,material);
  }
}
// Lossless reclaim: keep orientation, exact RGB, material, UV and owner.
// Never merge overlapping rectangles, as multiplicity must be retained.
export function veilreachCompactRow(row){
  const v=row.values,groups=new Map(),out=[];
  if(v.length%54)return row;
  for(let i=0;i<v.length;i+=54){
    const face=shellQuad(v,i);
    if(!face){out.push(...v.slice(i,i+54));continue;}
    const {axis,positive,plane,color,material}=face;
    const key=[axis,positive,plane,material,...color].join('|');
    if(!groups.has(key))groups.set(key,{face,rects:[],offsets:[]});
    const group=groups.get(key);group.rects.push(face.rect);group.offsets.push(i);
  }
  for(const {face,rects,offsets} of groups.values()){
    const merged=veilreachShellRectangles(rects);
    if(merged.length>=rects.length){for(const i of offsets)out.push(...v.slice(i,i+54));continue;}
    for(const rect of merged)writeShellQuad(out,face,rect);
  }
  return out.length<v.length?{...row,values:out}:row;
}
function* reclaimNativeShellBudget(rows,edits,stats){
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(edits.has(tileKey(row.cx,row.cz)))continue;
    const next=veilreachCompactRow(row);
    if(next!==row){
      stats.shellReclaimedVertices=(stats.shellReclaimedVertices??0)+(row.values.length-next.values.length)/9;
      stats.shellCompactedOwners=(stats.shellCompactedOwners??0)+1;
      rows[i]=next;
    }
    if(i%8===7)yield;
  }
}

export function* veilreachNativeShell(terrain,cx,cz,previous,vertexLimit=36864){
  const x0=cx*16,z0=cz*16,H=257,lo=1,hi=15;
  const inside=(x,z)=>x>=lo&&x<hi&&z>=lo&&z<hi;
  const idx=(x,z,y)=>(x*16+z)*H+y;
  const occupancy=new Uint16Array(256*H);
  // Collar cells encode style ids rather than physical material ids.
  const styles=[null],styleIds=new Map(),events=new Map(),out=new Map(),groups=new Map();
  let vertices=0;
  const rowFor=section=>{
    if(!out.has(section))out.set(section,{key:runtimeMeshKey(cx,cz,section),section,cx,cz,values:[]});
    return out.get(section).values;
  };
  function styleFor(v,i,axis,positive){
    const tag=v[i+8]-VEILREACH_DISTANCE_OFFSET;
    const rgb=v.slice(i+3,i+6).map(n=>n/light[axis][Number(positive)]);
    const key=tag+'|'+rgb.join(',');
    if(!styleIds.has(key)){styleIds.set(key,styles.length);styles.push({tag,rgb});}
    return styleIds.get(key);
  }
  function styledFace(dst,axis,positive,plane,rect,style){
    const [u,v]=planes[axis].axes,{rgb,tag}=style;
    const color=rgb.map(n=>n*light[axis][Number(positive)]);
    const [u0,v0,u1,v1]=rect;
    const corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    for(const j of positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1]){
      const p=[];p[axis]=plane;p[u]=corners[j][0];p[v]=corners[j][1];
      const [x,y,z]=p;
      const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
        axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
      dst.push(x,y,z,...color,...uv,tag+VEILREACH_DISTANCE_OFFSET);
    }
  }
  const emitOld=(section,v,i)=>{rowFor(section).push(...v.slice(i,i+54));vertices+=6;};
  const clip=(section,v,i,axis,positive,plane,rect)=>{
    const style=styleFor(v,i,axis,positive);
    styledFace(rowFor(section),axis,positive,plane,rect,styles[style]);vertices+=6;
  };
  const addEvent=(x,z,y,delta,style)=>{
    const k=x*16+z;
    if(!events.has(k))events.set(k,[]);
    events.get(k).push({y,delta,style});
  };
  for(const {section,values:v} of previous)for(let i=0;i<v.length;i+=54){
    if(vertices>vertexLimit)return null;
    const tag=v[i+8]-VEILREACH_DISTANCE_OFFSET;
    if(tag===4||tag===18){emitOld(section,v,i);continue;}
    const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
    const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
    const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const axis=normal.findIndex(n=>n!==0);
    if(axis<0||normal.some((n,j)=>j!==axis&&n!==0))return null;
    const positive=normal[axis]>0,plane=p[axis],[u,w]=planes[axis].axes;
    const rect=[Math.min(p[u],q[u],r[u]),Math.min(p[w],q[w],r[w]),Math.max(p[u],q[u],r[u]),Math.max(p[w],q[w],r[w])];
    if(![plane,...rect].every(Number.isInteger))return null;
    if(axis===1){
      // Record the old collar's exact vertical occupancy, including holes.
      // Clip only the old horizontal face: four nonoverlapping collar strips.
      const style=styleFor(v,i,axis,positive);
      for(let x=rect[0]-x0;x<rect[2]-x0;x++)for(let z=rect[1]-z0;z<rect[3]-z0;z++){
        if(x<0||x>=16||z<0||z>=16)return null;
        if(!inside(x,z))addEvent(x,z,plane,positive?-1:1,style);
      }
      const strips=[[x0,z0,x0+1,z0+16],[x0+15,z0,x0+16,z0+16],
        [x0+1,z0,x0+15,z0+1],[x0+1,z0+15,x0+15,z0+16]];
      for(const t of strips){
        const c=[Math.max(rect[0],t[0]),Math.max(rect[1],t[1]),Math.min(rect[2],t[2]),Math.min(rect[3],t[3])];
        if(c[0]<c[2]&&c[1]<c[3])clip(section,v,i,axis,positive,plane,c);
      }
    }else{
      const local=plane-(axis===0?x0:z0),origin=axis===0?z0:x0;
      if(local===0||local===16){emitOld(section,v,i);continue;}
      if(local<1||local>15)return null;
      // Interior walls are rebuilt; keep only the transverse collar strips.
      const along=axis===0?1:0;
      for(const [l,h] of [[origin,origin+1],[origin+15,origin+16]]){
        const c=rect.slice();c[along]=Math.max(c[along],l);c[along+2]=Math.min(c[along+2],h);
        if(c[0]<c[2]&&c[1]<c[3])clip(section,v,i,axis,positive,plane,c);
      }
    }
  }
  if(vertices>vertexLimit)return null;
  for(const [k,list] of events){
    const x=Math.floor(k/16),z=k%16;
    list.sort((a,b)=>a.y-b.y||a.delta-b.delta);
    let depth=0,start=0,style=0;
    for(let i=0;i<list.length;){
      const y=list[i].y;
      if(y<0||y>H)return null;
      let delta=0,nextStyle=0;
      while(i<list.length&&list[i].y===y){
        delta+=list[i].delta;if(list[i].delta>0)nextStyle=list[i].style;i++;
      }
      const next=depth+delta;
      if(next<0||next>1)return null;
      if(!depth&&next){start=y;style=nextStyle;}
      else if(depth&&!next){if(!style)return null;for(let h=start;h<y;h++)occupancy[idx(x,z,h)]=style;}
      depth=next;
    }
    if(depth)return null;
  }
  // Exact source occupancy, no duplicated sample columns. A missing span is
  // air, and internal voids remain air. Source arrays never mutate.
  for(let x=lo;x<hi;x++){
    for(let z=lo;z<hi;z++){
      const span=terrain.rockSpan(x0+x,z0+z);
      if(!span)continue;
      for(let y=Math.max(0,span.minY);y<=Math.min(256,span.maxY);y++)
        occupancy[idx(x,z,y)]=terrain.rock(x0+x,y,z0+z);
    }
    if(x%3===0)yield;
  }
  const get=(x,z,y)=>y>=0&&y<H?occupancy[idx(x,z,y)]:0;
  let rectangleCount=0;
  const rockClass=n=>n===BLOCK.STONE||n===BLOCK.DEEPSTONE||
    n===G.slate||n===G.scree||n===G.gneiss;
  const ROCK_WALL=-1;
  function face(y,axis,positive,plane,rect,id,collar=false){
    const section=runtimeSectionForY(y);
    if(section<=0)return;
    rectangleCount++;
    const key=[section,axis,positive,plane,collar?1:0,id].join('|');
    if(!groups.has(key))groups.set(key,{section,axis,positive,plane,id,collar,rects:[]});
    groups.get(key).rects.push(rect);
  }
  // Emit runs along Y rather than allocating a rectangle per exposed cell.
  // A pathological shell fails closed before retaining an oversized face list.
  for(let x=lo;x<hi;x++){
    for(let z=lo;z<hi;z++){
      const px=x0+x,pz=z0+z;
      for(let y=0;y<H;y++){
        const id=get(x,z,y);
        if(!id)continue;
        if(!get(x,z,y-1))face(y,1,false,y,[px,pz,px+1,pz+1],id);
        if(!get(x,z,y+1))face(y,1,true,y+1,[px,pz,px+1,pz+1],id);
      }
      for(const [dx,dz,axis,positive] of [[-1,0,0,false],[1,0,0,true],[0,-1,2,false],[0,1,2,true]]){
        const nx=x+dx,nz=z+dz,edge=!inside(nx,nz);
        const plane=(axis===0?px:pz)+Number(positive);
        const code=y=>{
          const id=get(x,z,y),neighbor=get(nx,nz,y);
          return id&&!neighbor?id:!id&&edge&&neighbor?-neighbor:0;
        };
        for(let y=0;y<H;){
          const id=code(y);
          if(!id){y++;continue;}
          const section=runtimeSectionForY(y);
          if(section<=0){y++;continue;}
          const end=Math.min(H,runtimeSectionBounds(section).maxY+1);
          let top=y+1;
          // Share one source-derived material across contiguous deep-rock
          // wall bands, without changing a single exposed cell. Soil, grass,
          // ores, crystals, collar styles and horizontal faces stay exact.
          while(top<end&&(code(top)===id||id>0&&rockClass(id)&&rockClass(code(top))))top++;
          const rect=axis===0?[y,pz,top,pz+1]:[px,y,px+1,top];
          // Merge deep-rock walls across adjacent columns as well as Y.
          // Choose actual material at the final rectangle midpoint.
          const material=id>0&&rockClass(id)?ROCK_WALL:Math.abs(id);
          face(y,axis,id>0?positive:!positive,plane,rect,material,id<0);
          y=top;
        }
      }
      if(rectangleCount>12288)return null;
    }
    if(x%2===0)yield;
  }
  // Greedy merge only coplanar, identical material faces inside one owner.
  for(const {section,axis,positive,plane,id,collar,rects} of groups.values()){
    const merged=veilreachShellRectangles(rects);
    if(vertices+merged.length*6>vertexLimit)return null;
    for(const rect of merged){
      const dst=rowFor(section);
      if(collar)styledFace(dst,axis,positive,plane,rect,styles[id]);
      else if(id===ROCK_WALL){
        const [u,v]=planes[axis].axes,p=[];
        p[axis]=plane-Number(positive);p[u]=Math.floor((rect[0]+rect[2]-1)/2);p[v]=Math.floor((rect[1]+rect[3]-1)/2);
        const material=get(p[0]-x0,p[2]-z0,p[1]);
        if(!rockClass(material))return null;
        pushFace(dst,axis,positive,plane,rect,material);
      }else pushFace(dst,axis,positive,plane,rect,id);
      vertices+=6;
    }
  }
  return [...out.values()].map(row=>({...veilreachCompactRow(row),nativeShell:true}));
}

// Section-local shell: preserve the old one-cell boundary in all six
// directions. Native occupancy is confined to one existing visual owner;
// adjacent vertical owners never need to be rebuilt or allocated together.
export function* veilreachSectionShell(terrain,cx,cz,previous,section,vertexLimit=36864){
  const old=previous.find(r=>r.section===section);
  if(!old)return null;
  const x0=cx*16,z0=cz*16,{minY,maxY}=runtimeSectionBounds(section);
  const lo=minY+1,hi=maxY,H=maxY-minY+1;
  if(hi<=lo)return null;
  const lower=[x0+1,lo,z0+1],upper=[x0+15,hi,z0+15];
  const inside=p=>p.every((v,i)=>v>=lower[i]&&v<upper[i]);
  const idx=(x,y,z)=>((x-x0)*16+z-z0)*H+y-minY;
  const cells=new Uint16Array(256*H),styles=[null],events=Array.from({length:256},()=>[]);
  const groups=new Map(),out=[],styleIds=new Map();
  let eventCount=0;
  const count=()=>out.length/9;
  const rockClass=n=>n===BLOCK.STONE||n===BLOCK.DEEPSTONE||n===G.slate||n===G.scree||n===G.gneiss;
  function styleFor(face){
    const rgb=face.color.map(n=>n/light[face.axis][Number(face.positive)]);
    const key=face.tag+'|'+rgb.join(',');
    if(!styleIds.has(key)){styleIds.set(key,styles.length);styles.push({rgb,tag:face.tag});}
    return styleIds.get(key);
  }
  // Read oriented horizontal faces across the entire old tile to recover
  // its boundary occupancy. Only retain the selected section's cell data.
  for(const {values:v} of previous){
    for(let i=0;i<v.length;i+=54){
      if(v[i+8]===516||v[i+8]===530)continue;
      const f=shellQuad(v,i);
      if(!f)return null;
      if(f.axis!==1)continue;
      const [a,b,c,d]=f.rect,id=styleFor(f);
      for(let x=a;x<c;x++)for(let z=b;z<d;z++){
        if(x<x0||x>=x0+16||z<z0||z>=z0+16)return null;
        if(++eventCount>16384)return null;
        events[(x-x0)*16+z-z0].push({y:f.plane,delta:f.positive?-1:1,id});
      }
    }
    yield;
  }
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){
    const list=events[x*16+z].sort((a,b)=>a.y-b.y||a.delta-b.delta);
    let depth=0,start=0,id=0;
    for(let i=0;i<list.length;){
      const y=list[i].y;let delta=0,style=0;
      while(i<list.length&&list[i].y===y){delta+=list[i].delta;if(list[i].delta>0)style=list[i].id;i++;}
      const next=depth+delta;
      if(next<0||next>1)return null;
      if(!depth&&next){start=y;id=style;}
      else if(depth&&!next){
        for(let h=Math.max(start,minY);h<Math.min(y,maxY+1);h++)cells[idx(x0+x,h,z0+z)]=id;
      }
      depth=next;
    }
    if(depth)return null;
  }
  // Separate native source ids from old collar style ids.
  const native=new Uint16Array(256*H);
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++){
      const span=terrain.rockSpan(x,z);
      if(!span)continue;
      for(let y=Math.max(lo,span.minY);y<Math.min(hi,span.maxY+1);y++)native[idx(x,y,z)]=terrain.rock(x,y,z);
    }
    if((x-x0)%3===0)yield;
  }
  const sample=p=>inside(p)?native[idx(...p)]:cells[idx(...p)];
  // Remove only old faces incident to the native patch. Split crossing
  // rectangles, retaining the exact color, UV, winding and owner outside.
  for(let i=0;i<old.values.length;i+=54){
    const v=old.values;
    if(v[i+8]===516||v[i+8]===530){out.push(...v.slice(i,i+54));continue;}
    const f=shellQuad(v,i);if(!f)return null;
    const {axis,plane,rect}=f,[u,w]=planes[axis].axes;
    if(plane<lower[axis]||plane>upper[axis]){out.push(...v.slice(i,i+54));continue;}
    const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),D=Math.min(d,upper[w]);
    if(A>=C||B>=D){out.push(...v.slice(i,i+54));continue;}
    for(const q of [[a,b,A,d],[C,b,c,d],[A,b,C,B],[A,D,C,d]])
      if(q[0]<q[2]&&q[1]<q[3])writeShellQuad(out,f,q);
    if(count()>vertexLimit)return null;
  }
  let rectCount=0;
  function add(p,axis,positive,id,collar){
    const [u,w]=planes[axis].axes,plane=p[axis]+Number(positive);
    // Deep-rock color is selected from native source at final face midpoint.
    const material=!collar&&axis!==1&&rockClass(id)?-1:id;
    const key=[axis,positive,plane,collar?1:0,material].join('|');
    if(!groups.has(key))groups.set(key,{axis,positive,plane,id:material,collar,rects:[]});
    groups.get(key).rects.push([p[u],p[w],p[u]+1,p[w]+1]);rectCount++;
  }
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++)for(let y=lo;y<hi;y++){
      const p=[x,y,z],id=sample(p);
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const n=p.slice();n[axis]+=sign;const neighbor=sample(n);
        if(id&&!neighbor)add(p,axis,sign>0,id,false);
        else if(!id&&neighbor&&!inside(n))add(n,axis,sign<0,neighbor,true);
      }
    }
    if(rectCount>12288)return null;
    if((x-x0)%2===0)yield;
  }
  for(const {axis,positive,plane,id,collar,rects} of groups.values()){
    const merged=veilreachShellRectangles(rects);
    if(count()+merged.length*6>vertexLimit)return null;
    for(const rect of merged){
      if(collar){
        const style=styles[id];if(!style)return null;
        writeShellQuad(out,{axis,positive,plane,color:style.rgb.map(n=>n*light[axis][Number(positive)]),
          material:style.tag+VEILREACH_DISTANCE_OFFSET,tag:style.tag},rect);
      }else{
        let material=id;
        if(id===-1){
          const [u,w]=planes[axis].axes,p=[];
          p[axis]=plane-Number(positive);p[u]=Math.floor((rect[0]+rect[2]-1)/2);p[w]=Math.floor((rect[1]+rect[3]-1)/2);
          material=sample(p);if(!rockClass(material))return null;
        }
        pushFace(out,axis,positive,plane,rect,material);
      }
    }
  }
  if(!out.length||count()>vertexLimit)return null;
  return {...veilreachCompactRow({...old,values:out}),nativeSectionShell:true};
}

// Measure actual vertical exposed faces inside the protected patch, not
// merely the top/bottom heights. A coarse cliff can have acceptable height
// statistics while placing a large vertical plane in the wrong location.
export function veilreachCliffFidelity(terrain,row){
  const {minY,maxY}=runtimeSectionBounds(row.section),x0=row.cx*16,z0=row.cz*16;
  const lo=[x0+1,minY+1,z0+1],hi=[x0+15,maxY,z0+15];
  const expected=new Set(),actual=new Map();
  const inside=p=>p.every((v,i)=>v>=lo[i]&&v<hi[i]);
  // Cache the exact unit occupancy once for the section interior.
  const h=Math.max(0,hi[1]-lo[1]),cells=new Uint8Array(196*h);
  const idx=(x,y,z)=>((x-lo[0])*14+z-lo[2])*h+y-lo[1];
  for(let x=lo[0];x<hi[0];x++)for(let z=lo[2];z<hi[2];z++){
    const span=terrain.rockSpan(x,z);if(!span)continue;
    for(let y=Math.max(lo[1],span.minY);y<Math.min(hi[1],span.maxY+1);y++)
      cells[idx(x,y,z)]=Number(Boolean(terrain.rock(x,y,z)));
  }
  for(let x=lo[0];x<hi[0];x++)for(let z=lo[2];z<hi[2];z++)for(let y=lo[1];y<hi[1];y++){
    if(!cells[idx(x,y,z)])continue;
    for(const axis of [0,2])for(const sign of [-1,1]){
      const p=[x,y,z],n=p.slice();n[axis]+=sign;
      if(!inside(n)||cells[idx(...n)])continue;
      const [u,w]=planes[axis].axes;p[axis]+=Number(sign>0);
      expected.add([axis,sign,p[axis],p[u],p[w]].join('|'));
    }
  }
  const v=row.values;
  for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const face=shellQuad(v,i);if(!face||face.axis===1)continue;
    const {axis,positive,plane,rect}=face,[u,w]=planes[axis].axes;
    if(plane<=lo[axis]||plane>=hi[axis])continue;
    for(let a=Math.max(rect[0],lo[u]);a<Math.min(rect[2],hi[u]);a++)
      for(let b=Math.max(rect[1],lo[w]);b<Math.min(rect[3],hi[w]);b++){
        const k=[axis,positive?1:-1,plane,a,b].join('|');
        actual.set(k,(actual.get(k)??0)+1);
      }
  }
  let missing=0,phantom=0,duplicate=0;
  for(const k of expected)if(!actual.has(k))missing++;
  for(const [k,n] of actual){if(!expected.has(k))phantom++;duplicate+=Math.max(0,n-1);}
  return {native:expected.size,missing,phantom,duplicate,error:missing+phantom+duplicate};
}
// Identify cliff candidates from actual native occupancy discrepancies on
// large vertical proxy rectangles, including slabs with no top/bottom.
function hasCoarseCliff(row){
  const v=row.values;
  for(let i=0;i<v.length;i+=54){
    if(v[i+8]===516||v[i+8]===530)continue;
    const f=shellQuad(v,i);
    if(f&&f.axis!==1&&(f.rect[2]-f.rect[0])*(f.rect[3]-f.rect[1])>=24)return true;
  }
  return false;
}
function* replaceSectionShells(terrain,x,z,feet,rows,edits,maxVertices,stats,delivery=null){
  if(!Number.isFinite(feet))return;
  const bundles=new Map();
  for(const row of rows){
    const key=tileKey(row.cx,row.cz);
    if(!bundles.has(key))bundles.set(key,[]);
    bundles.get(key).push(row);
  }
  const candidates=[];
  for(const [key,bundle] of bundles){
    if(edits.has(key)||bundle.some(r=>r.nativeShell)||cardinal.some(([a,b])=>edits.has(tileKey(bundle[0].cx+a,bundle[0].cz+b))))continue;
    const {cx,cz}=bundle[0],dx=Math.max(cx*16-x,0,x-(cx+1)*16),dz=Math.max(cz*16-z,0,z-(cz+1)*16);
    if(Math.hypot(dx,dz)>48)continue;
    // Native top/bottom sources identify useful owner slices. Select the
    // nearest meaningful surface, not an arbitrary whole vertical tile.
    const weights=new Map(),bottomWeights=new Map();
    for(let a=1;a<15;a++)for(let b=1;b<15;b++){
      const span=terrain.rockSpan(cx*16+a,cz*16+b);if(!span)continue;
      for(const y of [span.minY,span.maxY]){
        const section=runtimeSectionForY(y),bounds=runtimeSectionBounds(section);
        if(y<=bounds.minY||y>=bounds.maxY)continue;
        weights.set(section,(weights.get(section)??0)+1);
        if(y===span.minY)bottomWeights.set(section,(bottomWeights.get(section)??0)+1);
      }
    }
    for(const row of bundle){
      if(delivery?.underside&&row.nativeSectionShell)continue;
      const {minY,maxY}=runtimeSectionBounds(row.section),dy=Math.max(minY-feet,0,feet-maxY-1),distance=Math.hypot(dx,dy,dz);
      if(distance>48)continue;
      // A physical owner has exclusive draw authority. Preserve its proxy
      // fallback, but do not spend extra native visual triangles on it.
      if(delivery?.masked?.has(row.key)){
        stats.sectionShellPhysicalSkipped=(stats.sectionShellPhysicalSkipped??0)+1;continue;
      }
      const weight=weights.get(row.section)??0;
      const cliff=Boolean(delivery&&hasCoarseCliff(row));
      if(weight>=8||cliff||delivery?.priorityOwners?.includes(row.key))candidates.push({key,cx,cz,section:row.section,distance,weight,cliff,bottom:bottomWeights.get(row.section)??0});
    }
    yield;
  }
  const ranks=new Map((delivery?.priorityOwners??[]).map((key,i)=>[key,i]));
  const rank=c=>ranks.get(runtimeMeshKey(c.cx,c.cz,c.section))??16;
  candidates.sort((a,b)=>rank(a)-rank(b)||(delivery?.underside?Number(b.bottom>0)-Number(a.bottom>0)||b.bottom-a.bottom:0)||a.distance-b.distance||Number(b.cliff)-Number(a.cliff)||b.weight-a.weight||a.key.localeCompare(b.key)||a.section-b.section);
  let count=meshVertexCount(rows),attempts=0,changed=false;
  const touched=new Set();
  for(const {key,cx,cz,section,cliff} of candidates){
    if(attempts>=16)break;
    // First pass spreads detail across horizontal tiles.
    if(touched.has(key))continue;
    const previous=bundles.get(key),old=previous.find(r=>r.section===section);
    const available=maxVertices-count+old.values.length/9;
    if(available<6)continue;
    attempts++;stats.sectionShellAttempts=(stats.sectionShellAttempts??0)+1;
    const priority=ranks.has(old.key);
    if(priority)stats.sectionShellPriorityAttempts=(stats.sectionShellPriorityAttempts??0)+1;
    const cliffBefore=delivery?veilreachCliffFidelity(terrain,old):null;
    const next=yield* veilreachSectionShell(terrain,cx,cz,previous,section,available);
    if(!next){stats.sectionShellBuildRefused=(stats.sectionShellBuildRefused??0)+1;continue;}
    const proposal=previous.map(r=>r===old?next:r);
    const top=veilreachTileTopFidelity(terrain,cx,cz,previous),t=veilreachTileTopFidelity(terrain,cx,cz,proposal);
    const bottom=veilreachTileBottomFidelity(terrain,cx,cz,previous),b=veilreachTileBottomFidelity(terrain,cx,cz,proposal);
    const total=count-old.values.length/9+next.values.length/9;
    const cliffAfter=delivery?veilreachCliffFidelity(terrain,next):null;
    const cliffGain=cliffBefore?cliffBefore.error-cliffAfter.error:0;
    const cliffSafe=!cliffBefore||(cliffAfter.missing<=cliffBefore.missing&&cliffAfter.phantom<=cliffBefore.phantom&&cliffAfter.duplicate<=cliffBefore.duplicate);
    const heightGain=top.score+bottom.score-t.score-b.score;
    if(total>maxVertices||!equalFaceMaps(veilreachEdgeFaces(previous,cx,cz),veilreachEdgeFaces(proposal,cx,cz))||
      !retainsRootContacts(veilreachRootContacts(terrain,cx,cz,previous),veilreachRootContacts(terrain,cx,cz,proposal))||
      !noFidelityRegression(top,t)||!noFidelityRegression(bottom,b)||t.error>top.error||b.error>bottom.error||!cliffSafe||heightGain<=0&&cliffGain<=0){
      stats.sectionShellGuardRefused=(stats.sectionShellGuardRefused??0)+1;continue;
    }
    if(delivery&&cliffGain>0)next.nativeCliffGain=cliffGain;
    bundles.set(key,proposal);count=total;changed=true;touched.add(key);
    stats.sectionShellAccepted=(stats.sectionShellAccepted??0)+1;
    if(priority)stats.sectionShellPriorityAccepted=(stats.sectionShellPriorityAccepted??0)+1;
    stats.sectionShellErrorReduction=(stats.sectionShellErrorReduction??0)+heightGain;
    if(delivery){
      stats.sectionShellCliffReduction=(stats.sectionShellCliffReduction??0)+cliffGain;
      if(cliffGain>0)stats.sectionShellCliffAccepted=(stats.sectionShellCliffAccepted??0)+1;
      if(heightGain<=0&&cliffGain>0)stats.sectionShellCliffOnly=(stats.sectionShellCliffOnly??0)+1;
    }
    stats.sectionShellInteriorColumns=(stats.sectionShellInteriorColumns??0)+196;
  }
  if(changed){rows.length=0;for(const bundle of bundles.values())rows.push(...bundle);}
  return touched.size;
}

function* replaceNativeShells(terrain,x,z,feet,rows,edits,maxVertices,stats,delivery=null){
  if(!Number.isFinite(feet))return;
  const bundles=new Map();
  for(const row of rows){
    const key=tileKey(row.cx,row.cz);
    if(!bundles.has(key))bundles.set(key,[]);
    bundles.get(key).push(row);
  }
  const candidates=[];
  for(const [key,previous] of bundles){
    if(edits.has(key)||previous.some(r=>r.nativeSectionShell)||delivery&&previous.some(r=>delivery.masked?.has(r.key)))continue;
    const {cx,cz}=previous[0];
    const dx=Math.max(cx*16-x,0,x-(cx+1)*16),dz=Math.max(cz*16-z,0,z-(cz+1)*16);
    const dy=Math.min(...previous.map(({section})=>{
      const {minY,maxY}=runtimeSectionBounds(section);return Math.max(minY-feet,0,feet-maxY-1);
    }));
    const distance=Math.hypot(dx,dy,dz);
    if(distance>48)continue;
    // Never alter a tile adjacent to authored edits in this first design.
    if(cardinal.some(([a,b])=>edits.has(tileKey(cx+a,cz+b))))continue;
    const top=veilreachTileTopFidelity(terrain,cx,cz,previous);
    const bottom=veilreachTileBottomFidelity(terrain,cx,cz,previous);
    if(top.score+bottom.score>0)candidates.push({key,cx,cz,previous,top,bottom,distance});
    yield;
  }
  candidates.sort((a,b)=>a.distance-b.distance||b.top.score+b.bottom.score-a.top.score-a.bottom.score||a.key.localeCompare(b.key));
  let count=meshVertexCount(rows),attempts=0,changed=false;
  for(const {key,cx,cz,previous,top,bottom} of candidates){
    if(attempts>=8)break;
    const oldCount=meshVertexCount(previous);
    const available=maxVertices-count+oldCount;
    if(available<6)continue;
    attempts++;stats.nativeShellAttempts=(stats.nativeShellAttempts??0)+1;
    const next=yield* veilreachNativeShell(terrain,cx,cz,previous,available);
    if(!next){stats.nativeShellRefused=(stats.nativeShellRefused??0)+1;stats.nativeShellBuildRefused=(stats.nativeShellBuildRefused??0)+1;continue;}
    const keys=new Set(next.map(r=>r.key));
    const t=veilreachTileTopFidelity(terrain,cx,cz,next),b=veilreachTileBottomFidelity(terrain,cx,cz,next);
    const total=count-oldCount+meshVertexCount(next);
    const reject=keys.size!==next.length||previous.some(r=>!keys.has(r.key))?'Owner':
      total>maxVertices?'Budget':
      !equalFaceMaps(veilreachEdgeFaces(previous,cx,cz),veilreachEdgeFaces(next,cx,cz))?'Edge':
      !retainsRootContacts(veilreachRootContacts(terrain,cx,cz,previous),veilreachRootContacts(terrain,cx,cz,next))?'Root':
      !noFidelityRegression(top,t)||!noFidelityRegression(bottom,b)?'Fidelity':
      t.score+b.score>=top.score+bottom.score?'NoGain':null;
    if(reject){
      stats.nativeShellRefused=(stats.nativeShellRefused??0)+1;
      const reason='nativeShell'+reject+'Refused';stats[reason]=(stats[reason]??0)+1;
      continue;
    }
    bundles.set(key,next);count=total;changed=true;
    stats.nativeShellAccepted=(stats.nativeShellAccepted??0)+1;
    stats.nativeShellErrorReduction=(stats.nativeShellErrorReduction??0)+top.score+bottom.score-t.score-b.score;
    stats.nativeShellInteriorColumns=(stats.nativeShellInteriorColumns??0)+196;
  }
  if(changed){rows.length=0;for(const bundle of bundles.values())rows.push(...bundle);}
}

function* refineNearAtlas(terrain,x,z,feet,rows,edits,configs,maxVertices,columnCache,stats,readDetailFocus=null){
  const bundles=new Map();
  for(const row of rows){
    const key=tileKey(row.cx,row.cz);
    if(!bundles.has(key))bundles.set(key,[]);
    bundles.get(key).push(row);
  }
  let count=meshVertexCount(rows),attempts=0,changed=false;
  const initialCount=count;
  // Phase one retains the original near work allowance and selection order.
  // Phase two ranks the *remaining* tile configs after near transactions.
  // It may spend unused bank capacity, not raise the GPU ceiling.
  const nearCandidates=[];
  for(const [key,cfg] of configs){
    if(cfg.step<=2||!bundles.has(key))continue;
    const {cx,cz}=cfg;
    const horizontal=Math.hypot(Math.max(cx*16-x,0,x-(cx+1)*16),
      Math.max(cz*16-z,0,z-(cz+1)*16));
    if(horizontal>64)continue;
    const vertical=Number.isFinite(feet)?Math.min(...bundles.get(key).map(row=>{
      const {minY,maxY}=runtimeSectionBounds(row.section);
      return Math.max(minY-feet,0,feet-maxY-1);
    })):0;
    const distance=Math.hypot(horizontal,vertical);
    const horizontalTarget=veilreachNearFieldStep(16,48,16,x,z,cx,cz);
    const target=Math.max(horizontalTarget,distance<=16?2:distance<=48?4:distance<=64?8:16);
    if(target<cfg.step)nearCandidates.push({key,distance,target});
  }
  nearCandidates.sort((a,b)=>a.distance-b.distance||a.key.localeCompare(b.key));
  const bandCandidates=[];
  let middleAttempts=0;
  const shellTried=new Set();
  // Cache only original-row scalar witnesses within this transaction. The
  // immutable row identity changes on every replacement; no stale source cache.
  const cliffWitness=new WeakMap();
  const oldCliff=row=>{let q=cliffWitness.get(row);if(!q){q=veilreachCliffFidelity(terrain,row);cliffWitness.set(row,q);}return q;};
  for(const middle of [false,true]){
    const attemptLimit=middle?10:12;
    // The existing middle-distance lane has always favored the island top.
    // When the actual camera looks upward, spend its same bounded allowance
    // on visible bottom fidelity instead, reserving later connected capacity.
    const view=middle?readDetailFocus?.():null;
    const upward=Boolean(view?.reserveConnected&&view.masked instanceof Set);
    const focus=upward?view:{x,z,feet};
    const viewOrder=upward&&typeof view.selectPriority==='function'?view.selectPriority([...bundles.values()].flat(),view.masked,'middle-underside'):[];
    const visible=new Set(viewOrder),viewRanks=new Map(viewOrder.map((k,i)=>[k,i]));
    const vertexLimit=Math.min(upward?Math.max(count,maxVertices-768):maxVertices,initialCount+(middle?6144:localCoverageVertices));
    if(upward)stats.middleUndersideRequested=(stats.middleUndersideRequested??0)+1;
    const refuse=reason=>{if(upward){const r=stats.middleUndersideRefusals??={};r[reason]=(r[reason]??0)+1;}};
    attempts=0;
    let candidates=nearCandidates;
    if(middle){
      candidates=[];
      if(!Number.isFinite(feet)||!upward&&count>=vertexLimit-6){refuse('initial-capacity');continue;}
      for(const [key,cfg] of configs){
        if(cfg.step<=2||!bundles.has(key)||edits.has(key))continue;
        const {cx,cz}=cfg;
        const previous=bundles.get(key);
        if(upward&&(previous.some(r=>view.masked.has(r.key))||cardinal.some(([a,b])=>edits.has(tileKey(cx+a,cz+b)))))continue;
        const horizontal=Math.hypot(Math.max(cx*16-focus.x,0,focus.x-(cx+1)*16),
          Math.max(cz*16-focus.z,0,focus.z-(cz+1)*16));
        if(horizontal>96)continue;
        const vertical=Math.min(...bundles.get(key).map(row=>{
          const {minY,maxY}=runtimeSectionBounds(row.section);
          return Math.max(minY-focus.feet,0,focus.feet-maxY-1);
        }));
        const distance=Math.hypot(horizontal,vertical);
        if(distance>128)continue;
        const quality=(upward?veilreachTileBottomFidelity:veilreachTileTopFidelity)(terrain,cx,cz,previous);
        const seen=upward&&previous.some(r=>visible.has(r.key));
        const viewRank=seen?Math.min(...previous.map(r=>viewRanks.get(r.key)??16)):16;
        if(quality.score>0)candidates.push({key,distance,target:cfg.step>=8?4:2,quality,seen,viewRank});else refuse('no-bottom-error');
        yield;
      }
      if(upward)stats.middleUndersideCandidates=candidates.length;
      candidates.sort((a,b)=>Number(b.seen)-Number(a.seen)||a.viewRank-b.viewRank||b.quality.score-a.quality.score||a.distance-b.distance||a.key.localeCompare(b.key));
    }
    for(const {key,target} of candidates){
      if(attempts>=attemptLimit||middle&&!upward&&count>=vertexLimit-6)break;
      const cfg=configs.get(key);
      if(!cfg||target>=cfg.step)continue;
    const affected=cardinal.map(([dx,dz])=>tileKey(cfg.cx+dx,cfg.cz+dz));
    // Exact authored/fallback owners need separate seam proof; do not replace.
    if(middle||affected.some(k=>edits.has(k)||bundles.has(k)&&!configs.has(k))){
      // An interior-only transaction does not touch protected neighbors.
      // Retain the exact outer face multiset and every prior section owner.
      // No mutation of edited tiles, or of a tile that already has fallback rows.
      if(edits.has(key))continue;
      const previous=bundles.get(key),oldCount=meshVertexCount(previous);
      const edges=veilreachEdgeFaces(previous,cfg.cx,cfg.cz);
      const roots=veilreachRootContacts(terrain,cfg.cx,cfg.cz,previous);
      for(let step=target;step<cfg.step&&attempts<attemptLimit;step*=2){
        if(step>=8)continue; // at least one interior sample is required
        attempts++;
        if(middle){
          middleAttempts++;
          stats.middleAttempts=(stats.middleAttempts??0)+1;
        }
        const stepAt=(a,b)=>tileKey(a,b)===key?step:cfg.neighborSteps.get(tileKey(a,b))??cfg.step;
        let next=yield* chunkMesh(terrain,cfg.cx,cfg.cz,step,edits,{foliageGrid:cfg.foliageGrid,
          stepAt,neighborSampling:cfg.neighborSampling,interiorBaseStep:cfg.step,columnCache});
        yield;
        const keys=new Set(next.map(row=>row.key));
        let rejection=null;
        if(keys.size!==next.length||previous.some(row=>!keys.has(row.key))||upward&&keys.size!==previous.length)rejection='owner-set';
        else if(!equalFaceMaps(edges,veilreachEdgeFaces(next,cfg.cx,cfg.cz)))rejection='edge';
        else if(!retainsRootContacts(roots,veilreachRootContacts(terrain,cfg.cx,cfg.cz,next)))rejection='root';
        let total=count-oldCount+meshVertexCount(next);
        if(!rejection&&(total>vertexLimit||middle&&!upward&&total<=count))rejection='capacity';
        if(rejection&&!upward){refuse(rejection);continue;}
        if(middle){
          const measure=upward?veilreachTileBottomFidelity:veilreachTileTopFidelity;
          const before=measure(terrain,cfg.cx,cfg.cz,previous);
          let after=rejection?before:measure(terrain,cfg.cx,cfg.cz,next),shellGain=0,shellCount=0;
          if(upward){
            const t0=veilreachTileTopFidelity(terrain,cfg.cx,cfg.cz,previous);
            if(!rejection){
              const t1=veilreachTileTopFidelity(terrain,cfg.cx,cfg.cz,next);
              if(!noFidelityRegression(t0,t1)||t1.error>t0.error||after.error>before.error)rejection='top-or-bottom';
            }
            if(!rejection){
              for(const row of previous){
                const a=oldCliff(row),b=veilreachCliffFidelity(terrain,next.find(r=>r.key===row.key));
                if(b.missing>a.missing||b.phantom>a.phantom||b.duplicate>a.duplicate||b.error>a.error){rejection='cliff';break;}
                yield;
              }
            }
            if(!rejection&&(after.score>=before.score||after.missing>before.missing||after.phantom>before.phantom||after.severe>before.severe))rejection='bottom-score';
            if(rejection){
              refuse(rejection);
              if(shellTried.has(key))continue;
              shellTried.add(key);
              // Recover using the existing exact interior shell producer,
              // starting from the unchanged bank, never the rejected proxy.
              let repaired=previous.slice(),remaining=vertexLimit-count+oldCount;
              // Spend exact-shell work on sections that actually own native
              // underside cells, rather than unrelated high cliff sections.
              const bottomWeights=new Map();
              for(let x=1;x<15;x++)for(let z=1;z<15;z++){
                const span=terrain.rockSpan(cfg.cx*16+x,cfg.cz*16+z);
                if(!span)continue;
                const section=runtimeSectionForY(span.minY),bounds=runtimeSectionBounds(section);
                if(span.minY<=bounds.minY||span.minY>=bounds.maxY)continue;
                bottomWeights.set(section,(bottomWeights.get(section)??0)+1);
              }
              const ranked=previous.map(row=>({row,q:oldCliff(row),bottom:bottomWeights.get(row.section)??0}))
                .sort((a,b)=>Number(b.bottom>0)-Number(a.bottom>0)||b.bottom-a.bottom||b.q.error-a.q.error||a.row.key.localeCompare(b.row.key));
              for(const {row,q} of ranked.slice(0,2)){
                if(!q.error)continue;
                const shell=yield* veilreachSectionShell(terrain,cfg.cx,cfg.cz,repaired,row.section,remaining-meshVertexCount(repaired)+row.values.length/9);
                if(!shell)continue;
                const proposal=repaired.map(r=>r.key===row.key?shell:r);
                const c=veilreachCliffFidelity(terrain,shell);
                if(c.missing>q.missing||c.phantom>q.phantom||c.duplicate>q.duplicate||c.error>=q.error)continue;
                if(meshVertexCount(proposal)>remaining||!equalFaceMaps(edges,veilreachEdgeFaces(proposal,cfg.cx,cfg.cz))||!retainsRootContacts(roots,veilreachRootContacts(terrain,cfg.cx,cfg.cz,proposal)))continue;
                shell.nativeCliffGain=q.error-c.error;
                repaired=proposal;shellCount++;shellGain+=q.error-c.error;
              }
              const rt=veilreachTileTopFidelity(terrain,cfg.cx,cfg.cz,repaired),rb=measure(terrain,cfg.cx,cfg.cz,repaired);
              if(!noFidelityRegression(t0,rt)||rt.error>t0.error||rb.error>before.error||rb.score>=before.score)continue;
              next=repaired;after=rb;total=count-oldCount+meshVertexCount(next);
              // Every rejected proxy may try a bounded exact-source repair.
            }
          }
          // Do not trade away coverage or introduce more large deviations.
          if(after.score>=before.score||after.missing>before.missing||
            after.phantom>before.phantom||after.severe>before.severe){refuse('bottom-score');continue;}
          stats.middleErrorReduction=(stats.middleErrorReduction??0)+before.score-after.score;
          stats.middleAccepted=(stats.middleAccepted??0)+1;
          stats.middleAddedVertices=(stats.middleAddedVertices??0)+total-count;
          if(upward){
            if(shellCount){stats.middleUndersideShellRecovered=(stats.middleUndersideShellRecovered??0)+1;stats.middleUndersideShellCount=(stats.middleUndersideShellCount??0)+shellCount;stats.middleUndersideShellCliffGain=(stats.middleUndersideShellCliffGain??0)+shellGain;}
            stats.middleUndersideAccepted=(stats.middleUndersideAccepted??0)+1;
            stats.middleUndersideErrorReduction=(stats.middleUndersideErrorReduction??0)+before.score-after.score;
            (stats.middleUndersideTiles??=[]).push(key);
          }else bandCandidates.push({key,cfg,step,quality:after});
        }
        bundles.set(key,next);
        // Lock the hybrid tile; ordinary transactions cannot reinterpret it
        // as a uniform grid. Future interior-only neighbors preserve edges.
        configs.delete(key);
        count=total;changed=true;break;
      }
      continue;
    }
    const visible=affected.filter(k=>bundles.has(k));
    for(let step=target;step<cfg.step&&attempts<attemptLimit;step*=2){
      attempts++;
      const staged=new Map();
      let valid=true;
      for(const k of visible){
        const c=configs.get(k),width=k===key?step:c.step;
        const neighborSteps=new Map(c.neighborSteps);
        neighborSteps.set(key,step);
        neighborSteps.set(k,width);
        // Both sides of the changed edge use the same actual neighbor widths.
        if(k===key)for(const other of visible)if(other!==key)
          neighborSteps.set(other,configs.get(other).step);
        const neighborSampling=new Map(c.neighborSampling);
        if(k===key){
          for(const other of visible)if(other!==key)
            neighborSampling.set(other,configs.get(other).foliageGrid);
        }else neighborSampling.set(key,cfg.foliageGrid);
        const stepAt=(a,b)=>neighborSteps.get(tileKey(a,b))??width;
        const next=yield* chunkMesh(terrain,c.cx,c.cz,width,edits,
          {foliageGrid:c.foliageGrid,stepAt,neighborSampling,columnCache});
        yield;
        const keys=new Set(next.map(row=>row.key));
        if(keys.size!==next.length||bundles.get(k).some(row=>!keys.has(row.key))){
          valid=false;break;
        }
        if(!retainsRootContacts(veilreachRootContacts(terrain,c.cx,c.cz,bundles.get(k)),
          veilreachRootContacts(terrain,c.cx,c.cz,next))){valid=false;break;}
        staged.set(k,{rows:next,neighborSteps,neighborSampling,step:width});
      }
      if(!valid)continue;
      const oldCount=visible.reduce((n,k)=>n+meshVertexCount(bundles.get(k)),0);
      const newCount=[...staged.values()].reduce((n,v)=>n+meshVertexCount(v.rows),0);
      const total=count-oldCount+newCount;
      if(total>vertexLimit)continue;
      for(const [k,v] of staged){
        bundles.set(k,v.rows);
        configs.set(k,{...configs.get(k),step:v.step,neighborSteps:v.neighborSteps,neighborSampling:v.neighborSampling});
      }
      count=total;changed=true;
      break;
    }
  }
  }
  // Preserve the entire V4 allocation first. Only replace its admitted
  // middle tiles, never undo their owner/edge/root witnesses. A separate
  // bounded budget of four attempts spends existing unused vertices only.
  const limit=Math.min(maxVertices,initialCount+6144);
  bandCandidates.sort((a,b)=>b.quality.score-a.quality.score||a.key.localeCompare(b.key));
  // atlasWorkStats is shared across runtime rebuilds and retries. Its counters
  // are telemetry, not a per-atlas work allowance. Each invocation must
  // receive its own bounded four-attempt allowance, including later flights.
  let bandAttempts=0;
  for(const {key,cfg,step} of bandCandidates){
    if(bandAttempts>=4)break;
    const finer=step/2;
    if(finer<1||edits.has(key))continue;
    bandAttempts++;
    stats.surfaceBandAttempts=(stats.surfaceBandAttempts??0)+1;
    const previous=bundles.get(key);
    const stepAt=(a,b)=>tileKey(a,b)===key?finer:cfg.neighborSteps.get(tileKey(a,b))??cfg.step;
    const next=yield* chunkMesh(terrain,cfg.cx,cfg.cz,finer,edits,{foliageGrid:cfg.foliageGrid,
      stepAt,neighborSampling:cfg.neighborSampling,interiorBaseStep:cfg.step,columnCache,surfaceBand:8,surfaceBandDeepStep:step});
    yield;
    const keys=new Set(next.map(row=>row.key));
    if(keys.size!==next.length||previous.some(row=>!keys.has(row.key)))continue;
    if(!equalFaceMaps(veilreachEdgeFaces(previous,cfg.cx,cfg.cz),veilreachEdgeFaces(next,cfg.cx,cfg.cz)))continue;
    if(!retainsRootContacts(veilreachRootContacts(terrain,cfg.cx,cfg.cz,previous),
      veilreachRootContacts(terrain,cfg.cx,cfg.cz,next)))continue;
    const topBefore=veilreachTileTopFidelity(terrain,cfg.cx,cfg.cz,previous);
    const topAfter=veilreachTileTopFidelity(terrain,cfg.cx,cfg.cz,next);
    if(!noFidelityRegression(topBefore,topAfter)||topAfter.score>=topBefore.score)continue;
    if(!noFidelityRegression(veilreachTileBottomFidelity(terrain,cfg.cx,cfg.cz,previous),
      veilreachTileBottomFidelity(terrain,cfg.cx,cfg.cz,next)))continue;
    const total=count-meshVertexCount(previous)+meshVertexCount(next);
    if(total>limit)continue;
    bundles.set(key,next);count=total;changed=true;
    stats.surfaceBandAccepted=(stats.surfaceBandAccepted??0)+1;
    stats.surfaceBandFinest=Math.min(stats.surfaceBandFinest??16,finer);
    stats.surfaceBandErrorReduction=(stats.surfaceBandErrorReduction??0)+topBefore.score-topAfter.score;
  }
  if(changed){
    rows.length=0;
    for(const bundle of bundles.values())for(const row of bundle)rows.push(row);
  }
}

// Prepare the original contour and terrain snapshot before allocating native shells.
export function* prepareAtlasContour(terrain,x,z,world,feet,stats={},readDetailFocus=null){
  const edits=yield* editSnapshot(world,x,z);
  const adaptiveSource=terrain.version===VEILREACH_SOURCE_V2;
  const columnCache=adaptiveSource?createVeilreachColumnCache(stats):null;
  const islands=terrain.nearby(x,z,radius)
    .map(island=>{
      const distance=Math.hypot(island.x-x,island.z-z);
      const extent=adaptiveSource?Math.max(island.rx,island.rz):0;
      return {island,distance,priority:distance-extent};
    })
    .filter(row=>row.distance<radius)
    .sort((a,b)=>a.priority-b.priority||a.distance-b.distance).slice(0,14);
  const nearbyMonument=adaptiveSource?islands.find(({island,distance})=>
    island.monumental&&distance<island.reach+32)?.island:null;
  const maxVertices=adaptiveSource?indexedVertices:standardVertices;
  const selectionVertices=nearbyMonument?maxVertices:standardVertices;
  const contourBudget=selectionVertices-(nearbyMonument?localCoverageVertices:0);
  const rows=[],claimed=new Map(),configs=new Map();
  let count=0;
  // Include nearby authored voxel construction outside natural silhouettes.
  // Leave most of the bank available for the islands themselves.
  const authored=[...edits.keys()].map(key=>{
    const [cx,cz]=key.split(',').map(Number);
    return {key,cx,cz,distance:Math.hypot(cx*16+8-x,cz*16+8-z)};
  }).filter(tile=>tile.distance<radius).sort((a,b)=>a.distance-b.distance||a.key.localeCompare(b.key)).slice(0,24);
  for(const {key,cx,cz} of authored){
    const tile=yield* chunkMesh(terrain,cx,cz,1,edits,{columnCache});
    const vertices=tile.reduce((sum,row)=>sum+row.values.length/9,0);
    yield;
    if(count+vertices>selectionVertices/3)continue;
    count+=vertices;
    rows.push(...tile);
    claimed.set(key,1);
  }
  for(const {island,distance} of islands){
    if(count>=contourBudget)break;
    const tiles=islandChunks(island,x,z).filter(({cx,cz})=>!claimed.has(cx+','+cz));
    const nearMonument=island.monumental&&distance<144;
    const adaptive=adaptiveSource&&(!island.monumental||nearMonument);
    // Large v2 landforms repeatedly exceeded the full-forest tiers before the
    // first useful upload. Start with the successful contour/detail split.
    const nearTiers=[[16,16,32],[16,24,24],[16,32,16],[16,40,16],[16,48]];
    const fullForest=Math.max(island.rx,island.rz)<48&&count<selectionVertices*.75;
    // A wider transition band breaks up oversized terraces beyond the landing.
    const monumentTiers=nearMonument?[[16,48,28],[16,32,22],[16,40,22],[16,48,22,12],[16,48,16],[16,48]]:
      [[8,12],[16,24],[16,32],[16,48]];
    const tiers=island.monumental?monumentTiers:
      adaptive&&distance<160?(fullForest?[[4,0],[8,0,72],[16,0,56],[16,0,32],[16,0],...nearTiers]:nearTiers):
        distance<160?[[4,0],[8,0],[16,0]]:[[8,0],[16,0]];
    // Preserve the released contour selection; player-relative detail is
    // admitted in the independent coverage-preserving refinement below.
    const detailX=(x+island.x)/2,detailZ=(z+island.z)/2;
    for(const tier of tiers){
      const [step,forestSpacing,detailRadius=0,transitionBand=24]=tier;
      // The coarsest contour for the foreground landmass can borrow from
      // the reserve. Never drop the whole island to protect secondary detail.
      const minimumMonument=island===nearbyMonument&&tier===tiers.at(-1);
      const budget=minimumMonument?maxVertices:contourBudget;
      let groupCount=0;
      const group=[],admitted=[],groupConfigs=new Map();
      const stepAt=adaptive?(cx,cz)=>{
        const key=cx+','+cz;
        if(claimed.has(key))return claimed.get(key);
        if(edits.has(key))return 1;
        if(!detailRadius)return step;
        const proximity=Math.hypot(cx*16+8-detailX,cz*16+8-detailZ);
        if(proximity<=detailRadius)return 4;
        return proximity<=detailRadius+transitionBand?Math.min(8,step):step;
      }:undefined;
      for(const {cx,cz} of tiles){
        const modified=edits.has(cx+','+cz);
        // Preserve the whole silhouette of a monumental island. Economize
        // on side stripes and represent each patch with a real native tree.
        const foliageGrid=modified?0:forestSpacing;
        const tileStep=modified?1:stepAt?.(cx,cz)??step;
        const tile=yield* chunkMesh(terrain,cx,cz,tileStep,edits,{foliageGrid,stepAt,columnCache});
        let exactFallback=false;
        if(!modified&&!foliageGrid&&Math.hypot(cx*16+8-x,cz*16+8-z)<=handoffRadius){
          const covered=tile.reduce((mask,row)=>mask|1<<(row.section-1),0);
          const missing=terrain.sectionMask(cx,cz)&~covered;
          if(missing){
            // A coarse column can miss a thin ledge or the only voxel in a
            // section. Keep those owners from disappearing at handoff.
            yield;
            exactFallback=true;
            tile.push(...(yield* chunkMesh(terrain,cx,cz,1,edits,{sectionMask:missing,columnCache})));
          }
        }
        groupCount+=tile.reduce((sum,row)=>sum+row.values.length/9,0);
        yield;
        if(count+groupCount>budget)break;
        if(tile.length){
          const key=tileKey(cx,cz);
          group.push(...tile);admitted.push([key,tileStep]);
          if(adaptiveSource&&stepAt&&!modified&&!exactFallback){
            const neighborSteps=new Map(cardinal.map(([dx,dz])=>[
              tileKey(cx+dx,cz+dz),stepAt?.(cx+dx,cz+dz)??tileStep]));
            groupConfigs.set(key,{cx,cz,step:tileStep,foliageGrid,neighborSteps,
              ownerKeys:new Set(tile.map(row=>row.key))});
          }
        }
      }
      if(count+groupCount>budget)continue;
      for(const [key,tileStep] of admitted)claimed.set(key,tileStep);
      for(const [key,cfg] of groupConfigs)configs.set(key,cfg);
      rows.push(...group);count+=groupCount;
      if(group.length)yield rows;
      break;
    }
  }
  // Coarse contours can miss a thin ledge or isolated cliff slice. Fill
  // nearby owners before the final publication and preserve the bank cap.
  if(adaptiveSource&&count<=maxVertices-6)
    yield* fillLocalCoverage(terrain,x,z,rows,edits,Math.min(maxVertices-count,localCoverageVertices),
      nearbyMonument?(feet??nearbyMonument.y+48):undefined,columnCache);
  if(adaptiveSource){
    // Local coverage may have added exact or differently sampled rows to a
    // contour tile. Do not remesh those bundles without separate proof.
    for(const row of rows){
      const key=tileKey(row.cx,row.cz),cfg=configs.get(key);
      if(cfg&&!cfg.ownerKeys.has(row.key))configs.delete(key);
    }
    yield* refineNearAtlas(terrain,x,z,feet,rows,edits,configs,maxVertices,columnCache,stats,readDetailFocus);
  }
  return {rows,edits};
}

// Export the same yielded builder for focused native terrain qualification.
export function* prepareAtlas(terrain,x,z,world,feet,stats={},readDetailFocus=null,captureContour=null){
  // Both refinement stages use the view sampled when the middle pass starts.
  let focus;
  const readFocus=()=>focus??=(readDetailFocus?.()??{x,z,feet});
  const {rows,edits}=yield* prepareAtlasContour(terrain,x,z,world,feet,stats,readFocus);
  if(terrain.version===VEILREACH_SOURCE_V2){
    // Recover exact representational waste before allocating native shells.
    yield* reclaimNativeShellBudget(rows,edits,stats);
    // Native shell replaces eligible visual tiles; no changes to physical owners.
    // Retain only a bounded, exact compact CPU representation of the
    // pre-shell contour. A focus-only refresh can skip contour meshing.
    // An upward camera can change the contour itself during middle refinement.
    // Reuse only geometry that remains independent of the sampled camera view.
    if(captureContour){
      const viewDependent=focus?.reserveConnected&&focus.masked instanceof Set;
      captureContour(viewDependent?null:yield* encodeVeilreachContour(rows));
    }
    yield* applyDetailFocus(terrain,rows,edits,stats,readFocus());
  }
  return rows;
}

// The retained contour stores one canonical rectangle per quad, not six
// expanded JS vertices. 48 bytes preserves exact RGB doubles and signed
// absolute integer positions. At 6144 quads this is <=294912 bytes; one
// contour per renderer and no new GPU allocations or triangle allowance.
export const VEILREACH_CONTOUR_CACHE_MAX_BYTES=294912;
const contourStride=48;
export function* encodeVeilreachContour(rows){
  const vertices=meshVertexCount(rows),bytes=vertices/6*contourStride;
  if(!Number.isSafeInteger(bytes)||bytes<0||bytes>VEILREACH_CONTOUR_CACHE_MAX_BYTES)return null;
  const data=new ArrayBuffer(bytes),view=new DataView(data),owners=[];
  let offset=0;
  for(const row of rows){
    const {values:v,...owner}=row;
    if(v.length%54||row.nativeShell||row.nativeSectionShell)return null;
    owners.push({owner,first:offset,count:v.length/54});
    for(let i=0;i<v.length;i+=54){
      const face=shellQuad(v,i);
      if(!face)return null;
      const coords=[face.plane,...face.rect];
      if(coords.some(n=>n<-2147483648||n>2147483647)||!Number.isInteger(face.material)||face.material<0||face.material>65535||
        face.color.some(n=>!Number.isFinite(n)))return null;
      coords.forEach((n,j)=>view.setInt32(offset+j*4,n,true));
      view.setUint16(offset+20,face.material,true);
      view.setUint8(offset+22,face.axis*2+Number(face.positive));
      face.color.forEach((n,j)=>view.setFloat64(offset+24+j*8,n,true));
      offset+=contourStride;
    }
    yield;
  }
  return {data,owners};
}
export function* decodeVeilreachContour(cache){
  const view=new DataView(cache.data),rows=[];
  for(const {owner,first,count} of cache.owners){
    const values=[];
    for(let i=0;i<count;i++){
      const offset=first+i*contourStride,flags=view.getUint8(offset+22),material=view.getUint16(offset+20,true);
      const rect=Array.from({length:4},(_,j)=>view.getInt32(offset+4+j*4,true));
      writeShellQuad(values,{axis:Math.floor(flags/2),positive:Boolean(flags%2),plane:view.getInt32(offset,true),
        material,tag:material-VEILREACH_DISTANCE_OFFSET,color:Array.from({length:3},(_,j)=>view.getFloat64(offset+24+j*8,true))},rect);
    }
    rows.push({...owner,values});yield;
  }
  return rows;
}
function* applyDetailFocus(terrain,rows,edits,stats,focus){
  const delivery=focus.masked instanceof Set?{masked:focus.masked,underside:focus.reserveConnected===true}:null;
  // Only the mounted visual lane supplies a bounded current-view selector.
  // It changes attempt order, never the source, radius, or acceptance guards.
  if(delivery&&typeof focus.selectPriority==='function'){
    const keys=focus.selectPriority(rows,delivery.masked);
    if(Array.isArray(keys)&&keys.length<=16&&keys.every(k=>typeof k==='string'))delivery.priorityOwners=[...new Set(keys)];
    stats.sectionShellPriorityOwners=delivery.priorityOwners??[];
    yield;
  }
  // Mounted upward views reserve existing capacity for the later exact
  // connected repair. Never remove a contour owner or reduce its mesh to
  // manufacture reserve. Only optional shell expansion uses this ceiling.
  const contourVertices=meshVertexCount(rows);
  const reserve=delivery&&focus.reserveConnected===true?768:0;
  const detailCeiling=Math.max(contourVertices,indexedVertices-reserve);
  stats.connectedReserveRequested=reserve;
  stats.connectedReserveBefore=indexedVertices-contourVertices;
  const sectionCoverage=yield* replaceSectionShells(terrain,focus.x,focus.z,focus.feet,rows,edits,detailCeiling,stats,delivery);
  if(!sectionCoverage)yield* replaceNativeShells(terrain,focus.x,focus.z,focus.feet,rows,edits,detailCeiling,stats,delivery);
  stats.connectedReserveRemaining=indexedVertices-meshVertexCount(rows);
}
export function* prepareFocusedAtlas(terrain,x,z,world,feet,stats,cache,readDetailFocus){
  const edits=yield* editSnapshot(world,x,z);
  const rows=yield* decodeVeilreachContour(cache);
  stats.contourCacheReuses=(stats.contourCacheReuses??0)+1;
  yield* applyDetailFocus(terrain,rows,edits,stats,readDetailFocus?.()??{x,z,feet});
  return rows;
}

export function veilreachAtlasStorageBytes(triangleVertices){
  return triangleVertices/6*4*vertexBytes+indexBytes;
}

function packAtlas(rows){
  const length=rows.reduce((n,row)=>n+row.values.length,0);
  const data=new Uint8Array(length/54*4*vertexBytes);
  const floats=new Float32Array(data.buffer),shorts=new Uint16Array(data.buffer);
  const owners=[];
  let offset=0,first=0;
  for(const row of rows){
    const {values}=row;
    for(let i=0;i<values.length;i+=54)for(const corner of quadCorners){
      const start=i+corner*9,next=offset/4;
      floats[next]=values[start];
      floats[next+1]=values[start+1];
      floats[next+2]=values[start+2];
      floats[next+3]=values[start+6];
      floats[next+4]=values[start+7];
      for(let channel=0;channel<3;channel++)
        data[offset+20+channel]=Math.round(Math.max(0,Math.min(1,values[start+3+channel]))*255);
      shorts[(offset+24)/2]=values[start+8];
      offset+=vertexBytes;
    }
    const count=values.length/9;
    const {minY,maxY}=runtimeSectionBounds(row.section);
    owners.push({key:row.key,first,count,cx:row.cx,cz:row.cz,minY,maxY,nativeShell:Boolean(row.nativeShell||row.nativeSectionShell),nativeCliffGain:row.nativeCliffGain??0});
    first+=count;
  }
  return {data,owners};
}

export function veilreachDrawRanges(owners,detailed){
  const ranges=[];
  for(const section of owners){
    if(detailed.has(section.key))continue;
    const previous=ranges.at(-1);
    if(previous&&previous.first+previous.count===section.first)previous.count+=section.count;
    else ranges.push({first:section.first,count:section.count});
  }
  return ranges;
}

// Native qualification path uses the same builder as runtime. Detail boxes
// are only used by standalone tooling. Runtime selects whole section owners.
export function farSkyMesh(terrain,x,z,detail=[],world){
  const prep=prepareAtlas(terrain,x,z,world);
  let result=prep.next();
  while(!result.done)result=prep.next();
  const rows=result.value.filter(({cx,cz,section})=>{
    const {minY,maxY}=runtimeSectionBounds(section);
    return !detail.some(({min,max})=>cx*16>=min[0]&&(cx+1)*16<=max[0]&&
      cz*16>=min[2]&&(cz+1)*16<=max[2]&&minY>=min[1]&&maxY+1<=max[1]);
  });
  const data=new Float32Array(rows.reduce((length,row)=>length+row.values.length,0));
  let offset=0;
  for(const {values} of rows){
    data.set(values,offset);
    offset+=values.length;
  }
  return data;
}

// The staging vertex buffer stays private until all bounded writes succeed.
// The index buffer is shared by both published and staged vertices.
function stageUpload(gl,{data,owners},ensureIndices){
  const bytes=data.byteLength;
  if(bytes%(4*vertexBytes)||bytes>indexFaces*4*vertexBytes||bytes+indexBytes>VEILREACH_DISTANCE_MAX_BYTES)
    throw Error('Veilreach geometry exceeds the safe staging budget or is not packed as quads');
  let buffer=null,offset=0;
  const check=measure=>{
    const error=measure('check',()=>gl.getError());
    if(error!==gl.NO_ERROR)throw Error('Veilreach visual upload error '+error);
  };
  function slice(measure){
    if(!bytes)return true;
    if(!buffer){
      for(let i=0;i<8;i++){
        if(measure('drain',()=>gl.getError())===gl.NO_ERROR)break;
        if(i===7)throw Error('Veilreach upload error queue did not clear');
      }
      if(!ensureIndices(measure,check))return false;
      buffer=measure('create',()=>gl.createBuffer());
      if(!buffer)throw Error('Veilreach visual buffer unavailable');
      measure('bind',()=>gl.bindBuffer(gl.ARRAY_BUFFER,buffer));
      measure('allocate',()=>gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW));
      check(measure);
      return false;
    }
    const end=Math.min(offset+uploadBytes,bytes);
    measure('bind',()=>gl.bindBuffer(gl.ARRAY_BUFFER,buffer));
    measure('transfer',()=>gl.bufferSubData(gl.ARRAY_BUFFER,offset,data.subarray(offset,end)));
    check(measure);
    offset=end;
    return offset===bytes;
  }
  return {slice,finish:()=>({buffer,owners,bytes}),
    dispose(lost){if(buffer&&!lost)gl.deleteBuffer(buffer);}};
}

export function createVeilreachDistanceRenderer(gl){
  const retry=new GpuUploadRetry();
  let identity=null,worldIdentity=null,terrain=null,readRevision=null,buffer=null,owners=[],drawKey='',job=null;
  let indexBuffer=null,indexData=null,indexOffset=0;
  let visualKeys=new Set();
  let center=null,atlasBytes=0,rebuilds=0,preparedTiles=0,lastPreparationMs=0,lastUploadMs=0;
  let fence=null,gpuDeferredFrames=0;
  let anchorRequests=0,abandonedJobs=0,nearAnchorRequests=0,farAnchorRequests=0;
  let atlasWorkStats={};
  let latestDetailPose=null,publishedFocus=null,focusEpoch=0,focusRefreshes=0;
  let latestPhysicalOwners=new Set();
  let contourCache=null,contourKey='';
  let preparationTimer=null,backgroundPreparationMs=0;
  let uploadPhases={};
  function measureUpload(name,action){
    const started=performance.now();
    try{return action();}
    finally{uploadPhases[name]=(uploadPhases[name]??0)+performance.now()-started;}
  }
  function ensureIndices(measure,check){
    if(indexOffset===indexBytes)return true;
    const target=gl.ELEMENT_ARRAY_BUFFER;
    try{
      if(!indexBuffer){
        indexData=new Uint16Array(indexFaces*6);
        for(let face=0;face<indexFaces;face++){
          const base=face*4;
          indexData.set([base,base+1,base+2,base,base+2,base+3],face*6);
        }
        indexBuffer=measure('create',()=>gl.createBuffer());
        if(!indexBuffer)throw Error('Veilreach index buffer unavailable');
        measure('bind',()=>gl.bindBuffer(target,indexBuffer));
        measure('allocate',()=>gl.bufferData(target,indexBytes,gl.STATIC_DRAW));
        check(measure);
      }else measure('bind',()=>gl.bindBuffer(target,indexBuffer));
      const end=Math.min(indexOffset+uploadBytes,indexBytes);
      const piece=indexData.subarray(indexOffset/Uint16Array.BYTES_PER_ELEMENT,end/Uint16Array.BYTES_PER_ELEMENT);
      measure('indices',()=>gl.bufferSubData(target,indexOffset,piece));
      check(measure);
      indexOffset=end;
      if(end===indexBytes)indexData=null;
      return end===indexBytes;
    }catch(error){
      if(indexBuffer&&!gl.isContextLost())gl.deleteBuffer(indexBuffer);
      indexBuffer=indexData=null;
      indexOffset=0;
      throw error;
    }
  }
  function releaseFence(lost=false){
    if(fence&&!lost)gl.deleteSync(fence);
    fence=null;
  }
  function markFence(){
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(fence)gl.flush();
  }
  function rendererReady(){
    if(!buffer||typeof gl.fenceSync!=='function')return true;
    if(!fence){
      measureUpload('fenceSubmit',markFence);
      if(!fence)throw Error('Veilreach GPU readiness fence unavailable');
      gpuDeferredFrames++;
      return false;
    }
    const status=measureUpload('fencePoll',()=>gl.clientWaitSync(fence,0,0));
    if(status===gl.TIMEOUT_EXPIRED){
      gpuDeferredFrames++;
      return false;
    }
    releaseFence(gl.isContextLost());
    if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)
      throw Error('Veilreach GPU readiness check failed');
    return true;
  }
  function finishFrame(){
    // First visibility uploads immediately. With a drawable atlas available,
    // a replacement waits for GPU readiness before allocating its buffer.
    if(buffer&&job?.ready&&!job.upload&&!fence&&!gl.isContextLost()&&typeof gl.fenceSync==='function')markFence();
  }
  function cancelPreparation(){
    if(preparationTimer!==null)clearTimeout(preparationTimer);
    preparationTimer=null;
  }
  function prepareSlice(current){
    const begin=performance.now();
    let work=0;
    while(!current.done&&!current.ready&&work<6&&performance.now()-begin<4){
      const result=current.prep.next();
      current.done=result.done;
      if(result.done||!buffer&&result.value?.length)current.ready=result.value.slice();
      else if(!result.value){preparedTiles++;work++;}
    }
    return performance.now()-begin;
  }
  function prepareBetweenFrames(current){
    // RAF can be paced by the GPU even while the event loop is free. Use one
    // bounded CPU task at a time and keep GL allocations in the render loop.
    if(preparationTimer!==null||current.ready||current.done||current.error||document.hidden)return;
    preparationTimer=setTimeout(()=>{
      preparationTimer=null;
      if(job!==current||document.hidden)return;
      try{
        backgroundPreparationMs+=prepareSlice(current);
        prepareBetweenFrames(current);
      }catch(error){current.error=error;}
    },0);
  }
  function invalidate(lost=false){
    releaseFence(lost);
    cancelPreparation();
    if(buffer&&!lost)gl.deleteBuffer(buffer);
    if(indexBuffer&&!lost)gl.deleteBuffer(indexBuffer);
    buffer=null;
    indexBuffer=indexData=null;
    indexOffset=0;
    job?.upload?.dispose(lost);
    owners=[];
    visualKeys.clear();
    atlasBytes=0;
    backgroundPreparationMs=0;
    anchorRequests=abandonedJobs=nearAnchorRequests=farAnchorRequests=0;
    atlasWorkStats={};
    latestDetailPose=publishedFocus=null;focusEpoch=focusRefreshes=0;latestPhysicalOwners=new Set();
    contourCache=null;contourKey='';
    drawKey='';
    job=null;
    lastFlightPose=null;
    retry.clear();
  }
  function publish(next){
    if(buffer)gl.deleteBuffer(buffer);
    buffer=next.buffer;
    owners=next.owners;
    visualKeys=new Set(owners.map(owner=>owner.key));
    atlasBytes=next.bytes+(indexBuffer?indexBytes:0);
    rebuilds++;
  }

  function startPreparation(current,world,adaptive){
    const {anchor}=current;
    const focus=adaptive?()=>{
      current.focus=veilreachDetailFocus(anchor,latestDetailPose);
      return {...current.focus,masked:new Set(latestPhysicalOwners)};
    }:null;
    if(current.cached)return prepareFocusedAtlas(terrain,anchor.x,anchor.z,world,anchor.feet,atlasWorkStats,current.cached,focus);
    return prepareAtlas(terrain,anchor.x,anchor.z,world,anchor.feet,atlasWorkStats,focus,adaptive?cache=>{
      current.base=cache;
    }:null);
  }
  let lastFlightPose=null;
  function prepare({world,player,caveShade}){
    const source=world?.upperSourceProfile;
    if(source!==identity||world!==worldIdentity){
      invalidate();
      identity=source;worldIdentity=world;
      terrain=source?createSkylands(source.seed,source.sourceVersion):null;
      readRevision=source?createMobSourceRevision(world):null;
      center=null;
    }
    if(!terrain||caveShade>.35||gl.isContextLost()){lastFlightPose=null;cancelPreparation();return;}
    lastPreparationMs=0;
    lastUploadMs=0;
    uploadPhases={};
    const adaptive=terrain.version===VEILREACH_SOURCE_V2;
    if(adaptive){
      latestDetailPose={x:player.x,z:player.z,feet:player.feet};
      const at=performance.now();
      const lead=veilreachFlightLead(lastFlightPose,player,at);
      if(!lastFlightPose||at-lastFlightPose.at>=8)
        lastFlightPose={x:player.x,z:player.z,feet:player.feet,at};
      const drift=center?Math.max(Math.abs(player.x-center.x),Math.abs(player.z-center.z),
        Math.abs(player.feet-center.feet)):Infinity;
      // Avoid scanning the published owner list at all when the near band
      // already retains this anchor. Close terrain always gets first refusal.
      if(!center||drift>(job?48:24)){
        const near=veilreachVisualNear(owners,player);
        const next=veilreachAtlasAnchor(center,player,Boolean(job),lead,near);
        if(next!==center){
          anchorRequests++;
          if(near)nearAnchorRequests++;else farAnchorRequests++;
          center=next;
        }
      }
    }
    else if(!center||Math.max(Math.abs(player.x-center.x),Math.abs(player.z-center.z))>atlasMoveThreshold)
      center={x:Math.floor(player.x/32)*32+16,z:Math.floor(player.z/32)*32+16,feet:player.feet};
    const revision=readRevision();
    const baseKey=[center.x,center.z,center.feet,revision].join('|');
    if(contourKey!==baseKey){contourCache=null;contourKey=baseKey;}
    if(adaptive&&veilreachDetailRefresh(publishedFocus,player,Boolean(job),true)&&veilreachVisualNear(owners,player)){
      const focus=veilreachDetailFocus(center,player);
      if(focus&&(focus.x!==publishedFocus.x||focus.z!==publishedFocus.z||focus.feet!==publishedFocus.feet)){
        focusEpoch++;focusRefreshes++;
      }
    }
    const key=(adaptive?[center.x,center.z,center.feet,revision,focusEpoch]:[center.x,center.z,revision]).join('|');
    if(key!==drawKey){
      if(job)abandonedJobs++;
      releaseFence();
      cancelPreparation();
      job?.upload?.dispose(false);
      drawKey=key;
      const anchor={...center};
      const current={prep:null,ready:null,upload:null,done:false,focus:null,anchor,baseKey,cached:adaptive?contourCache:null,base:null};
      current.prep=startPreparation(current,world,adaptive);
      job=current;
    }
    const retryKey='veilreach-distance';
    const now=performance.now();
    if(job&&retry.ready(retryKey,now)){
      try{
        if(job.error){
          const error=job.error;
          job.error=null;
          const current=job;
          current.focus=null;current.done=false;current.ready=null;
          current.base=null;
          current.prep=startPreparation(current,world,adaptive);
          throw error;
        }
        if(terrain.version===VEILREACH_SOURCE_V2&&typeof document==='object')prepareBetweenFrames(job);
        else if(!job.done&&!job.ready)lastPreparationMs=prepareSlice(job);
        if(job.ready){
          const beginUpload=performance.now();
          try{
            if(job.upload||rendererReady()){
              // Once staging owns a validated buffer, finish in bounded slices.
              // Dropping a fresh fence between slices can leave a ready area
              // uncovered while the player crosses several streaming boundaries.
              let slices=job.upload?3:1;
              if(!job.upload)job.upload=measureUpload('pack',()=>stageUpload(gl,packAtlas(job.ready),ensureIndices));
              do{
                if(job.upload.slice(measureUpload)){
                  publish(job.upload.finish());
                  if(job.done){
                    publishedFocus=job.focus;
                    if(job.baseKey===contourKey)contourCache=job.cached??job.base;
                  }
                  job.upload=null;job.ready=null;
                  retry.success(retryKey);
                  break;
                }
              }while(--slices&&performance.now()-beginUpload<4);
            }
          }finally{
            lastUploadMs=performance.now()-beginUpload;
          }
        }
        if(job.done&&!job.ready)job=null;
      }catch(error){
        job.upload?.dispose(gl.isContextLost());
        job.upload=null;
        retry.fail(retryKey,performance.now(),error.message);
      }
    }
  }

  return Object.freeze({invalidate,prepare,finishFrame,pendingVisuals:()=>Boolean(job),
    hasVisual:key=>visualKeys.has(key),
    draw({world,chunks,caveShade,atPos,atColor,atUv,atMat}){
    if(!terrain||caveShade>.35||gl.isContextLost())return 0;
    const detailed=new Set();
    for(const [key,c] of chunks){
      if(c.section>0&&(c.buffer&&c.count||c.packedOpaque||c.sectionPalette||world.upperNaturalOccupied(key)))detailed.add(key);
    }
    latestPhysicalOwners=detailed;
    const ranges=veilreachDrawRanges(owners,detailed);
    if(gl.canvas?.dataset){
      gl.canvas.dataset.veilreachAtlas=JSON.stringify({bytes:atlasBytes,rebuilds,preparedTiles,
        pending:Boolean(job),center,drawCalls:ranges.length,prepareMs:lastPreparationMs,backgroundPreparationMs,
        uploadMs:lastUploadMs,uploadPhases,gpuDeferredFrames,anchorRequests,abandonedJobs,
        nearAnchorRequests,farAnchorRequests,detailFocus:publishedFocus,focusRefreshes,
        contourCacheBytes:contourCache?.data.byteLength??0,
        visibleNative:veilreachVisibleNative(owners,detailed,latestDetailPose),...atlasWorkStats});
    }
    if(!buffer||!ranges.length)return 0;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.vertexAttribPointer(atPos,3,gl.FLOAT,false,vertexBytes,0);
    gl.vertexAttribPointer(atColor,3,gl.UNSIGNED_BYTE,true,vertexBytes,20);
    gl.vertexAttribPointer(atUv,2,gl.FLOAT,false,vertexBytes,12);
    gl.vertexAttribPointer(atMat,1,gl.UNSIGNED_SHORT,false,vertexBytes,24);
    let visible=0;
    for(const {first,count} of ranges){
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,first*Uint16Array.BYTES_PER_ELEMENT);
      visible+=count*2/3;
    }
    return visible;
  }});
}
