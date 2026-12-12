import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { planSettlementRoster } from '../../src/civilization/settlement-roster.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder] = process.argv.slice(2);
assert.ok(builder, 'Pass the pinned Builder checkout.');
const distribution = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-v45-site-distribution.json', import.meta.url);
const [{ builderHead, inherited }, { firstWitnesses, generator }] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(distribution, 'utf8').then(JSON.parse),
]);
const sites = Object.entries(firstWitnesses).flatMap(([region, witnesses]) => {
  const [biome, classification] = region.split('/');
  return witnesses.slice(0, 1).map(({ id }) => ({ id, biome, classification }));
});
const results = sites.map(site => ({ ...site, ...planSettlementRoster(site, inherited) }));
console.log(JSON.stringify({
  builderHead, generator, sites: results, productionRosters: results.filter(({ ok }) => ok).length,
}, null, 2));
