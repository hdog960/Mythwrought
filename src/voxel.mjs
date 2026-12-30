import {fittedBearingRuntime as fit} from './civilization/fitted-bearing-runtime.mjs';
import {veilreachPlant,veilreachPlantColor} from './veilreach/flora.mjs';
import {markMobSourceMutation} from './mobs/source-edit-epoch.mjs';
import {createSnowS14EdgePigment} from './manual-biomes/snowy-s14-edge-pigment.mjs';
// MYTHWROUGHT v0.07: deterministic editable voxel terrain with world-coherent chunk edges.
import {WORLD_MIN_Y as DEEP_WORLD_MIN_Y,WORLD_MAX_Y,LEGACY_WORLD_MIN_Y} from './depth.mjs';
import {PHYSICAL_MAX_Y,UpperIndexedMap,runtimeSectionBounds} from './world-height.mjs';
import {UpperMeshPages,UPPER_PAGE_BYTES} from './world-height-mesh-pages.mjs';
import {WATER_RAY_REACH_LIMIT} from './block-packs/pack-2/water.mjs';
import {isPack2LiveId,pack2WorldVertices,pack2ShapeOf,pack2RayHit,
  pack2BodyIntersects} from './pack2-integration.mjs';
import {BIOME130_REGISTERED_IDS,biome130Block,biome130Color,isBiome130BlockId} from './biome130-registry.mjs';
import {isMountainV8Material,isMountainV8Flora,mountainV8Material,mountainV8MaterialColor,mountainV8FoliageFaceCovered} from './manual-biomes/mountain-v8-materials.mjs';
import {environmentGround,isEnvironmentGenerator,usesMountainV8Terrain,isVeilreachGenerator,SNOW_P1_GENERATOR,SNOW_WIND_RENDER_TAG} from './environment-ground.mjs';
import {v6BiomeAt} from './manual-biomes/v6-balanced-biomes.mjs';
import {desertSeamVertexTint,nearestNaturalScreeSquared,canBlendNaturalDesertSurface} from './manual-biomes/desert-seam-vertex-tint.mjs';
import {canWarmSourceScree,canUseDesertHardpanCue,nearestDesertHardpanSquared,warmScreeVertexColor} from './manual-biomes/desert-bilateral-rgb.mjs';
import {prototypeSurfaceMesh} from './shape-prototypes.mjs';
import {FULL_CUBE,raycastShapes} from './voxel-shape-interactions.mjs';
// Existing world generators import WORLD_MIN_Y to clamp legacy seeded caves.
// Keep that public contract at -3; the expanded editable engine range is
// separately exported by depth.mjs so old cave floors do not shift.
export const WORLD_MIN_Y=LEGACY_WORLD_MIN_Y;
export {WORLD_MAX_Y} from './depth.mjs';
import {voxelLandmarksForChunk,VOXEL_LANDMARK_CACHE_LIMIT} from './voxel-landmarks.mjs';
import {liveVoxelDistrict,LIVE_DISTRICT_SIZE,LIVE_DISTRICT_CACHE_LIMIT} from './live-voxel-world.mjs';
// This is an engineering prototype, not the finished game's terrain art or save system.
export const CHUNK_SIZE = 16;
export const BLOCK = Object.freeze({ AIR:0, GRASS:1, DIRT:2, STONE:3, WOOD:4, CRYSTAL:5, ORE:6, LEAVES:7, DEEPSTONE:8 });
const COLORS = {
  1:[0.35,0.64,0.32], 2:[0.48,0.34,0.24], 3:[0.48,0.51,0.55],
  4:[0.60,0.39,0.23], 5:[0.36,0.79,0.92], 6:[0.70,0.58,0.33],
  7:[0.27,0.57,0.31], 8:[0.32,0.39,0.48]
};
const BIOME_SOLID_CUBES=new Set(BIOME130_REGISTERED_IDS.filter(id=>{
  const {boxes,opacity,solid,transparent}=biome130Block(id);
  return solid&&!transparent&&opacity===1&&boxes.some(box=>box.every((v,i)=>v===FULL_CUBE.boxes[0][i]));
}));
const BIOME_GROUND_COLORS=new Map([
  256,257,258,259,260,261,262,263,264,272,277,278,279,286,289,293,294,302,303,305,307
].map(id=>{
  const {palette}=biome130Block(id);
  return [id,palette[0].map((_,index)=>palette.reduce((sum,color)=>sum+color[index],0)/palette.length)];
}));
const isPhysicalShape=id=>isBiome130BlockId(id)||isMountainV8Flora(id)||Boolean(veilreachPlant(id));
const physicalShape=(id,rotation=0)=>veilreachPlant(id)??
  (isMountainV8Flora(id)?mountainV8Material(id):biome130Block(id,rotation));
function terrainArtMaterial(id){
  if(isMountainV8Material(id))return mountainV8Material(id).materialTag;
  if(id<=264)return 40;
  if(id<=279)return 41;
  if(id>=400&&id<=402||id>=302&&id<=307)return 42;
  return 43;
}
// The distant Veilreach terrain uses the same base colors and material
// artwork tags as the cubic physical terrain mesh.
export function voxelTerrainAppearance(id){
  const ground=environmentGround(id);
  return {rgb:ground?.color??COLORS[id]??COLORS[BLOCK.STONE],
    tag:ground?terrainArtMaterial(id):id===BLOCK.DEEPSTONE?19:id};
}
const FACE = [
  {d:[1,0,0],q:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],lit:.77},
  {d:[-1,0,0],q:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],lit:.73},
  {d:[0,1,0],q:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],lit:1},
  {d:[0,-1,0],q:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],lit:.48},
  {d:[0,0,1],q:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],lit:.85},
  {d:[0,0,-1],q:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]],lit:.67}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const FACE_UV=[[0,0],[0,1],[1,1],[1,0]];
