import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { measureNorthRoofSections } from './north-roof-budget.mjs';

const [output, ...args] = process.argv.slice(2);
const includeAllIndexed = args.includes('--all-indexed');
const reports = args.filter(arg => arg !== '--all-indexed');
assert.ok(output && reports.length, 'Pass OUTPUT and native qualification reports with their original geometry payloads.');
const cases = [], sources = new Set(), shared = new Map();
for (const reportPath of reports) {
  const contents = await readFile(reportPath);
  const report = JSON.parse(reportPath.endsWith('.gz') ? gunzipSync(contents) : contents);
  for (const row of report.results.filter(result => result.state === 'native-compatible' &&
    (result.roofAlignment?.contacts || includeAllIndexed && result.roofAlignment?.indexedBytes))) {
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
    const compact = roofAlignment.compact === true;
    const ordinary = measureNorthRoofSections(roof, alignment, { compact });
    const touching = roofAlignment.contacts && measureNorthRoofSections(roof, alignment, { compact, contacts: true });
    for (const [key, group] of ordinary) {
      const contacts = Boolean(touching && group.raw > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT);
      if (!contacts && (!includeAllIndexed || group.raw <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT)) continue;
      const [chunkX, section, chunkZ] = key.split(',').map(Number);
      if (contacts) assert.ok(touching.get(key).raw <= PACK3_RUNTIME_INDEX_INPUT_LIMIT);
      const count = [...group.counts.values()].reduce((total, next) => total + next, 0);
      const asset = group.counts.size === 1 ? group.counts.keys().next().value : undefined;
      const selection = { canonicalId, sourceVersion, fixturePath, alignment, chunkX, section, chunkZ, count,
        ...(asset && { asset }), compact, ...(contacts && { contacts }) };
      if (contacts || !asset) cases.push(selection);
      else {
        const family = asset + ':' + compact;
        if (!shared.has(family) || count > shared.get(family).count) shared.set(family, selection);
      }
    }
  }
}
const queue = [...shared.values(), ...cases];
assert.ok(queue.length > 0 && queue.length <= 16, 'The installed batch needs one to sixteen required sections.');
await writeFile(output, JSON.stringify({ cases: queue }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ sources: sources.size, sections: queue.length }));
