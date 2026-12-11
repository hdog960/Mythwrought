import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openReviewedAuthoredReadback, openReviewedAuthoredSource, reviewedAuthoredReceiptPins,
  reviewedAuthoredSeed as seed } from '../../src/civilization/reviewed-authored-source.mjs';
import { readReviewedAuthoredStage } from '../../src/civilization/reviewed-authored-terrain.mjs';
import { packTerrainRuns, expandTerrainRuns } from '../../src/terrain-save-runs.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';

const location = new URL('../../assets/civilization/negative88-authored/', import.meta.url);
const files = ['temperate.stage.json.gz', 'desert.stage.json.gz'];
const output = new URL('terrain-runs.json.gz', location);
const pins = reviewedAuthoredReceiptPins(seed, generator);
const assets = new Map(), sites = [];
for (const [index, file] of files.entries()) {
  const { site, sha256 } = pins[index];
  const path = new URL(file, location);
  const bytes = await readFile(path);
  assets.set(path.href, bytes);
  const { paved: record } = JSON.parse(gunzipSync(bytes));
  const stage = await readReviewedAuthoredStage({ seed, generator, site, sha256, record });
  assert.ok(stage?.road?.length, site + ' has no exact paved stage');
  const original = stage.staged.base[0];
  const packed = packTerrainRuns(original);
  assert.equal(expandTerrainRuns(packed), original, site + ' terrain runs changed a native edit');
  sites.push({ site, sha256, buildings: stage.plots.length, runs: packed.runs });
}
const compressed = gzipSync(JSON.stringify({ version: 1, seed, generator, sites }), { level: 9 });
const path = process.argv.find(argument => argument.startsWith('--output='))?.slice('--output='.length);
if (path) await writeFile(path, compressed, { flag: 'wx' });
else assert.deepEqual(compressed, await readFile(output), 'The packaged terrain index differs from the original stages');

const report = { seed, generator, originalCompressedBytes: [...assets.values()].reduce((sum, bytes) => sum + bytes.length, 0),
  compressedBytes: compressed.length,
  sha256: createHash('sha256').update(compressed).digest('hex'),
  sites: sites.map(({ site, buildings, runs }) => ({ site, buildings, runs: runs.length,
    cells: runs.reduce((count, run) => count + (run[4] ?? 1), 0) })) };
if (process.argv.includes('--measure')) {
  assets.set(output.href, compressed);
  Object.assign(report, await auditReadback());
}
console.log(JSON.stringify(report, null, 2));

async function auditReadback() {
  const realFetch = globalThis.fetch;
  const requested = [];
  let corrupt = false;
  globalThis.fetch = async url => {
    requested.push(url.href);
    const bytes = assets.get(url.href);
    if (!bytes) return new Response(null, { status: 404 });
    if (!corrupt || url.href !== output.href) return new Response(bytes);
    const altered = Buffer.from(bytes);
    altered[0] ^= 1;
    return new Response(altered);
  };
  try {
    const originalMs = [], compactMs = [];
    let original, compact;
    for (let i = 0; i < 3; i++) {
      let start = performance.now();
      original = await openReviewedAuthoredSource(seed, generator);
      originalMs.push(Math.round(performance.now() - start));
      start = performance.now();
      compact = await openReviewedAuthoredReadback(seed, generator);
      compactMs.push(Math.round(performance.now() - start));
    }
    assert.equal(requested.filter(url => url === output.href).length, 3);
    assert.equal(requested.filter(url => url !== output.href).length, 6);
    assert.deepEqual(compact.authoredTerrain.sites, original.authoredTerrain.sites);
    assert.equal(compact.authoredTerrain.columns, original.authoredTerrain.columns);
    let cellCount = 0;
    for (const { runs } of sites) for (const [x, y, z, id, count = 1] of runs) {
      for (let offset = 0; offset < count; offset++) {
        assert.equal(compact.authoredTerrain.get(x, y, z + offset), id);
        assert.equal(original.authoredTerrain.get(x, y, z + offset), id);
        cellCount++;
      }
    }
    corrupt = true;
    requested.length = 0;
    const fallback = await openReviewedAuthoredReadback(seed, generator);
    assert.deepEqual(requested, [output.href, ...files.map(file => new URL(file, location).href)]);
    assert.deepEqual(fallback.authoredTerrain.sites, original.authoredTerrain.sites);
    return { millisecondsFromLocalBytes: { original: originalMs, compact: compactMs }, exactCellsCompared: cellCount,
      corruptedIndexUsedBothVerifiedOriginalStages: true };
  } finally { globalThis.fetch = realFetch; }
}
