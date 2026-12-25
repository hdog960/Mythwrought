import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { verifyReviewedRegisteredInn, verifyReviewedRegisteredInnJob } from '../tools/civilization/reviewed-registered-inn-job.mjs';

test('each inn that pins its contract keeps the approved lodging terms, real authored beds and one exact version and turn', () => {
  const inns = originalRegionalInns.filter(inn => inn.placementContractSha256);
  assert.deepEqual(inns.map(inn => [inn.canonicalId, inn.settlement]).sort(), [['r1:inn:desert:large:004', 'town'], ['r1:inn:enchanted-forest:medium:003', 'village'],
    ['r1:inn:mountain:medium:005', 'village'], ['r1:inn:snow:large:002', 'town'], ['r1:inn:snow:large:003', 'town'], ['r1:inn:temperate:medium:005', 'village']]);
  for (const inn of inns) {
    const policy = readLodgingPolicy(inn);
    assert.deepEqual([policy.tariff, policy.currencyRef, policy.bedAsset, policy.rooms], [120, 'adventure:coin', 'pack5:082', inn.rooms]);
    assert.match(inn.placementContractSha256, /^[a-f0-9]{64}$/);
    assert.equal(new Set(inn.rooms.map(room => room.id)).size, inn.rooms.length);
    for (const room of inn.rooms) {
      assert.ok(resolveManualFivePackAsset('pack5:082', { orientation: room.rotation, variant: room.variant }).numericId);
      assert.deepEqual(room.stance, [room.bed[0] - .5, 1, room.bed[2] + .5]);
    }
    assert.equal(readLodgingPolicy({ ...inn, sourceVersion: '0'.repeat(64) }), null);
    assert.equal(readLodgingPolicy({ ...inn, turns: 1 }), null);
  }
});
test('one installed site can prove an innkeeper job, and only two can support a catalog entry', async () => {
  const [inn] = originalRegionalInns.filter(row => row.settlement === 'village'), entry = { ...inn, role: 'innkeeper', classes: ['village'] };
  const intake = seeds => ({ entry, readArtifact: async () => null, prefab: { evidence: { authoredRole: { artifactSha256: entry.sourceVersion } } }, sites: seeds.map(seed => ({ scope: { seed } })) });
  // Each call that has the right number of sites goes on to ask for evidence, which this test does not hold.
  await assert.rejects(verifyReviewedRegisteredInnJob(intake([1, 2])), error => !/assert\(b&&sha\(b\)===p\)/.test(error.message));
  await assert.rejects(verifyReviewedRegisteredInn(intake([1])), error => !/assert\(b&&sha\(b\)===p\)/.test(error.message));
  await assert.rejects(verifyReviewedRegisteredInn(intake([1, 1])), error => !/assert\(b&&sha\(b\)===p\)/.test(error.message));
  await assert.rejects(verifyReviewedRegisteredInnJob(intake([1])), /b&&sha\(b\)===p/);
  await assert.rejects(verifyReviewedRegisteredInn(intake([1, 2])), /b&&sha\(b\)===p/);
});
