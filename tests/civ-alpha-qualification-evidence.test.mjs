import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { assessAlphaQualificationEvidence } from '../tools/civilization/alpha-qualification-evidence.mjs';

const sha = input => createHash('sha256').update(input).digest('hex');
const signature = ['structure', 'collision', 'entrance', 'footing', 'route', 'service', 'serialization', 'renderer', 'visual'];
const installed = ['stockGameplay', 'settingsSave', 'offlineRecovery'];
const [first, second] = alphaBuildingScope.originals.filter(row => row[2] === 'alpha');
const inputs = {
  schema: 'mythwrought.alpha-qualification-inputs.v1', canonicalId: first[0], sourceVersion: first[1], builderSourceReceipt: sha(first.join()),
  context: Object.fromEntries(['runtime', 'platform', 'site'].map(field => [field, sha(field)])),
  signatures: Object.fromEntries(signature.map(field => [field, sha(field)])),
};
const baselineBytes = JSON.stringify({ schema: 'mythwrought.alpha-qualification-baseline.v1', inputs,
  passed: Object.fromEntries([...signature, ...installed].map(field => [field, true])) });
const baselineSha256 = sha(baselineBytes);

function decide(proposed, deltaBytes) {
  const candidateBytes = JSON.stringify(proposed);
  return assessAlphaQualificationEvidence({ baselineBytes, baselineSha256, candidateBytes,
    candidateSha256: sha(candidateBytes), deltaBytes }).decisions;
}

const inputDigest = input => sha(JSON.stringify([input.canonicalId, input.sourceVersion, input.builderSourceReceipt,
  ...['runtime', 'platform', 'site'].map(field => input.context[field]), ...signature.map(field => input.signatures[field])]));

test('independently pinned exact inputs reuse only passed gates', () => {
  assert.ok(Object.values(decide(inputs)).every(decision => decision === 'reuse'));
  assert.throws(() => assessAlphaQualificationEvidence({ baselineBytes, baselineSha256: '0'.repeat(64),
    candidateBytes: JSON.stringify(inputs), candidateSha256: sha(JSON.stringify(inputs)) }), /exact pin/);
  const uncertain = structuredClone(inputs);
  delete uncertain.signatures.entrance;
  assert.throws(() => decide(uncertain), /Incomplete qualification input/);
  const otherSite = structuredClone(inputs);
  otherSite.context.site = sha('different');
  assert.ok(Object.values(decide(otherSite)).every(decision => decision === 'fresh'));
});

test('a proven trim-only change still needs independent rendering and installed proof', () => {
  const changed = { ...inputs, canonicalId: second[0], sourceVersion: second[1], builderSourceReceipt: sha(second.join()),
    signatures: { ...inputs.signatures, renderer: sha('new material'), visual: sha('new appearance') } };
  const deltaBytes = JSON.stringify({ schema: 'mythwrought.alpha-qualification-delta.v1',
    fromInputsSha256: inputDigest(inputs), toInputsSha256: inputDigest(changed) });
  changed.deltaSha256 = sha(deltaBytes);
  const result = decide(changed, deltaBytes);
  assert.equal(result.route, 'reuse');
  assert.equal(result.service, 'reuse');
  assert.equal(result.renderer, 'fresh');
  assert.equal(result.visual, 'fresh');
  assert.ok(installed.every(gate => result[gate] === 'fresh'));
  assert.ok(Object.values(decide(changed)).every(decision => decision === 'fresh'));
  assert.throws(() => decide(changed, deltaBytes + '\n'), /exact pin/);
  const substituted = { ...changed, signatures: { ...changed.signatures, service: sha('different role') } };
  assert.ok(Object.values(decide(substituted, deltaBytes)).every(decision => decision === 'fresh'));
});

test('meaningful changes invalidate their downstream evidence', () => {
  for (const [changed, downstream] of [['entrance', ['route', 'service', 'serialization']],
    ['footing', ['route', 'service', 'serialization']], ['service', ['serialization']],
    ['renderer', ['visual']], ['serialization', []]]) {
    const result = decide({ ...inputs, signatures: { ...inputs.signatures, [changed]: sha('changed ' + changed) } });
    assert.ok([changed, ...downstream, ...installed].every(gate => result[gate] === 'fresh'), changed);
    assert.equal(result.structure, 'reuse');
  }
});
