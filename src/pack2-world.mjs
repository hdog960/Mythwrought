import {fittedBearingRuntime as fit} from './civilization/fitted-bearing-runtime.mjs';
import {sourceLocalReserved} from './civilization/combined-source-local-fixtures.mjs';
import {markMobSourceMutation} from './mobs/source-edit-epoch.mjs';
// Creator-authorized Block Pack 2 opt-in editable overlay.
// Legacy VoxelWorld and schema-1 saves remain byte-for-byte unchanged.
// New candidate cells are written to a separate checksummed per-seed sidecar;
// corrupted existing data is NEVER silently replaced, reset or migrated.
import {VoxelWorld,BLOCK,CHUNK_SIZE,worldKey} from './voxel.mjs';
import {WORLD_MIN_Y} from './depth.mjs';
import {PHYSICAL_MAX_Y,runtimeSectionForY,UpperIndexedMap} from './world-height.mjs';
import {worldSlotKey} from './seeds.mjs';
import {saveFingerprint,assertMountainV8WriteIdentity} from './persistence.mjs';
import {isPack2LiveId,pack2NormalizeState} from './pack2-integration.mjs';
import {openNaturalSpillway} from './liquids/water/natural-spillway.mjs';

export const PACK2_SIDECAR_SUFFIX='-pack2-live-v1';
const JOURNAL='-journal',BACKUP='-backup',MAX_CELLS=50000;
const coord=(x,y,z)=>x+','+y+','+z;
// This index is transient: it is rebuilt from each validated sidecar and
// never becomes part of the schema-1 or Pack 2 save representation.
const waterBucket=(x,y,z)=>Math.floor(x/CHUNK_SIZE)+','+
  Math.floor(z/CHUNK_SIZE)+','+runtimeSectionForY(y);
const sortCells=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
const within=(x,y,z)=>[x,y,z].every(Number.isSafeInteger)&&
  y>=WORLD_MIN_Y&&y<=PHYSICAL_MAX_Y;
