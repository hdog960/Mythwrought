import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';

const builderCommit = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const sourceRoot = process.argv[2];
assert.ok(sourceRoot, 'Pass the detached Builder source checkout');
const git = (...args) => execFileSync('git', args, { cwd: sourceRoot, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), builderCommit);
assert.equal(git('rev-parse', 'HEAD^{tree}'), builderTree);
assert.equal(git('status', '--porcelain', '--untracked-files=no'), '');
const source = path => import(pathToFileURL(resolve(sourceRoot, path)).href);
const json = async url => JSON.parse(await readFile(url, 'utf8'));
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

const { openUnifiedBuildingCatalog } = await source('src/building-pool/unified/catalog.mjs');
const catalog = await openUnifiedBuildingCatalog({ readJson: json });
const entries = catalog.query();
assert.equal(entries.length, 3030);
assert.equal(new Set(entries.map(entry => entry.canonicalId)).size, 3030);
assert.ok(entries.every(entry => /^[0-9a-f]{64}$/.test(entry.sourceVersion)));
assert.ok(entries.every(entry => entry.settlements.length === 0));

const walls = await json(resolve(sourceRoot, 'docs/building-pool/unified/qualification/session58-medium-walls-placement.json'));
const fixtures = await json(resolve(sourceRoot, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'));
assert.equal(fixtures.rows.length, 200);
const { planNativeWallSite } = await source('tools/building-pool/native-wall-site.mjs');
const seeds = [180, -743, 3912];
const fields = [];
const sites = [];
for (const seed of seeds) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_GENERATOR));
  const world = new Pack2LiveWorld(base), counts = {};
  for (let rz = -4; rz <= 4; rz++) for (let rx = -4; rx <= 4; rx++) {
    const site = discoverSettlementSite(world, rx, rz);
    if (!site) continue;
    assert.deepEqual(site, discoverSettlementSite(world, rx, rz));
    const group = site.biome + '/' + site.classification;
    counts[group] = (counts[group] ?? 0) + 1;
    if (site.classification === 'city') sites.push({ seed, world, site });
  }
  assert.deepEqual(base.save().edits, []);
  fields.push({ seed, counts });
}
assert.ok(new Set(fields.flatMap(field => Object.keys(field.counts).map(key => key.split('/')[0]))).size === 5);

const wallResults = [];
for (const { canonicalId, sourceVersion } of walls.rows) {
  const placement = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
  assert.ok(placement);
  assert.equal(digest(placement.blueprint), sourceVersion);
  const requested = { settlement: 'city', version: sourceVersion };
  assert.equal(await catalog.loadBlueprint(canonicalId, requested), null);
  assert.equal(catalog.planPlacement(canonicalId, requested, {}), null);
  const trials = [];
  const { width, depth } = placement.blueprint.envelope;
  for (const { seed, world, site } of sites.filter(row => row.site.biome === placement.entry.biome).slice(0, 3)) {
    const [x, , z] = site.center;
    const origin = [x - Math.floor(width / 2), Math.min(20, site.maxY + 3), z - Math.floor(depth / 2)];
    const spec = { origin, turns: 0, maximumFillDepth: 15, foundationFill: 68834 };
    const { plan, approaches } = planNativeWallSite(placement.blueprint, sourceVersion, spec, world);
    trials.push({ seed, site: site.id, origin, result: plan.ok ? 'provisional-placement' : plan.reason,
      ...(plan.ok ? { foundationCells: plan.foundationCells, approaches: approaches.length } : {}) });
  }
  wallResults.push({ canonicalId, sourceVersion, trials, productionAdmitted: false });
}

console.log(JSON.stringify({ builderCommit, builderTree, geometries: entries.length, placementFixtures: fixtures.rows.length,
  productionAdmissions: 0, candidateFields: fields, walls: wallResults }, null, 2));
