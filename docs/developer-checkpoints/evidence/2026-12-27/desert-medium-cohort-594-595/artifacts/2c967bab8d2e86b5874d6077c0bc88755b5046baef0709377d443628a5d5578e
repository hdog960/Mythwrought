import {M8_MOUNTAIN_GENERATOR,VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR,WORLD_ASCENSION_GENERATOR,
  WORLD_ASCENSION_PEAKS_GENERATOR,WORLD_ASCENSION_SANDS_GENERATOR,WORLD_ASCENSION_WILDS_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR,WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR,WORLD_ASCENSION_OASIS_GENERATOR,WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR,WORLD_ASCENSION_LOST_TEMPLE_GENERATOR,WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR,WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR,WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR,usesMountainV8Terrain} from './environment-ground.mjs';
// MYTHWROUGHT v0.09 — recoverable, backwards-compatible edit-delta persistence.
// The original schema-1 JSON remains at the unchanged v0.02 per-seed key.
// A verified sidecar journal and a previous-good backup protect those bytes.
// This is still prototype localStorage, NOT the future IndexedDB save system.
import {VoxelWorld} from './voxel.mjs';
import {isMountainV8Material} from './manual-biomes/mountain-v8-materials.mjs';
import {worldSlotKey,LEGACY_WORLD_KEY,DEFAULT_WORLD_SEED,SELECTED_SEED_KEY} from './seeds.mjs';

export const SAVE_JOURNAL_SUFFIX='-integrity-v009';
export const SAVE_BACKUP_SUFFIX='-backup-v009';
export const SAVE_DAMAGED_SUFFIX='-damaged-v009';
export const MAX_IMPORT_BYTES=20*1024*1024;
export const authoredTerrainSlotKey=seed=>worldSlotKey(seed)+'-authored-terrain-v1';
export const settlementEarthworksPlanKey=seed=>worldSlotKey(seed)+'-settlement-earthworks-plan-v1';

export function isSettlementEarthworksSlot(storage,seed){
  const raw=storage.getItem(authoredTerrainSlotKey(seed));
  if(raw===null)return false;
  try{return JSON.parse(raw)?.kind==='settlement-earthworks-preview';}
  catch{return false;}
}

export function authoredTerrainSlotRecord(terrain){
  const {seed,generator,sites,version=1}=terrain;
  const earthworks=terrain.kind==='settlement-earthworks-preview'&&version===3;
  if(!Object.isFrozen(terrain)||!Number.isInteger(seed)||seed!==(seed|0)||!usesMountainV8Terrain(generator)||
     (!earthworks&&![1,2].includes(version))||!Array.isArray(sites)||!Object.isFrozen(sites)||
     sites.length!==(earthworks?1:version+1))
    throw Error('Invalid authored terrain reference');
  const sitePattern=new RegExp('^civ:surface-v1:'+seed+':-?\\d+:-?\\d+$');
  const references=sites.map(({site,sha256})=>{
    if(typeof site!=='string'||!sitePattern.test(site)||typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256))
      throw Error('Invalid authored terrain source');
    return {site,sha256};
  }).sort((a,b)=>a.site.localeCompare(b.site,'en'));
  if(new Set(references.map(({site})=>site)).size!==references.length)throw Error('Repeated authored terrain source');
  return JSON.stringify({version,seed,generator,sites:references,
    ...(earthworks?{kind:'settlement-earthworks-preview'}:{})});
}

export function assertAuthoredTerrainSlot(storage,seed,terrain){
  const expected=terrain===undefined?null:authoredTerrainSlotRecord(terrain);
  if((terrain!==undefined&&terrain.seed!==seed)||storage.getItem(authoredTerrainSlotKey(seed))!==expected)
    throw Error('Authored terrain source does not match the saved world slot');
  if(storage.getItem(settlementEarthworksPlanKey(seed))!==(terrain?.planBytes??null))
    throw Error('Settlement earthworks plan does not match the saved world slot');
}

export function saveFingerprint(raw){
  if(typeof raw!=='string')throw Error('Invalid save bytes');
  let h=2166136261;
  for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
// Keep one exact primary and one previous-good copy for physical construction.
export function saveConstructionPair(storage,{key,backupKey,previous,next,afterWrite,
  allowWritePrefix=false,staleSave,backupMismatch,primaryMismatch,rollbackUnverified}){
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
        const torn=allowWritePrefix&&slot.attempted&&!slot.confirmed&&typeof current==='string'&&current.length>0&&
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
        if(!slotsMatch())throw Error('Construction rollback readback mismatch');
      }
    }catch(rollback){
      const failure=new Error(rollbackUnverified+': '+rollback.message,{cause});
      failure.rollbackVerified=false;
      throw failure;
    }
    throw cause;
  }
}

