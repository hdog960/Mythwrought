import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS as limits } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { measureMiddleStairStaging } from '../../src/living-underworld/middle-stair-staging.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, worldKey } from '../../src/voxel.mjs';

const [author, ...extra] = process.argv.slice(2);
assert.ok(author && !extra.length, 'Pass the pinned Living Underworld checkout');
const pin = '42856f74008f1004566b5cfedff42bbefa7f6a06';
const git = (...args) => execFileSync('git', args, { cwd: author, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse','HEAD'), pin);
assert.equal(git('status','--porcelain','--untracked-files=no'), '', 'Original gallery source checkout must be clean');
const readAuthor = path => import(pathToFileURL(resolve(author, 'src', path)).href);
const [{ GALLERY_CENSUS_SITES }, { constructRetainedRoofGalleryCohort, GALLERY_PAIRS, measureGalleryCutUnion,
  GALLERY_CONSTRUCTION_LIMITS: originalLimits }, original] = await Promise.all([
  readAuthor('living-underworld/full-gallery-cost-census.mjs'),
  readAuthor('living-underworld/physical-gallery-construction.mjs'),
  readAuthor('manual-biomes/profile-world.mjs'),
]);
assert.deepEqual(limits, originalLimits);

const seed = 179;
const historical = new original.FourRegionWorld(seed, original.fourRegionProfile(seed, original.M7_ENVIRONMENT_GENERATOR));
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const world = new Pack2LiveWorld(base);
const before = world.save();
const originalCells = new Map(), currentCells = new Map();
const coordinates = key => key.split(',').map(Number);
function readCell(cache, source, key) {
  if (!cache.has(key)) cache.set(key, source.get(...coordinates(key)));
  return cache.get(key);
}
const currentAt = (x, y, z) => readCell(currentCells, world, worldKey(x, y, z));
const cuts = new Set(), floors = new Set(), checked = new Set(), routes = [];
for (const site of GALLERY_CENSUS_SITES) for (const index of GALLERY_PAIRS) {
  const target = { ...site, index };
  let footprint;
  const result = constructRetainedRoofGalleryCohort(seed, [target], {
    clearance: 'swept-body', inspectCandidate: candidate => { footprint = candidate; },
  });
  assert.ok(result.completeCohort, JSON.stringify({ target, refused: result.refused }));
  const [{ route }] = footprint.routes;
  for (const cell of footprint.support) {
    assert.ok(!cuts.has(cell) && !footprint.cuts.has(cell), 'Original gallery floor intersects a cut at ' + cell);
    floors.add(cell);
  }
  for (const cell of [...footprint.clearance, ...footprint.support]) {
    if (checked.has(cell)) continue;
    assert.equal(readCell(currentCells, world, cell), readCell(originalCells, historical, cell), 'Source mismatch at ' + cell);
    checked.add(cell);
  }
  for (const cell of footprint.cuts) {
    const point = coordinates(cell);
    assert.ok(!floors.has(cell) && !base.edits.has(cell) && !base.naturalUnderworldCutAt(...point) &&
      base.environmentCaves.get(...point) === undefined && !base.shatteredPeaksDiscoveryReserves(...point),
    'Original gallery cut intersects protected current terrain at ' + cell);
    cuts.add(cell);
  }
  routes.push({ target, route });
}
assert.equal(routes.length, 80);
const view = Object.create(world, { get: { value: (x, y, z) => cuts.has(worldKey(x, y, z)) ? BLOCK.AIR : currentAt(x, y, z) } });
const galleries = routes.map(({ target, route }) => {
  const forward = traverseRetainedDescent(view, route), reverse = traverseRetainedDescent(view, route.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ target, forward, reverse }));
  return { ...target, stations: route.length };
});
const rows = actualGallerySectionCosts(cuts, currentAt);
const staging = measureMiddleStairStaging(rows);
const { ok, ownedCarves, faceGrowth, maxChunkFaces, affectedChunks } = measureGalleryCutUnion(cuts, currentAt);
assert.deepEqual(world.save(), before);
assert.equal(JSON.stringify(historical.save().edits), '[]');
console.log(JSON.stringify({ authorHead: pin, seed, generator, limits, galleries,
  stations: galleries.reduce((total, row) => total + row.stations, 0), originalCellsVerified: checked.size,
  retainedFloors: floors.size, cutsSha256: createHash('sha256').update(JSON.stringify([...cuts])).digest('hex'),
  globalConstruction: { ok, ownedCarves, faceGrowth, maxChunkFaces, affectedChunks },
  receivingWindow: { ...staging, affectedOwners: rows.length, largestOwnerFaceGrowth: Math.max(...rows.map(row => row.faces)) },
  unchangedSaves: true,
}, null, 2));