function hash(x,z,seed){
  let h=Math.imul((x|0)^seed,0x27d4eb2d) ^ Math.imul((z|0)+seed,0x165667b1);
  h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;
  return (h>>>0)/4294967295;
}
const smooth=t=>t*t*(3-2*t);
function noise(x,z,seed){
  const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);
  const c=(i,j)=>hash(i,j,seed);
  const p=c(a,b)*(1-u)+c(a+1,b)*u;
  const q=c(a,b+1)*(1-u)+c(a+1,b+1)*u;
  return p*(1-v)+q*v;
}
export function chunkCoord(x){return Math.floor(x/CHUNK_SIZE);}
export function chunkWindow(x,z,radius=2){
  if(!Number.isInteger(radius)||radius<0||radius>4)throw Error('Invalid chunk radius');
  const cx=chunkCoord(x),cz=chunkCoord(z),list=[];
  for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++)
    list.push({cx:cx+dx,cz:cz+dz,distance:dx*dx+dz*dz});
  list.sort((a,b)=>a.distance-b.distance||a.cz-b.cz||a.cx-b.cx);
  return list;
}
export function terrainHeight(x,z,seed=179){
  const n=noise(x/29,z/29,seed)*7+noise(x/11,z/11,seed+17)*3;
  return clamp(Math.floor(2+n),2,12);
}
export function worldKey(x,y,z){return x+','+y+','+z;}
function cave(x,y,z,seed){
  const n=Math.sin((x+seed%127)*.18+y*.28)+Math.cos(z*.16-y*.39)+Math.sin((x+z)*.11);
  return n>2.07;
}
export function baseBlock(x,y,z,seed=179){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z))return BLOCK.AIR;
  if(y<DEEP_WORLD_MIN_Y||y>WORLD_MAX_Y)return BLOCK.AIR;
  // New geology begins strictly BELOW the unmodified original [-3,19] world.
  // :24 retains exclusive ownership of all future deep-cave generation.
  if(y<LEGACY_WORLD_MIN_Y)return y<-32?BLOCK.DEEPSTONE:BLOCK.STONE;
  const h=terrainHeight(x,z,seed);
  if(y>h)return BLOCK.AIR;
  if(y<=LEGACY_WORLD_MIN_Y+1)return BLOCK.STONE;
  if(y<h-2 && cave(x,y,z,seed))return BLOCK.AIR;
  if(y===h)return BLOCK.GRASS;
  if(y>=h-3)return BLOCK.DIRT;
  if(y<h-2 && y>0 && hash(x*3+y,z*7-y,seed+55)>.975)return BLOCK.ORE;
  return BLOCK.STONE;
}
// Save-time replay of immutable natural source cells, never cached save verdicts.
// Only the M8 synchronous save bridge opens this scope. Each live owner has a
// bounded primitive cache, not an extra retained terrain world or storage copy.
const SAVE_REPLAY_LIMIT=2048;
const saveReplayOwners=new WeakMap();
let activeSaveReplay=null;
export function withM8SaveReplay(owner,operation){
  const previous=activeSaveReplay;
  let scope=null;
  const generator=owner?.generationProfile?.generator;
  if(!previous&&usesMountainV8Terrain(generator)){
    scope=saveReplayOwners.get(owner);
    if(!scope||scope.seed!==owner.seed||scope.generator!==generator){
      scope={seed:owner.seed,generator,legacy:new Map(),profile:new Map()};
      saveReplayOwners.set(owner,scope);
    }
  }
  activeSaveReplay=scope;
  try{return operation();}finally{activeSaveReplay=previous;}
}
// Invoke only on newly constructed restore instances; never a playable world.
// Keep every original row/set/rotation validation and restore the original
// method before exposing the resulting world. Cache only expensive historical
// surface lookups (the deep/upper paths are already cheap and unchanged).
export function replayWithNaturalMemo(world,kind,operation){
  const scope=activeSaveReplay;
  if(!scope||scope.seed!==world.seed||
    (kind==='legacy'?Object.getPrototypeOf(world)!==VoxelWorld.prototype:
      kind!=='profile'||world.generationProfile?.generator!==scope.generator))
    return operation();
  const memo=scope[kind],original=world.naturalAndLandmarkBlock;
  world.naturalAndLandmarkBlock=function(x,y,z){
    if(![x,y,z].every(Number.isSafeInteger)||y<LEGACY_WORLD_MIN_Y||y>WORLD_MAX_Y)
      return original.call(this,x,y,z);
    const key=worldKey(x,y,z);
    if(memo.has(key))return memo.get(key);
    const value=original.call(this,x,y,z);
    if(!Number.isSafeInteger(value))return value;
    if(memo.size>=SAVE_REPLAY_LIMIT)memo.delete(memo.keys().next().value);
    memo.set(key,value);
    return value;
  };
  try{return operation();}finally{delete world.naturalAndLandmarkBlock;}
}

