import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {lstat,mkdir,readdir,readFile,rename,rmdir,unlink,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const read=async path=>readFile(path,'utf8').then(JSON.parse,e=>{if(e.code==='ENOENT')return null;throw e;});
const write=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const isAlive=pid=>{
 assert(Number.isSafeInteger(pid)&&pid>0,'Invalid recorded owner PID');
 try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;if(e.code==='EPERM')return true;throw e;}
};
const safeAttempt=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,39}$/;

export async function runPassiveAssessmentLifecycle({stateDir,ticketSha256,planSha256,attempt='initial',assess}){
 assert(safeAttempt.test(attempt),'Use a simple distinct attempt name');
 await mkdir(stateDir,{recursive:true});
 const scope={ticketSha256,planSha256}, readyPath=join(stateDir,'ready.json'),lock=join(stateDir,'active');
 const prior=await read(readyPath);
 if(prior){assert.deepEqual(prior.scope,scope);return {state:'already-assessed',eventSha256:prior.eventSha256,ticketSha256};}
 const owner={scope,attempt,pid:process.pid,token:randomUUID()};
 const pending=join(stateDir,'pending-'+owner.token);
 await mkdir(pending);await write(join(pending,'owner.json'),owner);
 try{await rename(pending,lock);}catch(e){
  await unlink(join(pending,'owner.json'));await rmdir(pending);
  if(!['EEXIST','ENOTEMPTY','EPERM','EACCES'].includes(e.code)||!(await lstat(lock).catch(()=>null))?.isDirectory())throw e;
  const current=await read(join(lock,'owner.json'));
  if(!current)return {state:'assessment-lock-transition',ticketSha256};
  assert.deepEqual(current.scope,scope);
  return {state:'assessment-lock-held',ticketSha256,lockToken:current.token,ownerPid:current.pid};
 }
 let finished=false;
 try{
  const already=await read(readyPath);
  if(already){assert.deepEqual(already.scope,scope);finished=true;return {state:'already-assessed',eventSha256:already.eventSha256,ticketSha256};}
  const started=join(stateDir,'attempt-'+attempt+'.json');
  try{await write(started,owner);}catch(e){
   if(e.code!=='EEXIST')throw e;
   finished=true;
   return {state:'use-fresh-assessment-attempt',attempt,ticketSha256};
  }
  let lastPhase='prefab-assembly';
  const noteChild=(phase,pid)=>{
   assert(/^[a-z-]+$/.test(phase)&&Number.isSafeInteger(pid)&&pid>0);
   lastPhase=phase;return write(join(lock,'child-'+phase+'.json'),{token:owner.token,pid});
  };
  try{
   const result=await assess({noteChild});
   assert(result?.authority===false&&result.admitted===false);
   if(result.state==='ready-for-owner-review'){
    assert(/^[a-f0-9]{64}$/.test(result.eventSha256)&&/^[a-f0-9]{64}$/.test(result.handoffSha256));
    await write(readyPath,{scope,attempt,state:result.state,eventSha256:result.eventSha256,handoffSha256:result.handoffSha256,authority:false});
   }else await write(join(stateDir,'outcome-'+attempt+'.json'),{scope,attempt,state:result.state,authority:false});
   finished=true;
   return {state:result.state,eventSha256:result.eventSha256,ticketSha256,evidenceIndexSha256:result.evidenceIndexSha256};
  }catch(e){
   await write(join(stateDir,'outcome-'+attempt+'.json'),{scope,attempt,state:'needs-stock-review',lastPhase,authority:false});
   finished=true;
   return {state:'needs-stock-review',ticketSha256,attempt,lastPhase};
  }
 }finally{
  // If writing durable outcome failed, keep the exact lock for explicit recovery.
  if(finished)await removeOwnedLock(lock,owner);
 }
}

async function removeOwnedLock(lock,owner,recovery){
 assert.deepEqual(await read(join(lock,'owner.json')),owner);
 for(const name of await readdir(lock)){
  if(!/^child-[a-z-]+\.json$/.test(name))continue;
  const child=await read(join(lock,name));
  assert.equal(child.token,owner.token);
  // A finished live-parent attempt has awaited its child exit. A stale
  // recovery must independently check every retained child below.
  await unlink(join(lock,name));
 }
 await unlink(join(lock,'owner.json'));
 if(recovery)await unlink(recovery);
 await rmdir(lock);
}

/** Explicit recovery only, never age-based. A reused PID or denied OS probe holds. */
export async function recoverPassiveAssessmentLock({stateDir,ticketSha256,planSha256,lockToken}){
 const scope={ticketSha256,planSha256},lock=join(stateDir,'active'),owner=await read(join(lock,'owner.json'));
 assert(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(lockToken)&&owner&&owner.token===lockToken,'Exact identified lock token is required');
 assert.deepEqual(owner.scope,scope);
 assert(!isAlive(owner.pid),'Assessment owner still running (or PID is occupied)');
 // Reserve one recoverer while the canonical lock directory still excludes new attempts.
 const recovery=join(lock,'recovery.json');
 await write(recovery,{pid:process.pid,token:lockToken});
 try{
  assert.deepEqual(await read(join(lock,'owner.json')),owner);
  for(const name of await readdir(lock)){
   if(!/^child-[a-z-]+\.json$/.test(name))continue;
   const child=await read(join(lock,name));
   assert.equal(child.token,lockToken);assert(!isAlive(child.pid),'Recorded stock verifier child still running (or PID is occupied)');
  }
  await write(join(stateDir,'recovery-'+lockToken+'.json'),{scope,attempt:owner.attempt,state:'crashed-attempt-retained',authority:false});
 }catch(e){await unlink(recovery);throw e;}
 await removeOwnedLock(lock,owner,recovery);
 return {state:'recovered-use-fresh-assessment-attempt',ticketSha256,attempt:owner.attempt};
}
