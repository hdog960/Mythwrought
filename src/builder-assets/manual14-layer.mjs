import {markMobSourceMutation} from '../mobs/source-edit-epoch.mjs';
// Integrator-owned physical construction adapter for MANUAL Block Packs 1 and 4.
// Source geometry comes from the independent pack builders. This adapter never
// allocates biome130 IDs, writes schema-1, or registers candidate blocks in VoxelWorld.
import {BLOCK} from '../voxel.mjs';
import {PHYSICAL_MIN_Y as WORLD_MIN_Y,PHYSICAL_MAX_Y as WORLD_MAX_Y,UpperIndexedMap} from '../world-height.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {isBiome130BlockId,biome130Block} from '../biome130-registry.mjs';
import {isPack2LiveId,pack2ShapeOf} from '../pack2-integration.mjs';
import {raycastShapes} from '../voxel-shape-interactions.mjs';
import {inspectBodyFit} from '../voxel-shape-fit.mjs';
import {saveFingerprint} from '../persistence.mjs';
import {MANUAL_FIVE_PACK_CATALOG,resolveManualFivePackAsset} from './manual-five-pack.mjs';
import {manual14ChunkKey,validateManual14ChunkBudgets,Manual14ChunkBudgetExceeded} from './manual14-mesh.mjs';
import {OPEN_FLUE_MASONRY,PACK4_CIVIC_IDS} from '../block-packs/pack-4/hearth-civic.mjs';

export const MANUAL14_FORMAT='mythwrought.manual-block-packs-1-and-4.v1';
export const MANUAL14_MAX_CELLS=2048;
export const MANUAL14_STORAGE_PREFIX='mythwrought.manual14.seed.';
const choices=new Map(MANUAL_FIVE_PACK_CATALOG.filter(x=>x.pack===1||x.pack===4)
  .map(x=>[x.numericId,x]));
if(choices.size!==53)throw Error('Expected all 30 Pack1 + 23 Pack4 authored numeric variants');
const key=c=>c.join(',');
const coordinate=c=>Array.isArray(c)&&c.length===3&&c.every(Number.isSafeInteger);
const bounded=c=>coordinate(c)&&c[1]>=WORLD_MIN_Y&&c[1]<=WORLD_MAX_Y;
const emptySection=Object.freeze([]);
const pointIn=(body,box)=>[0,1,2].every(i=>body[i]<box[i+3]-1e-8&&body[i+3]>box[i]+1e-8);
const worldBox=(box,at)=>box.map((v,i)=>v+at[i%3]);
const isBody=body=>Array.isArray(body)&&body.length===6&&body.every(Number.isFinite)&&
  [0,1,2].every(i=>body[i]<body[i+3]);
function decodeRecord(row){
 if(!row||typeof row!=='object'||Array.isArray(row)||!bounded(row.at))
  throw TypeError('Invalid manual 1/4 placement coordinates');
 const id=row.numericId,source=choices.get(id);
 if(!source||row.asset!==source.symbol)throw RangeError('Unknown or mismatched manual 1/4 family ID');
 const turn=row.orientation??0;
 if(!Number.isInteger(turn)||turn<0||turn>3)throw RangeError('Invalid manual 1/4 orientation');
 const variant=row.variant??(source.pack===1?'lower':null);
 if(source.pack===4&&variant!==null&&variant!==OPEN_FLUE_MASONRY)
  throw Error('Pack4 alternate artwork uses an explicit numeric ID');
 const shape=resolveManualFivePackAsset(source.symbol,{numericId:id,orientation:turn,variant});
 const supportAt=row.supportAt??null;
 if(supportAt!==null&&!bounded(supportAt))throw TypeError('Invalid explicit supporting cell');
 if(shape.supportPolicy==='vertical-face'){
  if(!supportAt||Math.abs(supportAt[0]-row.at[0])+
    Math.abs(supportAt[2]-row.at[2])!==1||supportAt[1]!==row.at[1])
   throw Error('Pack1 wall-mounted foliage requires an explicit adjacent wall support');
 }else if(supportAt!==null&&
   !shape.supportOffsets.some(offset=>offset.every((v,i)=>row.at[i]+v===supportAt[i])))
   throw Error('Explicit support does not match the authored mount orientation');
 const anchors=shape.supportOffsets.map(o=>row.at.map((v,i)=>v+o[i]));
 if(supportAt)anchors.push(supportAt);
 if(anchors.some(x=>!bounded(x)))throw Error('Supporting cell is outside playable world');
 return Object.freeze({at:Object.freeze([...row.at]),numericId:id,asset:source.symbol,
   sourcePack:source.pack,orientation:turn,variant,supportAt:supportAt?Object.freeze([...supportAt]):null,
   supports:Object.freeze(anchors.map(x=>Object.freeze(x))),shape});
}
function asRecord(e){return {asset:e.asset,numericId:e.numericId,at:[...e.at],
 orientation:e.orientation,...(e.variant!==null?{variant:e.variant}:{}),
 ...(e.supportAt?{supportAt:[...e.supportAt]}:{})};}
