import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';

const inputs = process.argv.slice(2);
assert.ok(inputs.length > 1, 'Pass at least two full v55 site reports with matching windows and distinct seeds.');
const reports = await Promise.all(inputs.map(async path => JSON.parse(await readFile(path, 'utf8'))));
const { bounds, counts: categories } = reports[0];
const keys = Object.keys(categories);
const classes = ['village', 'town', 'city'];
const biomes = ['temperate', 'mountain', 'desert', 'snow', 'enchanted-forest'];
assert.deepEqual(keys.toSorted(), biomes.flatMap(biome => classes.map(kind => biome + '/' + kind)).toSorted());
const width = bounds.maxX - bounds.minX + 1, depth = bounds.maxZ - bounds.minZ + 1;
assert.ok(width >= 1 && width <= 25 && depth >= 1 && depth <= 25);
const totals = Object.fromEntries(classes.map(kind => [kind, 0]));
const counts = Object.fromEntries(keys.map(key => [key, 0]));
const firstWitnesses = Object.fromEntries(keys.map(key => [key, []]));
const seeds = new Map(), ids = new Set();

for (const report of reports) {
  assert.equal(report.generator, generator);
  assert.deepEqual(report.bounds, bounds);
  assert.equal(report.evidenceKind, 'native-site-shortlist');
  assert.equal(report.includeMountainAlternates, true);
  assert.equal(report.sourceRevocationVerified, true);
  assert.equal(report.savePreserved, true);
  assert.deepEqual(Object.keys(report.counts).toSorted(), keys.toSorted());
  assert.deepEqual(Object.keys(report.firstWitnesses).toSorted(), keys.toSorted());
  const localSeeds = new Set();
  let localSites = 0;
  for (const row of report.seeds) {
    assert.equal(row.seed, row.seed | 0);
    assert.equal(row.surveyed, width * depth);
    assert.ok(Number.isSafeInteger(row.sites) && row.sites >= 0 && row.sites <= row.surveyed);
    assert.ok(!seeds.has(row.seed), 'Duplicate survey seed ' + row.seed);
    localSeeds.add(row.seed);
    seeds.set(row.seed, row);
    localSites += row.sites;
  }
  const localTotals = Object.fromEntries(classes.map(kind => [kind, 0]));
  for (const key of keys) {
    const selected = report.firstWitnesses[key], count = report.counts[key];
    assert.ok(Number.isSafeInteger(count) && count >= 0);
    assert.equal(selected.length, Math.min(count, 10));
    for (const witness of selected) {
      const [, , seed, rx, rz] = witness.id.split(':').map(Number);
      assert.equal(witness.id, 'civ:surface-v1:' + [seed, rx, rz].join(':'));
      assert.ok(localSeeds.has(seed) && Number.isSafeInteger(rx) && Number.isSafeInteger(rz) &&
        rx >= bounds.minX && rx <= bounds.maxX && rz >= bounds.minZ && rz <= bounds.maxZ);
      assert.ok(!ids.has(witness.id), 'Duplicate site ' + witness.id);
      ids.add(witness.id);
      if (firstWitnesses[key].length < 10) firstWitnesses[key].push(witness);
    }
    counts[key] += count;
    const kind = key.split('/')[1];
    totals[kind] += count;
    localTotals[kind] += count;
  }
  assert.deepEqual(localTotals, report.totals);
  assert.equal(localSites, Object.values(localTotals).reduce((sum, count) => sum + count, 0));
}
const belowTen = Object.fromEntries(Object.entries(counts).filter(([, count]) => count < 10));
console.log(JSON.stringify({ generator, bounds, seeds: [...seeds.values()], totals, counts, belowTen, firstWitnesses,
  evidenceKind: 'native-site-shortlist', includeMountainAlternates: true, sourceRevocationVerified: true, savePreserved: true }, null, 2));
