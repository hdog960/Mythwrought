import {ownerFileOptions} from './prestige-owner-claims.mjs';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstat,mkdtemp,readFile,rename,rm,writeFile,stat} from 'node:fs/promises';
import {basename,dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LOT_DEADLINE_MS} from './prestige-lot-budget.mjs';

const worker=fileURLToPath(new URL('./prepare-initial-prestige-worker.mjs',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const absent=path=>lstat(path).then(()=>false,e=>{if(e.code==='ENOENT')return true;throw e;});
const bufferLimit=8*1024*1024;
const discoveryCodes=new Set(['world-open-refused','wrong-world-generator','nonpristine-world','changed-six-banks',
 'no-stock-descriptor','wrong-descriptor-class-or-biome','biome-mismatch','center-water','center-bearing-missing',
 'insufficient-dry-bearing','excess-relief']);
const sourceChecks=Object.freeze({
 record:['unpinned-or-altered-report','foreign-record'],builder:['builder-changed','fixture-changed','builder-worktree-modified','builder-not-current-pin'],
 scope:['mode-changed','class-size-ineligible'],dependencies:['dependency-drift'],harness:['missing-harness-provenance','excluded-phase-loaded','harness-drift'],
 runtime:['missing-runtime-provenance','runtime-changed'],subject:['no-exact-row','ambiguous-row','missing-or-ambiguous-residential-turn','unproven-residential-turn','not-passed'],
 contract:['missing-requested-contract','contract-changed','missing-requested-orientation','orientation-changed'],
});
function sanitizedSourceRefusal(v){
 if(!Array.isArray(v?.reasons))return null;
 const reasons=v.reasons.slice(0,32).filter(r=>typeof r?.check==='string'&&Object.hasOwn(sourceChecks,r.check)&&sourceChecks[r.check].includes(r.reason)).map(({check,reason})=>({check,reason}));
 return reasons.length?{reasons}:null;
}
const biomeNames=new Set(['temperate','desert','snow','enchanted-forest','mountain']);
function sanitizedDiscoveryRefusal(value){
 if(!discoveryCodes.has(value?.reason))return null;
 const out={reason:value.reason}, expected=value.observed;
 if(expected?.reason!==value.reason)return out;
 // Intentionally whitelist fields and types; never echo messages, paths,
 // stack, serialized saves, or arbitrary object keys.
 for(const k of ['x','z','minY','maxY','maximumRelief','bearingSamples','minimumBearingSamples'])
  if(Number.isSafeInteger(expected[k])&&Math.abs(expected[k])<=800000000)out[k]=expected[k];
 for(const k of ['biome','expectedBiome','actualBiome'])
  if(biomeNames.has(expected[k]))out[k]=expected[k];
 return out;
}

/** Supervise one detached attempt, including module startup and artifact sealing. */
export async function runSupervisedInitialPrestige(raw,{file=worker,onPhase,dispatchStart=performance.now()}={}){
 const start=dispatchStart,args=[...raw];
 const ownerFiles=ownerFileOptions([...args]);
 const cap=args[0]?.match(/^--deadline-ms=(\d+)$/);
 if(cap)args.shift();
 const budget=cap?Number(cap[1]):LOT_DEADLINE_MS;
 assert(Number.isSafeInteger(budget)&&budget>0&&budget<=LOT_DEADLINE_MS,'Invalid lot deadline');
 const discover=args[0]==='--discover',outArg=discover?3:2, sourceOnly=args.at(-1)==='--source-preflight';
 assert(args[outArg],'Missing fresh lot destination');
 const destination=resolve(args[outArg]),parent=dirname(destination);
 assert(await absent(destination),'Lot destination already exists');
 // The worker never sees the requested final path. A killed process can at
 // worst leave a private scratch directory, never an eligible pair.
 const prefix=join(parent,'.prestige-lot-'),scratch=await mkdtemp(prefix),provisional=join(scratch,'result');
 args[outArg]=provisional;
 const elapsed=()=>Math.round(performance.now()-start);
 const timing={budgetMs:budget,phases:[]};
 const stage=phase=>{const record={phase,atMs:elapsed()};timing.phases.push(record);onPhase?.(record);};
 stage('worker-startup');
 let child, timer, discoveryRefusal, sourceRefusal, timedOut=false, interrupted=false, badOutput=false;
 const onInterrupt=()=>{interrupted=true;child?.kill('SIGKILL');};
 const stderr=[],stdout=[];
 try{
  const remaining=budget-(performance.now()-start);
  if(remaining<=0)return {code:124,state:'site-timed-out',timing:{...timing,elapsedMs:elapsed()}};
  const ended=await new Promise((done,reject)=>{
   child=fork(file,args,{cwd:process.cwd(),stdio:['ignore','pipe','pipe','ipc'],execArgv:[],env:{...process.env,MW_PRESTIGE_WORKER_BUDGET_MS:String(Math.floor(remaining))}});
   process.once('SIGINT',onInterrupt);process.once('SIGTERM',onInterrupt);
   const collect=list=>chunk=>{
    const bytes=(list.bytes??0)+chunk.length;
    if(bytes>bufferLimit){badOutput=true;child.kill('SIGKILL');return;}
    list.bytes=bytes;list.push(chunk);
   };
   child.stdout.on('data',collect(stdout));child.stderr.on('data',collect(stderr));
   child.on('message',message=>{
    if(typeof message?.phase==='string'&&/^[a-z-]{1,48}$/.test(message.phase)&&timing.phases.length<128)
      stage(message.phase);
    if(discover&&!discoveryRefusal&&timing.phases.at(-1)?.phase==='discover-site')
      discoveryRefusal=sanitizedDiscoveryRefusal(message?.discoveryRefusal)??undefined;
    if(!sourceRefusal&&timing.phases.at(-1)?.phase==='verify-frozen-source')
      sourceRefusal=sanitizedSourceRefusal(message?.sourceRefusal)??undefined;
   });
   child.once('error',reject);
   child.once('close',(code,signal)=>done({code,signal}));
   timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},remaining);
  });
  const finished={...timing,elapsedMs:elapsed()};
  // Never expose the worker's provisional stdout as a completed result.
  if(timedOut||performance.now()-start>=budget)return {code:124,state:'site-timed-out',timing:finished};
  if(interrupted||badOutput||ended.signal)return {code:1,state:interrupted?'interrupted':'worker-failed',timing:finished};
  const workerError=Buffer.concat(stderr).toString();
  const errorCode=workerError.match(/\b(?:ERR_[A-Z_]+|ENOENT|EACCES|EPERM|ENOSPC|ENOMEM)\b/)?.[0]??null;
  // Worker stacks can include local checkout, source, and scratch paths.
  // Expose stable diagnostics and phase labels, not raw process stderr.
  const errors=errorCode?JSON.stringify({prestigeLotWorkerError:errorCode})+'\n':'';
  if(sourceOnly&&ended.code===0){
    const value=JSON.parse(Buffer.concat(stdout).toString());assert.equal(value.worldOpened,false);
    return {code:0,stdout:JSON.stringify({...value,supervisorTiming:finished})+'\n',stderr:errors};
  }
  const folder=discover?join(provisional,'plan'):provisional;
  const summaryPath=join(folder,'summary.json');
  if(await absent(summaryPath)){
    if(ended.code!==0&&discoveryRefusal)return {code:ended.code||1,state:'site-discovery-refused',discoveryRefusal,timing:finished};
    if(ended.code!==0&&sourceRefusal)return {code:ended.code||1,state:'source-proof-refused',sourceRefusal,timing:finished};
    return {code:ended.code||1,state:'worker-failed',stderr:errors,timing:finished};
  }
  const summary=JSON.parse(await readFile(summaryPath));
  assert.equal(summary.ok,ended.code===0,'Incomplete or inconsistent lot result');
  assert(summary.authority==='detached-only'&&summary.admitted===false);
  for(const [field,name] of [['pairSha256','pair.json'],['ordinarySha256','ordinary-theater.json']]){
   const path=join(folder,name);
   if(summary[field])assert(summary.ok&&sha(await readFile(path))===summary[field],'Unsealed detached pair');
   else assert(await absent(path),'Unreported detached pair');
  }
  const failedPath=join(folder,'failed-stage-candidate.json');
  if(summary.diagnosticFailedPairSha256){
   assert(!summary.ok&&!summary.pairSha256&&!summary.ordinarySha256&&summary.state==='stable-final-verification-refused','Failed stage diagnostic is never a qualified pair');
   assert((await stat(failedPath)).size<=bufferLimit,'Oversized failed stage diagnostic');
   const raw=await readFile(failedPath);assert.equal(sha(raw),summary.diagnosticFailedPairSha256,'Unsealed failed stage diagnostic');
   const d=JSON.parse(raw);assert(d.schema==='mythwrought.stable-failed-stage-diagnostic.v1'&&d.authority===false&&d.admitted===false&&d.check===summary.diagnosticFailure?.check&&/^verify-stable-[a-z-]{1,34}$/.test(d.check)&&d.materializerResult?.scope&&d.materializerResult?.placement&&d.materializerResult?.paving,'Foreign failed stage diagnostic');
  }else assert(await absent(failedPath),'Unreported failed stage diagnostic');
  if(summary.ok)assert(summary.pairSha256||summary.ordinarySha256,'Incomplete successful lot');
  const finalTiming={...timing,elapsedMs:elapsed()};
  await writeFile(join(folder,'supervisor-timing.json'),JSON.stringify(finalTiming,null,2)+'\n',{flag:'wx'});
  if(performance.now()-start>=budget)return {code:124,state:'site-timed-out',timing:{...timing,elapsedMs:elapsed()}};
  assert(await absent(destination),'Lot destination appeared during run');
  if(ownerFiles){
    if(summary.ok){
      assert.equal(summary.ownerReview?.state,'pending-root-reservation');
      for(const [key,pin] of Object.entries(ownerFiles.stamp))assert.equal(summary.ownerReview[key],pin);
    }
    // Read both immutable inputs again immediately before releasing the draft.
    ownerFiles.checkCurrent();
    if(performance.now()-start>=budget)return {code:124,state:'site-timed-out',timing:{...timing,elapsedMs:elapsed()}};
  }
  await rename(provisional,destination);
  return {code:ended.code,stdout:JSON.stringify({...summary,supervisorTiming:finalTiming})+'\n',stderr:errors};
 }finally{
  clearTimeout(timer);process.off('SIGINT',onInterrupt);process.off('SIGTERM',onInterrupt);
  assert(dirname(scratch)===parent&&basename(scratch).startsWith('.prestige-lot-'));
  await rm(scratch,{recursive:true,force:true});
 }
}
