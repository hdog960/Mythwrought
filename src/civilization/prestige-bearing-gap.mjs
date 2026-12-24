import {BLOCK,worldKey,baseBlock,terrainHeight} from '../voxel.mjs';
import {WORLD_MAX_Y,LEGACY_WORLD_MIN_Y} from '../depth.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {readSettlementPlotBearing,settlementCellProtected} from './site-discovery.mjs';
import {inspectPrestigeOrdinaryCaveFill,inspectPrestigeOrdinaryCaveAdjacentCut,isPrestigeOrdinaryCaveStoneShelf} from './terrain-preparation-protection.mjs';
import {previewSettlementFootingFills} from './settlement-footing-fills.mjs';
const solid=id=>id!==BLOCK.AIR&&(isCandidateGeologyMaterial(id)||[262,263,264].includes(id)||mountainV8Material(id)?.terrain===true);
/** Read-only repair of a natural solid cap over a shallow ordinary cave.
 * Check the authentic owners, natural AIR, water buffer and every neighbor
 * before projecting. Existing blocks are never replaced. No placement grant.
 */
export function planPrestigeBearingGap(world,site,x,z,{reservedAt,view=world,maxDepth=10}={}){
 const fail=(reason,at)=>({ok:false,reason,at});
 if(typeof reservedAt!=='function'||!Number.isSafeInteger(maxDepth)||maxDepth<1||maxDepth>10||!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return fail('invalid-cave-gap',[x,z]);
 const original=readSettlementPlotBearing(view,x,z,site.biome);if(original)return {ok:!original.water,bearing:original,fills:[]};
 let cap;for(let y=WORLD_MAX_Y;y>=0;y--){const id=view.get(x,y,z);if(id!==BLOCK.AIR){cap={y,id};break;}}
 if(!cap||!solid(cap.id)||world.get(x,cap.y,z)!==cap.id||settlementCellProtected(world,x,cap.y,z))return fail('unverified-natural-cap',[x,cap?.y,z]);
 // Preserve the full one-column radius around any natural water.
 for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++)for(let y=Math.min(0,cap.y-maxDepth-1);y<=PHYSICAL_MAX_Y;y++){const id=world.get(a,y,b);if(!Number.isSafeInteger(id)||id===76||world.getPack2State?.(a,y,b)?.id===76)return fail('protected-water-buffer',[a,y,b]);}
 const fills=[];let ground,retainedShelf=false;
 for(let y=cap.y-1;y>PHYSICAL_MIN_Y&&cap.y-y<=maxDepth+1;y--){
  const at=[x,y,z],id=view.get(...at);
  if(id!==BLOCK.AIR){
   if(!solid(id)||settlementCellProtected(world,...at)||settlementCellProtected(world,x,y-1,z)||reservedAt(...at))return fail('unverified-gap-ground',at);
   const below=view.get(x,y-1,z);
   if(solid(below)||below===BLOCK.ORE){
    if(retainedShelf&&(reservedAt(x,y-1,z)!==false||world.get(...at)!==id||world.get(x,y-1,z)!==below||
      world.base?.naturalAndLandmarkBlock(...at)!==id||world.base?.naturalAndLandmarkBlock(x,y-1,z)!==below))
     return fail('unverified-gap-ground',at);
    ground=y;break;
   }
   // Keep a proven cave-generated shelf intact. It is not bearing unless
   // all the gaps around it reach the same bounded paired solid ground.
   if(below===BLOCK.AIR&&isPrestigeOrdinaryCaveStoneShelf(world,at,{reservedAt})){retainedShelf=true;continue;}
   return fail('unverified-gap-ground',at);
  }
  if(fills.length>=maxDepth)return fail('gap-too-deep',at);
  const check=inspectPrestigeOrdinaryCaveFill(world,at,{reservedAt,allowVerifiedCaveShelfAbove:true});
  if(!check.ok)return fail(check.reason,check.at);
  fills.push({at,material:check.material,fill:BLOCK.STONE});
 }
 if(ground===undefined||!fills.length)return fail('no-supported-gap',[x,cap.y,z]);const projected=previewSettlementFootingFills(view,fills),bearing=readSettlementPlotBearing(projected,x,z,site.biome);if(bearing?.topY!==cap.y||bearing.water)return fail('unverified-cave-gap-bearing',[x,cap.y,z]);return {ok:true,bearing,fills,ground,cap:cap.y};
}

