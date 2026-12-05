import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { actualGallerySectionCosts } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK, worldKey } from '../../src/voxel.mjs';

const [root, ...extra] = process.argv.slice(2);
assert.ok(root && !extra.length, 'Pass a clean detached Forgotten Sands checkout');
const sourceHead = '51f2c39cad4e5e61661d774dd33fc1fc5cd6bc54';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const importSource = path => import(pathToFileURL(resolve(root, 'src/manual-biomes', path)).href);
const { openDesertBasinWitness, surveyDesertBasin } = await importSource('forgotten-sands-dry-basin.mjs');
const { surveyDesertDiscoveryTile } = await importSource('forgotten-sands-discovery-distribution.mjs');
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function scan(world, tile, limit) {
  let cursor = null, result, probes = 0;
  do {
    result = surveyDesertDiscoveryTile(world, ...tile, { catalog: 'terrain', limit, cursor });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  return { ...result, probes };
}

function audit(seed, tile, expected) {
  const profile = fourRegionProfile(seed, WORLD_ASCENSION_PEAKS_GENERATOR);
  const base = new FourRegionWorld(seed, profile);
  const world = Object.create(base, {
    get: { value: base.get.bind(base) },
    _columnPlan: { value: base._columnPlan.bind(base) },
    _oasisNear: { value: base._oasisNear.bind(base) },
    upperSourceProfile: { get: () => base.upperSourceProfile },
    upperNaturalRevision: { get: () => base.upperNaturalRevision },
    desertGroundSourceVersion: { value: 'receiving-world-ascension-v2' },
  });
  const original = base.save();
  const found = scan(world, tile, 64);
  assert.equal(found.state, 'admitted');
  assert.deepEqual(scan(world, tile, 17), found);
  const { plan, probes } = found;
  assert.equal(plan.name, 'Dry Basin');
  assert.deepEqual([probes, plan.cells.length], expected);
  const view = openDesertBasinWitness(world, plan);
  assert.deepEqual(view.upperSourceProfile, base.upperSourceProfile);
  assert.equal(view.upperNaturalRevision, base.upperNaturalRevision);
  for (const cell of plan.cells) {
    assert.notEqual(base.get(...cell), BLOCK.AIR);
    assert.equal(view.get(...cell), BLOCK.AIR);
    assert.equal(base.naturalUnderworldCutAt(...cell), false);
    assert.equal(base.environmentCaves.get(...cell), undefined);
  }
  for (const [x, y, z] of plan.floors) {
    assert.notEqual(base.get(x, y, z), BLOCK.AIR);
    assert.equal(view.get(x, y, z), base.get(x, y, z));
    assert.equal(base._oasisNear(x, z, 2), null);
  }
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  const outward = traverseRetainedDescent(view, route);
  const inward = traverseRetainedDescent(view, route.toReversed());
  assert.equal(outward.ok, true);
  assert.equal(inward.ok, true);
  assert.equal(outward.reached, 29);
  assert.equal(inward.reached, 29);
  assert.throws(() => view.set(...plan.cells[0], BLOCK.STONE), /Read-only/);
  assert.throws(() => view.save(), /approved save profile/);

  const cut = plan.cells[0], [x, , z] = plan.origin, site = { x, z, axis: plan.axis };
  const key = worldKey(...cut);
  const ownerCosts = actualGallerySectionCosts(new Set(plan.cells.map(cell => worldKey(...cell))),
    base.get.bind(base));
  assert.equal(surveyDesertBasin(world, { ...site, reservedAt: (...cell) => worldKey(...cell) === key }), null);
  const savedMaterial = base.get(...cut);
  assert.equal(base.set(...cut, BLOCK.STONE), true);
  assert.equal(surveyDesertBasin(world, site), null);
  assert.equal(base.set(...cut, savedMaterial), true);
  assert.deepEqual(base.save(), original);
  return { seed, tile, probes, axis: plan.axis, origin: plan.origin, cutCells: plan.cells.length,
    preservedFloorCells: plan.floors.length, deepColumns: plan.deep, layoutSha256: sha256(plan),
    outward, inward, ownerCosts, protectedReservationRefused: true, playerEditRefused: true };
}

console.log(JSON.stringify({
  sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), generator: WORLD_ASCENSION_PEAKS_GENERATOR,
  sites: [audit(-743, [4, -1], [32, 746]), audit(10301, [3, -2], [206, 721])],
}, null, 2));
