import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { auditOrdinarySettlementAcceptance } from './audit-production-settlement-acceptance.mjs';

const [priorPath, cohortPath, outputPath, ...extra] = process.argv.slice(2);
assert.ok(priorPath && cohortPath && outputPath && !extra.length,
  'Pass the existing acceptance index, a candidate evidence cohort, and a new index path beside the existing index.');
const folder = dirname(resolve(priorPath));
assert.equal(dirname(resolve(outputPath)), folder);
const schema = 'mythwrought.ordinary-settlement-acceptance.v1';
const [prior, cohort] = await Promise.all([priorPath, cohortPath].map(async path => JSON.parse(await readFile(path))));
assert.equal(prior.schema, schema);
assert.equal(cohort.schema, 'mythwrought.ordinary-settlement-candidates.v1');
assert.ok(cohort.sites.length > 0 && cohort.sites.length <= 30);
const required = ['native', 'installed'];
const references = [...required, 'creation', 'exploration', 'originalRandomWorld', 'shelter', 'approach', 'serviceRoutes'];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const stored = new Set(prior.sites.map(entry => entry.site));
const passed = [], refused = [];
for (const { site, release, contract, ...proof } of cohort.sites) {
  try {
    assert.ok(typeof site === 'string' && typeof release === 'string' && typeof contract === 'string');
    assert.ok(!stored.has(site), 'The ordinary settlement is already indexed');
    assert.ok(required.every(role => proof[role]) && Object.keys(proof).every(role => references.includes(role)));
    const source = await Promise.all(Object.entries(proof).map(async ([role, { file, date }]) => {
      assert.equal(file, basename(file));
      assert.ok(date === undefined || /^\d{4}-\d{2}-\d{2}$/.test(date));
      const pathname = date ? resolve(folder, '..', date, file) : resolve(folder, file);
      return [role, { file, ...(date && { date }), sha256: digest(await readFile(pathname)) }];
    }));
    const entry = { site, release, contract, ...Object.fromEntries(source) };
    const qualified = await auditOrdinarySettlementAcceptance({ schema, sites: [entry] }, priorPath);
    assert.deepEqual(qualified.qualified.map(row => row.site), [site]);
    stored.add(site);
    passed.push(entry);
  } catch (error) {
    refused.push({ site, reason: error.message.trim().slice(0, 360) });
  }
}
const updated = { schema, sites: [...prior.sites, ...passed] };
const summary = await auditOrdinarySettlementAcceptance(updated, priorPath);
await writeFile(outputPath, JSON.stringify(updated, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ added: passed.map(entry => entry.site), refused,
  settlementsByClass: summary.settlementsByClass, biomeClassPairs: summary.biomeClassPairs, independentSeeds: summary.independentSeeds }));
