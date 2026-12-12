import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { collides } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [bundlePath, sourcePath, ...extra] = process.argv.slice(2);
assert.ok(bundlePath && sourcePath && !extra.length, 'Pass the exact connected Stonebridle bundle and original stable geometry.');
const [bundleBytes, sourceBytes] = await Promise.all([readFile(bundlePath), readFile(sourcePath)]);
const bundle = JSON.parse(bundlePath.endsWith('.gz') ? gunzipSync(bundleBytes) : bundleBytes);
const sha = value => createHash('sha256').update(value).digest('hex');
const routeStageSha256 = sha(bundle.roadNetwork);
assert.equal(routeStageSha256, 'a7e84a4d14edb188095eee1df315bb53668dccdd1e6b9bb01c4b289802e551a2');
assert.equal(sha(JSON.stringify(bundle.road)), '671ea73e5789da29e35d0911ed87ca9bfc9b2f7ff72bbba511c2bf18a6f48a0c');
const original = JSON.parse(sourceBytes);
const building = bundle.road.buildings.find(row => row.plan.canonicalId === original.id);
const sourceVersion = sha(sourceBytes);
assert.equal(sourceVersion, building?.plan.sourceVersion);
const { at } = housePositions({ original }, building.plan);
const entrance = original.portals.find(row => row.passable && row.from === 'outside').at;
assert.deepEqual(at(entrance), building.plan.entrances[0].at);
const outer = building.approaches[0].at(-1);
const street = bundle.road.routes.find(route => route.at(-1).join(',') === outer.join(','));
assert.ok(street);

const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const walker = { ...species, movement: { ...species.movement, stepHeight: 1.01 } };
const authoredPositions = new Map([...original.walkable, ...original.portals.filter(row => row.passable).map(row => row.at)]
  .map(point => [point.join(','), point]));
const targets = [[4, 1, 16], [11, 1, 16]];

function shortestRoute(target) {
  const queue = [entrance];
  const previous = new Map([[entrance.join(','), null]]);
  for (const point of queue) {
    const key = point.join(',');
    if (key === target.join(',')) {
      const route = [];
      for (let cursor = key; cursor; cursor = previous.get(cursor)) route.push(authoredPositions.get(cursor));
      return route.reverse();
    }
    const [x, y, z] = point;
    for (const neighbor of [[x + 1, y, z], [x - 1, y, z], [x, y, z + 1], [x, y, z - 1]]) {
      const next = neighbor.join(',');
      if (!authoredPositions.has(next) || previous.has(next)) continue;
      previous.set(next, key);
      queue.push(neighbor);
    }
  }
  assert.fail('Original stall is unreachable: ' + target.join(','));
}

const roadPoint = ([x, feet, z]) => ({ x, feet, z });
const centered = ({ x, feet, z }) => [x + .5, feet, z + .5];
const results = await inspectSavedVillageStage(bundle.roadNetwork, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const streetWaypoints = street.map(point => {
    const [x, feet, z] = point;
    return world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID
      ? pavedRoadPosition(world, x, feet, z) : roadPoint(point);
  });
  const approach = building.approaches[0].toReversed().slice(1).map(roadPoint);
  const [x, feet, z] = at(entrance);
  const connector = [feet, feet - 1, feet - 2].find(y =>
    !collides(world, x + .5, y, z - .5) && collides(world, x + .5, y - .002, z - .5));
  assert.ok(connector !== undefined, 'Original apron foot support absent');
  const walk = path => ({
    player: traverseRetainedDescent(world, path),
    resident: walkResidentRoute(query, path.map(centered), world.seed, walker),
  });
  return targets.map(target => {
    const indoors = shortestRoute(target).map(local => roadPoint(at(local)));
    const path = [...streetWaypoints, ...approach, { x, feet: connector, z: z - 1 }, ...indoors];
    return { target, authoredIndoorPositions: indoors.length, wholeRoutePositions: path.length,
      actorPathSha256: sha(JSON.stringify(path.map(centered))), forward: walk(path), reverse: walk(path.toReversed()) };
  });
});
console.log(JSON.stringify({ sourceVersion, routeStageSha256, results }, null, 2));
if (results.some(row => [row.forward, row.reverse].some(travel => !travel.player.ok || !travel.resident.ok))) process.exitCode = 1;
