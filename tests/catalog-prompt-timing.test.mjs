import test from 'node:test';
import assert from 'node:assert/strict';
import {chmod,mkdtemp,mkdir,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {beginTiming,confirmDispatched,recordPhase,observePublication} from '../tools/civilization/catalog-prompt-timing.mjs';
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
  const phase=(name,artifactBytes=Buffer.from(name))=>recordPhase({base,id,version,phase:name,artifactBytes});
  const begin=await beginTiming(start);assert.equal(begin.beforeCount,1);
  await assert.rejects(phase('staged')); // no delivery yet
  await assert.rejects(beginTiming(start)); // no reset on retry
  await assert.rejects(observePublication({base,id,version,currentCommit:beforeCommit,remoteReadback:remote(beforeCommit)})); // no delivery yet
  await assert.rejects(confirmDispatched({base,id,version,promptBytes:Buffer.from('different'),deliveryRef:'fixture-message'}));
  await confirmDispatched({base,id,version,promptBytes,deliveryRef:'fixture-message'});
  await assert.rejects(observePublication({base,id,version,currentCommit:beforeCommit,remoteReadback:remote(beforeCommit)})); // not yet admitted
  await assert.rejects(phase('worker'),/out-of-order/);
  await assert.rejects(phase('staged',Buffer.alloc(0)));
  const staged=await phase('staged');
  await assert.rejects(phase('staged'),/out-of-order/);
  await assert.rejects(phase('writer'),/out-of-order/);
  const cli=fileURLToPath(new URL('../tools/civilization/catalog-prompt-timing.mjs',import.meta.url));
  await writeFile('report','worker');
  const worker=JSON.parse(execFileSync(process.execPath,[cli,'phase',base,id,version,'worker','report']));
  const writer=await phase('writer');
  const d=join(base,(await readdir(base))[0]),digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  assert.equal(staged.intentSha256,digest(await readFile(join(d,'dispatch-intent.json'))));
  assert.equal(worker.previousSha256,digest(await readFile(join(d,'staged.json'))));
  assert.equal(worker.artifactSha256,digest('worker'));
  assert.equal(writer.authority,false);
  const legacy=join(root,'legacy');
  await beginTiming({...start,base:legacy});
  await confirmDispatched({base:legacy,id,version,promptBytes,deliveryRef:'fixture-legacy'});
  const changed=await save([{...baseline,sourceVersion:version},{canonicalId:id,sourceVersion:version}]);
  await assert.rejects(observePublication({base,id,version,currentCommit:changed,remoteReadback:remote(changed)}),/exact prefix/);
  const currentCommit=await save([baseline,{canonicalId:id,sourceVersion:version}]);
  await assert.rejects(observePublication({base,id,version,currentCommit,remoteReadback:remote(beforeCommit)})); // stale official readback
  const file=join(d,'writer.json'),original=await readFile(file);
  await chmod(file,0o600); // simulate an external edit to a read-only checkpoint
  await writeFile(file,JSON.stringify({...writer,artifactSha256:digest('changed')}));
  await assert.rejects(observePublication({base,id,version,currentCommit,remoteReadback:remote(currentCommit)}),/custody/);
  await writeFile(file,original);
  const result=await observePublication({base,id,version,currentCommit,remoteReadback:remote(currentCommit)});
  assert.deepEqual(result.phases,{staged,worker,writer});
  assert.equal(staged.sincePreviousMs+worker.sincePreviousMs+writer.sincePreviousMs+result.writerToReadbackMs,result.elapsedFromConfirmedMs);
  assert.equal(result.confirmSha256,writer.confirmSha256);
  assert.deepEqual(JSON.parse(await readFile(join(d,'published.json'))),result);
  const old=await observePublication({base:legacy,id,version,currentCommit,remoteReadback:remote(currentCommit)});
  assert.equal(old.writerToReadbackMs,null);
  assert.deepEqual(old.phases,{staged:null,worker:null,writer:null});
  await assert.rejects(recordPhase({base:legacy,id,version,phase:'staged',artifactBytes:promptBytes}),/already recorded/);
  assert.equal(result.number,2);assert(result.elapsedFromPreparedMs>=result.elapsedFromConfirmedMs);assert.equal(result.dispatchPreparedAt,begin.preparedAt);
  await assert.rejects(observePublication({base,id,version,currentCommit,remoteReadback:remote(currentCommit)})); // no end reset
  await assert.rejects(beginTiming({...start,beforeCommit:currentCommit,remoteReadback:remote(currentCommit)})); // never backdate already admitted
 }finally{process.chdir(previous);await rm(root,{recursive:true,force:true});}
});
