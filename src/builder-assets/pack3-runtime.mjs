import {exactNorthWorld} from './scout2-north.mjs'
import {fittedBearingRuntime as fit} from '../civilization/fitted-bearing-runtime.mjs';
import {markMobSourceMutation} from '../mobs/source-edit-epoch.mjs';
// Pack 3 isolated physical runtime bridge candidate. Not activated in main.mjs.
// The existing VoxelWorld, schema-1 saves and player control path are unchanged.
import {resolveAuthoredPack3Asset,resolvePack3BuilderAsset,PACK3_BUILDER_SYMBOLS} from './pack3.mjs';
import {FULL_CUBE,raycastShapes} from '../voxel-shape-interactions.mjs';
import {inspectBodyFit} from '../voxel-shape-fit.mjs';
import {CHUNK_SIZE,BLOCK} from '../voxel.mjs';
import {environmentGround} from '../environment-ground.mjs';
import {veilreachPlant} from '../veilreach/flora.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {biome130Block,isBiome130BlockId} from '../biome130-registry.mjs';
import {isPack2LiveId,pack2ShapeOf} from '../pack2-integration.mjs';
import {indexTerrainTriangles,MAX_INDEXED_TERRAIN_VERTICES} from '../indexed-terrain-geometry.mjs';
import {compactPack3LiteralSurface,compactPack3Surface,PACK3_LITERAL_ROOF_MIN_Y} from './pack3-roof-compaction.mjs';
import {buildPack3RoofInstances,planPack3RoofInstances} from './pack3-roof-instancing.mjs';
import {removeHiddenRoofUnderlayFaces,touchingRoofUnderlays} from './pack3-roof-contact.mjs';
import {PHYSICAL_MIN_Y as WORLD_MIN_Y,PHYSICAL_MAX_Y as WORLD_MAX_Y,runtimeSectionBounds as sectionBounds,runtimeSectionForY as sectionForY,UpperIndexedMap} from '../world-height.mjs';

