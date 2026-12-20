// Gather the same immutable prefab once and independent browser evidence per site.
// Run from the checkout used for the trials. This never writes an approval or a save.
// PREFAB_DIR holds manifest.json and its content-addressed artifacts/. Each TRIAL_DIR
// has acquisition.json, request.json, plan/ from prepare-initial-prestige and live/
// from civ-prestige-initial-road-browser. Supply the printed index digest and output
// directory to prepare-passive-prestige-review, using --witness-only for one trial.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pins } from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';

const [prefab,manifestSha,output,...sites] = process.argv.slice(2);
assert(output && (sites.length===1 || sites.length===2),
  'PREFAB_DIR MANIFEST_SHA256 NEW_EVIDENCE_DIR TRIAL_DIR [INDEPENDENT_TRIAL_DIR]');
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const raw = await readFile(join(prefab,'manifest.json'));
assert.equal(sha(raw),manifestSha);
const manifest = JSON.parse(raw);
assert.equal(manifest.candidates.length,1);
const [candidate] = manifest.candidates;
const {artifactSha256,canonicalId,sourceVersion} = candidate;
const files = new Map();
for (const entry of await readdir(join(prefab,'artifacts'),{withFileTypes:true})) {
  assert(entry.isFile() && /^[0-9a-f]{64}$/.test(entry.name),'Expected content-addressed files only');
  const bytes = await readFile(join(prefab,'artifacts',entry.name));
  assert.equal(sha(bytes),entry.name);
  files.set('artifacts/'+entry.name,bytes);
}
candidate.artifact='artifacts/'+artifactSha256;
const artifact = JSON.parse(files.get(candidate.artifact));
assert.equal(artifact.source.commit,pins.expectedBuilderHead);
assert.equal(artifact.subject.canonicalId,canonicalId);
assert.equal(artifact.subject.sourceVersion,sourceVersion);
const builderTree = artifact.source.tree;
const seen = new Set();
let producer;
for (const [i,site] of sites.entries()) {
  const path='site-'+(i+1)+'/';
  for (const [name,file] of Object.entries({'acquisition.json':'acquisition.json','request.json':'request.json',
    'native.json':'plan/summary.json','pair.json':'plan/pair.json','report.json':'live/report.json',
    'front.png':'live/front.png','inside.png':'live/inside.png','returned.png':'live/returned.png'}))
    files.set(path+name,await readFile(join(site,file)));
  const request=JSON.parse(files.get(path+'request.json'));
  producer ??= request.producer;
  assert.equal(request.producer,producer);
  assert.deepEqual([request.source.canonicalId,request.source.sourceVersion],[canonicalId,sourceVersion]);
  assert(!seen.has(request.seed),'Each trial needs its own seed');
  seen.add(request.seed);
  // Export hashes and timing only. Never copy a session file or a browser profile.
  files.set(path+'launch.json',execFileSync(process.execPath,
    ['tests/helpers/civ-prestige-session-evidence.mjs',join(site,'live')]));
}
if (producer==='frozen-builder') {
  candidate.payload='artifacts/'+sourceVersion;
  assert(files.has(candidate.payload));
}
files.set('manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
const references={};
await mkdir(output);
for (const sub of ['artifacts',...sites.map((_,i)=>'site-'+(i+1))]) await mkdir(join(output,sub));
for (const [name,bytes] of files) {
  await writeFile(join(output,name),bytes,{flag:'wx'});
  references[name]=sha(bytes);
}
const index = {producer,builderTree,approvalsSha256:pins.expectedApprovalSha256,references};
const bytes = JSON.stringify(index,null,2)+'\n';
await writeFile(join(output,'inputs.json'),bytes,{flag:'wx'});
console.log(sha(bytes));
