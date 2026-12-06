import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { MobEngine } from '../../src/mobs/engine.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, routePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && routePath && !extra.length, 'Pass the exact city bundle and verified home route report.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const sha = value => createHash('sha256').update(value).digest('hex');
const [bundle, verified] = await Promise.all([readRecord(stagePath), readRecord(routePath)]);
assert.ok(bundle.layout?.endsWith('-city') && verified.exactColdHousing);
const scope = villagePlacementStageScope(bundle.paved);
assert.deepEqual(scope, verified.scope);
assert.equal(sha(bundle.placement), verified.placementSha256);
assert.equal(sha(bundle.paved), verified.pavedStageSha256);
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');

function walk(query, route) {
  const engine = new MobEngine(query, scope.seed, { resolveSpecies: () => species });
  const id = engine.spawn(species.id, route[0]);
  if (!id || !engine.get(id).grounded) return { ok: false, reason: 'unsupported-start', position: route[0] };
  let next = 1, ticks = 0, unchanged = 0;
  let position = route[0];
  // Replay the existing workday steering through the original creature physics.
  while (next < route.length && ticks < route.length * 180 && unchanged < 120) {
    engine.advance(1 / 60, actor => {
      let point = route[next];
      if (Math.hypot(actor.position[0] - point[0], actor.position[2] - point[2]) < .12 &&
          Math.abs(actor.position[1] - point[1]) < .08) {
        next++;
        if (next === route.length) return [0, 0];
        point = route[next];
      }
      const dx = point[0] - actor.position[0], dz = point[2] - actor.position[2];
      const distance = Math.hypot(dx, dz);
      return distance ? { direction: [dx / distance, dz / distance], mode: 'walk', pace: Math.min(.8, distance * 4) } : [0, 0];
    }, id);
    const actual = engine.get(id).position;
    unchanged = actual.every((value, axis) => value === position[axis]) ? unchanged + 1 : 0;
    position = actual;
    ticks++;
  }
  const { grounded } = engine.get(id);
  const ok = next === route.length && grounded;
  return { ok, reached: next, ticks, position, grounded, ...(!ok && route[next] ? { next: route[next] } : {}) };
}

const results = await inspectSavedVillageStage(bundle.paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  return verified.homes.flatMap(({ canonicalId, sourceVersion, beds }) => beds.map(({ room, anchor, route }) => {
    assert.ok(route?.forward.ok && route.reverse.ok && route.waypoints.length === route.positions);
    return { canonicalId, sourceVersion, room, anchor, pathSha256: sha(JSON.stringify(route.waypoints)),
      homeToDoor: walk(query, route.waypoints.toReversed()), doorToHome: walk(query, route.waypoints) };
  }));
});
assert.equal(results.length, verified.bidirectionalHomeRoutes);
console.log(JSON.stringify({ scope, placementSha256: verified.placementSha256, pavedStageSha256: verified.pavedStageSha256,
  body: species.body, routes: results.length, passedBothWays: results.filter(r => r.homeToDoor.ok && r.doorToHome.ok).length,
  results }, null, 2));
