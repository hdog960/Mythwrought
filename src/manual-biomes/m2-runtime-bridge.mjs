// MYTHWROUGHT — manual four-biome M2 isolated runtime bridge CANDIDATE.
// Never imported by production main.mjs. No implicit opt-in or migration.
// One authoritative VoxelWorld base (legacy or profiled) under the SAME
// Pack2LiveWorld adapter used by player mesh, raycast, collision and editing.
import {VoxelWorld,withM8SaveReplay} from '../voxel.mjs';
import {worldSeedFromText} from '../seeds.mjs';
import {assertAuthoredTerrainSlot,loadWorldSafe,saveWorldSafe,importWorldData,parseWorldData,MAX_IMPORT_BYTES} from '../persistence.mjs';
import {Pack2LiveWorld,loadPack2LiveWorld,savePack2LiveWorld,
  pack2ExportBundle,pack2ImportBundle} from '../pack2-world.mjs';
import {FourRegionWorld,fourRegionProfile,FOUR_REGION_GENERATOR,
  M5_EXPERIMENTAL_GENERATOR,M6_BALANCED_GENERATOR,M7_ENVIRONMENT_GENERATOR,ENCHANTED_P2_GENERATOR,SNOW_P1_GENERATOR} from './profile-world.mjs';
import {loadFourRegionWorld,saveFourRegionWorld,readFourRegionProfile,
  exportFourRegionWorld,inspectFourRegionExport} from './profile-storage.mjs';

export const M2_WORLD_MODE=Object.freeze({
  OPEN:'open-existing',
  CREATE_FOUR:'create-new-four-biomes',
  CREATE_FOUR_V5:'create-new-four-biomes-experimental-v5',
  CREATE_BALANCED_V6:'create-new-balanced-five-biomes-v6',
  CREATE_ENVIRONMENT_V7:'create-new-environment-five-biomes-v7',
  CREATE_ENCHANTED_P2:'create-new-enchanted-p2',
  CREATE_SNOW_P1:'create-new-snow-p1',
  IMPORT_PROFILE:'import-verified-four-biome-profile'
});

/** Pure new-world selection gate. A settings menu can request this mode;
 * no selector may choose it implicitly from a missing save or edit count.
 * It does NOT check slot availability; activation does so again on write.
 */
export function planM2WorldChoice(seedText,mode=M2_WORLD_MODE.OPEN,
  {confirmed=false,generator=undefined}={}){
  const seed=worldSeedFromText(seedText);
  if(!Object.values(M2_WORLD_MODE).includes(mode))
    throw Error('Unsupported manual biome world choice');
  const fresh=mode!==M2_WORLD_MODE.OPEN;
  if(fresh&&confirmed!==true)
    throw Error('Biome-enabled NEW world requires explicit creator confirmation');
  if(mode!==M2_WORLD_MODE.IMPORT_PROFILE&&generator!==undefined)
    throw Error('Generator override requires inspected profile import');
  if(mode===M2_WORLD_MODE.IMPORT_PROFILE){
    // Inspection must pass before any storage mutation. Only the exact
    // generator identity from the source bundle may be written.
    const canonical=fourRegionProfile(seed,generator);
    return Object.freeze({seed,mode,confirmed:true,generator:canonical.generator});
  }
  return Object.freeze({seed,mode,confirmed:fresh});
}
function validChoice(c){
  if(!c||typeof c!=='object'||!Number.isInteger(c.seed)||
     c.seed!==(c.seed|0)||!Object.values(M2_WORLD_MODE).includes(c.mode))
    return false;
  const importing=c.mode===M2_WORLD_MODE.IMPORT_PROFILE;
  if(Object.keys(c).sort().join(',')!==
      (importing?'confirmed,generator,mode,seed':'confirmed,mode,seed'))
    return false;
  if(c.confirmed!==(c.mode!==M2_WORLD_MODE.OPEN))return false;
  if(importing){
    try{fourRegionProfile(c.seed,c.generator);}catch{return false;}
  }
  return true;
}

/** Candidate for the actual game's loadWorld() seam, not yet activated.
 * The public game must keep using its previous loader until the distinct
 * M2 integration approval. This returns the ACTUAL Pack2LiveWorld wrapper,
 * not the older read-only biome viewport or a second gameplay world.
 */
