// A detached profile and schema-1 edit replay against exact candidate sources.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { encodeCandidateEditPayload, replayCandidateEditPayload } from './candidate-edit-snapshot.mjs';

export { openEditableCandidate } from './candidate-edit-snapshot.mjs';

const fingerprint = raw => createHash('sha256').update(raw).digest('hex');

export function candidateIdentity(seed, pins, baseGenerator) {
  assert.ok(Number.isInteger(seed) && seed === (seed | 0));
  return { kind: 'mythwrought-world-ascension-candidate', version: 1, seed, baseGenerator, sources: { ...pins } };
}

export function encodeCandidateProfile(identity, world) {
  const payload = encodeCandidateEditPayload(identity, world);
  return JSON.stringify({ payload, sha256: fingerprint(payload) }) + '\n';
}

export function replayCandidateProfile(raw, identity, fixture, VoxelWorld) {
  const envelope = JSON.parse(raw);
  if (typeof envelope.payload !== 'string' || envelope.sha256 !== fingerprint(envelope.payload)) {
    throw Error('Damaged World Ascension candidate profile');
  }
  return replayCandidateEditPayload(envelope.payload, identity, fixture, VoxelWorld);
}
