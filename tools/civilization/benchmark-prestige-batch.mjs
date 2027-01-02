// Same workload for a clean q1960 tree and the updated copy. No placement or catalog I/O.
import {mkdtempSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]??'.');
const {createFileJournal,runBatchDryRun}=await import(pathToFileURL(join(root,'tools/civilization/prestige-batch-queue.mjs')));
const dir=mkdtempSync(join(tmpdir(),'prestige-benchmark-'));
try {
 const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const candidates=Array.from({length:200},(_,i)=>({canonicalId:'benchmark-'+i,sourceVersion:hash(i),
   poses:[0,1,2].map(turns=>({origin:[i*12,9,12],turns}))}));
 const stages={cheap:Array.from({length:6},(_,i)=>({name:'check-'+i,version:1,run:()=>({verdict:'pass'})})),
   site:{name:'pose',run:(c,p)=>p.turns===2?{verdict:'pass',evidence:hash(c)}:{verdict:'refused',reason:'synthetic'}},
   handoff:{name:'report',run:()=>({state:'unverified',wrote:false})}};
 const trials=[];
 for(let i=0;i<3;i++){
   const file=join(dir,'bench-'+i);
   const run=()=>runBatchDryRun({candidates,stages,journal:createFileJournal(file),clock:()=>0,
     limits:{posesPerCandidate:3,attemptsPerCandidate:3,msPerCandidate:600000}});
   const t=performance.now(),a=await run(),cold=performance.now()-t,u=performance.now(),b=await run(),warm=performance.now()-u;
   assert.deepEqual(a.records,b.records);assert.equal(a.work.executed,2000);assert.equal(b.work.executed,0);
   trials.push({cold,warm,bytes:statSync(file).size,digest:hash(a.records)});
 }
 const median=k=>trials.map(r=>r[k]).sort((a,b)=>a-b)[1];
 console.log(JSON.stringify({synthetic:true,candidates:200,workUnits:2000,medianFreshMs:median('cold'),medianResumeMs:median('warm'),trials},null,2));
}finally{rmSync(dir,{recursive:true,force:true});}
