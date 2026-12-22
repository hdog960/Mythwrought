import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {lstat,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {recoverPassiveAssessmentLock,runPassiveAssessmentLifecycle} from './passive-assessment-lifecycle.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const exists=p=>lstat(p).then(s=>s.isFile(),e=>{if(e.code==='ENOENT')return false;throw e;});

async function readPlan({planFile,planSha256,ticketFile,ticketSha256}){
 const bytes=await readFile(planFile);assert.equal(sha(bytes),planSha256);
 const plan=JSON.parse(bytes);assert.equal(plan.schema,'mythwrought.passive-ticket-trial-plan.v1');assert.equal(plan.ticketSha256,ticketSha256);
 const ticketBytes=await readFile(ticketFile);assert.equal(sha(ticketBytes),ticketSha256);
 assert(plan.trials?.length===2&&new Set(plan.trials.map(p=>resolve(p))).size===2);
 return {plan,ticket:JSON.parse(ticketBytes),stateDir:resolve(plan.draftDirectory)+'.admission-state'};
}

const childBootstrap=`
 import {pathToFileURL} from 'node:url';
 let started=false;
 process.once('disconnect',()=>{if(!started)process.exit(1);});
 process.once('message',async ([script,args])=>{
  started=true;process.disconnect();
  process.argv=[process.execPath,script,...args];
  await import(pathToFileURL(script).href);
 });
`;

// The child does not enter stock verification until its PID is durably
// recorded. A parent crash must not allow recovery while an orphan is live.
async function runStockChild(noteChild,phase,script,args){
 const child=spawn(process.execPath,['--input-type=module','-e',childBootstrap],{stdio:['ignore','pipe','ignore','ipc'],windowsHide:true});
 const chunks=[];let bytes=0,overflow=false;
 const ended=new Promise(resolve=>{
  child.once('error',()=>resolve(1));
  child.once('close',code=>resolve(code??1));
 });
 child.stdout.on('data',chunk=>{
  bytes+=chunk.length;
  if(bytes>16*1024*1024){overflow=true;child.kill();return;}
  chunks.push(chunk);
 });
 try{
  await noteChild(phase,child.pid);
  await new Promise((ok,no)=>child.send([resolve(script),args],err=>err?no(err):ok()));
 }catch(e){child.kill();await ended;throw e;}
 assert(await ended===0&&!overflow,'Stock '+phase+' refused');
 return Buffer.concat(chunks).toString('utf8');
}

/** Opt-in same-build handoff; existing collector and full stock unsigned verifier. */
export async function finishBoundPassiveTrials({planFile,planSha256,ticketFile,ticketSha256,trial,slot,attempt='initial'}){
 const {plan,ticket,stateDir}=await readPlan({planFile,planSha256,ticketFile,ticketSha256});
 assert([0,1].includes(slot)&&resolve(plan.trials[slot])===trial);
 const files=['plan/admission-native-deposit.json','live/admission-browser-observation.json',
  ...(ticket.obligations.requireSupplementalStockNativeInterior.length?['live/supplemental-interior-native.json']:[])];
 for(const [i,dir] of plan.trials.entries()){
  for(const file of files)if(!await exists(join(dir,file)))return {state:'awaiting-proof',slot:i,file};
  const observed=JSON.parse(await readFile(join(dir,files[1])));
  assert.deepEqual([observed.ticketSha256,observed.slotIndex,observed.authority],[ticketSha256,i,false]);
 }
 return runPassiveAssessmentLifecycle({stateDir,ticketSha256,planSha256,attempt,assess:async({noteChild})=>{
  const suffix=attempt==='initial'?'':'.attempt-'+attempt;
  const evidence=resolve(plan.evidenceDirectory)+suffix,draft=resolve(plan.draftDirectory)+suffix;
  const prefab=resolve(plan.prefabDirectory)+(plan.prefabManifestSha256?'':suffix);
  const {assembleBoundDeepPrefab}=await import('./assemble-bound-deep-prefab.mjs');
  const manifestPin=plan.prefabManifestSha256??await assembleBoundDeepPrefab({ticket,ticketSha256,trial:plan.trials[0],
    builder:plan.builder,intrinsic:plan.intrinsic,intrinsicSha256:plan.intrinsicSha256,out:prefab});
  const run=(phase,script,args)=>runStockChild(noteChild,phase,'tools/civilization/'+script,args);
  const digest=(await run('collect','collect-passive-prestige-evidence.mjs',
    [prefab,manifestPin,evidence,...plan.trials])).trim();
  assert(/^[a-f0-9]{64}$/.test(digest));
  await run('verify','prepare-passive-prestige-review.mjs',[evidence,digest,draft,
    '--unsigned-only','--builder='+plan.builder,'--admission-ticket='+ticketFile,'--admission-ticket-sha='+ticketSha256]);
  const proof=await readFile(join(draft,'admission-handoff.json')), handoff=JSON.parse(proof);
  assert.deepEqual([handoff.ticketSha256,handoff.authority,handoff.admitted],[ticketSha256,false,false]);
  return {...handoff,handoffSha256:sha(proof),evidenceIndexSha256:digest};
 }});
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [mode,planFile,planSha256,ticketFile,ticketSha256,arg,...extra]=process.argv.slice(2);
 assert(arg&&!extra.length&&['--retry','--recover-lock'].includes(mode),
   '--retry PLAN PLAN_SHA TICKET TICKET_SHA FRESH_ATTEMPT | --recover-lock PLAN PLAN_SHA TICKET TICKET_SHA EXACT_LOCK_TOKEN');
 const {plan,stateDir}=await readPlan({planFile,planSha256,ticketFile,ticketSha256});
 const scope={planFile,planSha256,ticketFile,ticketSha256};
 const result=mode==='--recover-lock'?
  await recoverPassiveAssessmentLock({stateDir,ticketSha256,planSha256,lockToken:arg}):
  await finishBoundPassiveTrials({...scope,trial:resolve(plan.trials[0]),slot:0,attempt:arg});
 console.log(JSON.stringify(result));
}
