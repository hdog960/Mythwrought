/**
 * Separate, checksummed Pack 5 builder storage. NEVER writes schema-1 world
 * keys or silently overwrites damaged source data. This sidecar is not a world
 * save, not a numeric ID registry, and not a migration of old player edits.
 */
import {PACK5_BUILDER_SIDECAR,PACK5_BUILDER_MAX_INSTANCES} from './construction-layer.mjs';
import {saveFingerprint} from '../persistence.mjs';
import {pack5SidecarKey} from '../seeds.mjs';
export {pack5SidecarKey};
export const PACK5_MAX_SIDECAR_BYTES=2*1024*1024;
function parseRaw(raw,seed){
  if(typeof raw!=='string'||raw.length>PACK5_MAX_SIDECAR_BYTES)throw Error('Damaged or oversized Pack 5 sidecar');
  const data=JSON.parse(raw);
  if(!data||data.format!==PACK5_BUILDER_SIDECAR||data.seed!==seed||data.schema!==undefined||
      !Array.isArray(data.entries)||data.entries.length>PACK5_BUILDER_MAX_INSTANCES)
    throw Error('Invalid Pack 5 sidecar envelope');
  return data;
}
function readJournal(raw,seed){
  const journal=JSON.parse(raw);
  if(!journal||journal.version!==1||journal.seed!==seed||typeof journal.raw!=='string'||
      journal.checksum!==saveFingerprint(journal.raw))throw Error('Pack 5 sidecar checksum mismatch');
  parseRaw(journal.raw,seed);
  return journal.raw;
}
function readSavedSlots(storage,layer){
  if(!storage||typeof storage.getItem!=='function'||!layer||!Number.isSafeInteger(layer.seed))
    throw Error('Invalid Pack 5 sidecar loader');
  const key=pack5SidecarKey(layer.seed);
  return [storage.getItem(key),storage.getItem(key+'.journal'),storage.getItem(key+'.backup')];
}
function loadSavedSlots([primary,journal,backup],layer,{restore=doc=>layer.restore(doc)}={}){
  if(primary===null&&journal===null&&backup===null)return {source:'new',recovered:false,count:layer.count()};
  const errors=[];
  const entries=[];
  if(journal!==null){try{entries.push({source:'journal',raw:readJournal(journal,layer.seed)});}catch(e){errors.push(String(e));}}
  if(primary!==null){try{parseRaw(primary,layer.seed);entries.push({source:'primary',raw:primary});}catch(e){errors.push(String(e));}}
  if(backup!==null){try{parseRaw(backup,layer.seed);entries.push({source:'backup',raw:backup});}catch(e){errors.push(String(e));}}
  for(const entry of entries){
    try{
      restore(parseRaw(entry.raw,layer.seed));
      return {source:entry.source,recovered:entry.source!=='primary'||(journal!==null&&entry.raw!==primary),
        count:layer.count()};
    }catch(e){errors.push(String(e));}
  }
  throw Error('Stored Pack 5 construction is damaged or unsupported; no saved bytes changed: '+errors.join('; ').slice(0,200));
}
export function loadPack5SidecarSafe(storage,layer,options){
  return loadSavedSlots(readSavedSlots(storage,layer),layer,options);
}
/**
 * Explicit sidecar import. Does not modify schema-1 saves or another pack.
 * Input is validated against the physical fixture before touching storage.
 */
