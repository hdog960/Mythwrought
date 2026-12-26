// Explicit offline controls. Read the frozen originals only. No visits or synthetic frames.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {judgeFrame,checkBurst,finishWarm,largeSchema,planLargePalace} from './large-palace-views.mjs';
import {checkPalaceVisit,checkReviewedPalaceVisit} from './verify-palace-access.mjs';
import {originalInstitutionPlacement} from '../../src/civilization/original-institution.mjs';

const root='docs/developer-checkpoints/evidence/2026-12-25/';
const palace=root+'business-pool-10-palace/desert-large/';
const tower=root+'gizmo-desert-large2-watchtower-retreat-verified-job-ready/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=name=>readFileSync(palace+name);
const json=(k,dir=palace)=>JSON.parse(readFileSync(dir+k+'.json'));
const source=json('source'),native=json('native'),pair=json('pair'),report=json('report');
const sourceVersion='d64d5e994cbd43f02916d3404af095b8ce71fa3614cd391aefd28981aa94a5c1';
assert.equal(sha(read('source.json')),sourceVersion);
assert.equal(sha(read('pair.json')),'d73d016e6ec258400b3f72a44b19ee0195d658245b8a35d113ee55a3d9423009');
const rowsAt=origin=>source.cells.map(c=>({at:c.at.map((n,i)=>n+origin[i]),role:c.role}));
const raw=json('actual-job-report',tower),actual=raw.visualUnion.captured;
const rows=json('original-source',tower).modules.flatMap(m=>m.cells.map(c=>({at:raw.plot.origin.map((n,i)=>n+c[i])})));
const [shot]=actual,f=shot.frame;
const judge=(v=f)=>judgeFrame(rows,shot,v,shot.priorFrame,f.camera.aspect);

