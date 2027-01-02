import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, appendFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFileJournal, runBatchDryRun} from '../tools/civilization/prestige-batch-queue.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),'mw-queue-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'progress.jsonl');
  const config = {
    candidates: ['a','b'].map(id=>({canonicalId:id,sourceVersion:id.repeat(64),poses:[{turns:0}]})),
    limits: {posesPerCandidate:1,attemptsPerCandidate:1,msPerCandidate:60000},
    stages: {
      cheap: [{name:'screen',run:()=>({verdict:'pass'})}],
      site: {name:'lot',version:1,run:()=>({verdict:'pass',evidence:1})},
      handoff: {name:'handoff',run:(_,claim)=>({seen:claim.evidence})}
    }
  };
  return {file,config,run:()=>runBatchDryRun({...config,journal:createFileJournal(file)})};
}

test('resume a broken final record, refuse damaged history, and do not lose a valid unterminated Unicode row',async t=>{
  const {run,file}=fixture(t);
  const r=await run();
  assert.equal(r.work.executed,6);
  writeFileSync(file,readFileSync(file).subarray(0,-21));
  assert.equal((await run()).work.executed,1);
  assert.equal((await run()).work.executed,0);
  writeFileSync(file,readFileSync(file).subarray(0,-1));
  const standalone=createFileJournal(file);
  standalone.append({key:'ü',ms:1,result:{a:'é'}});
  assert.equal(standalone.read().length,7);
  appendFileSync(file,'{"half":');
  assert.equal((await run()).work.executed,0);
  const good=readFileSync(file,'utf8');
  writeFileSync(file,good.replace('é','x'));
  await assert.rejects(run(),/Changed Prestige journal/);
  writeFileSync(file,'bad\n'+good);
  await assert.rejects(run(),/Corrupt Prestige journal/);
});
test('a new site proof cannot inherit the old writer handoff',async t=>{
  const {run,config}=fixture(t);
  assert.equal((await run()).records[0].boundary.seen,1);
  config.stages.site={name:'lot',version:2,run:()=>({verdict:'pass',evidence:2})};
  const b=await run();
  assert.equal(b.work.reused,2);
  assert.equal(b.records[0].boundary.seen,2);
});
test('an input changed inside the final hook strips all pending claims and does not cache that hook',async t=>{
  const {run,config}=fixture(t);
  let current=true;
  config.isCurrent=()=>current;
  config.stages.handoff.run=c=>{current=c.canonicalId!=='b';return {seen:true};};
  const stale=await run();
  assert.equal(stale.state,'stale-input');
  assert(!stale.records.some(r=>r.claim||r.boundary));
  current=true;
  config.stages.handoff.run=()=>({seen:true});
  assert.equal((await run()).work.executed,1);
});
test('invalid stage replies never poison the retry',async t=>{
  const {run,config}=fixture(t);
  config.stages.site.run=()=>({verdict:'unknown'});
  await assert.rejects(run(),/Unknown verdict/);
  config.stages.site.run=()=>({verdict:'pass'});
  assert.equal((await run()).work.executed,4);
});