export function parseWorldData(raw,seed){
  if(typeof raw!=='string'||raw.length>MAX_IMPORT_BYTES)throw Error('Invalid or oversized world data');
  const parsed=JSON.parse(raw);
  if(!parsed||!Array.isArray(parsed.edits))throw Error('Missing voxel edit deltas');
  const seen=new Set();
  for(const edit of parsed.edits){
    if(!Array.isArray(edit)||edit.length!==4)throw Error('Malformed voxel edit');
    const key=edit.slice(0,3).join(',');
    if(seen.has(key))throw Error('Duplicate voxel edit coordinates');
    seen.add(key);
  }
  const world=VoxelWorld.restore(parsed);
  if(seed!==undefined&&world.seed!==seed)throw Error('World seed mismatch; kept existing save');
  return world;
}
function readCandidate(raw,seed){
  if(raw===null)return null;
  try{return {world:parseWorldData(raw,seed),raw};}catch(error){return {error:String(error)};}
}
export function readWorldJournalRaw(raw,seed){
  const entry=JSON.parse(raw);
  if(!entry||entry.version!==1||entry.seed!==seed||typeof entry.raw!=='string'||
     entry.checksum!==saveFingerprint(entry.raw))throw Error('Journal checksum mismatch');
  return entry.raw;
}
function readJournal(raw,seed,verified){
  if(raw===null)return null;
  try{
    const saved=readWorldJournalRaw(raw,seed);
    // A journal with the exact bytes already restored in this operation
    // can share that world after its own integrity header is verified.
    const world=verified?.raw===saved?verified.world:parseWorldData(saved,seed);
    return {world,raw:saved};
  }catch(error){return {error:String(error)};}
}
export function loadWorldSafe(storage,seed){
  const key=worldSlotKey(seed);
  const primaryRaw=storage.getItem(key);
  const journalRaw=storage.getItem(key+SAVE_JOURNAL_SUFFIX);
  const backupRaw=storage.getItem(key+SAVE_BACKUP_SUFFIX);
  const primary=readCandidate(primaryRaw,seed);
  const journal=readJournal(journalRaw,seed,primary);
  // The verified write-ahead journal may be newer than a still-valid primary
  // when a quota/crash interrupts the final canonical write. Never silently
  // discard those edits: expose recovery without mutating either record.
  if(primary?.world){
    if(journal?.world&&journal.raw!==primary.raw)
      return {world:journal.world,source:'journal',recovered:true,
        warning:'Verified newer journal differs from primary; export a backup and SAVE to reconcile'};
    return {world:primary.world,source:'primary',recovered:false};
  }
  if(journal?.world)return {world:journal.world,source:'journal',recovered:true,
    warning:'Recovered from verified edit journal; export a backup'};
  const backup=readCandidate(backupRaw,seed);
  if(backup?.world)return {world:backup.world,source:'backup',recovered:true,
    warning:'Recovered previous good world backup; export and SAVE to repair'};
  if(primaryRaw!==null||journalRaw!==null||backupRaw!==null)
    throw Error('Saved world data is damaged. Existing data was NOT overwritten. Import a verified backup or choose another world.');
  if(seed===DEFAULT_WORLD_SEED){
    const legacy=readCandidate(storage.getItem(LEGACY_WORLD_KEY),seed);
    if(legacy?.world)return {world:legacy.world,source:'legacy',recovered:false};
    if(legacy?.error)throw Error('Legacy world data is damaged. Old data was NOT overwritten.');
  }
  return {world:new VoxelWorld(seed),source:'new',recovered:false};
}
// Candidate source-identity fence for V8 writes by THIS build only.
// Historical already-running code cannot be retroactively made to honor it.
// This is not a cross-store lock or a stale edit-generation protocol.
export function assertMountainV8WriteIdentity(storage,world){
  const terrain=world.base?.authoredTerrain??world.authoredTerrain;
  assertAuthoredTerrainSlot(storage,world.seed,terrain);
  const actual=world?.base?.generationProfile??world?.generationProfile;
  const generator=actual?.generator;
  const scoped=usesMountainV8Terrain(generator);
  if(!scoped){
    for(const id of world.edits?.values?.()??[])if(isMountainV8Material(id))
      throw Error('Dedicated Mountain V8 edits require V8 source identity');
  }
  const key=worldSlotKey(world.seed)+'-four-biomes-profile-v1';
  const raws=[storage.getItem(key),storage.getItem(key+'-journal')];
  if(!scoped&&!raws.some(raw=>typeof raw==='string'&&
    [M8_MOUNTAIN_GENERATOR,VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR,WORLD_ASCENSION_GENERATOR,
      WORLD_ASCENSION_PEAKS_GENERATOR,WORLD_ASCENSION_SANDS_GENERATOR,WORLD_ASCENSION_WILDS_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_GROUND_GENERATOR,WORLD_ASCENSION_FROSTBOUND_ATLAS_GENERATOR,WORLD_ASCENSION_SANDSTONE_ARCH_GENERATOR,WORLD_ASCENSION_OASIS_GENERATOR,WORLD_ASCENSION_DESERT_DISCOVERIES_GENERATOR,WORLD_ASCENSION_LOST_TEMPLE_GENERATOR,WORLD_ASCENSION_DESERT_CELESTIAL_GENERATOR,WORLD_ASCENSION_DESERT_MONUMENTS_GENERATOR,WORLD_ASCENSION_WILDS_CANOPIES_GENERATOR].some(id=>raw.includes(id))))return;
  if(!scoped||actual.seed!==world.seed)
    throw Error('V8 source identity mismatch; stale legacy writer refused');
  if(raws.some(raw=>raw===null))throw Error('V8 write requires both verified profile records');
  for(const raw of raws){
    const entry=JSON.parse(raw);
    if(entry?.version!==1||typeof entry.raw!=='string'||saveFingerprint(entry.raw)!==entry.checksum)
      throw Error('V8 profile write identity damaged');
    const p=JSON.parse(entry.raw);
    if(actual.version===2){
      const pin=actual.settlementEarthworks;
      if(!pin||typeof terrain?.planBytes!=='string'||pin.sha256!==terrain.sites?.[0]?.sha256||
         pin.site!==terrain.sites[0].site||JSON.stringify(p)!==JSON.stringify(actual))
        throw Error('V8 settlement earthworks write identity mismatch');
      continue;
    }
    if(Object.keys(p).sort().join(',')!=='generator,kind,seed,version'||
       p.kind!=='mythwrought-generation-profile'||p.version!==1||
       p.generator!==generator||p.seed!==world.seed)
      throw Error('V8 profile write identity mismatch');
  }
}