export function openM2World(storage,choice,{authoredTerrain}={}){
  if(!validChoice(choice))throw Error('Invalid/unconfirmed M2 world choice');
  const fresh=choice.mode!==M2_WORLD_MODE.OPEN;
  const newGenerator=choice.mode===M2_WORLD_MODE.CREATE_SNOW_P1?SNOW_P1_GENERATOR:
    choice.mode===M2_WORLD_MODE.CREATE_ENCHANTED_P2?ENCHANTED_P2_GENERATOR:
    choice.mode===M2_WORLD_MODE.CREATE_ENVIRONMENT_V7?
    M7_ENVIRONMENT_GENERATOR:choice.mode===M2_WORLD_MODE.CREATE_BALANCED_V6?
    M6_BALANCED_GENERATOR:choice.mode===M2_WORLD_MODE.CREATE_FOUR_V5?
    M5_EXPERIMENTAL_GENERATOR:choice.mode===M2_WORLD_MODE.IMPORT_PROFILE?
      choice.generator:FOUR_REGION_GENERATOR;
  const result=loadFourRegionWorld(storage,choice.seed,{
    enableNew:fresh,newGenerator,authoredTerrain
  });
  if(fresh&&(!result.created||result.mode!=='four-regions'||
     result.world.generationProfile.generator!==newGenerator))
    throw Error('New four-region world was not explicitly activated with its requested generator');
  const loaded=loadPack2LiveWorld(storage,result.world);
  if(!(loaded.world instanceof Pack2LiveWorld)||
     loaded.world.base!==result.world||
     loaded.world.seed!==choice.seed)throw Error('Pack2 base identity mismatch');
  const type=loaded.world.base instanceof FourRegionWorld?'four-regions':'legacy';
  if(type!==result.mode)throw Error('Biome profile/engine mismatch');
  return Object.freeze({
    world:loaded.world,base:result.world,mode:type,source:result.source,
    created:Boolean(result.created),
    recovered:Boolean(result.recovered||loaded.recovered),
    warning:loaded.warning||''
  });
}
/** Existing gameplay saves Pack 2 first, then canonical schema-1 edits.
 * The same order is used here with profile-aware base save and read-back.
 * If either step fails, do not pretend an atomic success: surface a FAILED
 * result including whether a sidecar write may already have completed.
 */
export function saveM2World(storage,world,{select=true,allowReplaceCorrupt=false,includeReadback=false}={}){
  // Ordinary current-profile saves only. Explicit recovery/import and all
  // historical generators keep the original cold validation path.
  const operation=()=>saveM2WorldOriginal(storage,world,{select,allowReplaceCorrupt,includeReadback});
  return !allowReplaceCorrupt&&Object.getPrototypeOf(world?.base??{})===FourRegionWorld.prototype?
    withM8SaveReplay(world.base,operation):operation();
}
function saveM2WorldOriginal(storage,world,{select,allowReplaceCorrupt,includeReadback}){
  if(!(world instanceof Pack2LiveWorld)||
     !(world.base instanceof VoxelWorld)||world.seed!==world.base.seed)
    throw Error('Expected real Pack2LiveWorld with VoxelWorld base');
  const profiled=world.base instanceof FourRegionWorld;
  const {authoredTerrain}=world.base;
  assertAuthoredTerrainSlot(storage,world.seed,authoredTerrain);
  const metadata=readFourRegionProfile(storage,world.seed);
  if(profiled&&!metadata)throw Error('Missing biome profile: save refused');
  if(profiled&&JSON.stringify(metadata.profile)!==
      JSON.stringify(world.base.generationProfile))
    throw Error('Biome profile mismatch: save refused');
  if(!profiled&&metadata)throw Error('Refusing legacy save over profiled world');
  const p2=savePack2LiveWorld(storage,world);
  if(!p2.ok)return Object.freeze({ok:false,stage:'pack2',
    partialCommit:false,reason:p2.reason});
  let base;
  // The combined reopen below verifies both profile-aware terrain and Pack 2.
  // Reuse that verification for the normal save instead of restoring terrain twice.
  try{base=profiled?saveFourRegionWorld(storage,world.base,{select,allowReplaceCorrupt,deferReloadVerification:!allowReplaceCorrupt}):
    saveWorldSafe(storage,world,{select,allowReplaceCorrupt});}
  catch(e){return Object.freeze({ok:false,stage:'base',
    partialCommit:!p2.unchanged,reason:String(e)});}
  if(!base?.ok)return Object.freeze({ok:false,stage:'base',
    partialCommit:!p2.unchanged,reason:base?.detail||base?.reason||'Save failed'});
  let reopened;
  try{
    reopened=openM2World(storage,planM2WorldChoice(String(world.seed)),{authoredTerrain});
    if(JSON.stringify(reopened.world.save())!==JSON.stringify(world.save())||
       JSON.stringify(reopened.world.pack2Snapshot())!==
       JSON.stringify(world.pack2Snapshot())||
       reopened.mode!==(profiled?'four-regions':'legacy'))
      throw Error('Saved profile/Pack2/edits differ on verified reload');
  }catch(e){return Object.freeze({ok:false,stage:'verify',
    partialCommit:true,reason:String(e)});}
  return Object.freeze({ok:true,mode:profiled?'four-regions':'legacy',
    pack2Unchanged:Boolean(p2.unchanged),...(includeReadback?{reopened}:{})});
}

