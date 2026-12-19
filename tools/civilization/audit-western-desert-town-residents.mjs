import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { review } from '../../assets/civilization/negative1247-v55-western-desert-town/review.mjs';
import { readCinnabarMarket, readCinnabarWorkday } from '../../src/civilization/cinnabar-citizen.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';

const [frozenCheckout, output, emit] = process.argv.slice(2);
assert.ok(frozenCheckout && output && (!emit || emit.startsWith('--emit-residents=')),
  'Pass the frozen Civilization checkout and a fresh report path. Optional --emit-residents=PATH writes the verified module to a fresh file.');
const frozenHead = 'ccb08c332dcaae1bd73163241abb89f383c84543';
const directory = join(frozenCheckout, 'docs/developer-checkpoints/parallel/civilization');
const prefix = 'v55-desert-town-negative1247-west-';
const sourceBlobs = {
  'resident-plan.json': '1a72d1e2f663b7e2aaef1d09c3728f6192ef2e77',
  'housing-native.json': 'ab8c7ad8edde1aa2e57c71065695f386e137e63e',
  'connected-stage.json.gz': '0b2e4ee0b3f7895ab67534a5f19f91fc65cc85a0',
  'actor-home-routes.json': '66601845d5a7685793ccf8db8035bad1f4fcdf8c',
  'cinnabar-native.json': 'c601633287b2ff91e993cba272149aac778a0817',
};
const sha = value => createHash('sha256').update(value).digest('hex');
const source = Object.fromEntries(await Promise.all(Object.entries(sourceBlobs).map(async ([file, blob]) => {
  const bytes = await readFile(join(directory, prefix + file));
  assert.equal(createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex'), blob, file);
  return [file, JSON.parse(file.endsWith('.gz') ? gunzipSync(bytes) : bytes)];
})));
const plan = source['resident-plan.json'];
const housing = source['housing-native.json'];
const bundle = source['connected-stage.json.gz'];
const originalActorRoutes = source['actor-home-routes.json'];
const originalMarket = source['cinnabar-native.json'];
const { scope, placementSha256, pavedStageSha256 } = review;
assert.equal(sha(bundle.placement), placementSha256);
assert.equal(sha(bundle.paved), pavedStageSha256);
for (const report of [plan, housing, originalActorRoutes, originalMarket]) {
  assert.deepEqual(report.scope, scope);
  assert.equal(report.placementSha256, placementSha256);
  assert.equal(report.pavedStageSha256, pavedStageSha256);
}

const homes = plan.residents.map(row => {
  const { origin, turns, sourceVersion } = review.selection.find(building => building.canonicalId === row.building);
  const home = housing.homes.find(building => building.canonicalId === row.building);
  const { route } = home.beds.find(bed => bed.room === row.room);
  const actor = originalActorRoutes.results.find((entry) => entry.canonicalId === row.building && entry.room === row.room);
  assert.equal(row.sourceVersion, sourceVersion);
  assert.equal(home.sourceVersion, sourceVersion);
  assert.deepEqual(route.waypoints.at(-1), row.home);
  assert.equal(sha(JSON.stringify(route.waypoints)), row.homeRouteSha256);
  assert.equal(actor.pathSha256, row.homeRouteSha256);
  assert.ok(actor.homeToDoor.ok && actor.doorToHome.ok);
  return { id: row.id, house: row.building, sourceVersion, origin, turns, room: row.room, bed: row.bed,
    bedVariant: row.bedVariant, route: route.waypoints };
});
assert.equal(homes.length, plan.logicalPopulation);
assert.equal(new Set(homes.map(home => home.id)).size, homes.length);

const ref = villagePlacementReceiptReference(scope, placementSha256);
const workday = readCinnabarWorkday({ revision: 1, claim: scope.site,
  request: { source: 'civ:placement', evidence: ref, expectedRevision: 0, attemptId: scope.site },
  outcome: villageCohortPlacementOutcome(ref, bundle.placement) });
assert.deepEqual(workday.course, originalMarket.route);
assert.equal(workday.plot.sourceVersion, originalMarket.sourceVersion);
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const mounted = await inspectSavedVillageStage(bundle.paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const walk = path => {
    const outward = walkResidentRoute(query, path, scope.seed, species);
    const returnPath = walkResidentRoute(query, path.toReversed(), scope.seed, species);
    assert.ok(outward.ok && returnPath.ok);
    return { outward, returnPath };
  };
  const residents = homes.map(({ route, ...identity }) => {
    const bed = world.pack5Layer.cell(identity.bed);
    assert.equal(bed?.symbolicId, 'pack5:082');
    assert.equal(bed.variant, identity.bedVariant);
    identity.bedRotation = bed.rotation;
    return { identity: { ...identity, route }, witness: walk(route) };
  });
  const market = readCinnabarMarket(workday);
  const [x, y, z] = market.point;
  assert.equal(world.get(x, y - 1, z), market.floor);
  return { residents, worker: { id: workday.citizenId, course: workday.course, market, ...walk(workday.course) } };
});
const verifiedHomes = mounted.residents.map(({ identity }) => identity);
if (emit) {
  const format = ({ route, ...identity }) => {
    const fields = Object.entries(identity).map(([key, value]) => '    ' + key + ': ' + JSON.stringify(value) + ',');
    const positions = [];
    for (let index = 0; index < route.length; index += 5) {
      positions.push('      ' + route.slice(index, index + 5).map(point => JSON.stringify(point)).join(', ') + ',');
    }
    return ['  {', ...fields, '    route: [', ...positions, '    ],', '  },'].join('\n');
  };
  await writeFile(emit.slice('--emit-residents='.length), '// Original Western Desert Town bed assignments from frozen CIV '
    + frozenHead + '.\nexport const westernDesertTownHomes = [\n' + verifiedHomes.map(format).join('\n') + '\n];\n', { flag: 'wx' });
} else {
  const { westernDesertTownHomes } = await import('../../assets/civilization/negative1247-v55-western-desert-town/residents.mjs');
  assert.deepEqual(verifiedHomes, westernDesertTownHomes);
}
const residents = mounted.residents.map(({ identity: { route, ...identity }, witness }) =>
  ({ ...identity, pathSha256: sha(JSON.stringify(route)), positions: route.length, ...witness }));
await writeFile(output, JSON.stringify({ frozenHead, sourceBlobs, scope, placementSha256, pavedStageSha256,
  builderHead: review.builderHead, residents, worker: mounted.worker }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ site: scope.site, residentRoutes: residents.length, workerPositions: workday.course.length }));
