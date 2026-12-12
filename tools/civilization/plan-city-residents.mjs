import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { DEFAULT_ACTIVE_MOBS } from '../../src/mobs/engine.mjs';

const [stagePath, routePath, ...extra] = process.argv.slice(2);
const runtimeSource = extra.find(arg => arg.startsWith('--runtime-source='))?.slice('--runtime-source='.length);
const mobReport = extra.find(arg => arg.startsWith('--mob-report='))?.slice('--mob-report='.length);
const village = extra.includes('--village');
const town = extra.includes('--town');
assert.ok(stagePath && routePath && !(village && town) && (village ? mobReport : town ? !runtimeSource || mobReport :
  Boolean(runtimeSource) === Boolean(mobReport)) && extra.length === Number(village) + Number(town) +
  Number(Boolean(runtimeSource)) + Number(Boolean(mobReport)),
  'Pass the exact paved settlement bundle and verified home routes. Use --mob-report=PATH with --village or --runtime-source=PATH. Add --town for a native town plan.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = value => createHash('sha256').update(value).digest('hex');
const [bundle, verified] = await Promise.all([readRecord(stagePath), readRecord(routePath)]);
assert.ok((village ? bundle.layout === 'generated-desert-village' && verified.settlement === 'village' :
  town ? /^natural-(?:desert|temperate|snow|mountain|enchanted-forest)-town$/.test(bundle.layout ?? '') && verified.settlement === 'town' :
    bundle.layout?.endsWith('-city')) && verified.exactColdHousing);
const scope = villagePlacementStageScope(bundle.placement);
const pinRotation = village || scope?.generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
assert.deepEqual(scope, verified.scope);
assert.equal(sha(bundle.placement), verified.placementSha256);
assert.equal(sha(bundle.paved), verified.pavedStageSha256);
const { stage } = openVillagePlacementStage(bundle.placement, scope);
const { stage: paved } = openVillagePlacementStage(bundle.paved, scope);
assert.deepEqual(paved.plots, stage.plots);
assert.deepEqual(paved.before, stage.staged);
const region = /^civ:surface-v1:(-?\d+:-?\d+:-?\d+)$/.exec(scope.site)?.[1];
assert.ok(region);
const settlement = village ? 'village' : town ? 'town' : 'city';
const plots = new Map(stage.plots.map(plot => [plot.canonicalId, plot]));
const beds = new Set(), standingPositions = new Set(), identities = new Set();
const residents = [];
const sourceHomes = [];
const mobility = mobReport ? await readRecord(mobReport) : null;
if (mobility) {
  assert.deepEqual(mobility.scope, scope);
  assert.equal(mobility.placementSha256, verified.placementSha256);
  assert.equal(mobility.pavedStageSha256, verified.pavedStageSha256);
}
for (const { canonicalId, sourceVersion, beds: homeBeds } of verified.homes) {
  const house = (village ? /^r1:house:([a-z-]+):((?:small|medium):\d+)$/ :
    town ? /^r1:house:([a-z-]+):((?:small|medium|large):\d+)$/ :
      /^r1:house:([a-z-]+):((?:medium|large):\d+)$/).exec(canonicalId);
  assert.ok(house);
  const [, biome, variant] = house;
  const plot = plots.get(canonicalId);
  assert.equal(plot?.sourceVersion, sourceVersion);
  for (const { room, anchor, standing, variant: furnishingVariant, rotation: bedRotation, route } of homeBeds) {
    if (pinRotation && (village || runtimeSource)) assert.ok(Number.isInteger(bedRotation) && bedRotation >= 0 && bedRotation <= 3);
    assert.match(room, /^[a-z0-9-]+$/);
    assert.ok(anchor?.length === 3 && standing?.length === 3 && [...anchor, ...standing].every(Number.isSafeInteger));
    assert.ok(route?.forward.ok && route.reverse.ok && route.waypoints.length === route.positions);
    const home = route.waypoints.at(-1);
    assert.deepEqual([home[0] - .5, home[1], home[2] - .5], standing);
    const roomBeds = homeBeds.filter(item => item.room === room);
    const suffix = roomBeds.length === 1 ? room : room + '-' + anchor.join('-');
    const id = 'citizen:' + biome + '-' + settlement + ':' + region + ':' + variant.replace(':', '-') + '-' + suffix;
    const bedKey = anchor.join(','), standingKey = standing.join(',');
    assert.ok(!beds.has(bedKey) && !standingPositions.has(standingKey) && !identities.has(id));
    beds.add(bedKey);
    standingPositions.add(standingKey);
    identities.add(id);
    const homeRouteSha256 = sha(JSON.stringify(route.waypoints));
    residents.push({ id, occupation: 'resident', building: canonicalId, sourceVersion, room, bed: anchor,
      bedVariant: furnishingVariant, home, homeRouteSha256 });
    if (mobility) {
      const witness = mobility.results.find(row => row.canonicalId === canonicalId && row.room === room &&
        row.anchor.every((value, axis) => value === anchor[axis]));
      assert.equal(witness?.sourceVersion, sourceVersion);
      assert.equal(witness.pathSha256, homeRouteSha256);
      assert.ok(witness.homeToDoor.ok && witness.doorToHome.ok && witness.homeToDoor.grounded && witness.doorToHome.grounded);
      if (runtimeSource) sourceHomes.push({ id, house: canonicalId, sourceVersion, origin: plot.origin, turns: plot.turns,
        room, bed: anchor, bedVariant: furnishingVariant, ...(pinRotation ? { bedRotation } : {}), route: route.waypoints });
    }
  }
}
assert.equal(residents.length, verified.authoredResidentialBeds);
assert.equal(residents.length, verified.groundedResidentialPositions);
assert.equal(residents.length, verified.bidirectionalHomeRoutes);
residents.sort((a, b) => a.id.localeCompare(b.id, 'en'));
if (runtimeSource) {
  sourceHomes.sort((a, b) => a.id.localeCompare(b.id, 'en'));
  const homes = sourceHomes.map(({ route, ...details }) => {
    const fields = Object.entries(details).map(([key, value]) => '    ' + key + ': ' + JSON.stringify(value) + ',');
    const waypoints = [];
    for (let offset = 0; offset < route.length; offset += 5) {
      waypoints.push('      ' + route.slice(offset, offset + 5).map(point => JSON.stringify(point)).join(', ') + ',');
    }
    return ['  {', ...fields, '    route: [', ...waypoints, '    ],', '  },'].join('\n');
  });
  const exportName = village ? 'desertVillageHomes' : town ? 'townHomes' : 'desertCityHomes';
  const source = '// Generated by tools/civilization/plan-city-residents.mjs from the exact ' + settlement + ' and creature route reports.\n' +
    'export const ' + exportName + ' = [\n' + homes.join('\n') + '\n];\n';
  await writeFile(runtimeSource, source, { flag: 'wx' });
}
console.log(JSON.stringify({ scope, placementSha256: verified.placementSha256, pavedStageSha256: verified.pavedStageSha256,
  logicalPopulation: residents.length, existingLiveEngineActiveLimit: DEFAULT_ACTIVE_MOBS, residents }, null, 2));