export function saveWorldSafe(storage,world,{select=true,allowReplaceCorrupt=false}={}){
  let key,raw,oldPrimary;
  try{
    assertMountainV8WriteIdentity(storage,world);
    key=worldSlotKey(world.seed);
    raw=JSON.stringify(world.save());
    const verified={world:parseWorldData(raw,world.seed),raw};
    oldPrimary=storage.getItem(key);
    // A verified write-ahead journal may contain edits that failed to reach
    // the canonical key. Refuse an unrelated save until those edits have been
    // explicitly recovered; otherwise the next journal write destroys them.
    const pendingJournal=readJournal(storage.getItem(key+SAVE_JOURNAL_SUFFIX),world.seed,verified);
    if(pendingJournal?.world&&pendingJournal.raw!==oldPrimary&&pendingJournal.raw!==raw)
      throw Error('Unreconciled verified journal contains different world edits; export/recover before saving');
    if(oldPrimary!==null&&oldPrimary!==raw){
      // If the old key is damaged, save the exact damaged bytes before any
      // repair; otherwise preserve the last verified canonical world.
      let preserved=oldPrimary,backupKey=key+SAVE_BACKUP_SUFFIX;
      try{parseWorldData(oldPrimary,world.seed);}
      catch(_){
        let recovered={recovered:false};
        try{recovered=loadWorldSafe(storage,world.seed);}
        catch(error){if(!allowReplaceCorrupt)throw error;}
        preserved=oldPrimary;
        backupKey=key+SAVE_DAMAGED_SUFFIX;
        // Explicit user-approved import may replace damaged bytes only after
        // writing and verifying a separate copy of those original bytes.
        if(!recovered.recovered&&!allowReplaceCorrupt)throw Error('Damaged save has no valid recovery');
      }
      // A damaged original must not overwrite an earlier damaged snapshot on
      // repeated recovery attempts; keep the first exact evidence intact.
      if(backupKey===key+SAVE_DAMAGED_SUFFIX){
        const existing=storage.getItem(backupKey);
        if(existing!==null&&existing!==preserved)throw Error('Prior damaged bytes already preserved; export before replacing');
      }
      storage.setItem(backupKey,preserved);
      if(storage.getItem(backupKey)!==preserved)throw Error('Backup could not be verified');
    }
    const record=JSON.stringify({version:1,seed:world.seed,checksum:saveFingerprint(raw),raw});
    storage.setItem(key+SAVE_JOURNAL_SUFFIX,record);
    if(storage.getItem(key+SAVE_JOURNAL_SUFFIX)!==record)throw Error('Save journal could not be verified');
    storage.setItem(key,raw);
    if(storage.getItem(key)!==raw)throw Error('Primary world write could not be verified');
    let warning='';
    if(select){
      try{
        storage.setItem(SELECTED_SEED_KEY,String(world.seed));
        if(storage.getItem(SELECTED_SEED_KEY)!==String(world.seed))throw Error('Selected seed not recorded');
      }catch(_){warning='World saved, but last-selected world preference did not persist';}
    }
    return {ok:true,warning};
  }catch(error){
    return {ok:false,reason:'World storage verification failed; existing save and backup were not deleted',
      detail:String(error)};
  }
}
export function importWorldData(text){
  if(typeof text!=='string'||text.length>MAX_IMPORT_BYTES)throw Error('Import too large or unreadable');
  const payload=JSON.parse(text);
  if(payload?.edits?.some(row=>Array.isArray(row)&&isMountainV8Material(row[3])))
    throw Error('Dedicated Mountain V8 materials require verified profile export');
  return parseWorldData(text);
}
