import {BLOCK,worldKey} from '../voxel.mjs';
import {WORLD_MAX_Y} from '../depth.mjs';
import {PHYSICAL_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {isCandidateGeologyMaterial} from '../living-underworld/protected-entrance-envelope.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {readSettlementPlotBearing,settlementCellProtected} from './site-discovery.mjs';
import {inspectPrestigeOrdinaryCaveFill} from './terrain-preparation-protection.mjs';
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
 const fills=[];let ground;for(let y=cap.y-1;y>PHYSICAL_MIN_Y&&cap.y-y<=maxDepth+1;y--){const id=view.get(x,y,z);if(id!==BLOCK.AIR){if(!solid(id)||!(solid(view.get(x,y-1,z))||view.get(x,y-1,z)===BLOCK.ORE)||settlementCellProtected(world,x,y,z)||settlementCellProtected(world,x,y-1,z)||reservedAt(x,y,z))return fail('unverified-gap-ground',[x,y,z]);ground=y;break;}if(fills.length>=maxDepth)return fail('gap-too-deep',[x,y,z]);const at=[x,y,z],check=inspectPrestigeOrdinaryCaveFill(world,at,{reservedAt});if(!check.ok)return fail(check.reason,check.at);fills.push({at,material:check.material,fill:BLOCK.STONE});}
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
 const keys=new Set(fills.map(({at})=>worldKey(...at)));
 if(!keys.size)return world;
 const has=(x,y,z)=>keys.has(worldKey(x,y,z)),methods=new WeakMap();
 const pass=(target,prop)=>{const val=Reflect.get(target,prop,target);if(typeof val!=='function')return val;let m=methods.get(target);if(!m)methods.set(target,m=new Map());if(m.get(prop)?.value!==val)m.set(prop,{value:val,bound:val.bind(target)});return m.get(prop).bound;};
 const src=world.base??world,base=new Proxy(src,{get(target,prop){
   if(prop==='get')return (x,y,z)=>has(x,y,z)?BLOCK.STONE:target.get(x,y,z);
   if(prop==='naturalAndLandmarkBlock')return (x,y,z)=>has(x,y,z)?BLOCK.STONE:target.naturalAndLandmarkBlock(x,y,z);
   if(prop==='set')return ()=>false;return pass(target,prop);
 }});
 let view;const owners=new Map(),ownerView=owner=>{if(!owner||owner.world!==world)return owner;if(!owners.has(owner))owners.set(owner,Object.freeze(Object.create(owner,{world:{value:view,enumerable:true}})));return owners.get(owner);};
 view=new Proxy(world,{get(target,prop){
   if(prop==='get')return (x,y,z)=>has(x,y,z)?BLOCK.STONE:target.get(x,y,z);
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