/** Profile-bearing export is NEVER silently flattened to plain schema-1.
 * Include Pack2 physical shapes even when empty, and validate on inspection.
 * This candidate does not commit imports; existing production IMPORT, vault
 * and mirror code must be upgraded or gated before M2 is integrated.
 */
export function exportM2World(world){
  if(!(world instanceof Pack2LiveWorld)||!(world.base instanceof VoxelWorld))
    throw Error('Invalid M2 export world');
  if(world.base instanceof FourRegionWorld){
    const bundle=JSON.parse(exportFourRegionWorld(world.base));
    return JSON.stringify({...bundle,pack2:world.pack2Snapshot()});
  }
  return JSON.stringify(pack2ExportBundle(world));
}
export function inspectM2WorldExport(raw,{authoredTerrain}={}){
  if(typeof raw!=='string'||raw.length>20*1024*1024)
    throw Error('Invalid or oversized M2 world export');
  const record=JSON.parse(raw);
  if(!record||typeof record!=='object'||Array.isArray(record))
    throw Error('Malformed world export');
  if(record.kind==='mythwrought-four-biomes-export'){
    const hasReference=record.version===2&&Object.hasOwn(record,'authoredTerrain');
    const fields=hasReference?'authoredTerrain,kind,pack2,profile,version,world':'kind,pack2,profile,version,world';
    if(Object.keys(record).sort().join(',')!==fields)
      throw Error('Incomplete biome export: profile and Pack 2 required');
    const {pack2,...baseBundle}=record;
    const base=inspectFourRegionExport(JSON.stringify(baseBundle),{authoredTerrain});
    const world=pack2ImportBundle({pack2},base);
    return Object.freeze({mode:'four-regions',world,seed:base.seed});
  }
  if(Object.hasOwn(record,'profile')||Object.hasOwn(record,'kind'))
    throw Error('Profile-bearing export cannot be treated as legacy');
  if(authoredTerrain!==undefined)throw Error('Legacy portable save lacks an authored terrain reference');
  const base=importWorldData(raw),world=pack2ImportBundle(record,base);
  return Object.freeze({mode:'legacy',world,seed:base.seed});
}

export function inspectSnapshotWorld(raw,seed,{authoredTerrain,resolveAuthoredTerrain}={}){
  if(typeof raw!=='string'||raw.length>MAX_IMPORT_BYTES)throw Error('Snapshot is invalid or oversized');
  const record=JSON.parse(raw);
  if(record?.kind!=='mythwrought-four-biomes-export'){
    if(record&&(Object.hasOwn(record,'profile')||Object.hasOwn(record,'kind')))
      throw Error('Unsupported snapshot profile');
    if(authoredTerrain!==undefined)throw Error('Legacy snapshot lacks an authored terrain reference');
    const world=importWorldData(raw);
    if(seed!==undefined&&seed!==world.seed)throw Error('Snapshot world seed mismatch');
    return world;
  }
  const terrain=authoredTerrain??(record.version===2?resolveAuthoredTerrain?.(record.profile?.seed):undefined);
  const {world}=inspectM2WorldExport(raw,{authoredTerrain:terrain});
  if(seed!==undefined&&seed!==world.seed)throw Error('Snapshot world seed mismatch');
  return world;
}
