// Mount only after a trusted GI2 snapshot read; no separate state store.
import {MobEngine} from '../mobs/engine.mjs';
export async function restoreDungeonEngine({world,checkpoint,settlement,transactions,host,actorId,makeAuthority,expansion=null}={}){
 if(typeof transactions?.snapshot!=='function'||typeof settlement?.recover!=='function'||typeof makeAuthority!=='function')throw Error('Missing canonical recovery ports');
 const first=await transactions.snapshot();
 if(!first?.ok)throw Error('Gameplay snapshot unavailable');
 const view=settlement.recover(first.raw,host,actorId);
 if(!view||view.revision!==first.revision)throw Error('Unverified terminal view');
 const filtered=view.reconcileCheckpoint(checkpoint);
 if(!filtered)throw Error('Invalid encounter checkpoint');
 const authority=makeAuthority(view);
 const engine=MobEngine.fromCheckpoint(world,filtered.checkpoint,{encounterAuthority:authority,expansion});
 try{
  const last=await transactions.snapshot();
  if(!last?.ok||last.revision!==first.revision||last.raw!==first.raw)throw Error('Gameplay changed during recovery');
  return Object.freeze({engine,removed:filtered.removed,revision:view.revision,terminalView:view});
 }catch(error){engine.dispose();throw error;}
}
