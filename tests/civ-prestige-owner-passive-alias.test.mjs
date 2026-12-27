import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {readArchivedNativeReport} from '../tools/civilization/prestige-owner-claims.mjs';
const fixture=new URL('../docs/developer-checkpoints/evidence/2026-12-27/pixel-temperate-research-small02-job-ready/',import.meta.url);
const job=JSON.parse(fs.readFileSync(new URL('job-ready-receipt.json',fixture))),native=fs.readFileSync(new URL('native.json',fixture)),owner=job.id;
const args={owner,job,pairPath:'evidence/native-pair.json',standardPath:'evidence/native-report.json'};
test('exact independent committed passive job receipt pins historical native alias',()=>{
 let readPath;
 const bytes=readArchivedNativeReport({...args,has:()=>false,read:p=>(readPath=p,native)});
 assert.equal(readPath,'evidence/native.json');assert.deepEqual(bytes,native);
});
test('present standard never silently falls back, even if corrupt',()=>{
 let reads=[];assert.throws(()=>readArchivedNativeReport({...args,has:()=>true,read:p=>(reads.push(p),Buffer.from('changed'))}),/Changed committed passive native report/);
 assert.deepEqual(reads,['evidence/native-report.json']);
 assert.deepEqual(readArchivedNativeReport({...args,has:()=>true,read:p=>(assert.equal(p,args.standardPath),native)}),native);
});
test('wrong role, schema or source class never accesses passive-only alias',()=>{
 for(const override of [{job:{...job,workerFree:false}},{job:{...job,role:'butcher'}},{job:{...job,schema:'other'}},{owner:'r3:blacksmith:temperate:small:2'}]){
  assert.throws(()=>readArchivedNativeReport({...args,...override,has:()=>false,read:p=>{assert.equal(p,args.standardPath);throw Error('missing stock native');}}),/missing stock native/);
 }
});
test('missing or changed original receipt hash rejects even correct raw alias',()=>{
 for(const pin of [undefined,'0'.repeat(64)])assert.throws(()=>readArchivedNativeReport({...args,job:{...job,nativeReportSha256:pin},has:()=>false,read:()=>native}),/Changed committed passive native report/);
});