function chimneyCoursesTouch(lower,upper){
 return lower.shape.collisionBoxes.some(base=>base[4]===1&&upper.shape.collisionBoxes.some(course=>course[1]===0&&
  Math.min(base[3],course[3])-Math.max(base[0],course[0])>1e-6&&
  Math.min(base[5],course[5])-Math.max(base[2],course[2])>1e-6));
}
function groupSections(entries){
 const groups=new Map();
 for(const entry of entries){
  const name=manual14ChunkKey(entry.at);
  let rows=groups.get(name);
  if(!rows)groups.set(name,rows=[]);
  rows.push(entry);
 }
 return groups;
}
export function createManual14Layer(world,{maxCells=MANUAL14_MAX_CELLS,externalCell=null,externalBacking=null,allowCompactPack1=false}={}){
 if(!world||!Number.isSafeInteger(world.seed)||typeof world.get!=='function'||
   !Number.isSafeInteger(maxCells)||maxCells<1||maxCells>MANUAL14_MAX_CELLS||
   (externalCell!==null&&typeof externalCell!=='function')||
   (externalBacking!==null&&typeof externalBacking!=='function')||typeof allowCompactPack1!=='boolean')
   throw TypeError('Invalid manual 1/4 layer host');
 let placed=new UpperIndexedMap(),sections=new Map(),upperRevision=0;
 let backingCells=null;
 function commitPlaced(next,nextSections){
  // New map snapshots are atomic; monotonic revision survives replacement.
  if([...placed.values()].some(e=>e.at[1]>19)||[...next.values()].some(e=>e.at[1]>19))upperRevision++;
  markMobSourceMutation(world);
  placed=next;
  sections=nextSections;
  backingCells=null;
 }
 const externalAt=at=>Boolean(externalCell?.([...at]))||
   Boolean(world.pack3Runtime?.get?.(at))||
   Boolean(world.pack5Layer?.cell?.(at));
 const solidAt=(at,future)=>{
  const own=future.get(key(at));
  if(own)return own.shape.collisionBoxes.length>0;
  if(world.pack5Layer?.firedBrickBackingAt?.(at)||externalBacking?.(at)===true)return true;
  if(world.pack3Runtime?.get?.(at))
   return Boolean(world.pack3Runtime.readShape(...at)?.boxes?.length);
  const id=world.get(...at);
  if(id===BLOCK.AIR)return false;
  if(id>0&&id<=BLOCK.DEEPSTONE)return true;
  if(mountainV8Material(id))return mountainV8Material(id).solid;
  if(isBiome130BlockId(id))
   return biome130Block(id,world.rotationAt?.(...at)??0).solid===true;
  if(isPack2LiveId(id)){
   if(id===76)return false;
   const state=world.getPack2State?.(...at);
   return Boolean(state&&pack2ShapeOf(id,state).boxes.length);
  }
  return false; // Other unknown blocks are never fabricated as supports.
 };
 function verifyEntries(entries,{playerBody=null}={}){
  if(entries.size>maxCells)throw RangeError('Manual14 cell count exceeds budget');
  if(playerBody!==null&&!isBody(playerBody))throw TypeError('Invalid physical player bounds');
  for(const entry of entries.values()){
   if(world.ownsForgottenDepthsConstructionCell?.(...entry.at)||world.get(...entry.at)!==BLOCK.AIR||externalAt(entry.at))
    throw Error('Blocked by an existing saved/foreign physical cell');
   for(const support of entry.supports)if(world.ownsForgottenDepthsConstructionCell?.(...support)||!solidAt(support,entries))
    throw Error('Missing certified structural mount at '+key(support));
   if(entry.shape.supportPolicy==='stone-bearing'&&entry.supports.some(support=>world.get(...support)!==BLOCK.STONE))
    throw Error('The paired stone slab requires its stone bearing');
   if(entry.numericId===PACK4_CIVIC_IDS.ASHEN_CHIMNEY){
    const [x,y,z]=entry.at, below=entries.get(key([x,y-1,z]));
    if((entry.variant===OPEN_FLUE_MASONRY||below?.variant===OPEN_FLUE_MASONRY)&&
       !(below?.variant===OPEN_FLUE_MASONRY&&chimneyCoursesTouch(below,entry)))
      throw Error('Original open chimney lacks a load-bearing masonry joint at '+key(entry.at));
   }
   if(playerBody&&entry.shape.collisionBoxes.some(b=>pointIn(playerBody,worldBox(b,entry.at))))
    throw Error('Physical placement intersects player');
  }
 }
 function placeMany(records,options={}){
  if(!Array.isArray(records)||!records.length||placed.size+records.length>maxCells)
   throw RangeError('Invalid manual 1/4 blueprint batch');
  const future=new UpperIndexedMap(placed),added=[];
  for(const raw of records){
   const entry=decodeRecord(raw),k=key(entry.at);
   if(future.has(k))throw Error('Overlapping manually authored construction '+k);
   future.set(k,entry);
   added.push(entry);
  }
  verifyEntries(future,options); // fail closed before any mutation
  const nextSections=new Map(sections);
  for(const [name,rows] of groupSections(added)){
   const updated=[...(sections.get(name)??emptySection),...rows];
   // All shapes in a touched section contribute to the same GPU limit,
   // including existing placements and sections outside the stream window.
   validateManual14ChunkBudgets(updated,{allowCompactPack1});
   nextSections.set(name,Object.freeze(updated));
  }
  commitPlaced(future,nextSections);
  return records.length;
 }
 function remove(at){
  if(!bounded(at))throw TypeError('Invalid removal cell');
  const k=key(at),found=placed.get(k);
  if(!found)return false;
  if(world.pack5Layer?.supportsLegacyCell?.(at))throw Error('Remove the furnishing before its backing block');
  for(const entry of placed.values())if(entry!==found&&entry.supports.some(c=>key(c)===k))
   throw Error('Remove mounted dependent objects before their backing block');
  const next=new UpperIndexedMap(placed),nextSections=new Map(sections);
  const name=manual14ChunkKey(at),remaining=sections.get(name).filter(entry=>entry!==found);
  if(remaining.length)nextSections.set(name,Object.freeze(remaining));
  else nextSections.delete(name);
  next.delete(k);
  commitPlaced(next,nextSections);
  return true;
 }
 function get(at){if(!coordinate(at))throw TypeError('Invalid physical cell');return placed.get(key(at))??null;}
 function readShape(x,y,z,kind='selection'){
  const row=get([x,y,z]);if(!row)return null;
  const boxes=kind==='collision'?row.shape.collisionBoxes:row.shape.selectionBoxes;
  return boxes.length?{boxes}:null;
 }
 function target(eye,dir,reach=6){return raycastShapes(eye,dir,(x,y,z)=>readShape(x,y,z),reach);}
 function supportsLegacyCell(at){
  if(!bounded(at))throw TypeError('Invalid backing query');
  if(!backingCells){
   backingCells=new Set();
   for(const entry of placed.values())for(const cell of entry.supports)backingCells.add(key(cell));
  }
  return backingCells.has(key(at));
 }
 function collision(body){
  if(!isBody(body))throw TypeError('Invalid manual 1/4 body bounds');
  return !inspectBodyFit(body,(x,y,z)=>readShape(x,y,z,'collision')).fits;
 }
 function snapshot(){return Object.freeze({format:MANUAL14_FORMAT,seed:world.seed,
   entries:[...placed.values()].sort((a,b)=>a.at[1]-b.at[1]||a.at[2]-b.at[2]||a.at[0]-b.at[0])
     .map(asRecord)});
 }
 function restore(doc){
  if(!doc||doc.format!==MANUAL14_FORMAT||doc.seed!==world.seed||
    !Array.isArray(doc.entries)||doc.entries.length>maxCells)
   throw Error('Foreign, damaged or oversized manual 1/4 sidecar');
  const rebuilt=new UpperIndexedMap();
  for(const row of doc.entries){
   const item=decodeRecord(row),k=key(item.at);
   if(rebuilt.has(k))throw Error('Duplicate saved physical cell');
   rebuilt.set(k,item);
  }
  for(const [k,previous] of placed){
   const next=rebuilt.get(k);
   if((!next||JSON.stringify(next.shape.collisionBoxes)!==JSON.stringify(previous.shape.collisionBoxes))&&
      world.pack5Layer?.supportsLegacyCell?.(previous.at))
    throw Error('The saved block supports an existing furnishing');
  }
  verifyEntries(rebuilt);
  validateManual14ChunkBudgets([...rebuilt.values()],{allowCompactPack1});
  const restoredSections=groupSections(rebuilt.values());
  for(const rows of restoredSections.values())Object.freeze(rows);
  commitPlaced(rebuilt,restoredSections);return rebuilt.size;
 }
 return Object.freeze({world,allowCompactPack1,placeMany,remove,get,target,collision,readShape,
   snapshot,restore,supportsLegacyCell,size:()=>placed.size,
   upperOccupied:key=>placed.upperOccupied(key),get upperRevision(){return upperRevision;},
   entries:()=>Object.freeze([...placed.values()]),
   entriesInSection:(cx,cz,section)=>sections.get([cx,cz,section].join(','))??emptySection});
}

