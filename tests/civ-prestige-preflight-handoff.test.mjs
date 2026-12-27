import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {validatePassiveSource,publicNativeGeometry,preparePrestigePreflightHandoff,bindPrestigePreflightReservation} from '../tools/civilization/prestige-preflight-handoff.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const fixture=path.join(root,'docs/developer-checkpoints/evidence/2026-12-27/business15-academies-job-ready/forest');
const sha=b=>createHash('sha256').update(b).digest('hex'), read=n=>fs.readFileSync(path.join(fixture,n)),j=n=>JSON.parse(read(n));
const pins={source:'fb9b902f8a23747359c78c72c2a7e4ccae4bcaf201dfa67f98c1974b83a977b3',native:'cc79a384e32636e667b0ad925978e6e69f0a14c58b00f348d3cf8c15e4b22d18',pair:'dd4be16138154e4be5b16f5727c71198173e3c85528d4f001bcbfca0e212164c',report:'d2304981d1c25bc7922d75f8a77ecc15265a00038b1c2a45be26faf8c41a7a33'};
const input=()=>({source:j('source.json'),version:pins.source,contract:j('intake.json').contract,priorReceipt:j('job-ready-receipt.json'),priorReport:j('report.json'),priorPair:j('pair.json')});
test('real archived passive source, exact native/public course and old actual cold validate',()=>{
 for(const [k,v] of Object.entries(pins))assert.equal(sha(read(k+'.json')),v);
 const i=input();validatePassiveSource(i);
 const g=publicNativeGeometry(j('native.json'),i.priorPair,i.contract);
 assert.equal(g.owner,i.source.id);assert.equal(g.seed,27070);assert.deepEqual(g.origin,[1991,10,2031]);assert(g.road.length>0);
});
test('changed source policy and prior role/custody fail closed',()=>{
 for(const mutate of [i=>i.source.features[0].active=true,i=>i.priorReceipt.workerFree=false,i=>i.priorReport.role.worker=true,i=>i.priorReport.settingsSave='invented',i=>i.priorReport.originClosed='open',i=>i.priorReport.cold.changed=true,i=>i.version='0'.repeat(64)]){
  const i=input();mutate(i);assert.throws(()=>validatePassiveSource(i));
 }
});
test('wrong native contract, missing course or wrong stage fail closed',()=>{
 for(const mutate of [n=>n.results[0].accepted.publicApproachCourse.contractSha256='0'.repeat(64),n=>delete n.results[0].accepted.publicApproachCourse,n=>n.results[0].accepted.stageSha256='0'.repeat(64)]){
  const n=j('native.json');mutate(n);const i=input();assert.throws(()=>publicNativeGeometry(n,i.priorPair,i.contract));
 }
});
test('unregistered role and canonical output are refused without any live launch',async()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'prestige-handoff-'));
 try{
  await assert.rejects(preparePrestigePreflightHandoff({canonicalRoot:root,output:path.join(d,'out.json'),role:'blacksmith'}),/No registered/);
  await assert.rejects(preparePrestigePreflightHandoff({canonicalRoot:root,output:path.join(root,'not-written.json'),role:'passive-public-access'}),/outside canonical/);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('corrupted outer handoff and forged phase/old revision refused',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'prestige-handoff-'));
 try{
  const f=path.join(d,'handoff.json'),out=path.join(d,'out.json');
  const h={schema:'mythwrought.prestige-preflight-handoff.v1',phase:'pre-reservation-ready',allowHistorical:false,requiresRootReservation:true,ownerSpec:{queueRevision:5}},b=Buffer.from(JSON.stringify(h)); fs.writeFileSync(f,b);
  const args={canonicalRoot:root,handoffFile:f,handoffSha256:sha(b),subjectOutput:out,ownerSpec:{queueRevision:5}};
  assert.throws(()=>bindPrestigePreflightReservation({...args,handoffSha256:'0'.repeat(64)}),/changed/);
  assert.throws(()=>bindPrestigePreflightReservation(args),/fresh owner/);
  assert(!fs.existsSync(out));
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});