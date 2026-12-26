import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { guestBeds } from '../src/civilization/village-lodging.mjs';
import { isForestTownInnPlot, isTemperateTownInnPlot } from '../src/civilization/regional-town-services.mjs';
import { verifyReviewedRegisteredInn, verifyReviewedRegisteredInnJob } from '../tools/civilization/reviewed-registered-inn-job.mjs';

test('each inn that pins its contract keeps the approved lodging terms, real authored beds and one exact version and turn', () => {
  const inns = originalRegionalInns.filter(inn => inn.placementContractSha256);
  assert.deepEqual(inns.map(inn => [inn.canonicalId, inn.settlement]).sort(), [['r1:inn:desert:large:001', 'town'],
    ['r1:inn:desert:large:004', 'town'],
    ['r1:inn:desert:large:005', 'town'],
    ['r1:inn:desert:medium:002', 'village'],
    ['r1:inn:enchanted-forest:large:001', 'town'],
    ['r1:inn:enchanted-forest:large:002', 'town'],
    ['r1:inn:enchanted-forest:medium:003', 'village'],
    ['r1:inn:mountain:large:002', 'town'],
    ['r1:inn:mountain:large:003', 'town'],
    ['r1:inn:mountain:medium:005', 'village'],
    ['r1:inn:mountain:small:002', 'village'],
    ['r1:inn:snow:large:001', 'town'],
    ['r1:inn:snow:large:002', 'town'],
    ['r1:inn:snow:large:003', 'town'],
    ['r1:inn:snow:small:002', 'village'],
    ['r1:inn:temperate:large:005', 'town'],
    ['r1:inn:temperate:medium:005', 'village']]);
  for (const inn of inns) {
    const policy = readLodgingPolicy(inn);
    assert.deepEqual([policy.tariff, policy.currencyRef, policy.bedAsset, policy.rooms], [120, 'adventure:coin', 'pack5:082', inn.rooms]);
    assert.match(inn.placementContractSha256, /^[a-f0-9]{64}$/);
    assert.equal(new Set(inn.rooms.map(room => room.id)).size, inn.rooms.length);
    const beds = inn.rooms.flatMap(guestBeds);
    assert.equal(new Set(beds.map(bed => bed.bed.join())).size, beds.length);
    for (const room of beds) {
      assert.ok(resolveManualFivePackAsset('pack5:082', { orientation: room.rotation, variant: room.variant }).numericId);
      assert.deepEqual(room.stance, [room.bed[0] - .5, 1, room.bed[2] + .5]);
    }
    assert.equal(readLodgingPolicy({ ...inn, sourceVersion: '0'.repeat(64) }), null);
    assert.equal(readLodgingPolicy({ ...inn, turns: 1 }), null);
  }
});
test('Cragsong keeps four original beds and offers only its two traveler rooms', () => {
  const role = originalRegionalInns.find(row => row.canonicalId === 'r1:inn:mountain:large:003');
  const policy = readLodgingPolicy(role);
  assert.deepEqual(policy.rooms.map(room => room.id), ['east-travelers-rest', 'far-east-fallwatch-bunks']);
  assert.deepEqual(policy.nonGuestRooms.map(({ id, bed }) => [id, bed]), [
    ['lower-valley-feast-hall', [35, 1, 66]], ['west-innkeeper-lodgings', [26, 1, 57]],
  ]);
  assert.deepEqual(policy.rooms.flatMap(guestBeds).map(b => b.bed), [[55, 1, 67], [69, 1, 68]]);
  assert.equal(policy.tariff, 120);
});

test('every original bunk belongs to a single room rental at the ordinary tariff', () => {
  for (const [key, counts] of [['sunveil', [2, 2, 1]], ['cloverreach', [3, 1]]]) {
    const role = originalRegionalInns.find(row => row.key === key);
    const policy = readLodgingPolicy(role);
    assert.equal(policy.tariff, 120);
    assert.deepEqual(policy.rooms.map(room => guestBeds(room).length), counts);
    for (const room of policy.rooms) for (const bed of room.extraBeds ?? []) {
      assert.equal(bed.id, undefined);
      assert.equal(bed.tariff, undefined);
      assert.notDeepEqual(bed.stance, room.stance);
    }
  }
});
test('forest and temperate towns recognize exact registered plots and preserve only the historical exceptions', () => {
  for (const [biome, legacy, accepts] of [
    ['enchanted-forest', 'hawthorn', isForestTownInnPlot],
    ['temperate', 'willowbrook', isTemperateTownInnPlot],
  ]) {
    assert.ok(accepts(originalRegionalInns.find(row => row.key === legacy)));
    assert.equal(accepts(null), false);
    for (const row of originalRegionalInns) {
      const { canonicalId, sourceVersion, turns } = row;
      const eligible = row.key === legacy || (canonicalId.split(':')[2] === biome && row.settlement === 'town');
      assert.equal(accepts({ canonicalId, sourceVersion, turns }), eligible, canonicalId);
      assert.equal(accepts({ canonicalId, sourceVersion: '0'.repeat(64), turns }), false);
      assert.equal(accepts({ canonicalId, sourceVersion, turns: (turns + 1) % 4 }), false);
    }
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