// Stronger than an unverified localStorage write: stale-tab detection,
// previous-good readback, atomic in-memory rollback and read-only damaged saves.
export function createManual14SavedBridge(world,storage,opts={}){
 if(!storage||!['getItem','setItem','removeItem'].every(k=>typeof storage[k]==='function'))
  throw TypeError('A readback-capable storage device is required');
 const layer=createManual14Layer(world,opts),id=MANUAL14_STORAGE_PREFIX+world.seed;
 const backupKey=id+':previous-good';
 let readOnly=null,lastRaw=null;
 try{
  lastRaw=storage.getItem(id);
  if(lastRaw!==null){
   if(typeof lastRaw!=='string'||lastRaw.length>500000)throw Error('Oversized physical sidecar');
   layer.restore(JSON.parse(lastRaw));
  }
 }catch(err){readOnly='Protected manual 1/4 sidecar: '+String(err?.message||err);}
 function change(action,cells=[]){
  if(readOnly)return {ok:false,reason:readOnly};
  const before=layer.snapshot(),oldRaw=lastRaw;
  // Failing a stale-tab check must NEVER "roll back" somebody else's data:
  // this adapter has not written anything yet.
  try{
   if(storage.getItem(id)!==oldRaw){
    readOnly='External tab edited manual 1/4 save; reload before editing';
    return {ok:false,reason:readOnly};
   }
  }catch(err){
   readOnly='Manual 1/4 storage cannot be read safely: '+String(err);
   return {ok:false,reason:readOnly};
  }
  let changed=false,backupAttempted=false,primaryWriteAttempted=false,previousBackup=null,next=null;
  try{
   const outcome=action();
   if(!outcome)return {ok:false,reason:'No physical change'};
   changed=true;
   next=JSON.stringify(layer.snapshot());
   if(next.length>500000)throw Error('Manual 1/4 save budget exceeded');
   // Recheck after preflight: a concurrent tab might have written while the
   // costly physical batch was being validated. Protect its exact bytes.
   if(storage.getItem(id)!==oldRaw)
    throw Error('External manual 1/4 save changed during preflight');
   if(oldRaw!==null){
    previousBackup=storage.getItem(backupKey);
    if(previousBackup!==oldRaw){
     backupAttempted=true;
     storage.setItem(backupKey,oldRaw);
     if(storage.getItem(backupKey)!==oldRaw)
      throw Error('Previous-good manual 1/4 save verification failed');
    }
    if(storage.getItem(id)!==oldRaw)
     throw Error('External manual 1/4 save changed during previous-good backup');
   }
   primaryWriteAttempted=true;
   storage.setItem(id,next);
   if(storage.getItem(id)!==next)throw Error('Manual 1/4 sidecar readback failed');
   // The live renderer must accept the exact new vertex budgets before this
   // edit can be reported as committed. Roll back both world view and bytes
   // if GPU staging or source geometry validation rejects the placement.
   if(typeof opts.rebuild==='function')opts.rebuild(cells);
   lastRaw=next;
   return {ok:true,count:layer.size(),seed:world.seed};
  }catch(err){
   try{
    // Placement and removal commit to the layer only after their own checks.
    if(changed)layer.restore(before);
    if(primaryWriteAttempted){
     const current=storage.getItem(id);
     // Only undo bytes this call actually wrote. An unexpected primary is
     // an external update or uncertain disk write, not ours to delete.
     if(current===next){
      if(oldRaw===null)storage.removeItem(id);else storage.setItem(id,oldRaw);
     }else if(current!==oldRaw)
      throw Error('Unexpected external/uncertain primary during rollback');
     if(storage.getItem(id)!==oldRaw)throw Error('Rollback readback mismatch');
    }else if(storage.getItem(id)!==oldRaw)
     throw Error('External primary changed during failed preflight');
    if(backupAttempted&&storage.getItem(backupKey)!==previousBackup){
     if(previousBackup===null)storage.removeItem(backupKey);else storage.setItem(backupKey,previousBackup);
     if(storage.getItem(backupKey)!==previousBackup)throw Error('Previous-good rollback readback mismatch');
    }
    // Restore the prior GPU mesh after reversing a staged placement.
    if(primaryWriteAttempted&&typeof opts.rebuild==='function')opts.rebuild(cells);
   }catch(rollback){
    readOnly='Manual 1/4 rollback cannot be verified; editing disabled: '+String(rollback);
   }
   const layoutConstraint=!readOnly&&!primaryWriteAttempted&&err instanceof Manual14ChunkBudgetExceeded;
   return {ok:false,reason:readOnly??String(err?.message||err),
    ...(layoutConstraint?{layoutConstraint,sectionKey:err.sectionKey}:{})};
  }
 }
 return Object.freeze({layer,key:id,
   placeMany:(a,o)=>change(()=>layer.placeMany(a,o),a.map(row=>row.at)),
   remove:at=>change(()=>layer.remove(at),[at]),get blocked(){return readOnly;},
   get lastRaw(){return lastRaw;},
   snapshot:()=>layer.snapshot(),target:(...a)=>layer.target(...a),
   supportsLegacyCell:at=>layer.supportsLegacyCell(at),
   collision:b=>layer.collision(b)});
}

export function prepareManual14MasonryRecovery(world,storage,previous,options){
  if(!previous?.blocked?.includes('Missing certified structural mount at '))return null;
  return projection=>{
    let staged=projection;
    try{
      const bridge=createManual14SavedBridge(world,storage,{...options,
        externalCell:at=>staged?.occupied(at)===true,externalBacking:at=>staged?.backing(at)===true});
      if(bridge.blocked)throw Error(bridge.blocked);
      return bridge;
    }finally{staged=null;}
  };
}