/** Apply to a detached owner's world only after an identical fresh proof.
 * The caller must discard the detached owner if any write fails; never
 * apply this directly to a persistent player save. No receipt is issued here.
 */
export function applyPrestigeBearingGap(world,site,x,z,expected,{reservedAt,maxDepth=10,detached=false}={}){
  if(detached!==true||typeof world?.set!=='function'||!Array.isArray(expected?.fills)||!expected.fills.length)
    return {ok:false,reason:'detached-gap-owner-required'};
  const fresh=planPrestigeBearingGap(world,site,x,z,{reservedAt,maxDepth});
  if(!fresh.ok||JSON.stringify(fresh)!==JSON.stringify(expected))
    return {ok:false,reason:'stale-cave-gap'};
  for(const {at,material,fill} of fresh.fills){
    if(material!==BLOCK.AIR||fill!==BLOCK.STONE||world.get(...at)!==material||
       !world.set(...at,fill)||world.get(...at)!==fill)
      return {ok:false,reason:'discard-detached-gap-owner',at};
  }
  const exactOwnFills=new Set(fresh.fills.map(({at})=>worldKey(...at)));
  const bearing=readSettlementPlotBearing(world,x,z,site.biome,undefined,exactOwnFills);
  if(bearing?.topY!==fresh.cap||bearing.water)return {ok:false,reason:'discard-detached-gap-owner'};
  return {ok:true,bearing,filled:fresh.fills.length};
}


