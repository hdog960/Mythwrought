import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readdir,readFile,rm,writeFile,mkdir} from 'node:fs/promises';
import {dirname,basename,join} from 'node:path';
import {tmpdir} from 'node:os';
import {runPassiveAssessmentLifecycle,recoverPassiveAssessmentLock} from '../tools/civilization/passive-assessment-lifecycle.mjs';
const ticketSha256='1'.repeat(64),planSha256='2'.repeat(64);
async function state(t){
 const parent=tmpdir(),stateDir=await mkdtemp(join(parent,'passive-assessment-lifecycle-'));
 t.after(async()=>{assert(dirname(stateDir)===parent&&basename(stateDir).startsWith('passive-assessment-lifecycle-'));await rm(stateDir,{recursive:true,force:true});});
 return {stateDir,ticketSha256,planSha256};
}

test('one concurrent worker; refused attempt retained; fresh retry emits one immutable ready',async t=>{
 const s=await state(t);let resolveStart,release;
 const started=new Promise(r=>resolveStart=r),wait=new Promise(r=>release=r);
 const first=runPassiveAssessmentLifecycle({...s,assess:async()=>{resolveStart();await wait;throw Error('stock refusal');}});
 await started;
 const blocked=await runPassiveAssessmentLifecycle({...s,attempt:'concurrent',assess:()=>assert.fail('second assessor was started')});
 assert.equal(blocked.state,'assessment-lock-held');assert.equal(blocked.ownerPid,process.pid);
 await assert.rejects(recoverPassiveAssessmentLock({...s,lockToken:blocked.lockToken}),/still running/);
 release();assert.equal((await first).state,'needs-stock-review');
 assert.equal(JSON.parse(await readFile(join(s.stateDir,'outcome-initial.json'))).state,'needs-stock-review');
 assert.equal((await runPassiveAssessmentLifecycle({...s,assess:()=>assert.fail('refused attempt was reused')})).state,'use-fresh-assessment-attempt');
 const ready=await runPassiveAssessmentLifecycle({...s,attempt:'retry1',assess:async()=>({state:'ready-for-owner-review',
   eventSha256:'3'.repeat(64),handoffSha256:'4'.repeat(64),authority:false,admitted:false})});
 assert.equal(ready.state,'ready-for-owner-review');
 const repeat=await runPassiveAssessmentLifecycle({...s,attempt:'retry2',assess:()=>assert.fail('duplicate ready assessment')});
 assert.equal(repeat.state,'already-assessed');assert.equal(repeat.eventSha256,ready.eventSha256);
 assert.deepEqual((await readdir(s.stateDir)).sort(),['attempt-initial.json','attempt-retry1.json','outcome-initial.json','ready.json']);
});

test('exact dead-owner recovery refuses a still-running owned stock child and then permits a fresh attempt',async t=>{
 const s=await state(t),dead=spawn(process.execPath,['-e','']);await once(dead,'close');
 const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)']);
 const closed=once(child,'close');t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();await closed;});
 const lock=join(s.stateDir,'active'),lockToken='17df76d9-91dd-4724-9a9b-4d06736c6c22';
 const owner={scope:{ticketSha256,planSha256},attempt:'initial',pid:dead.pid,token:lockToken};
 await mkdir(lock);await writeFile(join(lock,'owner.json'),JSON.stringify(owner));
 await writeFile(join(lock,'child-verify.json'),JSON.stringify({token:lockToken,pid:child.pid}));
 await writeFile(join(s.stateDir,'attempt-initial.json'),JSON.stringify(owner));
 await assert.rejects(recoverPassiveAssessmentLock({...s,lockToken:'bad'}),/Exact identified/);
 await assert.rejects(recoverPassiveAssessmentLock({...s,lockToken}),/child still running/);
 child.kill();await closed;
 assert.equal((await recoverPassiveAssessmentLock({...s,lockToken})).state,'recovered-use-fresh-assessment-attempt');
 assert.equal(JSON.parse(await readFile(join(s.stateDir,'recovery-'+lockToken+'.json'))).state,'crashed-attempt-retained');
 const retry=await runPassiveAssessmentLifecycle({...s,attempt:'after_crash',assess:async()=>({state:'compatibility-hold',authority:false,admitted:false})});
 assert.equal(retry.state,'compatibility-hold');
 assert(!(await readdir(s.stateDir)).includes('ready.json'));
});