export const PACK3_RUNTIME_FORMAT='mythwrought.pack3-construction-overlay.v1';
export const PACK3_RUNTIME_LIMIT=40960;
// Equal to the Pack 3 live chunk GPU vertex budget; checked before any write.
export const PACK3_RUNTIME_CHUNK_VERTEX_LIMIT=120000;
// Geometry-only policy: 10x headroom, independent of persistence/owner limits.
// Former allocation caps still guide preferred mesh selection below.
export const PACK3_RUNTIME_EXPANDED_INPUT_LIMIT=240000;
export const PACK3_RUNTIME_INDEX_INPUT_LIMIT=2400000;
const vertexBytes=9*Float32Array.BYTES_PER_ELEMENT;
const chunkByteLimit=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT*vertexBytes;
// Keep the previous buffer representation whenever it was viable. Higher
// admission caps must not turn a compact/instanced roof into a bigger upload.
const preferredBudget=Object.freeze({vertices:12000,expanded:24000,indexed:240000});
const expandedBudget=Object.freeze({vertices:PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  expanded:PACK3_RUNTIME_EXPANDED_INPUT_LIMIT,indexed:PACK3_RUNTIME_INDEX_INPUT_LIMIT});
export class Pack3ChunkBudgetExceeded extends RangeError {
  constructor(sectionKey,pack3Budget){
    super('Pack 3 physical chunk GPU budget exceeded');
    this.sectionKey=sectionKey;
    if(pack3Budget)this.pack3Budget=pack3Budget;
  }
}
export const PACK3_RUNTIME_LIVE=false; // Explicitly NOT wired into production world/renderer.
const KEY=/^-?(0|[1-9]\d*),-?(0|[1-9]\d*),-?(0|[1-9]\d*)$/;
const LIGHTS=[[.73,.77],[.48,1],[.67,.85]];
const colorCache=new Map();
const meshCache=new Map();
const indexedAssetCost=new WeakMap();
const compactAssetMeshes=new WeakMap();
const coord=at=>{
  if(!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger))
    throw new TypeError('Pack 3 cell coordinates must be safe integers');
  if(at[1]<WORLD_MIN_Y||at[1]>WORLD_MAX_Y)throw new RangeError('Outside editable world depth');
  return at;
};
const key=at=>coord(at).join(',');
const parseKey=k=>{
  if(!KEY.test(k))throw new TypeError('Invalid cell key');
  return k.split(',').map(Number);
};
const rgb=hex=>{
  if(colorCache.has(hex))return colorCache.get(hex);
  if(!/^#[0-9a-f]{6}$/i.test(hex))throw new TypeError('Invalid material color');
  const x=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  colorCache.set(hex,x);
  return x;
};
// A material exists at a subvoxel point exactly when one of the approved
// occupied physical parts contains the point. Newer trim parts shade above base.
function sample(parts,x,y,z){
  let tone=null;
  for(const part of parts){
    const b=part.box;
    if(x>=b[0]&&x<b[3]&&y>=b[1]&&y<b[4]&&z>=b[2]&&z<b[5])tone=part.color;
  }
  return tone;
}
function corners(axis,p,u0,u1,v0,v1,dir){
  if(axis===0)return dir<0?[[p,u0,v0],[p,u0,v1],[p,u1,v1],[p,u1,v0]]:
    [[p,u0,v1],[p,u0,v0],[p,u1,v0],[p,u1,v1]];
  if(axis===1)return dir<0?[[u0,p,v1],[u0,p,v0],[u1,p,v0],[u1,p,v1]]:
    [[u0,p,v0],[u0,p,v1],[u1,p,v1],[u1,p,v0]];
  return dir<0?[[u1,v0,p],[u0,v0,p],[u0,v1,p],[u1,v1,p]]:
    [[u0,v0,p],[u1,v0,p],[u1,v1,p],[u0,v1,p]];
}
// Genuine source physical AABB union surface tessellation: internal faces
// disappear; each exposed quad retains its own material/tone, not a cubic proxy.
// Returns the existing renderer's nine-float interleaved vertex layout.
const resolveAsset=(symbol,orientation,authoredRoof)=>
  (authoredRoof?resolveAuthoredPack3Asset:resolvePack3BuilderAsset)(symbol,orientation);

export function meshPack3PhysicalAsset(symbol,orientation='north',authoredRoof=false){
  const asset=resolveAsset(symbol,orientation,authoredRoof),cacheKey=asset.blockId+':'+asset.yaw;
  if(meshCache.has(cacheKey))return meshCache.get(cacheKey);
  const parts=asset.parts;
  const bounds=[0,1,2].map(i=>[...new Set(parts.flatMap(q=>[q.box[i],q.box[i+3]]))].sort((a,b)=>a-b));
  const mids=bounds.map(axis=>axis.slice(1).map((high,i)=>(axis[i]+high)/2));
  const size=mids.map(axis=>axis.length),strides=[1,size[0],size[0]*size[1]];
  // Every material boundary is already a partition edge. Classify each open
  // cell once so both of its adjacent surface checks agree on occupancy.
  const materials=[];
  for(const z of mids[2])for(const y of mids[1])for(const x of mids[0])materials.push(sample(parts,x,y,z));
  const data=[];let exposedQuads=0;
  const emit=(axis,p,u0,u1,v0,v1,dir,hex)=>{
    const vertices=corners(axis,p,u0,u1,v0,v1,dir),shade=LIGHTS[axis][dir>0?1:0];
    const col=rgb(hex).map(c=>c*shade);
    const uv=[[0,0],[0,1],[1,1],[1,0]];
    for(const i of [0,1,2,0,2,3])data.push(...vertices[i],...col,...uv[i],3);
    exposedQuads++;
  };
  for(let axis=0;axis<3;axis++){
    const others=[0,1,2].filter(i=>i!==axis);
    const planes=bounds[axis],us=bounds[others[0]],vs=bounds[others[1]];
    for(const [plane,p] of planes.entries())for(const dir of [-1,1]){
      const interior=dir<0?plane:plane-1,exterior=dir<0?plane-1:plane;
      if(interior<0||interior>=size[axis])continue;
      const hasExterior=exterior>=0&&exterior<size[axis];
      const grid=Array.from({length:vs.length-1},(_,v)=>
        Array.from({length:us.length-1},(_,u)=>{
          const offset=u*strides[others[0]]+v*strides[others[1]];
          const inside=materials[interior*strides[axis]+offset];
          return inside&&(!hasExterior||!materials[exterior*strides[axis]+offset])?inside:null;
        }));
      const used=grid.map(row=>row.map(()=>false));
      for(let v=0;v<grid.length;v++)for(let u=0;u<grid[v].length;u++){
        const col=grid[v][u];
        if(!col||used[v][u])continue;
        let w=1;
        while(u+w<grid[v].length&&!used[v][u+w]&&grid[v][u+w]===col)w++;
        let h=1;
        next:while(v+h<grid.length){
          for(let j=0;j<w;j++)if(used[v+h][u+j]||grid[v+h][u+j]!==col)break next;
          h++;
        }
        for(let row=v;row<v+h;row++)for(let x=u;x<u+w;x++)used[row][x]=true;
        emit(axis,p,us[u],us[u+w],vs[v],vs[v+h],dir,col);
      }
    }
  }
  if(!exposedQuads||data.length>9*6*5000)throw Error('Pack 3 physical mesh exceeds safe budget');
  const record=Object.freeze({blockId:asset.blockId,yaw:asset.yaw,
    vertexCount:data.length/9,triangleCount:data.length/27,
    exposedQuads,vertices:new Float32Array(data)});
  meshCache.set(cacheKey,record);
  return record;
}
const compare=(a,b)=>a.at[0]-b.at[0]||a.at[1]-b.at[1]||a.at[2]-b.at[2];
const bucketKey=at=>Math.floor(at[0]/CHUNK_SIZE)+','+
  Math.floor(at[2]/CHUNK_SIZE)+','+sectionForY(at[1]);

export function pack3AssetBudget(asset,yaw,authoredRoof=false){
  const mesh=meshPack3PhysicalAsset(asset,yaw,authoredRoof);
  if(!indexedAssetCost.has(mesh)){
    const {vertices,indices}=indexTerrainTriangles([mesh.vertices]);
    indexedAssetCost.set(mesh,Object.freeze({raw:mesh.vertexCount,vertices:vertices.length/9,bytes:vertices.byteLength+indices.byteLength}));
  }
  return indexedAssetCost.get(mesh);
}

const sunwardBattlement='pack3:070';
function compactRoofMesh(asset,yaw,authoredRoof,contacts=0,literal=false,battlements=false){
  const packBattlement=battlements&&asset===sunwardBattlement;
  if(!packBattlement&&resolveAsset(asset,yaw,authoredRoof).kind!=='roof-surface')return null;
  if(packBattlement){contacts=0;literal=true;}
  const mesh=meshPack3PhysicalAsset(asset,yaw,authoredRoof);
  if(!compactAssetMeshes.has(mesh))compactAssetMeshes.set(mesh,new Map());
  const variants=compactAssetMeshes.get(mesh);
  const key=literal?contacts+16:contacts;
  if(!variants.has(key)){
    const source=contacts?removeHiddenRoofUnderlayFaces(mesh.vertices,contacts):mesh.vertices;
    variants.set(key,(literal?compactPack3LiteralSurface:compactPack3Surface)(source));
  }
  return variants.get(key);
}

export function pack3CompactAssetBudget(asset,yaw,authoredRoof=false,contacts=0,literal=false,battlements=false){
  const compact=compactRoofMesh(asset,yaw,authoredRoof,contacts,literal,battlements);
  return compact?{raw:compact.indices.length,vertices:compact.vertices.length/9,
    bytes:compact.vertices.byteLength+compact.indices.byteLength}:pack3AssetBudget(asset,yaw,authoredRoof);
}

function measureChunk(entries,allowIndexed,{compact=false,contacts,literal=false,battlements=false}={}){
  const totals={raw:0,vertices:0,bytes:0};
  for(const entry of entries){
    if(!allowIndexed){
      totals.raw+=meshPack3PhysicalAsset(entry.asset,entry.yaw,entry.authoredRoof).vertexCount;
      continue;
    }
    const cost=(compact?pack3CompactAssetBudget:pack3AssetBudget)(entry.asset,entry.yaw,entry.authoredRoof,contacts?.get(entry),
      literal&&entry.at[1]>=PACK3_LITERAL_ROOF_MIN_Y,battlements);
    totals.raw+=cost.raw;
    totals.vertices+=cost.vertices;
    totals.bytes+=cost.bytes;
  }
  return totals;
}

const fitsIndexed=(vertices,bytes,limit=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT)=>
  vertices<=Math.min(limit,MAX_INDEXED_TERRAIN_VERTICES)&&bytes<=limit*vertexBytes;
const fitsCompact=(totals,inputLimit=PACK3_RUNTIME_INDEX_INPUT_LIMIT,vertexLimit=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT)=>
  totals.raw<=inputLimit&&fitsIndexed(totals.vertices,totals.bytes,vertexLimit);
const fullRoofUnderlay=[0,0,0,1,.125,1];
export const pack3HasFullRoofUnderlay=({asset,yaw,authoredRoof})=>{
  const shape=resolveAsset(asset,yaw,authoredRoof);
  return shape.kind==='roof-surface'&&shape.parts.some(({box})=>box.every((value,axis)=>value===fullRoofUnderlay[axis]));
};

function compactSectionWithLimit(entries,raw,allowRoofInstancing,inputLimit,vertexLimit,onRefusal){
  let last,stage;
  if(raw<=inputLimit){
    const totals=measureChunk(entries,true,{compact:true});
    if(fitsCompact(totals,inputLimit,vertexLimit))return {totals};
    last=totals;stage='compact';
  }
  const contacts=touchingRoofUnderlays(entries,pack3HasFullRoofUnderlay);
  if(contacts.size){
    const totals=measureChunk(entries,true,{compact:true,contacts});
    if(fitsCompact(totals,inputLimit,vertexLimit))return {totals,contacts};
    last=totals;stage='contact-compact';
  }
  if(entries.some(({asset})=>asset===sunwardBattlement)){
    // The exact original battlement uses the existing literal material ABI.
    if(raw<=inputLimit){
      const totals=measureChunk(entries,true,{compact:true,battlements:true});
      if(fitsCompact(totals,inputLimit,vertexLimit))return {totals,battlements:true};
      last=totals;stage='battlement-compact';
    }
    if(contacts.size){
      const totals=measureChunk(entries,true,{compact:true,contacts,battlements:true});
      if(fitsCompact(totals,inputLimit,vertexLimit))return {totals,contacts,battlements:true};
      last=totals;stage='battlement-contact-compact';
    }
  }
  // Certification still belongs to the selected resolver. Ordinary certified
  // north roofs and authored roofs can have the same opaque physical surface.
  if(!allowRoofInstancing||raw<=inputLimit||
      entries.some(({asset,yaw,authoredRoof})=>resolveAsset(asset,yaw,authoredRoof).kind!=='roof-surface')){
    onRefusal?.(last,stage,false);
    return null;
  }
  const tiles=[...entries].sort(compare).map(entry=>{
    const {at,asset,yaw,authoredRoof}=entry,mask=contacts.get(entry)??0;
    return {at,packed:compactRoofMesh(asset,yaw,authoredRoof,mask,true),readSource(){
      const {vertices}=meshPack3PhysicalAsset(asset,yaw,authoredRoof);
      return mask?removeHiddenRoofUnderlayFaces(vertices,mask):vertices;
    }};
  });
  const instances=planPack3RoofInstances(tiles,{inputs:inputLimit,
    vertices:vertexLimit,bytes:vertexLimit*vertexBytes},{allowIndexedSelectors:true});
  if(instances)return {instances};
  onRefusal?.(last,stage,true);
  return null;
}

function compactSection(entries,raw,allowRoofInstancing=false,onRefusal,budget=expandedBudget){
  // Retain the former preferred mesh (especially strips with lower
  // simultaneous composition/staging cost) wherever it was viable.
  let oldLast,oldStage,stripRefused;
  const prior=compactSectionWithLimit(entries,raw,allowRoofInstancing,budget.expanded,budget.vertices,
    onRefusal&&((last,stage,tried)=>{oldLast=last;oldStage=stage;stripRefused=tried;}));
  if(prior)return {...prior,inputLimit:budget.expanded,vertexLimit:budget.vertices};
  if(raw<=budget.expanded){
    onRefusal?.(oldLast,oldStage,stripRefused);
    return null;
  }
  const fallback=compactSectionWithLimit(entries,raw,false,budget.indexed,budget.vertices,
    onRefusal&&((last,stage)=>onRefusal(last??oldLast,stage??oldStage,stripRefused)));
  return fallback&&{...fallback,inputLimit:budget.indexed,vertexLimit:budget.vertices};
}

// Preserve only bounded scalar observations of work already done; an
// unmeasured expanded byte count or planner-internal cost is not zero.
const measuredBudget=(stage,totals,indexed)=>Object.freeze({stage,inputVertices:totals.raw,
  vertices:indexed?totals.vertices:totals.raw,...(indexed&&{bytes:totals.bytes})});
function requirePack3ChunkBudget(entries,existingInBucket=()=>undefined,allowIndexed=false,allowRoofInstancing=false){
  const groups=new Map();
  for(const entry of entries){
    const bucket=bucketKey(entry.at);
    if(!groups.has(bucket))groups.set(bucket,[]);
    groups.get(bucket).push(entry);
  }
  for(const [bucket,group] of groups){
    group.push(...(existingInBucket(bucket)?.values()??[]));
    const totals=measureChunk(group,allowIndexed);
    if(totals.raw<=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT||allowIndexed&&totals.raw<=PACK3_RUNTIME_EXPANDED_INPUT_LIMIT&&fitsIndexed(totals.vertices,totals.bytes))continue;
    let last,stage,roofInstancePlanRefused;
    if(allowIndexed&&compactSection(group,totals.raw,allowRoofInstancing,(cost,name,roofRefused)=>{
      last=cost;stage=name;roofInstancePlanRefused=roofRefused;
    }))continue;
    throw new Pack3ChunkBudgetExceeded(bucket,Object.freeze({
      category:'pack3-section-budget',rowCount:group.length,
      measured:measuredBudget(allowIndexed?'base-indexed':'base-expanded',totals,allowIndexed),
      limits:Object.freeze({vertices:PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,...(allowIndexed&&{
        compactInputVertices:PACK3_RUNTIME_INDEX_INPUT_LIMIT,bytes:chunkByteLimit})}),
      ...(last&&{lastCompaction:measuredBudget(stage,last,true)}),
      ...(roofInstancePlanRefused&&{roofInstancePlanRefused:true}),
    }));
  }
}

// Intrinsic GPU cost for a proposed group, independently of existing edits
// and collision. The writer checks occupied buckets again at placement time.
export function validatePack3ChunkVertexBudget(records,{allowIndexed=false,allowRoofInstancing=false}={}){
  if(!Array.isArray(records)||records.length>PACK3_RUNTIME_LIMIT)
    throw new RangeError('Invalid construction placements');
  requirePack3ChunkBudget(records.map(({at,asset,orientation,authoredRoof})=>
    ({at:coord(at),asset,yaw:orientation,authoredRoof:authoredRoof===true})),undefined,allowIndexed,allowRoofInstancing);
}

function validWorld(world){
  if(!world||typeof world.get!=='function'||!(world.edits instanceof Map)||
    !Number.isSafeInteger(world.seed))throw new TypeError('Expected seed-specific VoxelWorld');
}
function worldIdentity(worldId){
  if(typeof worldId!=='string'||!/^[a-zA-Z0-9._:-]{1,128}$/.test(worldId))
    throw new TypeError('Invalid world identity');
  return worldId;
}
// Stage for eventual integration: fully shaped read/target/fit/mesh and
// separate bounded orientation persistence. Does NOT mutate the live game
// or claim to replace VoxelWorld.set / schema-1 saves.
// Exact saved source-owner roof registration. No new geometry cap or placement authority.
const exactReviewedGroundRoofOwners=Object.freeze([Object.freeze({
  sourceId:'r2:bank:snow:medium:02',sourceVersion:'a25b370549e598d3d83714cda2a91e67c2ed03c59911e800945b2ff7a5f8dff7',
  site:'civ:surface-v1:27379:1:-2',seed:27379,generator:'mythwrought-world-ascension-v120',
  origin:Object.freeze([1059,11,-1061]),owner:Object.freeze([67,-64,0]),roofY:18,asset:'pack3:025',yaw:0,deck:59,
  runs:Object.freeze(Array.from({length:16},(_,i)=>Object.freeze([1072+i,-1024,i<4?9:5])))
})]);
export function matchesReviewedGroundRoofOwner(world,cx,cz,section,entries){
  if(section!==0||!Array.isArray(entries))return false;
  const row=exactReviewedGroundRoofOwners.find(r=>world.seed===r.seed&&world.base?.generationProfile?.generator===r.generator&&
    r.owner[0]===cx&&r.owner[1]===cz&&r.owner[2]===section);
  if(!row)return false;
  const expected=new Set(row.runs.flatMap(([x,z,n])=>Array.from({length:n},(_,i)=>[x,row.roofY,z+i].join(','))));
  if(entries.length!==expected.size)return false;
  for(const e of entries){
    if(e.asset!==row.asset||e.yaw!==row.yaw||e.authoredRoof===true||e.cleared!==undefined||!expected.delete(e.at.join(','))||
       world.get(e.at[0],e.at[1]-1,e.at[2])!==row.deck)return false;
  }
  return expected.size===0;
}

export function createPack3RuntimeStage(world,{worldId='builder-preview',maxCells=PACK3_RUNTIME_LIMIT,allowIndexed=false,allowRoofInstancing=false}={}){
  validWorld(world);worldIdentity(worldId);
  if(!Number.isSafeInteger(maxCells)||maxCells<1||maxCells>PACK3_RUNTIME_LIMIT)
    throw new RangeError('Invalid construction overlay budget');
  const overlays=new UpperIndexedMap(),byChunk=new Map(),meshChoices=new Map();
  function register(entry){
    const k=key(entry.at),bucket=bucketKey(entry.at);
    meshChoices.delete(bucket);
    let cells=byChunk.get(bucket);
    if(!cells){cells=new Map();byChunk.set(bucket,cells);}
    overlays.set(k,entry);cells.set(k,entry);
  }
  function unregister(at){
    const k=key(at),entry=overlays.get(k);
    if(!entry)return false;
    markMobSourceMutation(world);
    const bucket=bucketKey(entry.at),cells=byChunk.get(bucket);
    meshChoices.delete(bucket);
    if(!cells||!cells.delete(k))throw new Error('Pack 3 chunk index desynchronized');
    if(!cells.size)byChunk.delete(bucket);
    overlays.delete(k);
    return true;
  }
  function normalize(record,allowAuthoredRoofs,allowCleared){
    if(!record||typeof record!=='object')throw new TypeError('Invalid physical placement');
    const at=[...coord(record.at)],symbol=record.asset;
    if(!PACK3_BUILDER_SYMBOLS.includes(symbol))throw new RangeError('Unregistered Pack 3 symbol');
    const authored=allowAuthoredRoofs===true&&record.authoredRoof===true;
    const asset=resolveAsset(symbol,record.orientation??'north',authored);
    if(record.authoredRoof!==undefined&&(!authored||asset.kind!=='roof-surface'))
      throw new RangeError('Invalid authored Pack 3 roof orientation record');
    const {cleared}=record;
    if(cleared!==undefined&&(allowCleared!==true||!Number.isSafeInteger(cleared)||cleared===BLOCK.AIR))
      throw new RangeError('Invalid cleared terrain record');
    return Object.freeze({at:Object.freeze(at),asset:symbol,id:asset.blockId,yaw:asset.yaw,
      ...(authored&&{authoredRoof:true}),...(cleared!==undefined&&{cleared})});
  }
  // Any saved edit refuses construction, except where the record names the native block that a verified clearance removed
  // from this exact cell. The edit must be AIR and the unedited world must still generate that block here. AIR alone is no proof.
  function editRefuses({at,cleared},k){
    if(cleared===undefined)return world.edits.has(k);
    return world.edits.get(k)!==BLOCK.AIR||(world.base??world).naturalAndLandmarkBlock?.(...at)!==cleared;
  }
  function available(entry,temporary){
    const k=key(entry.at);
    if(fit.reserved(world,...entry.at)||(overlays.has(k)&&!temporary?.has(k))||editRefuses(entry,k)||
       world.ownsForgottenDepthsConstructionCell?.(...entry.at)||
       world.manual14Layer?.get?.(entry.at)||world.pack5Layer?.cell?.(entry.at)||
       world.get(...entry.at)!==BLOCK.AIR)
      throw new Error('Occupied or player-edited voxel cannot be replaced');
  }
  function placeMany(records,{playerBody=null,allowAuthoredRoofs=false,allowCleared=false}={}){
    if(!Array.isArray(records)||!records.length||records.length>maxCells)
      throw new RangeError('Invalid construction placements');
    if(overlays.size+records.length>maxCells)throw new RangeError('Construction overlay full');
    const planned=new Map();
    for(const raw of records){
      const e=normalize(raw,allowAuthoredRoofs,allowCleared),k=key(e.at);
      if(planned.has(k))throw new Error('Duplicate construction cell');
      available(e,planned);
      planned.set(k,e);
    }
    // A future settlement assembler may place a full blueprint into a chunk
    // that is not streamed yet. Reject oversized shapes BEFORE the in-memory
    // overlay changes, rather than leaving an unrenderable, saved settlement.
    // Count only touched (chunk, vertical section) buckets and include any
    // already committed physical blocks in each bucket.
    requirePack3ChunkBudget(planned.values(),bucket=>byChunk.get(bucket),allowIndexed,allowRoofInstancing);
    if(playerBody){
      const proposed=(x,y,z)=>{
        const k=[x,y,z].join(','),e=planned.get(k);
        return e?resolveAsset(e.asset,e.yaw,e.authoredRoof).shape:readCollisionShape(x,y,z);
      };
      if(!inspectBodyFit(playerBody,proposed).fits)
        throw new Error('Physical construction intersects player');
    }
    markMobSourceMutation(world);
    for(const e of planned.values())register(e);
    return records.length;
  }
  function readOverlayShape(x,y,z){
    const e=overlays.get(x+','+y+','+z);
    if(!e)return null;const stock=resolveAsset(e.asset,e.yaw,e.authoredRoof).shape,parts=fit.worldParts(world,[x,y,z],e.asset);return parts?.length?{...stock,boxes:[...stock.boxes,...parts.map(p=>p.box)]}:stock;
  }
  function shapeAt(x,y,z,sampledId){
    // Player eyes and targeting rays may legitimately be above the highest
    // voxel or below the minimum depth. Treat those empty cells as air.
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(z))throw new TypeError('Invalid shape cell');
    if(y<WORLD_MIN_Y||y>WORLD_MAX_Y)return null;
    const overlay=readOverlayShape(x,y,z);
    if(overlay)return overlay;
    const id=sampledId??world.get(x,y,z);
    if(id===BLOCK.AIR)return null;
    const mountain=mountainV8Material(id);
    if(mountain)return {boxes:mountain.boxes};
    if(environmentGround(id))return FULL_CUBE;
    const plant=veilreachPlant(id);
    if(plant)return {boxes:plant.boxes};
    if(isBiome130BlockId(id)){
      const source=biome130Block(id,world.rotationAt?.(x,y,z)??0);
      const parts=fit.biomeParts(world,[x,y,z]);return {boxes:parts?.length?[...source.boxes,...parts.map(p=>p.box)]:source.boxes};
    }
    if(isPack2LiveId(id)){
      const state=world.getPack2State?.(x,y,z);
      if(!state)throw Error('Pack 2 overlay state missing from physical shape query');
      // Pack 2 water is traced precisely by the existing fluid ray code.
      if(id===76)return null;
      const boxes=pack2ShapeOf(id,state).boxes,parts=fit.pack2Parts(state,[x,y,z]);return {boxes:parts?.length?[...boxes,...parts.map(p=>p.box)]:boxes};
    }
    if(Number.isInteger(id)&&id>0&&id<=BLOCK.DEEPSTONE)return FULL_CUBE;
    throw new Error('Unknown live block identity; cannot synthesize geometry');
  }
  function readShape(x,y,z){return shapeAt(x,y,z);}
  function readCollisionShape(x,y,z){
    // Biome130 intentionally includes nonsolid plants. The Pack 3 combined
    // collision path must keep those passable, exactly as the live engine does.
    const id=world.get(x,y,z);
    if(id===76||veilreachPlant(id)?.solid===false)return null;
    if(mountainV8Material(id)?.solid===false)return null;
    if(isBiome130BlockId(id)&&!biome130Block(id,world.rotationAt?.(x,y,z)??0).solid)
      return null;
    return shapeAt(x,y,z,id);
  }
  function remove(at){return !fit.reserved(world,...at)&&unregister(at);}
  function get(at){
    if(!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger))throw TypeError('Invalid physical query');
    if(at[1]<WORLD_MIN_Y||at[1]>WORLD_MAX_Y)return null;
    return overlays.get(key(at))??null;
  }
  function entries(){return Object.freeze([...overlays.values()].sort(compare));}
  function target(origin,direction,reach=6){
    return raycastShapes(origin,direction,readShape,reach);
  }
  function playerFits(bounds,{overlayOnly=false}={}){
    return inspectBodyFit(bounds,overlayOnly?readOverlayShape:readCollisionShape);
  }
  function chunkMesh(cx,cz,section=0,{maxVertices=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT}={}){
    if(![cx,cz,section].every(Number.isInteger)||section>15||
        !Number.isSafeInteger(maxVertices)||maxVertices<1)throw new TypeError('Invalid chunk request');
    const y=sectionBounds(section),selected=[],startX=cx*CHUNK_SIZE,startZ=cz*CHUNK_SIZE;
    // Dense settlements must not scan every placed block to build one
    // nearby section. The index follows the same world cell and depth key.
    const bucket=byChunk.get(cx+','+cz+','+section);
    // A serialized overlay restores entries in canonical cell order. GPU
    // emission must be equally canonical regardless of builder insertion
    // order, so save/reload cannot silently reshuffle the same geometry.
    const candidates=bucket?[...bucket.values()].sort(compare):[];
    let count=0;
    // Two bounded passes: calculate exact required output before allocating.
    // The former per-vertex src.slice() created thousands of small arrays and
    // an additional untyped JS array for every edited construction chunk.
    for(const e of candidates){
      const [x,atY,z]=e.at;
      if(x<startX||x>=startX+CHUNK_SIZE||z<startZ||z>=startZ+CHUNK_SIZE||
          atY<y.minY||atY>y.maxY)continue;
      const model=meshPack3PhysicalAsset(e.asset,e.yaw,e.authoredRoof);
      count+=model.vertexCount;
      if(count>maxVertices)throw new RangeError('Pack 3 chunk triangle budget exceeded');
      selected.push({model,x,y:atY,z});
    }
    const out=new Float32Array(count*9);
    let cursor=0;
    for(const {model,x,y,z} of selected){
      const src=model.vertices;
      for(let i=0;i<src.length;i+=9){
        out[cursor++]=src[i]+x;out[cursor++]=src[i+1]+y;out[cursor++]=src[i+2]+z;
        for(let j=3;j<9;j++)out[cursor++]=src[i+j];
      }
    }
    return out;
  }
  function meshChoice(cx,cz,section){
    const bucket=cx+','+cz+','+section, existing=byChunk.get(bucket);
    if(!existing)return {indexed:false,entries:[]};
    if(meshChoices.has(bucket))return meshChoices.get(bucket);
    const entries=[...existing.values()].sort(compare),totals=measureChunk(entries,true);
    let choice;
    if(totals.raw<=preferredBudget.vertices)choice={indexed:false,entries};
    else if(fitsIndexed(totals.vertices,totals.bytes,preferredBudget.vertices))choice={indexed:true,entries};
    else {
      const compact=compactSection(entries,totals.raw,allowRoofInstancing,undefined,preferredBudget) ??
        compactSection(entries,totals.raw,allowRoofInstancing);
      choice={indexed:Boolean(compact)||totals.raw>expandedBudget.vertices,entries,compact};
    }
    meshChoices.set(bucket,choice);
    return choice;
  }
  function chunkNeedsIndex(cx,cz,section=0){
    return allowIndexed&&meshChoice(cx,cz,section).indexed;
  }
  // Only authenticated stock runtime rows, not a generic renderer section or natural ground.
  function hasOnlyAuthoredIndexedRoof(cx,cz,section=0){
    if(!allowIndexed)return false;
    const {entries,indexed}=meshChoice(cx,cz,section);
    return indexed&&entries.length>0&&entries.every(e=>e.authoredRoof===true);
  }
  function hasReviewedExactGroundRoofOwner(cx,cz,section=0){
    if(!allowIndexed||!allowRoofInstancing||section!==0)return false;
    const {entries,compact}=meshChoice(cx,cz,section);
    return !!compact?.instances&&matchesReviewedGroundRoofOwner(world,cx,cz,section,entries);
  }
  function compactChunkMesh(cx,cz,section=0,{requireRoofInstanceStaging}={}){
    if(!allowIndexed)return null;
    const {entries,compact}=meshChoice(cx,cz,section);
    if(!compact)return null;
    if(compact.instances){
      const {bytes,scratchBytes,sourceBytes}=compact.instances;
      const arena=requireRoofInstanceStaging?.(bytes+scratchBytes+sourceBytes,compact.instances.viewBytes);
      return buildPack3RoofInstances(compact.instances,arena?.reserve);
    }
    const literalTotals=entries.some(entry=>entry.at[1]>=PACK3_LITERAL_ROOF_MIN_Y)
      ?measureChunk(entries,true,{compact:true,contacts:compact.contacts,literal:true,battlements:compact.battlements}):null;
    const literal=literalTotals&&fitsCompact(literalTotals,compact.inputLimit,compact.vertexLimit);
    const packed=literal?literalTotals:compact.totals;
    const vertices=new Float32Array(packed.vertices*9), indices=new Uint16Array(packed.raw);
    let vertexOffset=0,indexOffset=0;
    for(const entry of entries){
      const part=compactRoofMesh(entry.asset,entry.yaw,entry.authoredRoof,compact.contacts?.get(entry),
        literal&&entry.at[1]>=PACK3_LITERAL_ROOF_MIN_Y,compact.battlements)??
        indexTerrainTriangles([meshPack3PhysicalAsset(entry.asset,entry.yaw,entry.authoredRoof).vertices]);
      vertices.set(part.vertices,vertexOffset*9);
      for(let field=vertexOffset*9,end=field+part.vertices.length;field<end;field+=9){
        for(let axis=0;axis<3;axis++)vertices[field+axis]+=entry.at[axis];
      }
      for(const index of part.indices)indices[indexOffset++]=vertexOffset+index;
      vertexOffset+=part.vertices.length/9;
    }
    return {vertices,indices};
  }
  function serialize(){
    const doc={format:PACK3_RUNTIME_FORMAT,seed:world.seed,worldId,
      entries:entries().map(e=>({at:e.at,asset:e.asset,orientation:e.yaw,...(e.authoredRoof&&{authoredRoof:true}),
        ...(e.cleared!==undefined&&{cleared:e.cleared})}))};
    let raw=JSON.stringify(doc);
    if(raw.length>400000){
      // Preserve every fitting v1 image byte-for-byte. normalize() already reads
      // an omitted orientation as north. Never omit the authored or clearance flags.
      const exactNorth=exactNorthWorld(world,doc);
      for(const row of doc.entries)
        if((exactNorth||row.authoredRoof===true)&&row.orientation===0)delete row.orientation;
      raw=JSON.stringify(doc);
      if(raw.length>400000)throw new RangeError('Pack 3 overlay exceeds storage limit');
    }
    return raw; // This is NOT the game's schema-1 save.
  }
  function restore(raw){
    if(typeof raw!=='string'||raw.length>400000)throw new TypeError('Invalid physical overlay JSON');
    let doc;try{doc=JSON.parse(raw);}catch{throw new TypeError('Malformed physical overlay JSON');}
    if(!doc||doc.format!==PACK3_RUNTIME_FORMAT||doc.seed!==world.seed||
        doc.worldId!==worldId||!Array.isArray(doc.entries)||doc.entries.length>maxCells)
      throw new Error('Foreign or invalid physical overlay');
    if(overlays.size)throw new Error('Restore requires a fresh, empty overlay');
    if(doc.entries.length===0)return 0;
    return placeMany(doc.entries,{allowAuthoredRoofs:true,allowCleared:true});
  }
  return Object.freeze({
    format:PACK3_RUNTIME_FORMAT,liveGameRegistered:false,
    placeMany,remove,get,entries,readShape,target,playerFits,chunkMesh,chunkNeedsIndex,hasOnlyAuthoredIndexedRoof,hasReviewedExactGroundRoofOwner,compactChunkMesh,
    serialize,restore,size:()=>overlays.size,
    upperOccupied:key=>overlays.upperOccupied(key),get upperRevision(){return overlays.upperRevision;}
  });
}

