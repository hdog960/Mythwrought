import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import test from 'node:test';
const run=promisify(execFile),root=fileURLToPath(new URL('../',import.meta.url));
const entry='tools/civilization/prestige-qualification-flow.mjs';
const fixture='tests/fixtures/civ/prestige-qualification-flow-controls.json';
test('command validates genuine predecessor, refuses pin/scope/duplicate and preserves reports',async()=>{
  const folder=await mkdtemp(resolve(root,'tests/.prestige-flow-test-'));
  try{
    const rel=file=>relative(root,resolve(folder,file)).replaceAll('\\','/');
    const invoke=(...args)=>run(process.execPath,[entry,...args],{cwd:root});
    const report=rel('ready.json');
    await invoke(fixture,report,'--validate-only');
    const raw=await readFile(resolve(root,report)), validated=JSON.parse(raw);
    assert.equal(validated.state,'inputs-validated-no-site-run');
    assert.equal(validated.signedRoad.pavers,874);
    assert.equal(validated.signedRoad.plots,14);
    assert.equal(validated.grantsPlacementAuthority,false);
    assert.equal(validated.records.length,2);
    // These are genuine inherited pavers, but neither candidate has a pinned bearing plan.
    for(const r of validated.records)assert.deepEqual(r.frontage,
      {state:'reject',advisoryOnly:true,reason:'missing-owner-pinned-native-stage'});
    assert.ok(validated.records.every(row=>row.site.state==='not-tested'&&row.prefab.state==='missing'));
    assert.equal(validated.records[0].intake.state,'existing');
    assert.equal(validated.records[1].intake.state,'needs-prefab-receipt');
    await assert.rejects(invoke(fixture,report,'--validate-only'),/EEXIST/);
    assert.deepEqual(await readFile(resolve(root,report)),raw);
    const original=JSON.parse(await readFile(resolve(root,fixture)));
    for(const [change,error] of [
      [x=>x.road.expectedPavingSha256='0'.repeat(64),/Unpinned or foreign/],
      [x=>{x.road.site.id='civ:surface-v1:2131249359:-3:-1';},/Unpinned or foreign/],
      [x=>x.candidates.push(x.candidates[0]),/duplicate candidate/],
    ]){
      const changed=structuredClone(original); change(changed);
      await writeFile(resolve(folder,'bad.json'),JSON.stringify(changed));
      await assert.rejects(invoke(rel('bad.json'),rel('never.json'),'--validate-only'),error);
    }
    assert.ok(validated.records.every(r=>!Object.hasOwn(r,'prefabLayerSummary')));
    const precheck=structuredClone(original);
    precheck.pack5SourcePrecheck=true;
    precheck.prefabLayerSummary=true;
    await writeFile(resolve(folder,'precheck.json'),JSON.stringify(precheck));
    await invoke(rel('precheck.json'),rel('precheck-report.json'),'--validate-only');
    const prechecked=JSON.parse(await readFile(resolve(folder,'precheck-report.json')));
    assert.equal(prechecked.records[0].pack5Source.state,'verified'); // exact stock Sunneedle
    assert.equal(prechecked.records[1].pack5Source.state,'not-verified'); // reviewed Ochreshade source only
    assert.equal(prechecked.records[1].pack5Source.reason,'no-authenticated-mounted-ready-overlay');
    assert.ok(prechecked.records.every(c=>c.site.state==='not-tested'));
    assert.equal(prechecked.records[0].prefabLayerSummary.input,'pinned-mount-input');
    assert.equal(prechecked.records[1].prefabLayerSummary.input,'raw-only');
    assert.equal(prechecked.records[1].prefabLayerSummary.note,'no-matching-stock-mount-input');
    assert.ok(prechecked.records.every(c=>c.prefabLayerSummary.advisoryOnly&&!Object.hasOwn(c.prefabLayerSummary,'layers')));
    const layerOnly=structuredClone(precheck);
    delete layerOnly.pack5SourcePrecheck;
    await writeFile(resolve(folder,'layer-only.json'),JSON.stringify(layerOnly));
    await invoke(rel('layer-only.json'),rel('layer-only-report.json'),'--validate-only');
    const layerResult=JSON.parse(await readFile(resolve(folder,'layer-only-report.json')));
    assert.deepEqual(layerResult.records.map(r=>r.prefabLayerSummary),prechecked.records.map(r=>r.prefabLayerSummary));
    assert.ok(layerResult.records.every(r=>r.site.state==='not-tested'&&!Object.hasOwn(r,'pack5Source')));
    const qaWork=structuredClone(original), qaCandidate=qaWork.candidates[1];
    const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
    const packet={schema:'mythwrought.pending-retained-road-qa.v1',
      candidate:{id:qaCandidate.canonicalId,sourceVersion:qaCandidate.sourceVersion,
        biome:original.road.site.biome,classification:original.road.site.classification,
        contractSha256:qaCandidate.contractSha256,contractArtifactSha256:'1'.repeat(64)},sites:[]};
    const packetBytes=Buffer.from(JSON.stringify(packet));
    await writeFile(resolve(folder,'pending-qa.json'),packetBytes);
    qaCandidate.pendingRetainedQa={packet:{file:rel('pending-qa.json'),sha256:sha(packetBytes)},artifacts:[]};
    await writeFile(resolve(folder,'qa-work.json'),JSON.stringify(qaWork));
    await invoke(rel('qa-work.json'),rel('qa-report.json'),'--validate-only');
    const qa=JSON.parse(await readFile(resolve(folder,'qa-report.json')));
    assert.deepEqual(qa.records[1].pendingRetainedQa,{state:'needs-evidence',verifiedSiteCount:0,placementAuthority:false,catalogAuthority:false,sites:[]});
    delete qa.records[1].pendingRetainedQa;
    assert.deepEqual(qa,validated);
    const foreign=Buffer.from(JSON.stringify({...packet,candidate:{...packet.candidate,contractSha256:'2'.repeat(64)}}));
    await writeFile(resolve(folder,'pending-qa-foreign.json'),foreign);
    qaCandidate.pendingRetainedQa.packet={file:rel('pending-qa-foreign.json'),sha256:sha(foreign)};
    await writeFile(resolve(folder,'qa-work.json'),JSON.stringify(qaWork));
    await invoke(rel('qa-work.json'),rel('qa-foreign-report.json'),'--validate-only');
    const foreignOut=JSON.parse(await readFile(resolve(folder,'qa-foreign-report.json')));
    assert.equal(foreignOut.records[1].pendingRetainedQa.reason,'foreign-qualification-flow-qa-packet');
    delete foreignOut.records[1].pendingRetainedQa;
    assert.deepEqual(foreignOut,validated);
    const mismatched=structuredClone(original);
    for(const c of mismatched.candidates)c.contractSha256='0'.repeat(64);
    await writeFile(resolve(folder,'mismatch.json'),JSON.stringify(mismatched));
    await invoke(rel('mismatch.json'),rel('refusal.json')); // loads authentic graded sources; no native rerun
    const refused=JSON.parse(await readFile(resolve(folder,'refusal.json')));
    assert.ok(refused.records.every(r=>r.site.reason==='missing-or-foreign-exact-original-contract'));
    assert.equal(refused.newlyAdmitted,0);
  }finally{await rm(folder,{force:true,recursive:true});}
});
