// Pack 3 live-game construction overlay. The canonical VoxelWorld schema-1
// format is NEVER extended: shaped IDs 109–125 are held in a verified, seed-bound
// independent sidecar. No terrain or legacy block edits are synthesized.
import {createPack3RuntimeStage,PACK3_RUNTIME_LIMIT,PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,Pack3ChunkBudgetExceeded} from './pack3-runtime.mjs';
import {resolvePack3BuilderAsset,PACK3_BUILDER_SYMBOLS,PACK3_BUILDER_IDS,Pack3UncertifiedRotation} from './pack3.mjs';

export const PACK3_OVERLAY_STORAGE_PREFIX='mythwrought-pack3-construction-v1:';
export const PACK3_OVERLAY_PREVIOUS_GOOD_SUFFIX=':previous-good';
export const PACK3_MAX_ADDED_VERTICES_PER_CHUNK=PACK3_RUNTIME_CHUNK_VERTEX_LIMIT;
const allowed=new Map(PACK3_BUILDER_IDS.map((id,i)=>[id,PACK3_BUILDER_SYMBOLS[i]]));
export function isPack3BlockId(id){return Number.isInteger(id)&&allowed.has(id);}
export function pack3SymbolForId(id){return allowed.get(id)??null;}
export function pack3OverlayKey(seed){
  if(!Number.isSafeInteger(seed))throw new TypeError('Invalid Pack 3 seed');
  return PACK3_OVERLAY_STORAGE_PREFIX+seed;
}
function playerBounds(player){
  if(!player||![player.x,player.feet,player.z].every(Number.isFinite))
    throw new TypeError('Invalid player for physical placement');
  return [player.x-.28,player.feet,player.z-.28,
    player.x+.28,player.feet+1.78,player.z+.28];
}
// One existing GPU buffer per (chunk,vertical-section), not a parallel draw
// pass or extra streaming budget. Fail before upload if the added geometry is
// too expensive. The legacy mesh remains byte-for-byte unchanged when empty.
export function combinePack3ChunkMesh(legacy,runtime,cx,cz,section=0){
  if(!(legacy instanceof Float32Array)||legacy.length%9||!runtime)
    throw new TypeError('Invalid Pack 3 meshing inputs');
  if(!runtime.size())return legacy;
  const extra=runtime.chunkMesh(cx,cz,section,{maxVertices:PACK3_MAX_ADDED_VERTICES_PER_CHUNK});
  if(!extra.length)return legacy;
  if(extra.length%9||extra.length/9>PACK3_MAX_ADDED_VERTICES_PER_CHUNK)
    throw new RangeError('Pack 3 GPU chunk vertex budget');
  const combined=new Float32Array(legacy.length+extra.length);
  combined.set(legacy);combined.set(extra,legacy.length);
  return combined;
}
const staleSave='Pack 3 construction changed outside this session; reload before editing';

// The live save and explicit import both secure their own backup before
// replacing the same seed primary. Compensate only bytes this action owns.
export function commitPack3Overlay(storage,{key,backupKey,previous,next,afterWrite,
  backupMismatch='Pack 3 previous-good backup readback mismatch',
  primaryMismatch='Physical block save readback mismatch'}){
  const previousBackup=storage.getItem(backupKey);
  const primary={key,before:previous,after:next,expected:previous};
  const backup={key:backupKey,before:previousBackup,after:previous??previousBackup,expected:previousBackup};
  const slots=[primary,backup];
  const slotsMatch=()=>slots.every(slot=>storage.getItem(slot.key)===slot.expected);
  function write(slot,message){
    if(!slotsMatch())throw Error(staleSave);
    if(slot.expected===slot.after)return;
    slot.attempted=true;
    storage.setItem(slot.key,slot.after);
    if(storage.getItem(slot.key)!==slot.after)throw Error(message);
    slot.confirmed=true;
    slot.expected=slot.after;
  }
  try{
    write(backup,backupMismatch);
    write(primary,primaryMismatch);
    afterWrite?.();
    if(!slotsMatch())throw Error(staleSave);
    return next;
  }catch(cause){
    try{
      for(const slot of slots){
        const current=storage.getItem(slot.key);
        // A torn, unconfirmed write can still be the exact prefix of our
        // submitted bytes. An unrelated generation has no rollback authority.
        const torn=slot.attempted&&!slot.confirmed&&typeof current==='string'&&current.length>0&&
          current.length<slot.after.length&&slot.after.startsWith(current);
        if(current!==slot.before&&!(slot.attempted&&current===slot.after)&&!torn)throw Error(staleSave);
        slot.expected=current;
      }
      for(const slot of slots){
        if(slot.expected===slot.before)continue;
        if(!slotsMatch())throw Error(staleSave);
        if(slot.before===null)storage.removeItem(slot.key);
        else storage.setItem(slot.key,slot.before);
        slot.expected=slot.before;
        if(!slotsMatch())throw Error('Pack 3 rollback readback mismatch');
      }
    }catch(rollback){
      const failure=new Error('Pack 3 storage rollback not verified; editing disabled: '+rollback.message,{cause});
      failure.rollbackVerified=false;
      throw failure;
    }
    throw cause;
  }
}