export class VoxelWorld{
  constructor(seed=179){
    this.seed=seed|0;
    this.edits=new UpperIndexedMap();
    this.rotations=new Map();
    this.biomeCellCount=0;
    // Limited per-world cache: streaming an endless world cannot retain every
    // visited district forever. Geometry is recreated from the original seed.
    this.landmarkCache=new Map();
    this.liveDistrictCache=new Map();
  }
  legacyBlockAt(x,y,z){
    const natural=baseBlock(x,y,z,this.seed);
    if(natural!==BLOCK.AIR||y<=0||y>WORLD_MAX_Y||
       ![x,y,z].every(Number.isInteger))return natural;
    const cx=chunkCoord(x),cz=chunkCoord(z),chunk= cx+','+cz;
    let blocks=this.landmarkCache.get(chunk);
    if(!blocks){
      blocks=voxelLandmarksForChunk(cx,cz,this.seed,{
        heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y,
        grass:BLOCK.GRASS,air:BLOCK.AIR,stone:BLOCK.STONE,
        wood:BLOCK.WOOD,crystal:BLOCK.CRYSTAL,ore:BLOCK.ORE
      }).blocks;
      this.landmarkCache.set(chunk,blocks);
      if(this.landmarkCache.size>VOXEL_LANDMARK_CACHE_LIMIT)
        this.landmarkCache.delete(this.landmarkCache.keys().next().value);
    }
    return blocks.get(worldKey(x,y,z))??natural;
  }
  naturalAndLandmarkBlock(x,y,z){
    // Construct only inside the valid voxel height. This overlay is a pure
    // deterministic view; it never writes to this.edits or schema-1 storage.
    const ordinary=this.legacyBlockAt(x,y,z);
    // Deep substrate is an engine-only layer, not a new :24/:36/:48
    // generation envelope. Avoid creating expensive surface districts for
    // every buried rock queried by the 16-block vertical mesh slices.
    if(![x,y,z].every(Number.isInteger)||y<DEEP_WORLD_MIN_Y||y>WORLD_MAX_Y||
       y<LEGACY_WORLD_MIN_Y)return ordinary;
    return this.liveDistrictAt(x,z).get(x,y,z,ordinary);
  }
  liveDistrictAt(x,z){
    const dx=Math.floor(x/LIVE_DISTRICT_SIZE),dz=Math.floor(z/LIVE_DISTRICT_SIZE);
    const districtKey=dx+','+dz;
    let district=this.liveDistrictCache.get(districtKey);
    if(!district){
      district=liveVoxelDistrict(this.seed,dx,dz,(px,py,pz)=>this.legacyBlockAt(px,py,pz));
      this.liveDistrictCache.set(districtKey,district);
      if(this.liveDistrictCache.size>LIVE_DISTRICT_CACHE_LIMIT)
        this.liveDistrictCache.delete(this.liveDistrictCache.keys().next().value);
    }
    return district;
  }

