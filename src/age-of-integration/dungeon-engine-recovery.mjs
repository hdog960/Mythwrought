// Mount only after a trusted GI2 snapshot read; no separate state store.
import {MobEngine} from '../mobs/engine.mjs';
export async function restoreDungeonEngine({world,checkpoint,settlement,transactions,host,actorId,makeAuthority,expansion=null,lease=null}={}){
 if(typeof transactions?.snapshot!=='function'||typeof settlement?.recover!=='function'||typeof makeAuthority!=='function')throw Error('Missing canonical recovery ports');
 if(lease!==null&&typeof lease!=='function')throw Error('Invalid terminal lease');
 const first=await transactions.snapshot();
 if(!first?.ok)throw Error('Gameplay snapshot unavailable');
 const binding=Object.freeze({revision:first.revision,raw:first.raw});
 let revoked=false;
 const current=()=>{if(revoked)return false;try{if(lease===null||lease(binding)===true)return true;}catch{}revoked=true;return false;};
 if(!current())throw Error('Dungeon terminal lease unavailable');
 const view=settlement.recover(first.raw,host,actorId);
 if(!view||view.revision!==first.revision)throw Error('Unverified terminal view');
 const filtered=view.reconcileCheckpoint(checkpoint);
 if(!filtered)throw Error('Invalid encounter checkpoint');
 const original=makeAuthority(view);
 if(!['profile','authorize','restore'].every(k=>typeof original?.[k]==='function'))throw Error('Invalid terminal authority');
 const authority=lease===null?original:Object.freeze({
  profile:(...a)=>current()?original.profile(...a):null,
  authorize:(...a)=>current()&&original.authorize(...a)===true,
  restore:(...a)=>current()&&original.restore(...a)===true,
  lifecycle:(...a)=>current()&&original.lifecycle?.(...a)===true
 });
 const engine=MobEngine.fromCheckpoint(world,filtered.checkpoint,{encounterAuthority:authority,expansion});
 try{
  const last=await transactions.snapshot();
  if(!current()||!last?.ok||last.revision!==first.revision||last.raw!==first.raw)throw Error('Gameplay changed during recovery');
  return Object.freeze({engine,removed:filtered.removed,revision:view.revision,terminalView:view,...(lease===null?{}:{isCurrent:current,revoke(){revoked=true;}})});
 }catch(error){engine.dispose();throw error;}
}
