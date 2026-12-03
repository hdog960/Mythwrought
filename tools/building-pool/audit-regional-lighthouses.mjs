import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { auditHearthsLintels } from '../../src/building-pool/builder-b-hearths/session09-support.mjs';
import { buildRegionalLighthouseOverlays } from '../../src/building-pool/unified/regional-lighthouses.mjs';
import { buildReleasedLighthouseOverlay } from '../../src/building-pool/unified/last-regional-services.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { auditLighthouseNavigation } from './audit-lighthouse-navigation.mjs';
import { auditTradeMeshes } from './audit-native-trade-rendering.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const released = process.argv.includes('--released-lighthouse');
const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const sites = {
  'r1:lighthouse:temperate:small:004': { origin: [95, 10, 124], turns: 1 },
  'r1:lighthouse:enchanted-forest:large:004': { origin: [72, 10, -395], turns: 1 },
  'r1:lighthouse:enchanted-forest:medium:003': { origin: [72, 10, -395], turns: 3 },
  'r1:lighthouse:mountain:medium:002': { origin: [-553, 17, 128], turns: 0 },
  'r1:lighthouse:mountain:small:003': { origin: [-553, 17, 136], turns: 0 },
  'r1:lighthouse:snow:large:003': { origin: [-66, 10, 498], turns: 3 },
  'r1:lighthouse:temperate:small:003': { origin: [103, 11, 36], turns: 0 },
};
const rows = [];
const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
for (const overlay of released ? [buildReleasedLighthouseOverlay()] : buildRegionalLighthouseOverlays()) {
  const { original: blueprint } = overlay;
  const version = digest(blueprint);
  const cells = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
  const solid = (...at) => cells.get(at.join(','))?.occupancy.kind === 'full-cell';
  const roof = blueprint.placements.filter(cell => cell.role === 'roof');
  for (const { at: [x, y, z] } of roof) assert.ok(solid(x, y - 1, z), `Unsupported roof at ${x},${y},${z}`);
  const lintels = auditHearthsLintels(overlay).filter(row => row.kind === 'door' || row.at[1] === 2);
  assert.ok(lintels.every(row => row.lintel && row.left && row.right), `${blueprint.id} ground lintel`);
  const upperWindows = blueprint.placements.filter(cell => cell.role === 'window' && cell.at[1] > 2);
  for (const { at: [x, y, z], orientation } of upperWindows) {
    const [dx, dz] = orientation === 'north' || orientation === 'south' ? [1, 0] : [0, 1];
    assert.ok(solid(x, y - 1, z) && solid(x, y + 1, z) && solid(x + dx, y, z + dz) && solid(x - dx, y, z - dz));
  }
  const { origin, turns } = sites[blueprint.id];
  const { plan, contactColumns, approach } = planHearthTerrain(world, blueprint, {
    sourceVersion: version, origin, turns, maxFoundationCells: 3000,
  });
  const voxelLocations = { voxels: blueprint.placements.map(({ at: [x, y, z] }) => ({ x, y, z })) };
  const replay = replayHearthFixture(stageHearthFoundation(baseline, profile, plan), profile, overlay, plan, [], native => ({
    ...auditLighthouseNavigation(blueprint, native, turns),
    rendering: auditTradeMeshes(voxelLocations, {
      before: native.before, after: native.world, origin, orient: native.placeAt,
    }),
  }));
  assert.equal(replay.reachableFromEntrance, blueprint.walkable.length);
  assert.equal(replay.blockedRouteEdges, 0);
  assert.deepEqual(world.save(), baseline);
  rows.push({
    canonicalId: blueprint.id, version, cells: blueprint.placements.length, roofContacts: roof.length,
    supportedGroundLintels: lintels.length, supportedUpperWindows: upperWindows.length,
    origin, turns, contactColumns, entrance: plan.entrances[0], roadApproach: approach,
    foundationFillVoxels: plan.foundationCells, replay,
  });
}
const filename = released ? 'rushlight-native' : 'regional-lighthouses-native';
const target = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
const report = {
  scope: 'Generated land terrain with native reload, paired doors, complete ground circulation and physical stairs to the beacon level.',
  profile, rows,
};
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(output, await readFile(target, 'utf8'));
else await writeFile(target, output);
for (const row of rows) console.log(`${row.canonicalId}: ${row.replay.inspection.stairs} stairs and beacon service route passed`);
