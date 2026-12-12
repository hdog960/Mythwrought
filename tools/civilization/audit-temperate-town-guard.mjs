import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createManual14SavedBridge } from '../../src/builder-assets/manual14-layer.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareTownRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { townStreet } from '../../src/civilization/town-street-guard.mjs';
import { hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createPack5LiveAdapter } from '../../src/pack5-integration/live-adapter.mjs';
import { SELECTED_SEED_KEY } from '../../src/seeds.mjs';
import { collides } from '../../src/voxel.mjs';

const [bundlePath, residencePath, ...extra] = process.argv.slice(2);
assert.ok(bundlePath && residencePath && !extra.length, 'Pass the verified v43 town bundle and sixth-building stage');
const evidence = name => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + name, import.meta.url);
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ placement, road }, { record: residence }, town, sixth] = await Promise.all([
  parse(bundlePath), parse(residencePath), parse(evidence('civ-v43-town-temple-native.json')), parse(evidence('civ-v43-town-sixth-native.json')),
]);
const { scope } = townStreet, { seed } = scope;
assert.equal(digest(placement), town.stageHashes.placement.sha256);
assert.equal(digest(JSON.stringify(road)), town.stageHashes.road.sha256);
assert.equal(digest(residence), sixth.residence.stage.sha256);

function reopen(record) {
  const { stage } = openVillagePlacementStage(record, scope);
  assert.ok(stage);
  const bytes = new Map([[SELECTED_SEED_KEY, String(seed)]]);
  const storage = { getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value),
    removeItem: key => bytes.delete(key) };
  for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed))) {
    keys.forEach((key, i) => { if (stage.staged[owner][i] !== null) bytes.set(key, stage.staged[owner][i]); });
  }
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  const manual = createManual14SavedBridge(world, storage);
  const pack5 = createPack5LiveAdapter(world, { storage });
  assert.equal(manual.blocked, null);
  Object.assign(world, { manual14Layer: manual.layer, manual14Collision: manual.collision,
    pack5Layer: pack5.layer, pack5Collision: pack5.collision });
  return { world, storage };
}
const { world: prior, storage } = reopen(placement);
const { site, buildings, connection, reservedRoute } = road;
const reserved = buildings.map(hearthPlotReservation);
const lanes = new Set(reservedRoute.map(([x, , z]) => x + ',' + z));
const plan = prepareTownRoadPlacement({ getWorld: () => prior, storage, site,
  route: connection.route, plots: buildings.map(building => building.plan),
  reserved: (x, z) => lanes.has(x + ',' + z) || reserved.some(covers => covers(x, z)) });
assert.ok(plan.ok);
assert.equal(digest(plan.record), townStreet.digest);
const { stage } = openVillagePlacementStage(plan.record, scope);
const paved = new Set(stage.road.map(({ at }) => at.join(',')));
const { world } = reopen(residence);
const before = world.save();
const route = connection.route.filter(([x, y, z]) => x >= 3556 && x <= 3569 && y === 7 && z === 413)
  .map(([x, , z]) => ({ x, feet: 6.93017578125, z }));
assert.equal(route.length, 14);
for (const [index, { x, feet, z }] of route.entries()) {
  assert.equal(x, 3556 + index);
  const cell = [x, Math.floor(feet), z];
  assert.ok(paved.has(cell.join(',')));
  assert.equal(world.get(...cell), VILLAGE_ROAD_PAVING_ID);
  assert.equal(collides(world, x + .5, feet, z + .5), false);
  assert.equal(collides(world, x + .5, feet - .025, z + .5), true);
}
const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
assert.equal(forward.reached, route.length);
assert.equal(reverse.reached, route.length);
assert.deepEqual(world.save(), before);
console.log(JSON.stringify({ scope, digest: townStreet.digest, paving: paved.size, patrol: { route, forward, reverse } }, null, 2));
