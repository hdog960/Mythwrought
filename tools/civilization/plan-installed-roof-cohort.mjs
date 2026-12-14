import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { measureNorthRoofSections } from './north-roof-budget.mjs';

const [output, ...reports] = process.argv.slice(2);
assert.ok(output && reports.length, 'Pass OUTPUT and native qualification reports with their original geometry payloads.');
const cases = [], sources = new Set();
for (const reportPath of reports) {
  const contents = await readFile(reportPath);
  const report = JSON.parse(reportPath.endsWith('.gz') ? gunzipSync(contents) : contents);
  for (const row of report.results.filter(result => result.state === 'native-compatible' && result.roofAlignment?.contacts)) {
    const { canonicalId, sourceVersion, roofAlignment, turns } = row;
    assert.equal(turns, 0);
    assert.ok(!sources.has(sourceVersion));
    sources.add(sourceVersion);
    const fixturePath = resolve(reportPath.replace(/\.gz$/, '') + '.geometry', sourceVersion + '.json.gz');
    const payload = gunzipSync(await readFile(fixturePath));
    assert.equal(createHash('sha256').update(payload).digest('hex'), sourceVersion);
    const blueprint = JSON.parse(payload);
    assert.equal(blueprint.id, canonicalId);
    const alignment = roofAlignment.origin;
    const roof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:'));
    const ordinary = measureNorthRoofSections(roof, alignment, { compact: true });
    const compact = measureNorthRoofSections(roof, alignment, { compact: true, contacts: true });
    for (const [key, group] of ordinary) {
      if (group.raw <= PACK3_RUNTIME_INDEX_INPUT_LIMIT) continue;
      const [chunkX, section, chunkZ] = key.split(',').map(Number), cost = compact.get(key);
      assert.ok(cost.raw <= PACK3_RUNTIME_INDEX_INPUT_LIMIT);
      const count = [...group.counts.values()].reduce((total, next) => total + next, 0);
      cases.push({ canonicalId, sourceVersion, fixturePath, alignment, chunkX, section, chunkZ, count,
        ...(group.counts.size === 1 && { asset: group.counts.keys().next().value }), compact: true, contacts: true });
    }
  }
}
assert.ok(cases.length > 0 && cases.length <= 16, 'The installed batch needs one to sixteen required contact sections.');
await writeFile(output, JSON.stringify({ cases }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ sources: sources.size, sections: cases.length }));
