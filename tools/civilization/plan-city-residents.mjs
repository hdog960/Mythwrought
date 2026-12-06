import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { DEFAULT_ACTIVE_MOBS } from '../../src/mobs/engine.mjs';

const [stagePath, routePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && routePath && !extra.length, 'Pass the exact paved city bundle and verified home route report.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = value => createHash('sha256').update(value).digest('hex');
const [bundle, verified] = await Promise.all([readRecord(stagePath), readRecord(routePath)]);
assert.ok(bundle.layout?.endsWith('-city') && verified.exactColdHousing);
const scope = villagePlacementStageScope(bundle.placement);
assert.deepEqual(scope, verified.scope);
assert.equal(sha(bundle.placement), verified.placementSha256);
assert.equal(sha(bundle.paved), verified.pavedStageSha256);
const { stage } = openVillagePlacementStage(bundle.placement, scope);
const { stage: paved } = openVillagePlacementStage(bundle.paved, scope);
assert.deepEqual(paved.plots, stage.plots);
assert.deepEqual(paved.before, stage.staged);
const cityId = /^civ:surface-v1:(-?\d+:-?\d+:-?\d+)$/.exec(scope.site)?.[1];
assert.ok(cityId);
const plots = new Map(stage.plots.map(plot => [plot.canonicalId, plot]));
const beds = new Set(), standingPositions = new Set(), identities = new Set();
const residents = [];
for (const { canonicalId, sourceVersion, beds: homeBeds } of verified.homes) {
  const house = /^r1:house:([a-z-]+):((?:medium|large):\d+)$/.exec(canonicalId);
  assert.ok(house);
  const [, biome, variant] = house;
  assert.equal(plots.get(canonicalId)?.sourceVersion, sourceVersion);
  for (const { room, anchor, standing, variant: furnishingVariant, route } of homeBeds) {
    assert.match(room, /^[a-z0-9-]+$/);
    assert.ok(anchor?.length === 3 && standing?.length === 3 && [...anchor, ...standing].every(Number.isSafeInteger));
    assert.ok(route?.forward.ok && route.reverse.ok && route.waypoints.length === route.positions);
    const home = route.waypoints.at(-1);
    assert.deepEqual([home[0] - .5, home[1], home[2] - .5], standing);
    const roomBeds = homeBeds.filter(item => item.room === room);
    const suffix = roomBeds.length === 1 ? room : room + '-' + anchor.join('-');
    const id = 'citizen:' + biome + '-city:' + cityId + ':' + variant.replace(':', '-') + '-' + suffix;
    const bedKey = anchor.join(','), standingKey = standing.join(',');
    assert.ok(!beds.has(bedKey) && !standingPositions.has(standingKey) && !identities.has(id));
    beds.add(bedKey);
    standingPositions.add(standingKey);
    identities.add(id);
    residents.push({ id, occupation: 'resident', building: canonicalId, sourceVersion, room, bed: anchor,
      bedVariant: furnishingVariant, home, homeRouteSha256: sha(JSON.stringify(route.waypoints)) });
  }
}
assert.equal(residents.length, verified.authoredResidentialBeds);
assert.equal(residents.length, verified.groundedResidentialPositions);
assert.equal(residents.length, verified.bidirectionalHomeRoutes);
residents.sort((a, b) => a.id.localeCompare(b.id, 'en'));
console.log(JSON.stringify({ scope, placementSha256: verified.placementSha256, pavedStageSha256: verified.pavedStageSha256,
  logicalPopulation: residents.length, existingLiveEngineActiveLimit: DEFAULT_ACTIVE_MOBS, residents }, null, 2));