test('exact source and translated owners at both requested origins',()=>{
  assert.equal(source.cells.length,7921);
  const owners=sourceOwnerKeys(rowsAt([2664,13,-1170]));
  assert.equal(owners.length,31);
  const missing=['168,-71','169,-71','sky:166,-71,0','sky:167,-71,0','sky:168,-71,0','sky:168,-71,1','sky:169,-71,0','sky:169,-71,1'];
  assert(missing.every(k=>owners.includes(k)));
  const other=sourceOwnerKeys(rowsAt([4321,11,-407]));
  assert.equal(other.length,18);
  console.log(JSON.stringify({sourceVersion,owners,missing,second:other}));
});
test('authentic Palace warm summaries cover 19 owners, interior alone and foreign origins fail',()=>{
  assert.equal(sha(read('report.json')),'ed5ea9fbd3df58b1530045044631c2de660f71fb6cfb909edcfcf0f3e97b7d0e');
  const owners=sourceOwnerKeys(rowsAt(report.plot.origin));
  const warm=[report.exterior,report.interior];
  for(const [i,v] of warm.entries()){
    assert.equal(sha(read(i?'interior.png':'exterior.png')),v.sha256);
    assert(v.witness.ready&&v.witness.healthy&&v.witness.expected.every(k=>v.witness.drawn.includes(k)));
  }
  assert.equal(finishWarm(owners,warm).covered.length,19);
  assert.throws(()=>finishWarm(owners,[report.interior]),/Incomplete/);
  assert.throws(()=>finishWarm(sourceOwnerKeys(rowsAt([2664,13,-1170])),warm),/foreign/);
  assert.throws(()=>finishWarm(sourceOwnerKeys(rowsAt([4321,11,-407])),warm),/foreign/);
});
test('raw stock observation and full authenticated watchtower owner set, no report translation',()=>{
  const j=judge();
  assert(j.ok&&j.w.ineligible.length>0);
  assert.deepEqual(j.w,shot.witness);
  assert.equal(sha(readFileSync(tower+shot.imageName)),shot.imageSha256);
  for(const v of actual)assert.equal(sha(readFileSync(tower+v.imageName)),v.imageSha256);
  const u=finishWarm(sourceOwnerKeys(rows),actual);
  assert.equal(u.covered.length,26);
  assert.deepEqual(u.covered,raw.visualUnion.covered);
  assert.throws(()=>finishWarm(u.owners,[shot]),/Incomplete/);
  assert.throws(()=>finishWarm(sourceOwnerKeys(rowsAt([2664,13,-1170])),actual),/foreign/);
  assert.throws(()=>checkBurst(rows,shot,{...shot,samples:[f,f,f]},f.camera.aspect),/Nonconsecutive/);
});
test('never drop an eligible owner, even with camera-selection and other healthy draws',()=>{
  const key=shot.witness.expected[0];
  for(const k of ['resident','drawn','pending']){
    const copy=structuredClone(f);
    copy[k]=k==='pending'?[...copy[k],key]:copy[k].filter(x=>x!==key);
    assert.equal(judge(copy).ok,false,k);
  }
  const other=structuredClone(f);
  other.drawn=other.drawn.map(k=>k===key?'sky:9999,9999,0':k);
  assert.equal(judge(other).ok,false);
  for(const change of [v=>v.graphics.lost=true,v=>v.graphics.faults.push('fault'),
    v=>v.camera.eye[0]++,v=>v.camera.aspect=1,v=>v.pose.x++,v=>v.pose.onGround=false,
    v=>v.pose.creative=true,v=>v.frame=shot.priorFrame+8,v=>v.yaw+=.5])
    {const copy=structuredClone(f);change(copy);assert.throws(()=>judge(copy));}
});
test('legacy Large receipt remains on the original release, never promoted to a current visit',async()=>{
  assert(process.env.BUILDER,'Set BUILDER to the exact clean Builder path');
  const {createPlacementContract}=await import(pathToFileURL(resolve(process.env.BUILDER,'src/building-pool/unified/placement.mjs')));
  const contract=createPlacementContract({...originalInstitutionPlacement(source,sourceVersion).placement,orientations:[0]});
  assert.equal(sha(JSON.stringify(contract)),report.contractSha256);
  const inputs={source,native,pair,contract,audit:json('cold-audit'),manifest:json('nonblock-stage-assets')};
  const current=readFileSync('sw-m5.js','utf8').match(/const ASSET_RELEASE='([^']+)'/)[1];
  assert.notEqual(report.worker.release,current);
  assert.throws(()=>checkPalaceVisit(report,inputs),e=>e.actual===report.worker.release&&e.expected===current);
  console.log(JSON.stringify({historicalReleaseRefusal:report.worker.release,current}));
  for(const bad of [{settingsSave:''},{originClosed:''}])
    assert.throws(()=>checkPalaceVisit({...report,...bad},inputs),e=>Array.isArray(e.actual));
  await assert.rejects(checkReviewedPalaceVisit({...report,schema:largeSchema,visualUnion:raw.visualUnion},inputs,read));
});
test('mounted stock Desert Large Town control only, front and complementary coverage',async()=>{
  const plan=await planLargePalace({source,plot:report.plot,paving:pair.paving,aspect:report.exterior.witness.camera.aspect});
  assert.equal(plan.owners.length,19);
  assert(plan.forecast[0].startsWith('north@')&&plan.forecast.length>=2);
  const views=plan.forecast.map(k=>plan.exterior.find(v=>v.label===k));
  for(const v of views)assert(v.wallCells.length>=2&&v.roofCells.length);
  assert.deepEqual([...new Set(views.flatMap(v=>v.countable))].sort(),plan.owners);
  console.log(JSON.stringify({mountedPredictionOnly:true,site:report.scope.site,contract:report.contractSha256,
    aspect:plan.aspect,ranked:plan.exterior.length,views:views.map(v=>[v.label,v.countable.length,v.wallCells.length,v.roofCells.length])}));
});
