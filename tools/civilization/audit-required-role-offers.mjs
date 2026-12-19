import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openSettlementCatalogOffer } from '../../src/civilization/settlement-catalog-offer.mjs';
import { settlementClassAtRegion } from '../../src/civilization/site-discovery.mjs';

const [baseline, builder, output] = process.argv.slice(2);
assert.ok(baseline && builder && output, 'Pass the prior runtime, pinned Builder checkout and report output path');
const { openSettlementCatalogOffer: previousOffer } =
  await import(new URL('src/civilization/settlement-catalog-offer.mjs', pathToFileURL(baseline + '/')));
const { inherited, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const originals = inherited.query();
const biomes = [...new Set(originals.map(entry => entry.biome))];
const classes = ['village', 'town', 'city'];
const seeds = [179, 180, -743, -757, 27051, 27193, 27206, 28461, 29705, 30231, 30248, 38612];
const found = [];
const summary = [];
const ids = entries => entries.map(entry => entry.canonicalId);
const categories = entries => new Set(entries.map(entry => entry.category));
const sizes = entries => new Set(entries.map(entry => entry.size));
for (const biome of biomes) for (const classification of classes) {
  // Exercise the sampler with authentic source metadata. The original
  // unapproved entries remain unapproved in the actual source and runtime.
  const entries = originals.filter(entry => entry.biome === biome && entry.sourceVersion).map(entry => ({
    ...entry, settlements: [classification], placement: {
      canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion
    }
  }));
  const byId = new Map(entries.map(entry => [entry.canonicalId, entry]));
  const catalog = { get: id => byId.get(id), query: () => entries,
    planPlacement() { throw Error('Metadata comparison cannot admit any physical plot'); } };
  let sites = 0, slots = 0, expanded = 0;
  for (const seed of seeds) {
    let sampled = 0;
    for (let rz = -8; rz <= 8 && sampled < 2; rz++) for (let rx = -8; rx <= 8 && sampled < 2; rx++) {
      if (settlementClassAtRegion(seed, rx, rz) !== classification) continue;
      const site = { id: 'civ:surface-v1:' + [seed, rx, rz].join(':'), biome, classification };
      const host = { catalog, site, requireFunctionalComposition: true, isGeographicallyEligible: () => true };
      const previous = previousOffer(host), current = openSettlementCatalogOffer(host);
      if (!previous.ok) {
        assert.deepEqual(current, previous);
        continue;
      }
      assert.equal(current.count, previous.count);
      assert.equal(current.minimum, previous.minimum);
      sites++;
      sampled++;
      const selected = [];
      for (let slot = 0; slot < previous.count; slot++) {
        const before = previous.candidates(slot, selected, 16);
        const after = current.candidates(slot, selected, 16);
        assert.equal(after.length, before.length);
        assert.equal(after[0], before[0]);
        assert.equal(new Set(after).size, after.length);
        const oldCategories = categories(before), newCategories = categories(after);
        const oldSizes = sizes(before), newSizes = sizes(after);
        assert.ok([...oldSizes].every(size => newSizes.has(size)));
        assert.ok([...oldCategories].every(category => newCategories.has(category)));
        if (!before.length) break;
        slots++;
        if (newCategories.size > oldCategories.size) {
          expanded++;
          if (found.length < 24) found.push({ site: site.id, biome, classification, slot,
            extra: [...newCategories].filter(category => !oldCategories.has(category)),
            first: before[0].canonicalId, before: ids(before), after: ids(after) });
        }
        selected.push(before[0].canonicalId);
      }
    }
  }
  summary.push({ biome, classification, sites, slots, expanded });
}
assert.ok(found.length);
const report = { builderHead, builderTree, sourceVersions: originals.length, diagnosticMetadataOnly: true, seeds, summary, examples: found };
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(summary));
