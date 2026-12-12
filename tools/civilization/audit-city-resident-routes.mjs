import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';

const [stagePath, routePath, ...extra] = process.argv.slice(2);
const streetPath = extra.find(flag => flag.startsWith('--street-routes='))?.slice('--street-routes='.length);
const village = extra.includes('--village');
const town = extra.includes('--town');
const allStreets = extra.includes('--all-streets');
const physicalSections = extra.includes('--physical-sections');
assert.ok(stagePath && routePath && !(village && town) && (!allStreets || streetPath) &&
  extra.length === Number(Boolean(streetPath)) + Number(village) + Number(town) + Number(allStreets) + Number(physicalSections),
  'Pass the exact settlement bundle and verified home routes. Use --village for the Desert village or --town for a native town and --street-routes=PATH for tavern links. Add --all-streets to walk every link or --physical-sections to exercise the full runtime height.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = value => createHash('sha256').update(value).digest('hex');
const [bundle, verified] = await Promise.all([readRecord(stagePath), readRecord(routePath)]);
assert.ok((village ? bundle.layout === 'generated-desert-village' && verified.settlement === 'village' :
  town ? /^natural-(?:desert|temperate|snow|mountain|enchanted-forest)-town$/.test(bundle.layout ?? '') && verified.settlement === 'town' :
    bundle.layout?.endsWith('-city')) && verified.exactColdHousing);
const scope = villagePlacementStageScope(bundle.paved);
assert.deepEqual(scope, verified.scope);
assert.equal(sha(bundle.placement), verified.placementSha256);
assert.equal(sha(bundle.paved), verified.pavedStageSha256);
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');


const street = streetPath ? await readRecord(streetPath) : null;
if (street) {
  assert.deepEqual(street.scope, scope);
  assert.equal(street.placementSha256, verified.placementSha256);
  assert.equal(street.pavedStageSha256, verified.pavedStageSha256);
}
function auditRoutes(query, world) {
  if (street) {
    const roadWalker = { ...species, movement: { ...species.movement, stepHeight: 1.01 } };
    const links = allStreets ? street.routes : street.routes.filter(({ from, to }) =>
      from.includes(':house:') && to.includes(':tavern:') || to.includes(':house:') && from.includes(':tavern:'));
    return links
      .map(({ from, to, positions }) => {
        const points = positions.map(([x, feet, z]) => {
          const y = world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ? pavedRoadPosition(world, x, feet, z).feet : feet;
          return [x + .5, y, z + .5];
        });
        return { from, to, waypoints: points.length, pathSha256: sha(JSON.stringify(points)),
          homeToDoor: walkResidentRoute(query, points, scope.seed, roadWalker), doorToHome: walkResidentRoute(query, points.toReversed(), scope.seed, roadWalker) };
      });
  }
  return verified.homes.flatMap(({ canonicalId, sourceVersion, beds }) => beds.map(({ room, anchor, route }) => {
    assert.ok(route?.forward.ok && route.reverse.ok && route.waypoints.length === route.positions);
    return { canonicalId, sourceVersion, room, anchor, pathSha256: sha(JSON.stringify(route.waypoints)),
      homeToDoor: walkResidentRoute(query, route.waypoints.toReversed(), scope.seed, species), doorToHome: walkResidentRoute(query, route.waypoints, scope.seed, species) };
  }));
}

const results = await inspectSavedVillageStage(bundle.paved, world => {
  if (!physicalSections) return auditRoutes(createWorldQuery(createM7MobCollisionReader(world), { resident: () => true }), world);
  const start = street?.routes[0]?.positions[0] ?? verified.homes.flatMap(home => home.beds)[0]?.route.waypoints[0];
  assert.ok(start, 'The physical height rehearsal requires a native route');
  const live = createLiveMobSession({
    world, seed: scope.seed, physicalSections: true,
    storage: { getItem: () => null, setItem: () => assert.fail('The route rehearsal must remain read-only') },
    resident: () => true, biomeAt: ([x, , z]) => settlementBiomeAt(x, z, scope.seed), caveAt: () => ({ underground: false }),
    skyAt: () => ({ light: 1, dayPhase: 'day' }), playerAt: () => start, allowWrites: () => false,
  });
  try { return auditRoutes(live.query, world); }
  finally { live.dispose(); }
});
if (street) assert.ok(results.length);
else assert.equal(results.length, verified.bidirectionalHomeRoutes);
console.log(JSON.stringify({ scope, placementSha256: verified.placementSha256, pavedStageSha256: verified.pavedStageSha256,
  body: species.body, routes: results.length, passedBothWays: results.filter(r => r.homeToDoor.ok && r.doorToHome.ok).length,
  ...(physicalSections ? { physicalSections: true } : {}),
  ...(street ? { streetStepHeight: 1.01 } : {}),
  results }, null, 2));
