import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {checkCapturedAppendChain,needsCapturedAppendChain} from '../tools/civilization/prestige-site-handback.mjs';
const git=(...a)=>execFileSync('git',a,{maxBuffer:1<<25}), sha=b=>createHash('sha256').update(b).digest('hex');
const build=rev=>{const commit=git('rev-parse',rev).toString().trim();return {commit,seal:sha(git('show',commit+':nonblock-stage-assets.json')),approvals:sha(gunzipSync(git('show',commit+':assets/civilization/ordinary-desert-production/production-approvals.json.gz')))}};
const from=build('57ebc2fb41cd3f0f6245865a1d8aad7da19e6446'),to=build('c16a17705bcf9a47d46ce382de13f986691f30c3');
const subject={canonicalId:'r1:farm-barn:snow:medium:002',sourceVersion:'ffbe15c44f832289421aff6e8dcfec5c72623bd59e927372f37011f2cae73048'};
test('two actual unrelated independent append releases preserve Snow Village',()=>assert.equal(checkCapturedAppendChain(from,to,subject,{biome:'snow',classification:'village'}),2));
test('same pool for either actual append refuses',()=>{for(const biome of ['mountain','enchanted-forest'])assert.throws(()=>checkCapturedAppendChain(from,to,subject,{biome,classification:'village'}),/changes captured site pool/)});
test('wrong endpoint seal and approvals refuse',()=>{assert.throws(()=>checkCapturedAppendChain(from,{...to,seal:sha('wrong')},subject,{biome:'snow',classification:'village'}),/endpoint differs/);assert.throws(()=>checkCapturedAppendChain({...from,approvals:sha('wrong')},to,subject,{biome:'snow',classification:'village'}),/build approvals/)});
test('a real role receiving runtime change is not an unrelated append',()=>assert.throws(()=>checkCapturedAppendChain(build('91ab176e4'),to,subject,{biome:'snow',classification:'village'}),/changed earlier|shared runtime change/));

test('single real append plus unsealed tool deployment uses the guarded chain, not legacy aggregate deployment',()=>{
  const before=build('103385772'), release=build('21ff87ca0'), tool=build('0fc14153b');
  const scope={biome:'temperate',classification:'town'};
  assert.equal(needsCapturedAppendChain(before,release,1),false);
  assert.equal(needsCapturedAppendChain(before,tool,1),true);
  assert.equal(checkCapturedAppendChain(before,tool,subject,scope),1);
  assert.throws(()=>checkCapturedAppendChain(before,tool,subject,{biome:'mountain',classification:'village'}),/changes captured site pool/);
});

test('one exact cache anchor newline change during stock geometry insertion does not invalidate unrelated sites',()=>{
  const before=build('91eb0dd22'), after=build('552549c1f');
  assert.equal(checkCapturedAppendChain(before,after,subject,{biome:'mountain',classification:'village'}),1);
  assert.throws(()=>checkCapturedAppendChain(before,after,subject,{biome:'temperate',classification:'town'}),/changes captured site pool/);
});
