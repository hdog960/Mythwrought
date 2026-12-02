import { readFile, writeFile } from 'node:fs/promises';
import { openUnifiedBuildingCatalog } from '../../src/building-pool/unified/catalog.mjs';

const catalog = await openUnifiedBuildingCatalog({
  readJson: async file => JSON.parse(await readFile(file)),
});
const biomes = ['temperate', 'desert', 'snow', 'enchanted-forest', 'mountain'];
const sizes = ['small', 'medium', 'large'];
const settlementKinds = ['village', 'town', 'city'];

function coverage(entries) {
  const dispositions = {};
  let boundGeometry = 0;
  for (const entry of entries) {
    dispositions[entry.disposition] = (dispositions[entry.disposition] ?? 0) + 1;
    if (entry.sourceVersion) boundGeometry++;
  }
  return { canonicalSlots: entries.length, boundGeometry, dispositions };
}

const entries = catalog.query();
const total = coverage(entries);
const byAllocation = Object.groupBy(entries, entry => entry.allocation);
const report = {
  schema: 'mythwrought.unified-building-coverage.v1',
  total,
  allocations: Object.fromEntries(Object.entries(byAllocation)
    .map(([allocation, rows]) => [allocation, coverage(rows)])),
  regions: biomes.map(biome => ({
    biome,
    sizes: sizes.map(size => ({ size, ...coverage(catalog.query({ biome, size })) })),
  })),
  settlementAdmissions: Object.fromEntries(settlementKinds
    .map(settlement => [settlement, catalog.query({ settlement }).length])),
};
const target = new URL('../../docs/building-pool/unified/catalog-coverage.json', import.meta.url);
const contents = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (contents !== await readFile(target, 'utf8')) throw new Error('Catalog coverage is stale');
} else {
  await writeFile(target, contents);
}
console.log(`${report.total.canonicalSlots} canonical slots, ${report.total.boundGeometry} geometry bindings.`);
