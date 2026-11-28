// A detached profile and schema-1 edit replay against exact candidate sources.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const fingerprint = raw => createHash('sha256').update(raw).digest('hex');

export function candidateIdentity(seed, pins, baseGenerator) {
  assert.ok(Number.isInteger(seed) && seed === (seed | 0));
  return { kind: 'mythwrought-world-ascension-candidate', version: 1, seed, baseGenerator, sources: { ...pins } };
}

export function openEditableCandidate(fixture, VoxelWorld) {
  const { edits, rotations } = new VoxelWorld(fixture.seed);
  return Object.create(fixture, {
    edits: { value: edits }, rotations: { value: rotations }, biomeCellCount: { value: 0, writable: true },
    get: { value: VoxelWorld.prototype.get }, set: { value: VoxelWorld.prototype.set },
    save: { value: VoxelWorld.prototype.save }
  });
}

export function encodeCandidateProfile(identity, world) {
  assert.equal(world.seed, identity.seed);
  const payload = JSON.stringify({ identity, world: world.save() });
  return JSON.stringify({ payload, sha256: fingerprint(payload) }) + '\n';
}

export function replayCandidateProfile(raw, identity, fixture, VoxelWorld) {
  const envelope = JSON.parse(raw);
  if (typeof envelope.payload !== 'string' || envelope.sha256 !== fingerprint(envelope.payload)) {
    throw Error('Damaged World Ascension candidate profile');
  }
  const payload = JSON.parse(envelope.payload);
  assert.deepEqual(payload.identity, identity, 'World Ascension candidate source identity changed');
  assert.equal(payload.world?.seed, identity.seed);
  assert.equal(payload.world?.schema, 1);
  assert.ok(Array.isArray(payload.world.edits) && payload.world.edits.length <= 300000);
  const rows = payload.world.rotations ?? [], rotations = new Map();
  assert.ok(Array.isArray(rows) && rows.length <= payload.world.edits.length);
  for (const row of rows) {
    assert.ok(Array.isArray(row) && row.length === 4 && row.every(Number.isSafeInteger));
    assert.ok(row[3] >= 1 && row[3] <= 3);
    const key = row.slice(0, 3).join(',');
    assert.ok(!rotations.has(key));
    rotations.set(key, row[3]);
  }
  const world = openEditableCandidate(fixture, VoxelWorld), seen = new Set();
  for (const row of payload.world.edits) {
    assert.ok(Array.isArray(row) && row.length === 4 && row.every(Number.isSafeInteger));
    const key = row.slice(0, 3).join(',');
    assert.ok(!seen.has(key));
    assert.ok(world.set(...row, rotations.get(key) ?? 0));
    seen.add(key);
  }
  assert.deepEqual(world.save(), payload.world, 'World Ascension edit replay changed schema-1 bytes');
  return world;
}
