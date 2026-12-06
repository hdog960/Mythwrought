import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { athenaeumLibrarianId, athenaeumLibrarianRoute } from '../../src/civilization/athenaeum-librarian.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, cityStage, ...extra] = process.argv.slice(2);
assert.ok(builder && cityStage && !extra.length, 'Pass pinned Builder and the exact signed temperate city stage.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const [{ inherited, builderHead }, { paved }, city] = await Promise.all([
  openPinnedBuilderSources(builder), read(cityStage),
  read(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v324-negative88-temperate-city-native.json', import.meta.url)),
]);
assert.equal(sha(paved), city.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, city.scope);
assert.deepEqual(stage.plots, city.selection);
const canonicalId = 'r4:library:temperate:medium:01';
const { origin, turns, sourceVersion } = stage.plots.find(plot => plot.canonicalId === canonicalId);
assert.equal(turns, 0);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const known = new Set(blueprint.navigation.map(({ at }) => at.join(',')));
const [{ access: catalogue }, { access: readingHall }] = ['catalogue', 'reading-room']
  .map(kind => blueprint.spaces.find(space => space.kind === kind));
assert.deepEqual(athenaeumLibrarianRoute[0].map(Math.floor), catalogue);
assert.deepEqual(athenaeumLibrarianRoute.at(-1).map(Math.floor), readingHall);
assert.ok(athenaeumLibrarianRoute.every(point => known.has(point.map(Math.floor).join(','))));
const door = blueprint.openings.find(({ kind, at }) => kind === 'door' && at[0] === 15);
assert.deepEqual(door.at, [15, 2, 6]);
assert.equal(door.plannedClosure, 'pack2:020');
const course = athenaeumLibrarianRoute.map(point => point.map((coordinate, axis) => coordinate + origin[axis]));
const doorway = door.at.map((coordinate, axis) => coordinate + origin[axis]);
const checked = await inspectSavedVillageStage(paved, world => {
  assert.equal(world.getPack2State(...doorway).open, true);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions);
  const reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { forward, reverse };
});
console.log(JSON.stringify({ builderHead, scope: city.scope, canonicalId, sourceVersion, origin, doorway,
  pavedSha256: sha(paved), citizenId: athenaeumLibrarianId, course, ...checked }, null, 2));