// Keep every stock construction/terrain reader available on the projection,
// including the original owner identity. The source is not modified.
export function prestigeBearingGapView(world,fills){
 const keys=new Map(fills.map(({at,fill})=>[worldKey(...at),fill??BLOCK.STONE]));
 if(!keys.size)return world;
 const fillAt=(x,y,z)=>keys.get(worldKey(x,y,z)),methods=new WeakMap();
 const pass=(target,prop)=>{const val=Reflect.get(target,prop,target);if(typeof val!=='function')return val;let m=methods.get(target);if(!m)methods.set(target,m=new Map());if(m.get(prop)?.value!==val)m.set(prop,{value:val,bound:val.bind(target)});return m.get(prop).bound;};
 const src=world.base??world,base=new Proxy(src,{get(target,prop){
   if(prop==='get')return (x,y,z)=>fillAt(x,y,z)??target.get(x,y,z);
   if(prop==='naturalAndLandmarkBlock')return (x,y,z)=>fillAt(x,y,z)??target.naturalAndLandmarkBlock(x,y,z);
   if(prop==='set')return ()=>false;return pass(target,prop);
 }});
 let view;const owners=new Map(),ownerView=owner=>{if(!owner||owner.world!==world)return owner;if(!owners.has(owner))owners.set(owner,Object.freeze(Object.create(owner,{world:{value:view,enumerable:true}})));return owners.get(owner);};
 view=new Proxy(world,{get(target,prop){
   if(prop==='get')return (x,y,z)=>fillAt(x,y,z)??target.get(x,y,z);
   if(prop==='set')return ()=>false;
   if(prop==='base')return target.base?base:undefined;
   if(prop==='naturalAndLandmarkBlock')return base.naturalAndLandmarkBlock;
   if(['manual14Layer','pack3Runtime','pack5Layer'].includes(prop))return ownerView(Reflect.get(target,prop,target));
   return pass(target,prop);
 }});return view;
}
// A dry depression below the stock surface-reader band can still accept a
// hill. This is only a rank hint: not support for ordinary placement.
export function readPrestigeOpenDryGround(world,x,z,{reservedAt,maxDepth=10}={}){
 if(typeof reservedAt!=='function'||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>10)return null;
 for(let y=WORLD_MAX_Y;y>=-maxDepth;y--){
   const id=world.get(x,y,z);
   if(id===BLOCK.AIR){if(reservedAt(x,y,z))return null;continue;}
   if(y>=0||!solid(id)||!solid(world.get(x,y-1,z))||reservedAt(x,y,z)||reservedAt(x,y-1,z))return null;
   return {topY:y,id,brushOnly:true};
 }
 return null;
}
// A cut may expose a verified naturally generated cavity at its side or base.
// Seal the void into ordinary Stone only where it is not planned open space.
// No authored cave, landmark, owner, water buffer, or unknown source is editable.
export function planPrestigeAdjacentCaveFills(world,site,cuts,{reservedAt,knownEmptyOwners=[],canFillAt}) {
  const fills=new Map(),base=world.base??world,neighbors=[[1,0,0],[-1,0,0],[0,-1,0],[0,1,0],[0,0,1],[0,0,-1]],cutKeys=new Set(cuts.map(({at})=>worldKey(...at)));
  const ordinaryVoid=at=>{const [x,y,z]=at;if(world.get(...at)!==BLOCK.AIR||base.naturalAndLandmarkBlock(...at)!==BLOCK.AIR)return false;
    const raw=baseBlock(x,y,z,base.seed),legacy=base.legacyBlockAt(...at),district=base.liveDistrictAt(x,z);
    return raw===legacy&&(solid(raw)||raw===BLOCK.AIR&&y>=LEGACY_WORLD_MIN_Y+2&&y<terrainHeight(x,z,base.seed)-2)&&district.caveMaterialAt?.(x,y,z,legacy)===BLOCK.AIR&&district.get(x,y,z,legacy)===BLOCK.AIR;};
  for(const {at:cut} of cuts)for(const delta of neighbors){const at=cut.map((v,i)=>v+delta[i]),key=worldKey(...at);if(fills.has(key)||cutKeys.has(key)||!canFillAt(at)||!ordinaryVoid(at))continue;
    const [x,y,z]=at;let safe=true;for(let a=x-1;a<=x+1&&safe;a++)for(let b=z-1;b<=z+1&&safe;b++)for(let level=Math.min(0,y-11);level<=PHYSICAL_MAX_Y;level++){const mat=world.get(a,level,b);if(!Number.isSafeInteger(mat)||mat===76||world.getPack2State?.(a,level,b)?.id===76){safe=false;break;}}
    if(!safe)continue;const column=[];let grounded=false;
    for(let depth=0;depth<10;depth++){const cell=[x,y-depth,z],k=worldKey(...cell);if(fills.has(k)){grounded=true;break;}if(!ordinaryVoid(cell)){grounded=solid(world.get(...cell))&&!settlementCellProtected(world,...cell)&&reservedAt(...cell)===false;break;}if(!canFillAt(cell)||cutKeys.has(k))break;
      const observed=inspectPrestigeOrdinaryCaveFill(world,cell,{reservedAt,knownEmptyOwners});if(!observed.ok)break;column.push({at:cell,material:BLOCK.AIR,fill:BLOCK.STONE});}
    if(!grounded&&column.length===10){const below=[x,y-10,z];grounded=solid(world.get(...below))&&!settlementCellProtected(world,...below)&&reservedAt(...below)===false;}
    if(grounded)for(const row of column)fills.set(worldKey(...row.at),row);
  }
  return [...fills.values()].sort((a,b)=>a.at[0]-b.at[0]||a.at[2]-b.at[2]||a.at[1]-b.at[1]);
}

