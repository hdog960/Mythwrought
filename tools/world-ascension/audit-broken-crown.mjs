import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR as crown,
  WORLD_ASCENSION_FROSTBOUND_PASSES_GENERATOR as frostboundPasses,
  WORLD_ASCENSION_FROSTBOUND_RELICS_GENERATOR as frostboundRelics,
  WORLD_ASCENSION_FROSTBOUND_LABYRINTH_GENERATOR as frostboundLabyrinth,
  WORLD_ASCENSION_FROSTBOUND_TOMB_GENERATOR as frostboundTomb,
  WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR as frostboundCathedral,
  WORLD_ASCENSION_WILDS_STARFALL_GENERATOR as starfall } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, mode, ...extra] = process.argv.slice(2);
const stages = [
  [undefined, crown, 'frostbound-broken-crown-native.json'],
  ['--passes', frostboundPasses, 'frostbound-passes-native.json'],
  ['--relics', frostboundRelics, 'frostbound-relics-native.json'],
  ['--labyrinth', frostboundLabyrinth, 'frostbound-labyrinth-native.json'],
  ['--tomb', frostboundTomb, 'frostbound-tomb-native.json'],
  ['--cathedral', frostboundCathedral],
];
const stage = stages.findIndex(([flag]) => flag === mode);
assert.ok(source && stage >= 0 && extra.length === 0,
  'Pass the clean detached Frostbound checkout and optional --passes, --relics, --labyrinth, --tomb or --cathedral');
const passes = mode === '--passes', relics = mode === '--relics', labyrinth = mode === '--labyrinth';
const tomb = mode === '--tomb', cathedral = mode === '--cathedral';
const current = stages[stage][1], previous = stages[stage - 1]?.[1] ?? starfall;
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/frostbound', path)).href);
const [{ FrostboundSixRegionsCandidate }, { surveyFrostboundLandmarkTile }] =
  await Promise.all([load('s4-silverwood-barrens.mjs'), load('s9-landmark-tiles.mjs')]);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function scan(world, tile, version, minimumProbe = 0) {
  let result, cursor, probes = 0;
  do {
    result = surveyFrostboundLandmarkTile(world, ...tile, { cursor, limit: 64, version });
    probes += result.probes;
    cursor = result.state === 'admitted' && probes < minimumProbe
      ? { identity: result.identity, next: probes } : result.cursor;
  } while (cursor);
  return { ...result, probes };
}

function scanReceiving(world, tile, version, minimumProbe) {
  return scan({ seed: world.seed, edits: world.edits, forestSourceVersion: world.generationProfile.generator,
    _columnPlan: world._columnPlan.bind(world), get: world.get.bind(world),
    environmentCaves: { get: (x, y, z) => world.naturalUnderworldCutAt(x, y, z) ? BLOCK.AIR : world.environmentCaves.get(x, y, z) },
  }, tile, version, minimumProbe);
}