function importLayer(layer,raw,save,{confirmReplace=false,playerBox=null}={}){
  if(confirmReplace!==true)throw Error('Explicit Pack 5 import confirmation required');
  if(!layer||!Number.isSafeInteger(layer.seed))throw Error('Invalid Pack 5 import layer');
  const incoming=parseRaw(raw,layer.seed);
  const previous=layer.snapshot();
  try{
    layer.restore(incoming);
    if(playerBox!==null&&layer.collidesPack5(playerBox))
      throw Error('Imported Pack 5 layout overlaps the player');
    const result=save();
    return {...result,imported:true};
  }catch(error){
    if(error.rollbackVerified!==false)layer.restore(previous);
    throw error;
  }
}
export function importPack5SidecarSafe(storage,layer,raw,options){
  return importLayer(layer,raw,()=>savePack5SidecarSafe(storage,layer),options);
}
const replacedSidecar='Pack 5 furnishing save changed outside this session; reload before editing';
function writeSavedSlots(storage,layer,expected,afterWrite,{recoveredJournal=false}={}){
  if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||
     !layer||!Number.isSafeInteger(layer.seed))throw Error('Invalid Pack 5 sidecar saver');
  const key=pack5SidecarKey(layer.seed),raw=JSON.stringify(layer.snapshot());
  parseRaw(raw,layer.seed);
  const slots=readSavedSlots(storage,layer);
  if(expected&&slots.some((bytes,index)=>bytes!==expected[index]))throw Error(replacedSidecar);
  const journalKey=key+'.journal',backupKey=key+'.backup',
    [old,previousJournal,previousBackup]=slots;
  if(old!==null)parseRaw(old,layer.seed);
  let previousGood=old;
  if(previousJournal!==null){
    const pending=readJournal(previousJournal,layer.seed);
    if(pending!==old&&pending!==raw){
      if(!recoveredJournal)throw Error('Unreconciled Pack 5 sidecar journal: export before replacing');
      // The current mount physically restored this exact journal. Keep that
      // accepted image available if the next edit's primary is interrupted.
      previousGood=pending;
    }
  }
  const before=new Map([[key,old],[journalKey,previousJournal],[backupKey,previousBackup]]);
  const touched=new Map();
  function write(item,value){
    if(storage.getItem(item)!==before.get(item))throw Error(replacedSidecar);
    touched.set(item,value);
    storage.setItem(item,value);
    if(storage.getItem(item)!==value)throw Error('Pack 5 storage readback failed');
  }
  try{
    if(previousGood!==null&&previousGood!==raw)write(backupKey,previousGood);
    const record=JSON.stringify({version:1,seed:layer.seed,checksum:saveFingerprint(raw),raw});
    write(journalKey,record);
    write(key,raw);
    const saved=[raw,record,previousGood!==null&&previousGood!==raw?previousGood:previousBackup];
    if(afterWrite){
      afterWrite();
      if(readSavedSlots(storage,layer).some((bytes,index)=>bytes!==saved[index]))throw Error(replacedSidecar);
    }
    return {saved,
      result:{ok:true,seed:layer.seed,count:layer.count(),bytes:raw.length}};
  }catch(cause){
    // Without compensation, a successful journal followed by a failed primary
    // silently reappears after reload despite the game reporting a rollback.
    let rollbackVerified=true;
    if(touched.size)try{
      // A later writer may have selected the same backup bytes. Check the
      // entire slot group before compensating any one slot.
      for(const [item,value] of before){
        const current=storage.getItem(item);
        if(current!==value&&(!touched.has(item)||current!==touched.get(item)))
          throw Error('Unexpected external/uncertain sidecar during rollback');
      }
      for(const [item,attempted] of [...touched].reverse()){
        const value=before.get(item),current=storage.getItem(item);
        if(current===value)continue;
        if(current!==attempted)throw Error('Unexpected external/uncertain sidecar during rollback');
        if(value===null){
          if(typeof storage.removeItem!=='function')throw Error('No removal support');
          storage.removeItem(item);
        }else storage.setItem(item,value);
        if(storage.getItem(item)!==value)throw Error('Rollback readback mismatch');
      }
    }catch{rollbackVerified=false;}
    const error=new Error(rollbackVerified?
      'Pack 5 save failed; previous sidecar and journal verified intact':
      'Pack 5 save interrupted; journal recovery uncertain. Export current session.');
    error.rollbackVerified=rollbackVerified;
    error.cause=cause;
    throw error;
  }
}
export function savePack5SidecarSafe(storage,layer){
  return writeSavedSlots(storage,layer).result;
}

// Bind the live layer to the exact three slots used during loading or published
// by its own last verified write. Recoverable journals may differ from primary.
// A synchronous redraw can participate in the write before its generation is accepted.
export function mountPack5SidecarStorage(storage,layer,options){
  let expected=readSavedSlots(storage,layer);
  const load=loadSavedSlots(expected,layer,options);
  let recoveredJournal=load.source==='journal'&&load.recovered;
  const save=afterWrite=>{
    const {saved,result}=writeSavedSlots(storage,layer,expected,afterWrite,{recoveredJournal});
    expected=saved;
    recoveredJournal=false;
    return result;
  };
  return Object.freeze({load,save,importJson:(raw,options)=>importLayer(layer,raw,save,options)});
}
