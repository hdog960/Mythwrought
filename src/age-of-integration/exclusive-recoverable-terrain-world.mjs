// AU2: browser Web Locks lifecycle for existing guarded GI2. All writers must cooperate.
import {openRecoverableTerrainGameplayTransactions} from './recoverable-terrain-gameplay-transactions.mjs';
import {createGuardedGameplayHost} from './guarded-gameplay-host.mjs';
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const methods=['inspectCarry','carryGeneration','activateArchive','archiveStatus','read','snapshot','acknowledge','commit','recover','commitTerminalGroup','recoverTerminalGroup','commitCompanionFrame','recoverCompanionFrame','receiptPage'];
export function gameplayWriterLockName(scope){
 if(!scope||!['worldId','profileId','generation'].every(k=>token(scope[k])))throw Error('Invalid world scope');
 return 'mythwrought-gi2-writer:'+JSON.stringify([scope.worldId,scope.profileId]);
}
export async function openExclusiveRecoverableTerrainWorld({locks,indexedDB,keyRange,ports,authorizeArchive,authorizeGroup,authorizeCarry,readTargetRevision}={}){
 if(typeof locks?.request!=='function'||typeof indexedDB?.open!=='function'||typeof ports?.verifyAllWriters!=='function'||typeof ports?.lease!=='function')throw Error('Exclusive writer unavailable');
 if(ports.lineage!==undefined||typeof readTargetRevision!=='function'||typeof authorizeCarry!=='function'||typeof authorizeArchive!=='function'||typeof authorizeGroup!=='function'||typeof keyRange?.bound!=='function')throw Error('Archive lineage or authority unavailable');
 const name=gameplayWriterLockName(ports.base?.scope);
 let resolveReady,rejectReady,release,held=false,mount=null,tx=null,closing=false,closeTask=null;
 const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
 const hold=new Promise(resolve=>{release=resolve;});
 const inflight=new Set();
 let finished;
 function close(){
  if(closeTask)return closeTask;
  closing=true;mount?.retire();
  closeTask=(async()=>{try{await Promise.allSettled([...inflight]);}finally{release();}await finished;})();
  return closeTask;
 }
 function current(){return held&&!closing&&mount?.isCurrent()===true;}
 const dispatch=(method,args)=>{
  if(!current()){void close();return Promise.resolve({ok:false,reason:'owner-lease'});}
  let op;try{op=Promise.resolve(tx[method](...args));}catch(e){op=Promise.reject(e);}
  inflight.add(op);op.then(()=>inflight.delete(op),()=>inflight.delete(op));return op;
 };
 try{
  finished=Promise.resolve(locks.request(name,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock||lock.name!==name||lock.mode!=='exclusive')throw Error('Exclusive writer busy or invalid');
   held=true;
   try{
    const lease=scope=>held&&!closing&&ports.lease(scope)===true;
    if(ports.rosterOwner!==undefined||ports.rosterRoutes!==undefined)throw Error('Roster owner must be constructed inside lock');
    let roster={};
    if(ports.makeRosterOwner!==undefined){
     if(typeof ports.makeRosterOwner!=='function'||typeof ports.makeRosterRoutes!=='function')throw Error('Missing roster owner factory');
     const owner=ports.makeRosterOwner({scope:ports.base.scope,lease,verifyAllWriters:ports.verifyAllWriters});
     if(!owner||owner.isCurrent()!==true)throw Error('Roster owner unavailable');
     const routes=ports.makeRosterRoutes(owner);
     if(!Array.isArray(routes))throw Error('Invalid roster routes');
     roster={rosterOwner:owner,rosterRoutes:routes.map(r=>r.source),routes:[...ports.routes,...routes]};
    }else if(ports.makeRosterRoutes!==undefined)throw Error('Missing roster owner');
    mount=createGuardedGameplayHost({...ports,...roster,lease});
    tx=await openRecoverableTerrainGameplayTransactions({indexedDB,keyRange,host:mount.host,isCurrent:current,authorizeArchive,authorizeGroup,authorizeCarry,readTargetRevision});
    if(!current())throw Error('Owner lease lost during open');
    const exposed=typeof tx.activateLineage==='function'?[...methods,'activateLineage']:methods;
    const transactions=Object.freeze(Object.fromEntries(exposed.map(method=>[method,(...args)=>dispatch(method,args)])));
    resolveReady(Object.freeze({host:mount.host,transactions,isCurrent:current,close}));
    await hold;
   }finally{held=false;mount?.retire();tx?.close();}
  })).catch(error=>{rejectReady(error);});
 }catch(error){rejectReady(error);}
 return ready;
}
