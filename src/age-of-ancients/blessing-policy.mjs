import {ancientCatalog} from './catalog.mjs';
import * as legacy from './lifecycle.mjs';
// Isolated candidate reducers; owner-projected flags are not proof of live authority. No effects applied or persistence policy imposed.
function makeKnownLifecycle(catalog,legacy){
 const lookup=new Map(catalog.map(x=>[x.slug,x]));
 function parseIdentity(identity){
  if(typeof identity!=="string")return null;
  const m=/^ancients:instance:([A-Za-z0-9_-]{1,80}):([a-z]{1,24}):(-?\d+),(-?\d+),(-?\d+)$/.exec(identity);
  if(!m||!lookup.has(m[2]))return null;
  const cell=m.slice(3).map(Number);try{if(legacy.shrineIdentity(m[1],m[2],cell)!==identity)return null}catch{return null}
  return Object.freeze({worldKey:m[1],slug:m[2],cell:Object.freeze(cell),blessingId:lookup.get(m[2]).blessingId});
 }
 function validRecord(r){return !!r&&!!parseIdentity(r.identity)&&Number.isSafeInteger(r.revision)&&r.revision>=0&&["discovered","connected","powered","destroyed"].every(k=>typeof r[k]==="boolean")&&(!r.connected||r.discovered)&&(!r.powered||r.connected)&&(!r.destroyed||(!r.connected&&!r.powered))}
 function create(worldKey,slug,cell){if(!lookup.has(slug))throw TypeError("unknown ancient shrine");return legacy.initialRecord(legacy.shrineIdentity(worldKey,slug,cell))}
 function apply(r,c){if(!validRecord(r))return Object.freeze({ok:false,reason:"invalid-known-record",record:r});return legacy.transition(r,c)}
 return Object.freeze({parseIdentity,validRecord,create,apply,status:legacy.shrineStatus})
}
function makeBlessingPolicy(known){
 function initial(worldKey){if(typeof worldKey!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(worldKey))throw TypeError("world key");return Object.freeze({worldKey,revision:0,slots:Object.freeze([null,null])})}
 function validate(state){if(!state||typeof state.worldKey!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(state.worldKey)||!Number.isSafeInteger(state.revision)||state.revision<0||!Array.isArray(state.slots)||state.slots.length!==2)return false;const ids=new Set();for(const slot of state.slots){if(slot===null)continue;const p=known.parseIdentity(slot.shrineIdentity);if(!p||p.worldKey!==state.worldKey||slot.blessingId!==p.blessingId||ids.has(slot.blessingId))return false;ids.add(slot.blessingId)}return true}
 function select(state,command,record){
  const reject=reason=>Object.freeze({ok:false,reason,state});
  if(!validate(state)||!command||command.expectedRevision!==state.revision||state.revision>=Number.MAX_SAFE_INTEGER)return reject("invalid-or-stale");
  if(command.kind==="decline")return Object.freeze({ok:true,changed:false,state});
  if(command.kind!=="select"||![0,1].includes(command.slot))return reject("invalid-selection");
  if(!known.validRecord(record)||known.status(record)!=="awakened"||command.shrineIdentity!==record.identity||command.expectedShrineRevision!==record.revision||command.ownerValidated!==true||command.physicalVisit!==true)return reject("ineligible-shrine");
  const p=known.parseIdentity(record.identity);if(p.worldKey!==state.worldKey)return reject("wrong-world");
  if(state.slots.some(s=>s?.blessingId===p.blessingId))return reject("duplicate-blessing");
  const slots=state.slots.slice();slots[command.slot]=Object.freeze({shrineIdentity:record.identity,blessingId:p.blessingId});
  return Object.freeze({ok:true,changed:true,state:Object.freeze({...state,revision:state.revision+1,slots:Object.freeze(slots)})});
 }
 return Object.freeze({initial,validate,select})
}
export const knownLifecycle=makeKnownLifecycle(ancientCatalog,legacy);
export const blessingPolicy=makeBlessingPolicy(knownLifecycle);
