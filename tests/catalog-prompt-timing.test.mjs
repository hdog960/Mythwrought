import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {beginTiming,confirmDispatched,observePublication} from '../tools/civilization/catalog-prompt-timing.mjs';
test('immutable dispatch and publication timing require exact original and actual append readback',async()=>{
 // Deliberately synthetic fixture; no production ledger, remote, or history mutation.
 const root=await mkdtemp(join(tmpdir(),'catalog-timing-test-')), previous=process.cwd();
 const run=(...args)=>execFileSync('git',args,{cwd:root,stdio:['ignore','pipe','pipe']}).toString().trim();
 const path='assets/civilization/ordinary-desert-production';
 const baseline={canonicalId:'existing',sourceVersion:'a'.repeat(64)};
 const id='new-source',version='b'.repeat(64),promptBytes=Buffer.from('assign exact source');
 const base=join(root,'timing'),remote=sha=>Buffer.from(sha+'\trefs/heads/development\n');
 async function save(rows){await writeFile(join(root,path,'production-approvals.json.gz'),gzipSync(JSON.stringify({admissions:rows})));run('add','assets');run('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','fixture');return run('rev-parse','HEAD');}
 try{
  run('init','-q');await mkdir(join(root,path),{recursive:true});const beforeCommit=await save([baseline]);process.chdir(root);
  const start={base,id,version,promptBytes,beforeCommit,remoteReadback:remote(beforeCommit)};
  const begin=await beginTiming(start);assert.equal(begin.beforeCount,1);
  await assert.rejects(beginTiming(start)); // no reset on retry
  await assert.rejects(observePublication({base,id,version,currentCommit:beforeCommit,remoteReadback:remote(beforeCommit)})); // no delivery yet
  await assert.rejects(confirmDispatched({base,id,version,promptBytes:Buffer.from('different'),deliveryRef:'fixture-message'}));
  await confirmDispatched({base,id,version,promptBytes,deliveryRef:'fixture-message'});
  await assert.rejects(observePublication({base,id,version,currentCommit:beforeCommit,remoteReadback:remote(beforeCommit)})); // not yet admitted
  const currentCommit=await save([baseline,{canonicalId:id,sourceVersion:version}]);
  await assert.rejects(observePublication({base,id,version,currentCommit,remoteReadback:remote(beforeCommit)})); // stale official readback
  const result=await observePublication({base,id,version,currentCommit,remoteReadback:remote(currentCommit)});
  assert.equal(result.number,2);assert(result.elapsedFromPreparedMs>=result.elapsedFromConfirmedMs);assert.equal(result.dispatchPreparedAt,begin.preparedAt);
  await assert.rejects(observePublication({base,id,version,currentCommit,remoteReadback:remote(currentCommit)})); // no end reset
  await assert.rejects(beginTiming({...start,beforeCommit:currentCommit,remoteReadback:remote(currentCommit)})); // never backdate already admitted
 }finally{process.chdir(previous);}
});
