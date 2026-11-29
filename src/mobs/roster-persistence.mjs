import { saveFingerprint } from '../persistence.mjs';
import { MobEngine } from './engine.mjs';
import { BehaviorController } from './behavior.mjs';
import { MobCombat } from './combat.mjs';
import { CompanionManager } from './companion.mjs';
import { AnimalInteractions } from './animal-interactions.mjs';
import {restoreDungeonEngine} from '../age-of-integration/dungeon-engine-recovery.mjs';

const SCHEMA = 1;
const MAX_LENGTH = 256_000;

export function serializeRoster({engine,companions,animals,creativeSpawnIds=[]}) {
  if(!Array.isArray(creativeSpawnIds)||creativeSpawnIds.length>32||
      new Set(creativeSpawnIds).size!==creativeSpawnIds.length||
      creativeSpawnIds.some(id=>typeof id!=='string'||id.length>64))
    throw TypeError('Invalid Creative creature ownership');
  const state={
    engine:engine.checkpoint(), companions:companions.checkpoint(), tamed:animals.checkpoint()
  };
  const live=new Set(state.engine.entities.map(mob=>mob.id));
  if(creativeSpawnIds.some(id=>!live.has(id)))throw TypeError('Stale Creative creature identity');
  // Do not change bytes/schema for existing non-Creative snapshots.
  if(creativeSpawnIds.length)state.creativeSpawnIds=[...creativeSpawnIds].sort();
  const payload = JSON.stringify(state);
  const text=JSON.stringify({schema:SCHEMA,payload,checksum:saveFingerprint(payload)});
  if (text.length>MAX_LENGTH) throw RangeError('Mob snapshot exceeds staging bounds');
  return text;
}

function decodeRoster(text) {
  if (typeof text!=='string' || text.length>MAX_LENGTH) throw TypeError('Invalid mob snapshot size');
  const envelope=JSON.parse(text);
  if (envelope?.schema!==SCHEMA) throw TypeError('Unsupported mob snapshot schema');
  if (typeof envelope.payload!=='string' || envelope.checksum!==saveFingerprint(envelope.payload))
    throw TypeError('Invalid mob snapshot checksum');
  const snapshot=JSON.parse(envelope.payload);
  const marked=snapshot?.creativeSpawnIds??[];
  if(!Array.isArray(marked)||marked.length>32||
     new Set(marked).size!==marked.length||
     marked.some(id=>typeof id!=='string'||id.length>64||
       !snapshot?.engine?.entities?.some(mob=>mob.id===id)))
    throw TypeError('Invalid saved Creative creature identities');
  return {snapshot,marked};
}
function assembleRoster(engine,world,snapshot,marked,objectAccess,combatOptions){
  const behavior=new BehaviorController(engine,world);
  const combat=new MobCombat(engine,world,behavior,objectAccess,combatOptions);
  const companions=CompanionManager.fromCheckpoint(engine,world,combat,snapshot.companions);
  const animals=AnimalInteractions.fromCheckpoint(engine,world,snapshot.tamed);
  return {engine,behavior,combat,companions,animals,creativeSpawnIds:Object.freeze([...marked])};
}

export function restoreRoster(text,world,objectAccess=null,combatOptions=undefined,engineOptions=undefined) {
 const {snapshot,marked}=decodeRoster(text);
 const engine=MobEngine.fromCheckpoint(world,snapshot?.engine,engineOptions);
 try{return assembleRoster(engine,world,snapshot,marked,objectAccess,combatOptions);}
 catch(error){engine.dispose();throw error;}
}
// Restore the existing checksummed sidecar under a current owner lease.
// The canonical terminal view removes only receipt-proven encounter actors.
// No secondary sidecar, automatic save, or deletion of companion ownership.
export async function restoreCanonicalDungeonRoster({text,world,readPrimary,lease,settlement,transactions,host,actorId,makeAuthority,expansion=null,objectAccess=null,combatOptions,commitSuccessor=null}={}){
 if(commitSuccessor!==null&&typeof commitSuccessor!=='function')throw Error('Invalid roster successor authority');
 if(typeof readPrimary!=='function'||typeof lease!=='function'||readPrimary()!==text)throw Error('Roster owner unavailable');
 const {snapshot,marked}=decodeRoster(text);
 const mounted=await restoreDungeonEngine({world,checkpoint:snapshot.engine,settlement,transactions,host,actorId,makeAuthority,expansion,lease});
 try{
  const removed=new Set(mounted.removed);
  if(marked.some(id=>removed.has(id))||snapshot.companions?.slots?.some(row=>removed.has(row?.id))||
      snapshot.tamed?.some(row=>removed.has(row?.[0])))throw Error('Terminal actor has conflicting ownership');
  const roster=assembleRoster(mounted.engine,world,snapshot,marked,objectAccess,combatOptions);
  if(!mounted.isCurrent()||readPrimary()!==text)throw Error('Roster or terminal lease changed during mount');
  let primary=text,busy=false;
  const current=()=>{if(!mounted.isCurrent())return false;try{if(readPrimary()===primary)return true;}catch{}mounted.revoke();return false;};
  const saveSuccessor=()=>{
   if(busy||!commitSuccessor||!current())return false;
   busy=true;
   try{
    const next=serializeRoster(roster);
    if(!current())return false;
    if(next===primary)return true;
    // The exclusive synchronous owner must compare the exact primary, preserve
    // its previous-good backup and publish only the supplied successor bytes.
    // Never emulate atomicity with an unowned localStorage write.
    const proposal=Object.freeze({expected:primary,next,revision:mounted.revision});
    if(commitSuccessor(proposal)!==true||!mounted.isCurrent()||readPrimary()!==next){mounted.revoke();return false;}
    primary=next;
    return true;
   }catch{mounted.revoke();return false;}finally{busy=false;}
  };
  return Object.freeze({...roster,removed:mounted.removed,revision:mounted.revision,terminalView:mounted.terminalView,
   isCurrent:current,saveSuccessor,revoke:mounted.revoke});
 }catch(error){mounted.revoke();mounted.engine.dispose();throw error;}
}