  get(x,y,z){
    const key=worldKey(x,y,z);
    return this.edits.has(key)?this.edits.get(key):this.naturalAndLandmarkBlock(x,y,z);
  }
  rotationAt(x,y,z){return this.rotations.get(worldKey(x,y,z))??0;}
  set(x,y,z,id,rotation=0){
    if(![x,y,z,id,rotation].every(Number.isSafeInteger)||
       y<DEEP_WORLD_MIN_Y||y>PHYSICAL_MAX_Y||
       !(id>=0&&id<=8||isBiome130BlockId(id)||environmentGround(id)||isMountainV8Material(id)||veilreachPlant(id)&&
         isVeilreachGenerator(this.generationProfile?.generator)&&this.naturalAndLandmarkBlock(x,y,z)===id)||
       rotation<0||rotation>3||rotation!==0&&!isBiome130BlockId(id))return false;
    const key=worldKey(x,y,z),previous=this.edits.get(key);
    markMobSourceMutation(this);
    if(isBiome130BlockId(previous))this.biomeCellCount--;
    if(this.naturalAndLandmarkBlock(x,y,z)===id)this.edits.delete(key);
    else this.edits.set(key,id);
    if(isBiome130BlockId(this.edits.get(key))){
      this.biomeCellCount++;
      if(rotation)this.rotations.set(key,rotation);
      else this.rotations.delete(key);
    }else this.rotations.delete(key);
    return true;
  }
  save(){
    const edits=[...this.edits.entries()].map(([k,id])=>[...k.split(',').map(Number),id]);
    edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
    const payload={schema:1,seed:this.seed,edits};
    // Compatible extension: existing schema-1 byte shape is unchanged when no
    // rotated biome material was placed. Old worlds load without migration.
    if(this.rotations.size)payload.rotations=[...this.rotations.entries()]
      .filter(([k])=>isBiome130BlockId(this.edits.get(k)))
      .map(([k,turns])=>[...k.split(',').map(Number),turns])
      .sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
    return payload;
  }
  static restore(payload){
    if(!payload||payload.schema!==1||!Number.isInteger(payload.seed)||payload.seed!==(payload.seed|0)||!Array.isArray(payload.edits)||payload.edits.length>300000)throw Error('Unsupported or invalid Mythwrought save');
    const world=new VoxelWorld(payload.seed);
    replayWithNaturalMemo(world,'legacy',()=>{
      for(const row of payload.edits){
        if(!Array.isArray(row)||row.length!==4||!world.set(...row))throw Error('Save contains invalid voxel edit');
      }
    });
    if(payload.rotations!==undefined){
      if(!Array.isArray(payload.rotations)||payload.rotations.length>300000)throw Error('Invalid rotated block state');
      const seen=new Set();
      for(const row of payload.rotations){
        if(!Array.isArray(row)||row.length!==4||!row.every(Number.isInteger)||
          row[3]<1||row[3]>3)throw Error('Invalid rotated voxel');
        const k=worldKey(...row.slice(0,3));
        if(seen.has(k)||!isBiome130BlockId(world.edits.get(k)))throw Error('Stale/duplicate rotated block');
        seen.add(k);world.rotations.set(k,row[3]);
      }
    }
    return world;
  }
}
export function meshChunk(world,cx,cz,upperSection=0,readBlock=(x,y,z)=>world.get(x,y,z),includeCell=null){
  const mesh=prepareChunkMesh(world,cx,cz,upperSection,readBlock,includeCell);
  let step;
  do{step=mesh.next();}while(!step.done);
  return step.value;
}
export function* prepareChunkMesh(world,cx,cz,upperSection=0,readBlock=(x,y,z)=>world.get(x,y,z),includeCell=null){
  if(includeCell!==null&&typeof includeCell!=='function')throw TypeError('Invalid mesh-owned cell predicate');
  if(!Number.isSafeInteger(upperSection)||upperSection<0||upperSection>15)throw Error('Invalid upper mesh section');
  const bounds=upperSection?runtimeSectionBounds(upperSection):{minY:LEGACY_WORLD_MIN_Y,maxY:WORLD_MAX_Y};
  // A face check repeatedly visits the same neighboring voxel (often six
  // times). Cache only cells actually queried by this synchronous rebuild.
  // The one-block halo includes chunk boundaries and the vertical limits;
  // reads still go through world.get so schema-1 edits override seeded caves.
  const side=CHUNK_SIZE+2, depth=bounds.maxY-bounds.minY+3;
  const minX=cx*CHUNK_SIZE-1,minZ=cz*CHUNK_SIZE-1,minY=bounds.minY-1;
  const cells=new Uint16Array(side*side*depth);
  cells.fill(65535); // 16-bit sentinel: old 255 remains reserved; biome130 uses 256..312.
  const extra=new Map();
  const profile=world.base?.generationProfile??world.generationProfile;
  const upperVeilreach=upperSection>0&&isVeilreachGenerator(profile?.generator);
  const v8Mountain=!upperVeilreach&&usesMountainV8Terrain(profile?.generator);
  const originalDesertHalo=isEnvironmentGenerator(profile?.generator)||v8Mountain;
  const unifiedTerrain=originalDesertHalo||upperVeilreach;
  // Cached ONLY for this synchronous surface-mesh rebuild. No cross-chunk
  // mutable cache or per-frame source queries. Original plans decide whether
  // a surface is real and protected rather than cave-exposed subsoil.
  const sourceWorld=world.base?.generationProfile?world.base:world;
  const snowS17=sourceWorld.generationProfile?.generator===SNOW_P1_GENERATOR||v8Mountain||sourceWorld.experimentalSnowS17===true;
  const snowS17Pigment=snowS17?createSnowS14EdgePigment(world.seed,v6BiomeAt):null;
  const sourceCaps=new Map(),seamVertexDistances=new Map(),screeWarmDistances=new Map();
  const hasEdit=(x,y,z)=>world.edits?.has(worldKey(x,y,z))||
    sourceWorld.edits?.has(worldKey(x,y,z));
  function originalSurface(x,z){
    const key=x+','+z;
    if(sourceCaps.has(key))return sourceCaps.get(key);
    let cap=null;
    if(typeof sourceWorld._columnPlan==='function'){
      const plan=sourceWorld._columnPlan(x,z);
      if(plan.size){
        let top=-Infinity;
        for(const y of plan.keys())if(y>top)top=y;
        cap={top,id:plan.get(top)};
      }
    }
    sourceCaps.set(key,cap);
    return cap;
  }
  // V8-only natural shoulder RGB feathering. Only the source-owned exposed
  // cap qualifies; no neighbor edit can affect this field, so ordinary
  // geometry dirty chunks suffice and the M7 Desert radius-three halo stays
  // independent. All inputs use integer world vertices, not chunk indices.
  const mountainVertexWeights=new Map();
  function mountainShoulderWeight(x,z){
    const key=x+','+z;
    if(!mountainVertexWeights.has(key)){
      const region=v6BiomeAt(x,z,world.seed);
      const t=region?.name==='mountain'?Math.max(0,Math.min(1,(.96-region.weight)/.61)):0;
      mountainVertexWeights.set(key,.58*t*t*(3-2*t));
    }
    return mountainVertexWeights.get(key);
  }
  function mountainShoulderCap(x,y,z,id){
    if(!v8Mountain||(![BLOCK.GRASS,BLOCK.STONE,400,401,402].includes(id)&&!mountainV8Material(id)?.terrain)||hasEdit(x,y,z))return false;
    const region=v6BiomeAt(x,z,world.seed);
    if(region?.name!=='mountain'||region.weight>=.96)return false;
    const cap=originalSurface(x,z);
    return cap?.top===y&&cap.id===id;
  }
  function mountainShoulderRgb(rgb,x,z){
    const w=mountainShoulderWeight(x,z);
    if(w===0)return rgb;
    // Muted grass/stone transition palette, not a new material or texture.
    const moss=[.40,.47,.36];
    return rgb.map((v,i)=>v+(moss[i]-v)*w);
  }
    const groundTints=new Map();
  function groundTint(x,z){
    const key=x+','+z;
    if(!groundTints.has(key))groundTints.set(key,.91+
      noise(x/31,z/31,world.seed+2401)*.15+noise(x/9,z/9,world.seed+2479)*.045);
    return groundTints.get(key);
  }
  const blockAt=(x,y,z)=>{
    if(x<minX||x>=minX+side||z<minZ||z>=minZ+side||y<minY||y>=minY+depth){
      const key=x+','+y+','+z;
      if(extra.has(key))return extra.get(key);
      const id=readBlock(x,y,z);extra.set(key,id);return id;
    }
    const index=((x-minX)*side+(z-minZ))*depth+(y-minY);
    const cached=cells[index];
    if(cached!==65535)return cached;
    const id=readBlock(x,y,z);
    cells[index]=id;
    return id;
  };
  // Each authored multi-box shape is surface-unioned only once per rotation.
  // No false full-cube fallback for these physical automation materials.
  const getBiomeGeometry=(id,rotation)=>{
    const cacheKey=id*4+rotation;
    let mesh=biomeSurfaceCache.get(cacheKey);
    if(!mesh){
      const block=physicalShape(id,rotation);
      mesh=prototypeSurfaceMesh({prototypeOnly:true,boxes:block.boxes});
      if(mesh.indices.length>12000)throw Error('Biome voxel surface budget exceeded');
      biomeSurfaceCache.set(cacheKey,mesh);
    }
    return mesh;
  };
  // Typed solid-mesh staging: conserve allocations while preserving exactly
  // the original 9-float vertex layout and existing seed/save semantics.
  const upperPages=upperSection?new UpperMeshPages():null;
  let solidBuffer=upperSection?null:new Float32Array(16384),solidLength=0;
  const appendVertex=(x,y,z,r,g,b,u,w,id)=>{
    if(upperPages){upperPages.append(x,y,z,r,g,b,u,w,id);return;}
    if(solidLength+9>solidBuffer.length){
      const grown=new Float32Array(solidBuffer.length*2);
      grown.set(solidBuffer);solidBuffer=grown;
    }
    solidBuffer[solidLength++]=x;solidBuffer[solidLength++]=y;
    solidBuffer[solidLength++]=z;solidBuffer[solidLength++]=r;
    solidBuffer[solidLength++]=g;solidBuffer[solidLength++]=b;
    solidBuffer[solidLength++]=u;solidBuffer[solidLength++]=w;
    solidBuffer[solidLength++]=id;
  };
  for(let x=cx*CHUNK_SIZE;x<(cx+1)*CHUNK_SIZE;x++){
    if(upperSection)yield upperPages.pageCount*UPPER_PAGE_BYTES+cells.byteLength;
    for(let z=cz*CHUNK_SIZE;z<(cz+1)*CHUNK_SIZE;z++)
      for(let y=bounds.minY;y<=bounds.maxY;y++){
        if(includeCell&&!includeCell(x,y,z))continue;
        const id=blockAt(x,y,z);
        if(id===BLOCK.AIR)continue;
        if(isPack2LiveId(id)){
          if(id!==76){
            const state=world.getPack2State?.(x,y,z);
            if(!state)throw Error('Pack 2 physical mesh missing actual cell state');
            const physical=pack2WorldVertices(id,state,[x,y,z]);
            for(let j=0;j<physical.length;j+=9)
              appendVertex(...physical.subarray(j,j+9));
          }
          continue;
        }
        if(isPhysicalShape(id)){
          const surface=getBiomeGeometry(id,world.rotationAt?.(x,y,z)??0);
          const plant=veilreachPlant(id);
          const groundColor=unifiedTerrain&&!world.edits?.has(worldKey(x,y,z))?BIOME_GROUND_COLORS.get(id):undefined;
          let snowS17Rgb,snowS17Checked=false;
          // Strict surface-only Desert visual fade. Protected cave/landmark
          // vetoes, player edits and underground exposed subsoil never tint.
          // Calculate only once after the first actually surviving face.
          let eligibleDesertTop=false,checkedVisibleHardpan=false;
          // Source-accurate union surface geometry; full neighboring legacy
          // solids hide only true boundary faces, preserving internal shapes.
          for(let t=0;t<surface.indices.length;t+=3){
            const vi=surface.indices[t],ni=vi*3;
            const nx=surface.normals[ni],ny=surface.normals[ni+1],nz=surface.normals[ni+2];
            const neighbor=blockAt(x+nx,y+ny,z+nz);
            let boundary=true;
            for(let u=t;u<t+3;u++){
              const i=surface.indices[u]*3;
              if(nx&&Math.abs(surface.positions[i]-(nx>0?1:0))>1e-6||
                 ny&&Math.abs(surface.positions[i+1]-(ny>0?1:0))>1e-6||
                 nz&&Math.abs(surface.positions[i+2]-(nz>0?1:0))>1e-6){
                boundary=false;break;
              }
            }
            if(boundary&&mountainV8FoliageFaceCovered(id,neighbor,nx,ny,nz))continue;
            if(boundary&&neighbor!==BLOCK.AIR&&
                ((!isPhysicalShape(neighbor)&&!isPack2LiveId(neighbor))||
                  unifiedTerrain&&BIOME_SOLID_CUBES.has(neighbor)))continue;
            if(!snowS17Checked&&snowS17Pigment&&(id===272||id===276||id===279)){
              snowS17Checked=true;
              snowS17Rgb=snowS17Pigment.colorAt(x,y,z,id,originalSurface(x,z),
                blockAt(x,y,z),blockAt(x,y-1,z),blockAt(x,y+1,z),
                hasEdit(x,y,z),hasEdit(x,y-1,z),sourceWorld.environmentCaves?.get(x,y,z),
                sourceWorld.environmentCaves?.get(x,y-1,z));
            }
            if(!checkedVisibleHardpan&&originalDesertHalo&&groundColor&&id===258){
              checkedVisibleHardpan=true;
              const region=v6BiomeAt(x,z,world.seed);
              if(region?.name==='desert'&&region.weight<=.50&&!hasEdit(x,y,z)){
                const sourceSurface=originalSurface(x,z);
                eligibleDesertTop=canBlendNaturalDesertSurface({
                  id,edited:false,region,sourceSurface,y
                });
              }
            }
            const face=nx>0?0:nx<0?1:ny>0?2:ny<0?3:nz>0?4:5;
            const lit=[.77,.73,1,.48,.85,.67][face];
            const color=snowS17Rgb??groundColor??(plant?veilreachPlantColor(plant,x,y,z,face):
              isMountainV8Flora(id)?mountainV8MaterialColor(id,x,y,z,face):biome130Color(id,x,y,z,face));
            for(let u=t;u<t+3;u++){
              const i=surface.indices[u]*3,px=surface.positions[i],
                    py=surface.positions[i+1],pz=surface.positions[i+2];
              const shade=lit*(groundColor?groundTint(x+px,z+pz):1);
              let rgb=color;
              if(eligibleDesertTop){
                const wx=x+px,wz=z+pz,key=wx+','+wz+','+y;
                // Genuine full-cube M7 corners are integers. Never extrapolate
                // color across unverified non-cube shape vertices.
                if(Number.isInteger(wx)&&Number.isInteger(wz)){
                  let squared=seamVertexDistances.get(key);
                  if(squared===undefined){
                    squared=nearestNaturalScreeSquared(wx,wz,y,(ax,az,sourceY)=>{
                      const original=originalSurface(ax,az);
                      return original?.id===401&&
                        Math.abs(original.top-sourceY)<=1&&
                        !hasEdit(ax,original.top,az)&&
                        blockAt(ax,original.top,az)===401;
                    });
                    seamVertexDistances.set(key,squared);
                  }
                  rgb=desertSeamVertexTint(color,squared);
                }
              }
              appendVertex(x+px,y+py,z+pz,clamp(rgb[0]*shade,0,1),clamp(rgb[1]*shade,0,1),clamp(rgb[2]*shade,0,1),
                (nx?pz:px)+(groundColor?(nx?z:x):0),(ny?pz:py)+(groundColor?(ny?z:y):0),
                groundColor?(snowS17Rgb&&terrainArtMaterial(id)===41?SNOW_WIND_RENDER_TAG:terrainArtMaterial(id)):0);
            }
          }
          continue;
        }
        const newGround=environmentGround(id)??mountainV8Material(id);
        const snowS17Needle=snowS17&&id===407&&newGround&&!hasEdit(x,y,z)&&sourceWorld.snowS17NaturalNeedleAt(x,y,z)===407;
        const color=newGround?.color??COLORS[id]??COLORS[3];
        // Most underground voxels are fully enclosed. Defer the two noise
        // samples and tint calculation until the FIRST exposed face; otherwise
        // a solid chunk pays for shading thousands of invisible blocks.
        // Keep world-space inputs and face order identical for save/seed parity.
        let variance,screenedScreeCap=false,screeScreened=false,mountainCap;
        for(const face of FACE){
          const neighbor=blockAt(x+face.d[0],y+face.d[1],z+face.d[2]);
          if(neighbor!==BLOCK.AIR&&!isPack2LiveId(neighbor)&&
              (!unifiedTerrain||!isPhysicalShape(neighbor)||BIOME_SOLID_CUBES.has(neighbor)))continue;
          if(variance===undefined)variance=.90+noise(x/9,z/9,world.seed+91)*.14+
            hash(x+y*5,z-y*3,world.seed+91)*.08;
          // Reciprocal Desert-to-Mountain RGB only: screen the original top
          // and biome AFTER a genuinely exposed face; no per-frame sampling.
          // No other scree, caves, edited blocks or buried stone can qualify.
          if(!screeScreened&&originalDesertHalo&&id===401&&newGround){
            screeScreened=true;
            if(!hasEdit(x,y,z)){
              const region=v6BiomeAt(x,z,world.seed);
              if(region?.name==='desert'||region?.name==='mountain'&&region.weight<=.55){
                screenedScreeCap=canWarmSourceScree({
                  id,edited:false,region,sourceSurface:originalSurface(x,z),y
                });
              }
            }
          }
          if(face.d[1]===1&&mountainCap===undefined)mountainCap=mountainShoulderCap(x,y,z,id);
          const blendMountainTop=face.d[1]===1&&mountainCap===true;
          const r=clamp(color[0]*variance*face.lit,0,1);
          const g=clamp(color[1]*variance*face.lit,0,1);
          const b=clamp(color[2]*variance*face.lit,0,1);
          for(const k of [0,1,2,0,2,3]){
            const p=face.q[k],uv=FACE_UV[k];
            if(newGround){
              const shade=face.lit*groundTint(x+p[0],z+p[2]);
              const terrain=id<=405||mountainV8Material(id)?.terrain,nx=face.d[0],ny=face.d[1];
              const u=terrain?(nx?z+p[2]:x+p[0]):uv[0];
              const v=terrain?(ny?z+p[2]:y+p[1]):uv[1];
              let rgb=color;
              if(screenedScreeCap){
                const wx=x+p[0],wz=z+p[2];
                // The same integer world vertex uses the same source query
                // on either side of a chunk boundary; material tag stays 42.
                if(Number.isInteger(wx)&&Number.isInteger(wz)){
                  const key=wx+','+wz+','+y;
                  let d2=screeWarmDistances.get(key);
                  if(d2===undefined){
                    d2=nearestDesertHardpanSquared(wx,wz,y,(ax,az,sourceY)=>{
                      // Original V6 biome selection is deterministic and
                      // independent of guarded column plans and player edits.
                      // Fail cheap before invoking _columnPlan on non-Desert
                      // probes; does not alter any material/color outcomes.
                      const biome=v6BiomeAt(ax,az,world.seed);
                      if(biome?.name!=='desert'||biome.weight>.50)return false;
                      const source=originalSurface(ax,az);
                      if(source?.id!==258||Math.abs(source.top-sourceY)>1)return false;
                      return canUseDesertHardpanCue({
                        sourceSurface:source,region:biome,
                        edited:hasEdit(ax,source.top,az),
                        actualId:blockAt(ax,source.top,az),
                        atY:source.top,sampleY:sourceY
                      });
                    });
                    screeWarmDistances.set(key,d2);
                  }
                  rgb=warmScreeVertexColor(color,d2);
                }
              }
              if(blendMountainTop)rgb=mountainShoulderRgb(rgb,x+p[0],z+p[2]);
              appendVertex(x+p[0],y+p[1],z+p[2],rgb[0]*shade,rgb[1]*shade,rgb[2]*shade,
                u,v,terrain?terrainArtMaterial(id):id===408?4:snowS17Needle?0:18);
            }else{
              const rgb=blendMountainTop?mountainShoulderRgb(color,x+p[0],z+p[2]):null;
              appendVertex(x+p[0],y+p[1],z+p[2],
                rgb?clamp(rgb[0]*variance*face.lit,0,1):r,
                rgb?clamp(rgb[1]*variance*face.lit,0,1):g,
                rgb?clamp(rgb[2]*variance*face.lit,0,1):b,
                uv[0],uv[1],id===BLOCK.LEAVES?18:id===BLOCK.DEEPSTONE?19:id);
            }
          }
        }
      }
  }
  // CREATOR GEOMETRY CLEANUP: a visible world object must be editable or
  // genuinely interactable. The eight prior render-only generators (canopy
  // trees, groves, meadow blossoms, cave mushrooms/crystals, cave glyphs,
  // entrance dressing, moonbells/lichen and ridge decorations) were appended
  // to the terrain mesh but never existed in world.get(), raycasts, mining,
  // collision or schema-1 saves. Do NOT draw those fake objects in gameplay.
  //
  // Keep their original source modules available as non-live references for
  // the separate :48 interactive non-block object roadmap. Terrain, physical
  // LEAVES/WOOD, caves, mined structures and all saved edits remain exactly
  // as before; there are no new draw calls, saves, IDs or worldgen changes.
  return upperPages?upperPages.finish():solidBuffer.slice(0,solidLength);
}
const biomeSurfaceCache=new Map(); // 57 assets x 4 rotations, bounded by registry.
// Exact voxel grid traversal: consistent selection through chunk borders and negative space.
// Start at the eye point, traverse each crossed cell, and preserve the adjacent empty cell
// so placement and removal share the same pixel-accurate targeting rule.
export function raycast(world,eye,direction,maxDistance=7,{includeNaturalPack2Water=false}={}){
  if(!Array.isArray(eye)||!Array.isArray(direction)||eye.length!==3||direction.length!==3||
     ![...eye,...direction,maxDistance].every(Number.isFinite)||maxDistance<0)return null;
  const len=Math.hypot(...direction);
  if(len<1e-9)return null;
  // Pack 3's additive physical sidecar never replaces the canonical ray; the
  // already-authored Pack 2 sloped-water hit always competes at true distance.
  const pack3Target=world?.pack3Runtime?.size?.()>0?
    world.pack3Runtime.target(eye,direction,maxDistance):null;
  const manual14Target=world?.manual14Layer?.size?.()>0?
    world.manual14Layer.target(eye,direction,maxDistance):null;
  const overlay=!pack3Target?manual14Target:
    !manual14Target?pack3Target:
    pack3Target.distance<=manual14Target.distance?pack3Target:manual14Target;
  const withPhysical=base=>{
    if(!overlay||(base&&base.distance<=overlay.distance+1e-8))return base;
    return {hit:overlay.cell,adjacent:overlay.normal.some(Boolean)?
      overlay.cell.map((v,i)=>v+overlay.normal[i]):null,distance:overlay.distance};
  };
  // Fishing can explicitly request the same fluid test before any Pack 2 placement.
  const testWater=world?.pack2Cells?.size>0||includeNaturalPack2Water&&typeof world?.getPack2State==='function';
  if(world?.biomeCellCount>0||testWater||
     world?.hasNaturalNonCubeShapes===true||world?.base?.hasNaturalNonCubeShapes===true){
    // Mixed physical catalogs: one box-accurate collision ray for all legacy,
    // manual solids and registered biome130 shapes. Static clear-rill water
    // has a sloped surface and is ray-tested separately by exact triangles.
    const solid=raycastShapes(eye,direction,(x,y,z)=>{
      const id=world.get(x,y,z);
      if(id===BLOCK.AIR||id===76)return null;
      if(isPack2LiveId(id))
        {const state=world.getPack2State(x,y,z),boxes=pack2ShapeOf(id,state).boxes,parts=fit.pack2Parts(state,[x,y,z]);return {boxes:parts?.length?[...boxes,...parts.map(p=>p.box)]:boxes};}
      if(isPhysicalShape(id)){const boxes=physicalShape(id,world.rotationAt?.(x,y,z)??0).boxes,parts=isBiome130BlockId(id)?fit.biomeParts(world,[x,y,z]):null;return {boxes:parts?.length?[...boxes,...parts.map(p=>p.box)]:boxes};}
      return FULL_CUBE;
    },maxDistance);
    let nearestWater=null;
    if(testWater){
      const unit=direction.map(v=>v/len),cell=eye.map(Math.floor);
      const step=unit.map(Math.sign);
      const tDelta=unit.map(v=>v===0?Infinity:Math.abs(1/v));
      const tMax=unit.map((v,i)=>v===0?Infinity:
        ((v>0?cell[i]+1:cell[i])-eye[i])/v);
      const longView=maxDistance>WATER_RAY_REACH_LIMIT;
      let entryDistance=0;
      for(let i=0;i<Math.ceil(maxDistance*3)+6;i++){
        if(world.get(...cell)===76){
          // The viewport can survey farther than the bounded fluid selector.
          // Start a long water probe before this cell to retain its entry face.
          const probeOffset=longView?Math.max(0,entryDistance-1):0;
          const origin=probeOffset?eye.map((value,axis)=>value+probeOffset*unit[axis]):eye;
          const reach=Math.min(maxDistance-probeOffset,WATER_RAY_REACH_LIMIT);
          const hit=pack2RayHit(76,world.getPack2State(...cell),origin,unit,cell,reach);
          const distance=hit?probeOffset+hit.distance:Infinity;
          if(hit&&(!nearestWater||distance<nearestWater.distance)){
            const normal=hit.normal||[0,0,0],axis=normal.reduce(
              (best,v,j)=>Math.abs(v)>Math.abs(normal[best])?j:best,0);
            const offset=[0,0,0];
            if(Math.abs(normal[axis])>1e-7)offset[axis]=Math.sign(normal[axis]);
            nearestWater={hit:[...cell],adjacent:offset.some(Boolean)?
              cell.map((v,j)=>v+offset[j]):null,distance};
          }
        }
        const next=Math.min(...tMax);
        if(!Number.isFinite(next)||next>maxDistance+1e-9)break;
        entryDistance=next;
        for(let axis=0;axis<3;axis++)if(tMax[axis]<=next+1e-9){
          cell[axis]+=step[axis];tMax[axis]+=tDelta[axis];
        }
      }
    }
    const solidResult=solid?{hit:solid.cell,adjacent:solid.normal.some(Boolean)?
      solid.cell.map((v,i)=>v+solid.normal[i]):null,distance:solid.distance}:null;
    return withPhysical(nearestWater&&(!solidResult||nearestWater.distance<solidResult.distance)?
      nearestWater:solidResult);
  }
  const dir=direction.map(v=>v/len),cell=eye.map(Math.floor);
  const step=dir.map(v=>Math.sign(v));
  const tDelta=dir.map(v=>v===0?Infinity:Math.abs(1/v));
  const tMax=dir.map((v,i)=>{
    if(v===0)return Infinity;
    return ((v>0?cell[i]+1:cell[i])-eye[i])/v;
  });
  let previous=null,distance=0;
  const epsilon=1e-9;
  for(let i=0;i<Math.ceil(maxDistance*3)+5;i++){
    if(world.get(cell[0],cell[1],cell[2])!==BLOCK.AIR){
      return withPhysical({hit:[...cell],adjacent:previous,distance});
    }
    const next=Math.min(...tMax);
    if(!Number.isFinite(next)||next>maxDistance+epsilon)return withPhysical(null);
    previous=[...cell];distance=Math.max(0,next);
    // Traverse touching grid planes together so an edge hit cannot select a phantom cell.
    for(let axis=0;axis<3;axis++){
      if(tMax[axis]<=next+epsilon){
        cell[axis]+=step[axis];
        tMax[axis]+=tDelta[axis];
      }
    }
  }
  return withPhysical(null);
}
export function outlineVertices(cell,color=[.81,.91,.63]){
  if(!Array.isArray(cell)||cell.length!==3||!cell.every(Number.isInteger))return new Float32Array();
  const [x,y,z]=cell,e=.004;
  const segments=[
    [0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],
    [0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],
    [0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]
  ];
  const result=[];
  for(const segment of segments){
    for(let i=0;i<6;i+=3){
      const p=segment.slice(i,i+3).map((v,j)=>cell[j]+v+(v===0?-e:e));
      result.push(...p,...color,0,0,1);
    }
  }
  return new Float32Array(result);
}
// Exact player-sized axis-aligned bounds against every intersecting voxel.
// Sampling only three body heights missed low ceilings and thin corner contacts.
export const BODY_RADIUS=.28;
export const BODY_HEIGHT=1.78;
export function collides(world,x,feet,z){
  if(![x,feet,z].every(Number.isFinite))return true;
  const e=1e-5;
  for(let bx=Math.floor(x-BODY_RADIUS+e);bx<=Math.floor(x+BODY_RADIUS-e);bx++)
    for(let bz=Math.floor(z-BODY_RADIUS+e);bz<=Math.floor(z+BODY_RADIUS-e);bz++)
      for(let by=Math.floor(feet+e);by<=Math.floor(feet+BODY_HEIGHT-e);by++)
        {
          const id=world.get(bx,by,bz);
          if(id===BLOCK.AIR)continue;
          if(isPack2LiveId(id)){
            const state=world.getPack2State?.(bx,by,bz);
            if(!state)throw Error('Pack 2 collision lacks real state');
            if(pack2BodyIntersects(id,state,[bx,by,bz],
              {x,z,feet,radius:BODY_RADIUS,height:BODY_HEIGHT}))return true;
            continue;
          }
          if(!isPhysicalShape(id))return true;
          const asset=physicalShape(id,world.rotationAt?.(bx,by,bz)??0);
          if(!asset.solid)continue;
          for(const box of (isBiome130BlockId(id)?[...asset.boxes,...(fit.biomeParts(world,[bx,by,bz])??[]).map(p=>p.box)]:asset.boxes)){
            if(x+BODY_RADIUS>bx+box[0]+e&&x-BODY_RADIUS<bx+box[3]-e&&
               feet+BODY_HEIGHT>by+box[1]+e&&feet<by+box[4]-e&&
               z+BODY_RADIUS>bz+box[2]+e&&z-BODY_RADIUS<bz+box[5]-e)return true;
          }
        }
  // Additional source-owned, seed-bound physical overlays are additive; never
  // treat passable biome130 plants or Pack 2 water as solid full cubes.
  const body=[x-BODY_RADIUS,feet,z-BODY_RADIUS,x+BODY_RADIUS,feet+BODY_HEIGHT,z+BODY_RADIUS];
  if(world?.pack3Runtime?.size?.()>0 && !world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits)return true;
  if(typeof world?.manual14Collision==='function'&&world.manual14Collision(body))return true;
  if(typeof world?.pack5Collision==='function'&&world.pack5Collision(body))return true;
  if(typeof world?.stagedNonblockCollision==='function'&&world.stagedNonblockCollision(body))return true;
  return false;
}
