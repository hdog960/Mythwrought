import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {verifyReviewedMosswhorl} from '../tools/civilization/reviewed-mosswhorl-two-site.mjs';
import {openCanonicalEvidenceBank} from '../tools/civilization/compact-canonical-evidence.mjs';
import {openProductionQualificationReceipt,assessOriginalProductionIntake} from '../tools/civilization/production-qualification-receipts.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=path.join(root,'docs/developer-checkpoints/evidence/2026-12-27/mosswhorl-seed-barn-628');
const read=f=>fs.readFileSync(path.join(dir,f)),json=f=>JSON.parse(read(f)),sha=b=>createHash('sha256').update(b).digest('hex');
const review=json('review.json'),artifacts=json('typed-artifacts.json'),prefab=json('prefab.json'),sites=['site-a.json','site-b.json'].map(json);
const bank=openCanonicalEvidenceBank({root,indexPath:path.join(dir,'artifact-index.json'),expectedIndexSha256:'6a5fdbd88180a9317f3ec603218a231d12d960b4dad410bc4308ba92cb707662',localDirectory:path.join(dir,'artifacts')});
const context={entry:review.entry,prefab,sites,artifacts,readArtifact:bank};
test('Mosswhorl exact archived actual two-site roles, cold and all-owner visual proof',async()=>{
  const pins=await verifyReviewedMosswhorl(context);
  assert.deepEqual(pins,review.expectedRoleEvidencePins);
  assert.deepEqual(pins,json('writer-result.json').writer.verification.roleEvidence[0].pins);
  const open=async raw=>{const b=Buffer.from(JSON.stringify(raw));return openProductionQualificationReceipt({bytes:b,expectedSha256:sha(b),readArtifact:bank,verifyAssertion:({check,reference,receipt})=>receipt.evidence[check].artifactSha256===reference.artifactSha256&&pins.includes(reference.artifactSha256)});};
  const [p,...s]=await Promise.all([prefab,...sites].map(open));
  assert.equal(assessOriginalProductionIntake({entry:review.entry,prefab:p,sites:s,expectedScopes:review.expectedScopes}).state,'ready-for-owner-write');
});
for(const [name,mutate] of [
  ['wrong role',c=>c.entry.role='inventory-clerk'],
  ['duplicate site',c=>c.sites[1]=c.sites[0]],
  ['duplicate seed',c=>c.sites[1].scope.seed=c.sites[0].scope.seed],
  ['forged visual pin',c=>c.artifacts.files['A-visual-only.json']=c.artifacts.files['B-warm-exterior.json']],
  ['changed scope',c=>c.sites[0].scope.origin=[1,2,3]]
])test('Mosswhorl refuses '+name,async()=>{const c=structuredClone({entry:review.entry,prefab,sites,artifacts});mutate(c);await assert.rejects(verifyReviewedMosswhorl({...c,readArtifact:bank}));});
for(const [name,f] of [['changed cold data','A-cold-workday.json'],['changed cold ledger','B-cold-ledger.json'],['forged actual visual bytes','A-retained-exterior-0.png']])test('Mosswhorl refuses '+name,async()=>{
  await assert.rejects(verifyReviewedMosswhorl({...context,readArtifact:async h=>h===artifacts.files[f]?Buffer.from('{}'):bank(h)}));
});
