import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {verifyCompanionPins} from '../tools/civilization/read-tracked-pool-receipt.mjs';
import {verifyReviewedOrdinaryGatehouseJobSite} from '../tools/civilization/reviewed-ordinary-gatehouse-one-site-job.mjs';
import {checkColdCustody} from './helpers/civ-prestige-cold-custody.mjs';

const dir = new URL('../docs/developer-checkpoints/evidence/2026-12-25/defense-pool-09/snow-small-2/', import.meta.url);
const read = name => readFileSync(new URL(name, dir));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('job-ready-receipt.json'));
const report = read('actual-job-report.json');
const pair = read('native-pair.json');
const browser = JSON.parse(report);

test('Winterbrook is one exact Snow guard job with all three companions and an independent cold launch', () => {
  assert.equal(proof.id, 'r3:gatehouse:snow:small:2');
  assert.equal(proof.version, '4699990bc024183b0c7360433e5546c80c36ed59268751e8fd8bbc9d6befd8a9');
  assert.equal(sha(read('original-source.json')), proof.version);
  assert.deepEqual([proof.ordinarySitesVerified, proof.admitted, proof.cataloged], [1, false, false]);
  assert.equal(proof.scope.site, 'civ:surface-v1:167826651:11:8');
  assert.deepEqual(proof.scope.origin, [8799, 8, 6473]);
  assert.equal(verifyCompanionPins(proof, read), true);
  for (const file of ['actual-job-report.json', 'native-pair.json', 'private-manifest.json']) {
    assert.equal(verifyCompanionPins(proof, name => name === file ? Buffer.alloc(0) : read(name)), false);
  }
  for (const [file,pin] of Object.entries(proof.screenshots)) assert.equal(sha(read(file)), pin);
  assert.equal(sha(browser.day), proof.worker.workdaySha256);
  assert.equal(sha(read('warmup.mjs')), proof.warmup.sourceSha256);
  checkColdCustody(browser.custody, JSON.parse(read('cold-audit.json')));
});

async function review(bytes) {
  const entry = {canonicalId:proof.id, sourceVersion:proof.version, role:proof.role, biome:'snow', classes:['village']};
  const scope = {...proof.scope, placementAuthority:'ordinary', servicePath:'ordinary',
    placementSha256:proof.placementSha256, pavingSha256:proof.pavingSha256, runtimeDependenciesSha256:proof.manifestSha256};
  const bearing = {artifactSha256:sha(pair)}, gameplay = {artifactSha256:sha(bytes)};
  const evidence = {bearing, road:bearing, gameplay, settingsSave:gameplay, offlineRecovery:gameplay};
  const artifacts = new Map([[bearing.artifactSha256, pair], [gameplay.artifactSha256, bytes]]);
  return verifyReviewedOrdinaryGatehouseJobSite({entry, sites:[{scope,evidence}], readArtifact:pin=>artifacts.get(pin)});
}

test('the native gate saves closed and reopens offline after the same guard has worked both posts', async () => {
  assert.deepEqual(await review(report), [proof.nativePairSha256, proof.reportSha256]);
  assert.equal(proof.fixture.panels, 16);
  assert.ok(browser.steps.some(s => s.phase === 'normal stock Place closed all 16 panels'));
  assert.ok(browser.steps.some(s => s.phase === 'normal stock Place reopened all 16 panels with origin stopped'));
  // Recompute each changed artifact pin to exercise the semantic checks.
  for (const change of [
    r => { r.cold.open = true; },
    r => { r.restored.id += '-replacement'; },
    r => { r.guardGateway.actor.grounded = false; },
    r => { r.custody.launches[1].responses[0].serviceWorker = false; },
  ]) {
    const altered = structuredClone(browser);
    change(altered);
    await assert.rejects(review(Buffer.from(JSON.stringify(altered))), {code:'ERR_ASSERTION'});
  }
});