// Only this live bridge performs storage writes, with readback verification,
// rollback and a hard read-only stop on ambiguous storage failure.
export function createPack3LiveBridge(world,storage,{worldId='seed-'+world?.seed}={}){
  if(!world||!Number.isSafeInteger(world.seed)||typeof world.get!=='function'||
      !(world.edits instanceof Map)||!storage||
      typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||
      typeof storage.removeItem!=='function')
    throw new TypeError('Invalid Pack 3 live bridge inputs');
  const runtime=createPack3RuntimeStage(world,{worldId,maxCells:PACK3_RUNTIME_LIMIT,allowIndexed:true});
  const key=pack3OverlayKey(world.seed);
  const backupKey=key+PACK3_OVERLAY_PREVIOUS_GOOD_SUFFIX;
  let blocked=null,lastSeenRaw=null,lastSeenSnapshot;
  try{
    const raw=storage.getItem(key);
    lastSeenRaw=raw;
    if(raw!==null && raw!=='')runtime.restore(raw);
    else if(raw==='')throw new TypeError('Empty, unverified Pack 3 overlay');
    // The validated v1 file may encode the same shapes differently from a new save.
    const snapshot=runtime.serialize();
    lastSeenSnapshot=snapshot===raw?raw:snapshot;
  }catch(err){
    blocked='Pack 3 saved overlay protected: '+String(err?.message||err);
  }
  // Other engine APIs can locate actual partial shapes without changing
  // world.get(), world.set(), world.save() or world.restore().
  world.pack3Runtime=runtime;
  function verifiedSnapshot(){
    const snapshot=runtime.serialize();
    if(snapshot!==lastSeenSnapshot)throw Error('Physical construction is not identical to the verified storage record');
    return snapshot;
  }
  function readPrimary(){
    const raw=storage.getItem(key);
    if(raw!==lastSeenRaw)throw Error(staleSave);
    verifiedSnapshot();
    return raw;
  }
  function saveChange(previous,afterWrite){
    const next=runtime.serialize();
    lastSeenRaw=lastSeenSnapshot=commitPack3Overlay(storage,{key,backupKey,previous,next,afterWrite});
  }
  // A verified settlement draft owns the same native overlay key and
  // previous-good copy as the normal single-block builder.
  function placeMany(records,{allowAuthoredRoofs=false}={}){
    if(blocked)return {ok:false,reason:blocked};
    let prior,added=0;
    try{
      prior=readPrimary();
      added=runtime.placeMany(records,{allowAuthoredRoofs});
      saveChange(prior);
      return {ok:true,added};
    }catch(error){
      if(error?.rollbackVerified===false)blocked=error.message;
      if(added)try{
        for(const {at} of records)runtime.remove(at);
      }catch(rollbackError){
        blocked='Pack 3 storage rollback not verified; editing disabled: '+String(rollbackError);
      }
      const layoutConstraint=!blocked&&!added&&
        (error instanceof Pack3ChunkBudgetExceeded||error instanceof Pack3UncertifiedRotation);
      const refusal={ok:false,reason:blocked||String(error?.message||error)};
      if(layoutConstraint){
        refusal.layoutConstraint=true;
        if(error.sectionKey)refusal.sectionKey=error.sectionKey;
      }
      return refusal;
    }
  }
  function mutate({mode,cell,id=null,orientation=0,player=null,rebuild}){
    if(blocked)return {ok:false,reason:blocked};
    if(!Array.isArray(cell)||cell.length!==3||!cell.every(Number.isSafeInteger)||
       !['mine','place'].includes(mode)||typeof rebuild!=='function')
      return {ok:false,reason:'Invalid Pack 3 construction action'};
    if(mode==='place'&&!isPack3BlockId(id))
      return {ok:false,reason:'Unknown physical building block'};
    if(mode==='mine'&&world.manual14Layer?.supportsLegacyCell?.(cell))
      return {ok:false,reason:'This Pack 3 block supports mounted Pack 1/4 objects. Remove attachments first.'};
    let oldRaw,prior=null,changed=false;
    try{
      oldRaw=readPrimary();
      if(mode==='place'){
        runtime.placeMany([{at:cell,asset:pack3SymbolForId(id),orientation}],
          {playerBody:playerBounds(player)});
      }else{
        prior=runtime.get(cell);
        if(!prior)return {ok:false,reason:'No shaped block at target'};
        runtime.remove(cell);
      }
      changed=true;
      saveChange(oldRaw,()=>rebuild(cell[0],cell[2],cell[1]));
      return {ok:true,mode,cell:[...cell],previous:prior?.id??0,
        next:mode==='place'?id:0,block:mode==='place'?id:prior.id};
    }catch(error){
      if(error?.rollbackVerified===false)blocked=error.message;
      if(changed){
        try{
          if(mode==='place')runtime.remove(cell);
          else runtime.placeMany([{at:prior.at,asset:prior.asset,orientation:prior.yaw,
            ...(prior.authoredRoof&&{authoredRoof:true})}],{allowAuthoredRoofs:true});

        }catch(rollbackError){
          blocked='Pack 3 storage rollback not verified; editing disabled: '+String(rollbackError);
        }
      }
      return {ok:false,reason:blocked||'Physical block edit rolled back: '+String(error?.message||error)};
    }
  }
  return Object.freeze({
    runtime,key,backupKey,mutate,placeMany,verifiedSnapshot,
    get blocked(){return blocked;},
    get lastSeenRaw(){return lastSeenRaw;},
    getAt:(x,y,z)=>runtime.get([x,y,z]),
    getId:(x,y,z)=>runtime.get([x,y,z])?.id??world.get(x,y,z),
    physicalShape:(x,y,z)=>runtime.readShape(x,y,z),
    raycast:(eye,direction,reach)=>runtime.target(eye,direction,reach)
  });
}
