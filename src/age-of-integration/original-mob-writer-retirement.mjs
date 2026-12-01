// S66 explicit, irreversible handoff of one actual original localStorage
// mob session. Other-writer authorization must come from the embedding
// owner; no browser-wide exclusivity can be inferred from this local proof.
import {mobSaveKey} from '../mobs/live-game.mjs';
import {saveFingerprint} from '../persistence.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
function validRoster(raw,seed){
 try{const e=JSON.parse(raw),p=JSON.parse(e.payload);return typeof raw==='string'&&raw.length<=64000&&e.schema===1&&typeof e.payload==='string'&&e.checksum===saveFingerprint(e.payload)&&p.engine.seed===seed&&Array.isArray(p.engine.entities);}
 catch{return false;}
}
export function retireOriginalMobWriter({session,storage,scope,seed,worldKind='normal',authorizeFlush,verifyOtherWriters}={}){
 if(!scope||Object.keys(scope).length!==3||!['worldId','profileId','generation'].every(k=>id(scope[k]))||
    !['save','dispose','status'].every(k=>typeof session?.[k]==='function')||
    typeof storage?.getItem!=='function'||typeof authorizeFlush!=='function'||typeof verifyOtherWriters!=='function')throw Error('Missing actual legacy writer authority');
 const identity=Object.freeze({...scope}),key=mobSaveKey(seed,worldKind),backupKey=key+'.backup';
 const start=Object.freeze({scope:identity,seed,worldKind,key,primary:storage.getItem(key),backup:storage.getItem(backupKey)});
 const status=session.status();
 if(status.enabled!==true||status.readonly||status.damaged||verifyOtherWriters(start)!==true||authorizeFlush(start)!==true||
    storage.getItem(key)!==start.primary||storage.getItem(backupKey)!==start.backup)throw Error('Legacy flush denied');
 let primary,backup;
 // Once authorized flush starts, retire even if save or final verification
 // fails. Never leave a failed handoff with a still-live original writer.
 try{
  if(session.save()!==true)throw Error('Legacy final save failed');
  primary=storage.getItem(key);backup=storage.getItem(backupKey);
  if(!validRoster(primary,seed)||backup!==(start.primary!==null&&start.primary!==primary?start.primary:start.backup))throw Error('Legacy final bytes not verified');
 }finally{session.dispose();}
 const facts=Object.freeze({scope:identity,seed,worldKind,key,primary,backup});
 let revoked=false;
 const current=()=>{
  if(revoked)return false;
  try{if(session.status().enabled===false&&storage.getItem(key)===primary&&storage.getItem(backupKey)===backup&&verifyOtherWriters(facts)===true)return true;}catch{}
  revoked=true;return false;
 };
 if(!current())throw Error('Legacy retirement unverified');
 return Object.freeze({
  isCurrent:current,
  verifyAllWriters:s=>same(s,identity)&&current(),
  readLegacy:s=>same(s,identity)&&current()?primary:null,
  verifyLegacy:v=>same(v?.scope,identity)&&v.bytes===primary&&current(),
  facts:()=>current()?facts:null,
  retire(){revoked=true;}
 });
}