const isExactState=(id,state)=>{
  if(!state||typeof state!=='object'||Array.isArray(state)||state.falling===true)return false;
  let canonical;try{canonical=pack2NormalizeState(id,state)}catch{return false}
  return Object.keys(canonical).sort().join(',')===Object.keys(state).sort().join(',')&&
    Object.entries(canonical).every(([k,v])=>state[k]===v);
};
export class Pack2LiveWorld{
  constructor(base,records=[]){
    if(!(base instanceof VoxelWorld))throw new TypeError('Expected actual production VoxelWorld');
    this.base=base;this.seed=base.seed;this.edits=base.edits;
    this.rotations=base.rotations;
    this.pack2Cells=new UpperIndexedMap();this._pack2WaterBuckets=new Map();
    this.nextPack2State=null;
    if(!Array.isArray(records)||records.length>MAX_CELLS)throw new TypeError('Invalid Pack 2 records');
    for(const row of records){
      if(!Array.isArray(row)||row.length!==5)throw new TypeError('Bad candidate row');
      const [x,y,z,id,state]=row;
      if(!within(x,y,z)||!isPack2LiveId(id)||!isExactState(id,state)||
          base.get(x,y,z)!==BLOCK.AIR)throw new TypeError('Unsafe Pack 2 overlay');
      const key=coord(x,y,z);
      if(this.pack2Cells.has(key))throw new TypeError('Duplicate Pack 2 coordinates');
      const accepted=Object.freeze({...state});
      this.pack2Cells.set(key,accepted);
      this._updateWaterBucket(key,null,accepted);
    }
    const spillway=base.celestialFrontierSpillway;
    if(spillway){
      const bed=spillway.bed,support=base.naturalAndLandmarkBlock(...bed);
      const covered=cell=>this.pack2Cells.has(coord(...cell))||this.pack3Runtime?.get?.(cell)||
        this.manual14Layer?.get?.(cell)||this.pack5Layer?.cell?.(cell);
      this._naturalSpillway=openNaturalSpillway(spillway,{
        canDrawSource:()=>base.get(...bed)===support&&!base.edits.has(worldKey(...bed))&&!covered(bed),
        isClear:cell=>base.get(...cell)===BLOCK.AIR&&!covered(cell),
      });
    }
  }
  advanceNaturalWater(seconds){
    if(!this._naturalSpillway)return null;
    const changed=this._naturalSpillway.advance(seconds);
    if(changed.length)markMobSourceMutation(this);
    return changed;
  }
  // Update only the small chunk/section bucket touched by an actual water
  // placement. Replacing an existing water state preserves insertion order.
  _updateWaterBucket(key,previous,next){
    if(previous?.id!==76&&next?.id!==76)return;
    const [x,y,z]=key.split(',').map(Number),bucket=waterBucket(x,y,z);
    let entries=this._pack2WaterBuckets.get(bucket);
    if(previous?.id===76&&next?.id!==76){
      entries?.delete(key);
      if(entries&&!entries.size)this._pack2WaterBuckets.delete(bucket);
      return;
    }
    if(next?.id===76){
      if(!entries){entries=new Map();this._pack2WaterBuckets.set(bucket,entries);}
      entries.set(key,next);
    }
  }
  pack2WaterSectionEntries(cx,cz,section){
    if(![cx,cz,section].every(Number.isInteger)||section>15)
      throw new TypeError('Invalid Pack 2 water chunk');
    const placed=this._pack2WaterBuckets.get(cx+','+cz+','+section)?.entries()??[];
    if(section>0&&this._naturalSpillway)return [...placed,...this._naturalSpillway.entries(cx,cz,section)];
    if(section!==0||!this.base.environmentOasisWaterEntries)return placed;
    return [...placed,...this.base.environmentOasisWaterEntries(cx,cz)];
  }
  get biomeCellCount(){return this.base.biomeCellCount;}
  rotationAt(x,y,z){return this.base.rotationAt(x,y,z);}
  get(x,y,z){return this.pack2Cells.get(coord(x,y,z))?.id??this._naturalSpillway?.state(x,y,z)?.id??this.base.get(x,y,z);}
  // Existing subsystems call these pure, production-authentic voxel helpers.
  legacyBlockAt(...args){return this.base.legacyBlockAt(...args);}
  naturalAndLandmarkBlock(...args){return this.base.naturalAndLandmarkBlock(...args);}
  getPack2State(x,y,z){
    return this.pack2Cells.get(coord(x,y,z))??this._naturalSpillway?.state(x,y,z)??this.base.environmentWaterState?.(x,y,z)??null;
  }
  set(x,y,z,id,rotation=0){
    if(fit.hingeAt(this,x,y,z)||sourceLocalReserved(this,x,y,z))return false;
    if(!within(x,y,z)||!Number.isInteger(id)||
       !Number.isInteger(rotation)||rotation<0||rotation>3)return false;
    const key=coord(x,y,z),previous=this.pack2Cells.get(key);
    // The shared live game places manual Packs 1, 3, 4 and 5 as physical
    // source-owned sidecars, not legacy full-cube IDs. Do not allow the
    // lower-level Pack2 setter to bypass the verified Builder AI overlap gate.
    // Existing Pack2 cells can still be mined/updated by their owner.
    if(id!==BLOCK.AIR&&!previous){
      const at=[x,y,z];
      if(this.manual14Layer?.get?.(at)||this.pack3Runtime?.get?.(at)||
         this.pack5Layer?.cell?.(at))return false;
    }
    if(isPack2LiveId(id)){
      if(rotation!==0||this.base.get(x,y,z)!==BLOCK.AIR)return false;
      const requested=this.nextPack2State?.id===id?this.nextPack2State:null;
      let state;try{state=pack2NormalizeState(id,requested??{})}catch{return false}
      if(state.falling||!previous&&this.pack2Cells.size>=MAX_CELLS)return false;
      markMobSourceMutation(this);
      this.pack2Cells.set(key,state);
      this._updateWaterBucket(key,previous,state);
      return true;
    }
    // All non-Pack-2 block validation, high numeric biome IDs and rotation
    // ownership remain in the authoritative modern production VoxelWorld.
    if(previous){
      // Removing an overlay is NOT a terrain mutation; its underlying air
      // (including an explicit existing AIR edit) stays untouched.
      if(id===BLOCK.AIR){
        markMobSourceMutation(this);
        this.pack2Cells.delete(key);this._updateWaterBucket(key,previous,null);
        return true;
      }
      if(!this.base.set(x,y,z,id,rotation))return false;
      markMobSourceMutation(this);
      this.pack2Cells.delete(key);this._updateWaterBucket(key,previous,null);
      return true;
    }
    return this.base.set(x,y,z,id,rotation);
  }
  placePack2(x,y,z,id,state){
    if(!isPack2LiveId(id)||!within(x,y,z)||this.base.get(x,y,z)!==BLOCK.AIR)return false;
    const norm=pack2NormalizeState(id,state);
    const old=this.nextPack2State;
    try{this.nextPack2State=norm;return this.set(x,y,z,id)}
    finally{this.nextPack2State=old;}
  }
  updatePack2State(x,y,z,state){
    if(sourceLocalReserved(this,x,y,z))return false;
    const key=coord(x,y,z),prior=this.pack2Cells.get(key);
    if(!prior)return false;
    const normalized=pack2NormalizeState(prior.id,state);
    if(normalized.falling||!fit.hingeChange(this,prior,normalized))return false;
    markMobSourceMutation(this);
    this.pack2Cells.set(key,normalized);
    this._updateWaterBucket(key,prior,normalized);
    return true;
  }
  // Dedicated sidecar ONLY. The old production save format is not widened.
  save(){return this.base.save();}
  pack2Snapshot(){
    return {kind:'mythwrought-pack2-overlay',version:1,seed:this.seed,
      cells:[...this.pack2Cells.entries()].map(([cell,s])=>
        [...cell.split(',').map(Number),s.id,{...s}]).sort(sortCells)};
  }
}
export function validatePack2Snapshot(value,base){
  if(!value||typeof value!=='object'||Array.isArray(value)||
    Object.keys(value).sort().join(',')!=='cells,kind,seed,version'||
    value.kind!=='mythwrought-pack2-overlay'||value.version!==1||
    !Number.isSafeInteger(value.seed)||value.seed!==base.seed||!Array.isArray(value.cells)||
    value.cells.length>MAX_CELLS)throw new TypeError('Unrecognized Pack 2 save sidecar');
  return new Pack2LiveWorld(base,value.cells);
}
export function pack2StorageKey(seed){return worldSlotKey(seed)+PACK2_SIDECAR_SUFFIX;}
const pack2SaveKeys=seed=>{
  const key=pack2StorageKey(seed);
  return [key,key+JOURNAL,key+BACKUP];
};
export function readPack2SaveGeneration(storage,seed){
  return new Map(pack2SaveKeys(seed).map(key=>[key,storage.getItem(key)]));
}
function readSnapshot(raw,base){
  if(raw===null)return null;
  try{const snapshot=JSON.parse(raw);return {raw,world:validatePack2Snapshot(snapshot,base)}}
  catch(error){return {error:String(error)}}
}
function readJournal(raw,base){
  if(raw===null)return null;
  try{
    const j=JSON.parse(raw);
    if(!j||j.version!==1||j.seed!==base.seed||typeof j.raw!=='string'||
       j.checksum!==saveFingerprint(j.raw))throw Error('Pack 2 journal checksum mismatch');
    const out=readSnapshot(j.raw,base);
    if(!out?.world)throw Error('Invalid candidate journal sidecar');
    return out;
  }catch(error){return {error:String(error)}}
}
export function loadPack2LiveWorld(storage,base){
  const key=pack2StorageKey(base.seed),primary=readSnapshot(storage.getItem(key),base);
  const journal=readJournal(storage.getItem(key+JOURNAL),base);
  if(primary?.world){
    if(journal?.world&&journal.raw!==primary.raw)
      return {world:journal.world,recovered:true,
        warning:'Pack 2 verified pending journal restored; export an independent backup'};
    return {world:primary.world,recovered:false,warning:''};
  }
  if(journal?.world)return {world:journal.world,recovered:true,
    warning:'Pack 2 recovered verified sidecar journal'};
  const backup=readSnapshot(storage.getItem(key+BACKUP),base);
  if(backup?.world)return {world:backup.world,recovered:true,
    warning:'Pack 2 recovered previous-good sidecar backup'};
  if(primary!==null||journal!==null||backup!==null)
    throw Error('Pack 2 sidecar is damaged. Existing bytes were NOT overwritten; restore from a verified backup.');
  return {world:new Pack2LiveWorld(base),recovered:false,warning:''};
}
export function savePack2LiveWorld(storage,world){
  try{
    if(!(world instanceof Pack2LiveWorld))throw Error('Expected live Pack 2 overlay world');
    assertMountainV8WriteIdentity(storage,world);
    const key=pack2StorageKey(world.seed);
    const raw=JSON.stringify(world.pack2Snapshot());
    // No eager changes to preexisting worlds without Pack 2 objects.
    if(!world.pack2Cells.size&&storage.getItem(key)===null&&
       storage.getItem(key+JOURNAL)===null)return {ok:true,unchanged:true};
    const verify=readSnapshot(raw,world.base);
    if(!verify?.world)throw Error('New Pack 2 data failed validation');
    const prior=storage.getItem(key),pendingRaw=storage.getItem(key+JOURNAL);
    const pending=readJournal(pendingRaw,world.base);
    // A damaged journal may be the last surviving evidence of construction.
    // A routine save must never erase it, even when the primary is absent or
    // otherwise valid. Explicit backup/restore is a separate user decision.
    if(pending?.error)throw Error('Refusing overwrite of damaged Pack 2 journal');
    if(pending?.world&&pending.raw!==prior&&pending.raw!==raw)
      throw Error('A newer uncommitted Pack 2 journal must be recovered first');
    if(prior!==null&&prior!==raw){
      const old=readSnapshot(prior,world.base);
      if(!old?.world)throw Error('Refusing overwrite of damaged Pack 2 primary');
      const backupRaw=storage.getItem(key+BACKUP);
      if(backupRaw!==null&&!readSnapshot(backupRaw,world.base)?.world)
        throw Error('Refusing overwrite of damaged Pack 2 previous-good backup');
      storage.setItem(key+BACKUP,prior);
      if(storage.getItem(key+BACKUP)!==prior)throw Error('Pack 2 backup verification failed');
    }
    const record=JSON.stringify({version:1,seed:world.seed,raw,checksum:saveFingerprint(raw)});
    storage.setItem(key+JOURNAL,record);
    if(storage.getItem(key+JOURNAL)!==record)throw Error('Pack 2 journal verification failed');
    storage.setItem(key,raw);
    if(storage.getItem(key)!==raw)throw Error('Pack 2 primary verification failed');
    return {ok:true,unchanged:prior===raw};
  }catch(error){return {ok:false,reason:String(error)};}
}
// Live construction also depends on the rebuilt geometry. Restore the exact
// three owner slots if that combined action fails without a competing save.
export function savePack2LiveWorldWithRebuild(storage,world,rebuild,{expectedGeneration,canWrite=()=>true}={}){
  const keys=pack2SaveKeys(world.seed);
  const observe=()=>readPack2SaveGeneration(storage,world.seed);
  const matches=image=>keys.every(slot=>storage.getItem(slot)===image.get(slot));
  const requireAuthority=()=>{
    if(canWrite()!==true)throw Error('Pack 2 save authority expired');
  };
  const attempted=new Map();
  let before;
  try{
    before=observe();
    if(expectedGeneration&&keys.some(slot=>before.get(slot)!==expectedGeneration.get(slot)))
      return {ok:false,reason:'Pack 2 save changed before placement',rollbackVerified:false};
    requireAuthority();
    const expected=new Map(before);
    const port={
      getItem:slot=>storage.getItem(slot),
      setItem(slot,bytes){
        requireAuthority();
        if(!expected.has(slot)||!matches(expected))throw Error('Pack 2 save changed during placement');
        attempted.set(slot,bytes);
        storage.setItem(slot,bytes);
        expected.set(slot,bytes);
      },
    };
    const result=savePack2LiveWorld(port,world);
    if(!result.ok)throw Error(result.reason);
    requireAuthority();
    rebuild();
    requireAuthority();
    if(!matches(expected))throw Error('Pack 2 save changed during placement');
    return result;
  }catch(error){
    if(!before)return {ok:false,reason:String(error),rollbackVerified:false};
    let rollbackVerified=false;
    try{
      const observed=observe();
      if(keys.every(slot=>observed.get(slot)===before.get(slot)||observed.get(slot)===attempted.get(slot))){
        for(const slot of [...attempted.keys()].reverse()){
          const previous=before.get(slot);
          if(observed.get(slot)===previous)continue;
          requireAuthority();
          if(!matches(observed))throw Error('Pack 2 save changed during rollback');
          if(previous===null)storage.removeItem(slot);
          else storage.setItem(slot,previous);
          observed.set(slot,previous);
        }
        rollbackVerified=matches(before);
      }
    }catch{ /* An unverified recovery requires a reload. */ }
    return {ok:false,reason:String(error),rollbackVerified};
  }
}
export function pack2ExportBundle(world){
  if(!(world instanceof Pack2LiveWorld))throw TypeError('Expected Pack 2 world');
  return {...world.save(),pack2:world.pack2Snapshot()};
}
export function pack2ImportBundle(payload,base){
  if(!payload||!Object.prototype.hasOwnProperty.call(payload,'pack2'))
    return new Pack2LiveWorld(base);
  return validatePack2Snapshot(payload.pack2,base);
}
