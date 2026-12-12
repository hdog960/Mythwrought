import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { athenaeumLibrarianId, athenaeumLibrarianRoute } from '../../src/civilization/athenaeum-librarian.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, townOption, ...extra] = process.argv.slice(2);
const townEvidence = townOption?.startsWith('--native-town=') && townOption.slice('--native-town='.length);
assert.ok(builder && stagePath && !extra.length && (townOption === undefined || townEvidence),
  'Pass pinned Builder and the exact signed Temperate city stage or use --native-town=REPORT for an exact native town stage.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const [{ inherited, builderHead }, { layout, paved }, evidence] = await Promise.all([
  openPinnedBuilderSources(builder), read(stagePath),
  read(townEvidence || new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v324-negative88-temperate-city-native.json', import.meta.url)),
]);
if (townEvidence) {
  assert.equal(layout, 'natural-temperate-town');
  assert.equal(evidence.builderHead, builderHead);
  assert.equal(evidence.site.classification, 'town');
  assert.equal(evidence.site.biome, 'temperate');
}
assert.equal(sha(paved), evidence.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(paved, evidence.scope);
assert.deepEqual(stage.plots, evidence.selection);
const canonicalId = 'r4:library:temperate:medium:01';
const plot = stage.plots.find(plot => plot.canonicalId === canonicalId);
const { origin, turns, sourceVersion } = plot;
if (!townEvidence) assert.equal(turns, 0);
assert.equal(sourceVersion, 'f6265cbc23984cb8f5503cbee7d18076e06ef390ca2b9bf4631b31fe4d97c25c');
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
const [width, height, depth] = blueprint.bounds;
const facing = ['north', 'east', 'south', 'west'][turns];
const { at, playerAt } = housePositions({ original: { footprint: { width, height, depth } } },
  { ...plot, entrances: [{ facing }] });
const course = athenaeumLibrarianRoute.map(playerAt);
const doorway = at(door.at);
const checked = await inspectSavedVillageStage(paved, world => {
  assert.equal(world.getPack2State(...doorway).open, true);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions);
  const reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  if (!townEvidence) return { forward, reverse };
  const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:root-archivist');
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const toReadingRoom = walkResidentRoute(query, course, evidence.scope.seed, species);
  const toCatalogue = walkResidentRoute(query, course.toReversed(), evidence.scope.seed, species);
  assert.ok(toReadingRoom.ok && toCatalogue.ok, JSON.stringify({ toReadingRoom, toCatalogue }));
  return { forward, reverse, toReadingRoom, toCatalogue };
});
console.log(JSON.stringify({ builderHead, scope: evidence.scope, canonicalId, sourceVersion, origin, doorway,
  pavedSha256: sha(paved), ...(townEvidence ? { turns, productionAdmitted: false } : { citizenId: athenaeumLibrarianId }),
  course, ...checked }, null, 2));
