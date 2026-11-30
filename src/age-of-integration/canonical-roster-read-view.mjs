// AU2: canonical committed roster view. No live engine or legacy sidecar escapes.
import {restoreRoster} from '../mobs/roster-persistence.mjs';
import {gameplayTransition} from './gameplay-transactions.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
export function createCanonicalRosterReadView({world,terrain,scope,actorId,verifyRetiredWriters}={}){
 if(!world?.host||!same(world.host.scope,scope)||typeof world.isCurrent!=='function'||typeof world.transactions?.snapshot!=='function'||typeof terrain?.revision!=='function'||typeof verifyRetiredWriters!=='function'||typeof actorId!=='string'||!actorId)throw Error('Missing canonical roster reader');
 const identity=Object.freeze({...scope});let retired=false,busy=false;
 const current=()=>{if(retired)return false;try{if(world.isCurrent()===true&&verifyRetiredWriters(identity)===true&&world.host.readContext()?.actorId===actorId)return true;}catch{}retired=true;return false;};
 async function read(){
  if(busy||!current())return null;busy=true;let restored;
  try{
   const version=terrain.revision();if(!Number.isSafeInteger(version)||version<0)return null;
   const snapshot=await world.transactions.snapshot();if(!current()||!snapshot?.ok)return null;
   const checked=gameplayTransition(snapshot.raw,{kind:'snapshot'},world.host).result;
   if(!checked.ok||checked.raw!==snapshot.raw||checked.revision!==snapshot.revision)return null;
   const bytes=JSON.parse(JSON.parse(snapshot.raw).state).roster;if(typeof bytes!=='string')return null;
   restored=restoreRoster(bytes,terrain);
   const checkpoint=restored.engine.checkpoint();
   const view={scope:identity,revision:snapshot.revision,worldRevision:version,checksum:JSON.parse(bytes).checksum,entities:checkpoint.entities,companions:restored.companions.checkpoint(),tamed:restored.animals.checkpoint(),creativeSpawnIds:[...restored.creativeSpawnIds]};
   const after=await world.transactions.snapshot();
   if(!current()||terrain.revision()!==version||!after?.ok||after.raw!==snapshot.raw||after.revision!==snapshot.revision)return null;
   return freeze(JSON.parse(JSON.stringify(view)));
  }catch{return null;}finally{restored?.engine.dispose();busy=false;}
 }
 return Object.freeze({read,isCurrent:current,retire(){retired=true;}});
}