const cases = [];
const fixtures = cathedral ? [
  [14, 'Icebound Fortress', 20, [0, 4], [107, 13, 604], 101, 232, 17, 228],
  [14, 'Icebound Fortress', -24, [1, 5], [144, 7, 662], 513, 222, 17, 228],
  [15, 'Cathedral of Eternal Winter', 24, [0, 4], [62, 9, 610], 89, 171, 19, 256,
    { origin: [59, 8, 616], probes: 101, cells: 170, blocked: [65, 11, 606] }],
  [15, 'Cathedral of Eternal Winter', -110, [0, 5], [107, 8, 657], 85, 179, 19, 256,
    { origin: [101, 5, 669], probes: 110, cells: 166, minimumProbe: 110 }],
] : tomb ? [
  [9, 'Frozen Leviathan', 179, [-4, 13], [-452, 10, 1683], 33, 549, 21, 284,
    { origin: [-467, 7, 1713], probes: 94, cells: 540, blocked: [-453, 10, 1691] }],
  [9, 'Frozen Leviathan', -28480, [2, 15], [335, 8, 1938], 296, 536, 21, 284,
    { origin: [335, 8, 1938], probes: 295, cells: 535 }],
  [13, "Winter King's Tomb", 25, [0, 5], [70, 8, 670], 26, 178, 15, 200,
    { origin: [66, 9, 678], probes: 41, cells: 183, blocked: [73, 9, 667] }],
  [13, "Winter King's Tomb", -142, [0, 5], [80, 7, 661], 113, 182, 15, 200],
] : labyrinth ? [
  [11, 'Crystal Labyrinth', 19777, [-18, 0], [-2235, 11, 19], 174, 166, 41, [615, 597]],
  [11, 'Crystal Labyrinth', -743, [10, -2], [1390, 11, -156], 201, 166, 41, [599, 615],
    { origin: [1384, 10, -145], probes: 609, cells: 166, blocked: [1391, 11, -161] }],
  [12, 'Shattered Spire', 179, [18, 8], [2386, 7, 1041], 121, 125, 15, 200],
  [12, 'Shattered Spire', -77, [18, 0], [2403, 7, 16], 69, 128, 15, 200,
    { origin: [2398, 7, 26], probes: 90, cells: 122, blocked: [2402, 7, 20] }],
] : relics ? [
  [7, 'Mammoth Graveyard', 179, [-8, 5], [-981, 10, 683], 119, 200, 19, 256],
  [7, 'Mammoth Graveyard', -2026, [-12, 1], [-1472, 7, 150], 100, 195, 19, 256],
  [10, "Giant's Stairway", 179, [18, 15], [2350, 8, 1990], 634, 33, 17, 228],
] : passes ? [
  [6, 'Everfrozen Falls', 195, [-2, 4], [-164, 8, 540], 2082, 18, 7, 87],
  [8, 'Frostbound Gateway', 179, [-10, 2], [-1197, 9, 347], 70, 53, 13, 172],
  [8, 'Frostbound Gateway', -28480, [-18, 6], [-2238, 9, 867], 105, 63, 13, 172],
] : [
  [5, 'Broken Crown', 179, [-4, 13], [-456, 8, 1691], 49, 58, 13, 172],
  [5, 'Broken Crown', -2026, [12, 13], [1614, 9, 1680], 75, 64, 13, 172],
];
for (const [version, family, seed, tile, origin, probes, cells, length, frames, alternate] of fixtures) {
  const exact = scan(new FrostboundSixRegionsCandidate(seed), tile, version);
  assert.equal(exact.family, family);
  assert.equal(exact.state, 'admitted');
  assert.equal(exact.probes, probes);
  const [expectedForward, expectedReverse] = Array.isArray(frames) ? frames : [frames, frames];
  assert.deepEqual(exact.walk, { forward: expectedForward, reverse: expectedReverse });
  let { formation } = exact;
  assert.deepEqual(formation.origin, origin);
  assert.equal(formation.cells.length, cells);
  assert.equal(formation.route.length, length);
  const profile = fourRegionProfile(seed, current);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous)), world = new FourRegionWorld(seed, profile);
  const initial = world.save(), historical = old.save();
  let selection;
  if (relics && seed === -2026) {
    const blocked = [[-1472, 9, 147], [-1472, 10, 143]];
    for (const cell of blocked) {
      assert.ok(exact.formation.route.some(point => point.every((coordinate, index) => coordinate === cell[index])));
      assert.equal(old.get(...cell), 276);
      assert.equal(world.get(...cell), 276);
    }
    const shrine = old.frostfireNear(-1472, 147);
    assert.ok(shrine);
    assert.deepEqual(world.frostfireNear(-1472, 147), shrine);
    const receiving = scanReceiving(old, tile, version);
    assert.equal(receiving.state, 'admitted');
    assert.equal(receiving.probes, 112);
    assert.deepEqual(receiving.formation.origin, [-1475, 8, 156]);
    assert.equal(receiving.formation.cells.length, cells);
    selection = { originalOrigin: origin, originalProbes: probes, origin: receiving.formation.origin,
      probes: receiving.probes, retainedShrine: shrine, retainedBlueIce: blocked };
    formation = receiving.formation;
  }
  if (alternate) {
    const { blocked } = alternate;
    if (blocked) {
      assert.equal(old.get(...blocked), 276);
      assert.equal(world.get(...blocked), 276);
    }
    const receiving = scanReceiving(old, tile, version, alternate.minimumProbe);
    assert.equal(receiving.state, 'admitted');
    assert.equal(receiving.probes, alternate.probes);
    assert.deepEqual(receiving.formation.origin, alternate.origin);
    assert.equal(receiving.formation.cells.length, alternate.cells);
    assert.equal(receiving.formation.route.length, length);
    selection = { originalOrigin: origin, originalProbes: probes, originalCells: cells,
      ...(blocked ? { retainedBlueIce: [blocked] } : {}), origin: alternate.origin, probes: alternate.probes,
      nativeSourceWalk: receiving.walk };
    formation = receiving.formation;
  }
  for (const [x, y, z, id] of formation.cells) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const cell of [...formation.footings, ...(formation.backing ?? [])])
    assert.equal(world.get(...cell), old.get(...cell));
  const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const { x, feet, z } = route[0];
  const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
  const resident = planHeightStream(world, { x: x + .5, feet, z: z + .5 }, ground);
  assert.equal(resident.length, 25);
  assert.ok(resident.filter(owner => owner.section > 0 && owner.occupied).length <= UPPER_GPU_OWNERS);
  const physical = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
  const meshes = resident.filter(({ cx, cz, section }) => physical.has(runtimeMeshKey(cx, cz, section)))
    .map(({ cx, cz, section }) => {
      const mesh = meshChunk(world, cx, cz, section);
      assert.notEqual(digest(mesh), digest(meshChunk(old, cx, cz, section)));
      return { owner: runtimeMeshKey(cx, cz, section), section, sha256: digest(mesh),
        bytes: section > 0 ? validateUpperSectionGeometry(mesh, new Float32Array()) : mesh.byteLength };
    });
  assert.equal(meshes.length, physical.size);
  assert.ok(meshes.filter(mesh => mesh.section > 0).reduce((total, mesh) => total + mesh.bytes, 0) <= UPPER_STAGE_BYTES);
  const [a, y, b, id] = formation.cells[0];
  assert.equal(world.set(a, y, b, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[a, y, b, BLOCK.AIR]]);
  assert.equal(reopened.get(a, y, b), BLOCK.AIR);
  assert.equal(reopened.set(a, y, b, id), true);
  assert.deepEqual(reopened.save(), initial);
  assert.deepEqual(old.save(), historical);
  cases.push({ family, seed, tile, origin: formation.origin, probes: selection?.probes ?? probes,
    cells: formation.cells.length, layoutSha256: digest(formation), inheritedWalk: exact.walk, ...(selection ? { selection } : {}),
    ...(cathedral ? { crest: formation.crest } : {}),
    route: formation.route, forward, reverse, meshes, residents: resident.length, removedAndRestored: [a, y, b, id] });
}
const retainedFiles = [
  '../2026-12-03/frostbound-landmark-mount.json',
  '../2026-12-03/frostbound-atlas-v7-audit.json',
];
const retained = [];
for (const file of retainedFiles) {
  const { cases } = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url)));
  for (const { seed, family, mounted } of cases) {
    const [x, y, z, id] = mounted.removedAndRestored;
    const successor = new FourRegionWorld(seed, fourRegionProfile(seed, current));
    assert.equal(successor.get(x, y, z), id);
    retained.push({ seed, family, cell: [x, y, z, id] });
  }
}
const wilds = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/wilds-starfall-v17-native.json', import.meta.url)));
const [x, y, z, id] = wilds.minedAndRestored;
assert.equal(new FourRegionWorld(wilds.seed, fourRegionProfile(wilds.seed, current)).get(x, y, z), id);
for (const [, , file] of stages.slice(0, stage)) {
  const { cases } = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url)));
  for (const { seed, family = 'Broken Crown', removedAndRestored: cell } of cases) {
    const successor = new FourRegionWorld(seed, fourRegionProfile(seed, current));
    assert.equal(successor.get(...cell.slice(0, 3)), cell[3]);
    retained.push({ seed, family, cell });
  }
}
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), previous, current,
  cases, retained, retainedStarfall: [x, y, z, id], historicalSavesPreserved: true }, null, 2));
