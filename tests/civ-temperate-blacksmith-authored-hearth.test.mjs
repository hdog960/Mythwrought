import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { hasOriginalBlacksmithHearth } from '../src/civilization/original-blacksmith-hearth.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
const root = new URL('../', import.meta.url);
const temperateId = 'r3:blacksmith:temperate:small:1';
const temperateVersion = '5286d94566be0da942364102b5b42b937f212f347eda4baa52a080c06e3f8dd9';

// Exact Builder payload from adcdef7351e4c18a0129c50624cad4f7889e828b,
// tree 37724a4ae58188243c8482dc97f36ba1cdc39b37, producer blob 189ac4deb11042534743045b5087a7a7525e3bf1.
// The uncompressed digest is the frozen catalog source version, not a rewritten reducer.
async function fixture(path, gzipSha256, sourceVersion) {
  const compressed = await readFile(new URL(path, root));
  assert.equal(sha(compressed), gzipSha256);
  const bytes = gunzipSync(compressed);
  assert.equal(sha(bytes), sourceVersion);
  return JSON.parse(bytes);
}
const temperate = () => fixture('tests/fixtures/civ/temperate-small-blacksmith-authored.json.gz',
  '38f38284eecc46f384d5f5ad0036b0c10ef91b20a6ae4071c521c0988657a36a', temperateVersion);

test('exact authenticated Temperate forge receives the seven Builder-authored structural cells', async () => {
  const source = await temperate();
  assert.equal(source.id, temperateId);
  assert.ok(hasOriginalBlacksmithHearth(source.id, temperateVersion));
  const placements = originalModuleStaticPlacements(source, temperateVersion);
  const original = new Set(source.modules.flatMap(m => m.cells.map(cell => cell.slice(0,3).join(','))));
  assert.deepEqual(placements.filter(row => !original.has(row.at.join(','))), [
    { at: [2,2,11], asset: 'builtin:stone' },
    ...[3,4,5,6,7,8].map(y => ({ at: [2,y,10], asset:'pack4:063', variant:'open-flue' })),
  ]);
  const at = point => placements.find(row => row.at.join(',') === point.join(','));
  assert.deepEqual(at([2,2,10]), { at:[2,2,10], asset:'pack4:064', orientation:'north', variant:'open-flue' });
  assert.deepEqual([3,4,5,6,7,8,9,10,11].map(y => at([2,y,10]).variant),
    [...Array(8).fill('open-flue'), undefined]);
  assert.equal(at([10,1,10]).variant,'paired-stone-slab');
});

test('version drift and cross-biome alias cannot obtain the Temperate binding', async () => {
  const source = await temperate();
  const drift = temperateVersion.slice(0,-1) + '0';
  const otherId = 'r3:blacksmith:enchanted-forest:small:1';
  assert.equal(hasOriginalBlacksmithHearth(temperateId,drift),false);
  assert.equal(hasOriginalBlacksmithHearth(otherId,temperateVersion),false);
  const raw = originalModuleStaticPlacements(source,drift);
  assert.equal(raw.length,1057);
  // This is a deliberate wrong-ID rejection probe, not a foreign prefab qualification.
  assert.deepEqual(originalModuleStaticPlacements({ ...source,id:otherId },temperateVersion),raw);
});

test('the authenticated binding still requires the authored stone deck and foundation', async () => {
  const source = await temperate();
  const deck = source.modules.flatMap(m => m.cells).find(([x,y,z]) => x===10 && y===1 && z===10);
  assert.equal(deck[3],'pack1:007');
  deck[3]='builtin:stone';
  assert.throws(() => originalModuleStaticPlacements(source,temperateVersion),
    /Original anvil no longer aligns over the stone deck and foundation/);
});

test('existing Desert Small exact forge placements are unchanged', async () => {
  const version = '0b2d65cc23c3045dc02b445046d416c82ea754823b2e784d01511c4e4ffa18ea';
  const source = await fixture('docs/developer-checkpoints/evidence/2026-12-16/business-1349-coppermarket-small-forge-source.json.gz',
    'afa99bc38e28ec08847a9378523ae47e6cec74acdf7ea9a7994ac69465936ce4',version);
  assert.equal(source.id,'r3:blacksmith:desert:small:1');
  const placements = originalModuleStaticPlacements(source,version);
  assert.equal(placements.length,1123);
  assert.equal(sha(JSON.stringify(placements)),'ddbc428a00a5a4d64b502b7c86532c073d4523409ad896ad483e459794f11e2e');
});
