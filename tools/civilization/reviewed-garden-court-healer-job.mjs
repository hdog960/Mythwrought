import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gardenCourtSource as source, receiveGardenCourtTown, verifyGardenCourtTreatment } from './garden-court-town.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
/** The only two native pairs reviewed for this infirmary: Alderreach and Willowford. */
export const reviewedGardenCourtPairs = Object.freeze({
  'civ:surface-v1:-1777979795:2:-3': 'a5407103a95bb5b5fa3b5019136199a32f8492dccf41d81a5aa78fd89e81f744',
  'civ:surface-v1:27051:4:-3': '4387d9f87c6d560bc53fc1b40bf3bf6b0fb447b5dc443f7c939adccbec2bcd60',
});
const authenticated = new Map(); // Pinned bytes always give the same site, road and healer route.

/** Owner intake for this exact original and role. Both Towns must hold their own native pair, installed treatment, Save and offline recovery. */
export async function verifyReviewedGardenCourt({ entry, prefab, sites, readArtifact }) {
  assert.deepEqual([entry.canonicalId, entry.sourceVersion, entry.biome, entry.role, entry.classes, sha(JSON.stringify(entry.placement)), entry.source],
    [source.canonicalId, source.sourceVersion, source.biome, source.role, [source.settlement], source.placementContractSha256,
      { path: source.path, blob: source.blob }], 'Only the exact Garden-Court Infirmary may use this healer evidence');
  assert.deepEqual([prefab.subject.role, prefab.evidence.authoredRole.artifactSha256], [source.role, source.sourceVersion], 'The authored role must rest on the original itself');
  assert.deepEqual(sites.map(({ scope }) => scope.site).sort(), Object.keys(reviewedGardenCourtPairs).sort(), 'Both reviewed Temperate Towns are required, once each');
  const read = async pin => {
    const bytes = await readArtifact(pin);
    assert.ok(bytes && sha(bytes) === pin, 'Reviewed artifact is missing or changed: ' + pin);
    return Buffer.from(bytes);
  };
  const pins = [];
  for (const { scope, evidence } of sites) {
    const pairSha256 = reviewedGardenCourtPairs[scope.site], pair = await read(pairSha256);
    if (!authenticated.has(pairSha256)) authenticated.set(pairSha256, receiveGardenCourtTown(pair, { pairSha256 }));
    const received = authenticated.get(pairSha256), { plot, beforeSha256, placementSha256, pavedStageSha256 } = received;
    assert.deepEqual([scope.seed, scope.generator, scope.classification, scope.biome, scope.origin, scope.turns, scope.placementAuthority, scope.servicePath,
      scope.baselineSha256, scope.placementSha256, scope.pavingSha256, evidence.bearing.artifactSha256, evidence.road.artifactSha256],
    [received.scope.seed, received.scope.generator, source.settlement, source.biome, plot.origin, plot.turns, 'ordinary', 'ordinary',
      beforeSha256, placementSha256, pavedStageSha256, pairSha256, pairSha256], 'The site receipt differs from its native pair');
    const [reportSha256, ...others] = ['gameplay', 'settingsSave', 'offlineRecovery'].map(check => evidence[check]?.artifactSha256);
    assert.ok(others.every(pin => pin === reportSha256), 'The treatment, Save and offline recovery must come from one installed run');
    const report = JSON.parse(await read(reportSha256));
    assert.equal(report.manifestSha256, scope.runtimeDependenciesSha256, 'The site receipt names a different build than its installed run');
    verifyGardenCourtTreatment({ report, journal: (await read(report.warm.journalSha256)).toString(), received });
    pins.push(reportSha256, report.warm.journalSha256, pairSha256);
  }
  return pins;
}
