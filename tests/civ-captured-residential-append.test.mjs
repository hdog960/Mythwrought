import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {checkCapturedAppendChain,checkResidentialReceiverAppend} from '../tools/civilization/prestige-site-handback.mjs';
const git=(...a)=>execFileSync('git',a,{maxBuffer:1<<25}),sha=b=>createHash('sha256').update(b).digest('hex');
const build=rev=>{const commit=git('rev-parse',rev).toString().trim();return {commit,seal:sha(git('show',commit+':nonblock-stage-assets.json')),approvals:sha(gunzipSync(git('show',commit+':assets/civilization/ordinary-desert-production/production-approvals.json.gz')))}};
const from=build('103385772e7a896572ad531c4d7322539c3c66ac'),to=build('9a28a4502ea827f8c2cddb677f5b05d013b65b91');
const subject={canonicalId:'r1:greenhouse:temperate:large:001',sourceVersion:'b2b77d45d6434021ae5dd9e4cdd9c2dd9ef0fa6042c44257e2aa731c566064cc'};
const id='r1:house:enchanted-forest:medium:014',v='020581a380dcee4494138db912448a84d9ab751eabd571113de0d4ded3997303',p='assets/civilization/ordinary-desert-production/residential-receiving.mjs',a=git('show','0fc14153b:'+p),b=git('show','9a28a4502:'+p);
const decode=x=>{const [,t,f]=/^export const templates = ([\s\S]+?);\r?\n(?:\r?\n)?export const fixtureOverlays = ([\s\S]+?);\r?\n?$/.exec(x.toString());return[JSON.parse(t),JSON.parse(f)]};
const encode=(t,f)=>Buffer.from('export const templates = '+JSON.stringify(t)+';\nexport const fixtureOverlays = '+JSON.stringify(f)+';\n');
test('actual unrelated theater and exact residential receiver append retain Temperate proofs',()=>assert.equal(checkCapturedAppendChain(from,to,subject,{biome:'temperate',classification:'village'}),2));
test('same relevant Forest Village pool still refuses',()=>assert.throws(()=>checkCapturedAppendChain(from,to,subject,{biome:'enchanted-forest',classification:'village'}),/changes captured site pool/));
test('actual residence appends only the new source; previous room or fixture changes refuse',()=>{assert(checkResidentialReceiverAppend(a,b,id,v));let[t,f]=decode(b);t[0].room='changed';assert.throws(()=>checkResidentialReceiverAppend(a,encode(t,f),id,v),/changed earlier residential templates/);[t,f]=decode(b);const k=Object.keys(f).find(k=>k!==id);f[k].sourceVersion=v;assert.throws(()=>checkResidentialReceiverAppend(a,encode(t,f),id,v),/changed earlier residential fixtures/);[t,f]=decode(b);t.at(-1).sourceVersion='0'.repeat(64);assert.throws(()=>checkResidentialReceiverAppend(a,encode(t,f),id,v),/foreign or duplicate/);assert.throws(()=>checkResidentialReceiverAppend(a,Buffer.concat([b,Buffer.from('console.log(1)')]),id,v),/unknown residential receiver/);});

test('an exact residence with no fixture overrides adds only its own room records; foreign fixture changes still refuse',()=>{
  const [oldTemplates,oldFixtures]=decode(a),[newTemplates,newFixtures]=decode(b);
  const {[id]:unused,...noOverride}=newFixtures;
  assert.deepEqual(noOverride,oldFixtures);
  assert(checkResidentialReceiverAppend(a,encode(newTemplates,noOverride),id,v));
  const foreign=structuredClone(noOverride);foreign['wrong-house']={sourceVersion:v,overrides:[]};
  assert.throws(()=>checkResidentialReceiverAppend(a,encode(newTemplates,foreign),id,v),/changed earlier residential fixtures/);
  assert.throws(()=>checkResidentialReceiverAppend(a,encode(newTemplates,{...noOverride,[id]:{sourceVersion:'0'.repeat(64),overrides:[]}}),id,v),/wrong residential fixture/);
});