// A sound exposed cave floor already bears the parcel, but ordinary footing
// cannot raise it unless its exact native cave mouth is independently proved.
// This returns evidence for the existing foundation cells, never extra edits.
export function inspectPrestigeCaveFoundationColumn(world,site,column,{reservedAt,knownEmptyOwners=[],maxDepth}={}) {
  const {x,z,fromY,toYExclusive}=column??{},base=world?.base??world;
  const bottom=[x,fromY-1,z],mouth=[x,fromY,z];
  if(![x,z,fromY,toYExclusive,maxDepth].every(Number.isSafeInteger)||typeof reservedAt!=='function'||
    maxDepth<1||maxDepth>10||toYExclusive<=fromY||toYExclusive-fromY>maxDepth||
    base?.generationProfile?.generator!=='mythwrought-world-ascension-v120'||base.authoredTerrain)return null;
  const bearing=readSettlementPlotBearing(world,x,z,site.biome);
  if(bearing?.topY!==bottom[1]||bearing.water||reservedAt(...bottom)!==false)return null;
  const district=base.liveDistrictAt(x,z);
  if(!Array.isArray(district?.caves)||district.seed!==base.seed)return null;
  const exact=(at,expected)=>{
    const raw=baseBlock(...at,base.seed);
    return solid(raw)&&raw!==expected&&base.legacyBlockAt(...at)===raw&&
      district.caveMaterialAt?.(...at,raw)===expected&&district.get(...at,raw)===expected&&
      base.naturalAndLandmarkBlock(...at)===expected&&world.get(...at)===expected;
  };
  const carved=bearing.id===BLOCK.STONE&&exact(bottom,BLOCK.STONE)&&exact(mouth,BLOCK.AIR);
  // A normal open-air footing beside an authenticated cave may have the same
  // false neighbor refusal. The stock cut inspector can prove the existing
  // bearing is unowned ordinary geology without actually cutting it.
  const mouthRaw=baseBlock(...mouth,base.seed);
  const ordinary=mouthRaw===BLOCK.AIR&&base.legacyBlockAt(...mouth)===BLOCK.AIR&&
    district.caveMaterialAt?.(...mouth,mouthRaw)===BLOCK.AIR&&district.get(...mouth,mouthRaw)===BLOCK.AIR&&
    base.naturalAndLandmarkBlock(...mouth)===BLOCK.AIR&&world.get(...mouth)===BLOCK.AIR&&
    base.naturalAndLandmarkBlock(...bottom)===bearing.id&&world.get(...bottom)===bearing.id&&
    inspectPrestigeOrdinaryCaveAdjacentCut(world,bottom,{reservedAt,knownEmptyOwners}).ok;
  if(!carved&&!ordinary)return null;
  for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++)for(let y=Math.min(0,fromY-maxDepth-1);y<=PHYSICAL_MAX_Y;y++){
    const mat=world.get(a,y,b);
    if(!Number.isSafeInteger(mat)||mat===76||world.getPack2State?.(a,y,b)?.id===76)return null;
  }
  for(let y=fromY;y<toYExclusive;y++){
    const at=[x,y,z],observed=inspectPrestigeOrdinaryCaveFill(world,at,{reservedAt,knownEmptyOwners});
    if(!observed.ok||observed.material!==BLOCK.AIR)return null;
  }
  return {x,z,fromY,toYExclusive,floor:bottom};
}

// Re-derive selected dry gap fills against the untouched terrain. Packed cells
// are evidence, not an authority: each whole column must match stock proof.
export function rederivePrestigeBearingGaps(world,site,fills,{reservedAt,view=world}={}){
  if(!Array.isArray(fills)||!fills.length||fills.length>40960||typeof reservedAt!=='function')return null;
  const columns=new Map(),seen=new Set();
  for(const f of fills){
    if(!Array.isArray(f?.at)||f.at.length!==3||!f.at.every(Number.isSafeInteger)||f.material!==BLOCK.AIR||f.fill!==BLOCK.STONE)return null;
    const [x,y,z]=f.at,k=x+','+z,id=worldKey(x,y,z);
    if(seen.has(id))return null;
    seen.add(id);const list=columns.get(k)??[];list.push(f);columns.set(k,list);
  }
  for(const [key,wanted] of columns){
    const [x,z]=key.split(',').map(Number), proof=planPrestigeBearingGap(world,site,x,z,{reservedAt,view});
    if(!proof.ok||!proof.fills.length||JSON.stringify(proof.fills)!==JSON.stringify(wanted))return null;
  }
  return {columns:columns.size, fills:structuredClone(fills)};
}
