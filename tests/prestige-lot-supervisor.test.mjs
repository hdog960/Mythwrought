import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,basename} from 'node:path';
import {runSupervisedInitialPrestige} from '../tools/civilization/prestige-lot-supervisor.mjs';

async function fixture(t){
 const parent=tmpdir(),root=await mkdtemp(join(parent,'prestige-supervisor-test-'));
 t.after(async()=>{assert(dirname(root)===parent&&basename(root).startsWith('prestige-supervisor-test-'));await rm(root,{recursive:true,force:true});});
 const worker=join(root,'worker.mjs');
 await writeFile(worker,`
 import {mkdirSync,writeFileSync} from 'node:fs';
 import {join} from 'node:path';import {createHash} from 'node:crypto';
 const [kind,,output]=process.argv.slice(2),pair='exact synthetic bytes';
 if(kind==='--discover'){
  process.send({phase:'discover-site'});
  process.send({discoveryRefusal:{reason:process.argv[3]==='known'?'center-water':'secret/path',
    observed:{reason:'center-water',x:314,z:-201,biome:'snow',site:'secret owner',stack:'C:/Users/private/secret.json',minY:'secret'}}});
  console.error('ERR_ASSERTION private secret stack');
  process.exitCode=1;
 }else{
 process.send({phase:'stock-materializer-and-road'});
 mkdirSync(output);
 if(kind!=='refused')writeFileSync(join(output,'pair.json'),pair);
 if(kind==='setup-error'){console.error('ENOENT C:/Users/private/account/secret.json');process.exit(1);}
 if(kind==='busy'){console.log('provisional success must never leak');while(true){}}
 const ok=kind!=='refused',summary={ok,authority:'detached-only',admitted:false,state:ok?'success':'no-fit',
  ...(ok&&{pairSha256:kind==='corrupt'?'0'.repeat(64):createHash('sha256').update(pair).digest('hex')})};
 writeFileSync(join(output,'summary.json'),JSON.stringify(summary));
 if(!ok)process.exitCode=1;
 }
 `);
 return {root,worker,run:(kind,name,ms)=>runSupervisedInitialPrestige(['--deadline-ms='+ms,kind,'pin',join(root,name)],{file:worker})};
}

test('a complete successful pair and stock refusal are preserved; a corrupt pair is unpublished',async t=>{
 const {root,run}=await fixture(t);
 const good=await run('ok','good',2500);assert.equal(good.code,0);
 assert.equal(await readFile(join(root,'good','pair.json'),'utf8'),'exact synthetic bytes');
 const timing=JSON.parse(await readFile(join(root,'good','supervisor-timing.json')));
 assert(timing.phases.some(r=>r.phase==='stock-materializer-and-road'));
 const bad=await run('refused','refused',2500);assert.equal(bad.code,1);
 assert.equal(JSON.parse(await readFile(join(root,'refused','summary.json'))).state,'no-fit');
 await assert.rejects(run('corrupt','corrupt',2500),/Unsealed detached pair/);
 assert(!((await readdir(root)).includes('corrupt')));
 const setup=await run('setup-error','setup-error',2500);assert.equal(setup.state,'worker-failed');
 assert.match(setup.stderr,/ENOENT/);assert.doesNotMatch(setup.stderr,/private|secret|Users/);
});

test('blocked event-loop child is killed at the process deadline; no partial result and next lot succeeds',async t=>{
 const {root,run}=await fixture(t);
 const stopped=await run('busy','stopped',650);
 assert.equal(stopped.code,124);assert.equal(stopped.state,'site-timed-out');assert.equal(stopped.stdout,undefined);
 assert(stopped.timing.phases.some(r=>r.phase==='stock-materializer-and-road'));
 assert.deepEqual(await readdir(root),['worker.mjs']);
 const next=await run('ok','independent',2500);assert.equal(next.code,0);
 assert.equal(await readFile(join(root,'independent','pair.json'),'utf8'),'exact synthetic bytes');
});

test('only typed discovery details are exposed; failures publish no artifact',async t=>{
 const {root,worker}=await fixture(t);
 const request=(name,kind)=>runSupervisedInitialPrestige(['--deadline-ms=2500','--discover',kind,'pin',join(root,name)],{file:worker});
 const known=await request('known','known');
 assert.equal(known.state,'site-discovery-refused');
 assert.deepEqual(known.discoveryRefusal,{reason:'center-water',x:314,z:-201,biome:'snow'});
 assert.doesNotMatch(JSON.stringify(known),/private|secret|Users/);
 const unknown=await request('unknown','unknown');
 assert.equal(unknown.state,'worker-failed');assert(!unknown.discoveryRefusal);
 assert.doesNotMatch(JSON.stringify(unknown),/private|secret|Users/);
 assert.deepEqual(await readdir(root),['worker.mjs']);
});

test('source qualification mismatch gives actionable typed reason, never raw source paths',async t=>{
 const {root,worker}=await fixture(t);
 const fresh=join(root,'typed-source-worker.mjs');
 await writeFile(fresh,`process.send({phase:'verify-frozen-source'});process.send({sourceRefusal:{reasons:[{check:'scope',reason:'mode-changed',details:'C:/Users/private/secret'},{check:'subject',reason:'unknown-secret'}],stack:'secret'}});console.error('ERR_ASSERTION C:/Users/private/secret');process.exitCode=1;`);
 const x=await runSupervisedInitialPrestige(['--deadline-ms=2500','request','pin',join(root,'typed-source')],{file:fresh});
 assert.equal(x.state,'source-proof-refused');
 assert.deepEqual(x.sourceRefusal,{reasons:[{check:'scope',reason:'mode-changed'}]});
 assert.doesNotMatch(JSON.stringify(x),/private|Users|secret/);
});
