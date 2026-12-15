import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fingerprintManual14Rows, openManual14ExpandedStore, prepareManual14Expansion }
  from '../src/builder-assets/manual14-expanded-store.mjs';
import { manual14ChunkKey } from '../src/builder-assets/manual14-mesh.mjs';
import { resolveOriginalManual14Construction } from '../src/civilization/manual14-expanded-world.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';

const scope = { seed: 1467945716, generator: 'mythwrought-world-ascension-v120' };
const assets = new URL('http://localhost/assets/civilization/');
const files = new URL('../assets/civilization/', import.meta.url);
const sourceReferences = [
  {
    canonicalId: 'r3:blacksmith:desert:medium:1',
    sourceVersion: 'b613ecfcafdd6a8a65f4843c416fd7d3b5d63e782ae767ef66c89e02aef7ef2d',
    origin: [2573, 12, -397], turns: 0, count: 810,
    rowsSha256: 'ec967bcf01ffb4e7bdcf0972833c623b9a1d6c471ed5b701ef5ea6dd2b8562e5',
  },
  {
    canonicalId: 'r3:blacksmith:desert:large:1',
    sourceVersion: '8ed5be2c79cc6979830ac7bc2791a8a536d6eb2c032fbe91394895e154e8715c',
    origin: [2684, 12, -256], turns: 0, count: 1157,
    rowsSha256: '24b4e85af8919c6ac6a74b3b892f6aa913ed78b1e3944156293e70e50753965b',
  },
].map(source => ({ ...source, recipeSha256: source.sourceVersion }));
const [medium, large] = sourceReferences;
const originalCell = [2573, 13, -397];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function memoryStorage(entries = []) {
  const raw = new Map(entries);
  return {
    getItem: key => raw.get(key) ?? null,
    setItem: (key, bytes) => raw.set(key, bytes),
    removeItem: key => raw.delete(key),
    snapshot: () => [...raw],
  };
}

async function productionRegistry({ missing, changed } = {}) {
  const fetched = [];
  const { catalog } = await openOrdinaryDesertProduction({ assets, async fetcher(url, { redirect }) {
    assert.equal(redirect, 'error');
    const path = new URL(url).pathname.slice(assets.pathname.length);
    const version = /([a-f0-9]{64})\.json\.gz$/.exec(path)?.[1];
    if (version) fetched.push(version);
    if (version && version === missing) return new Response(null, { status: 404 });
    const bytes = await readFile(new URL(path, files));
    if (version && version === changed) {
      const plain = gunzipSync(bytes);
      const offset = plain.indexOf('blacksmith');
      assert.ok(offset > 0);
      plain[offset] = 'B'.charCodeAt(0);
      return new Response(gzipSync(plain));
    }
    return new Response(bytes);
  } });
  return { fetched, resolveSource: descriptor => resolveOriginalManual14Construction(catalog, descriptor) };
}

const open = (disk, resolveSource) =>
  openManual14ExpandedStore(disk, { ...scope, resolveSource, hasWriteAuthority: () => true });

test('two approved original smithy recipes retain exact rows across a cold publication and source loss', async t => {
  const disk = memoryStorage();
  const converted = await prepareManual14Expansion(disk, scope);
  for (const [owner, key] of Object.entries(converted.keys)) disk.setItem(key, converted.staged[owner]);
  const warm = await productionRegistry();
  assert.deepEqual(warm.fetched, []);

  for (const source of [
    { ...medium, sourceVersion: large.sourceVersion },
    { ...medium, recipeSha256: large.recipeSha256 },
    { ...large, turns: 1 },
  ]) await assert.rejects(warm.resolveSource(source), /original placement is unavailable/);
  assert.deepEqual(warm.fetched, []);

  for (const source of sourceReferences) {
    const shape = await warm.resolveSource(source);
    assert.equal(hash(shape.recipeBytes), source.sourceVersion);
    assert.equal(shape.rows.length, source.count);
    assert.equal(await fingerprintManual14Rows(shape.rows), source.rowsSha256);
  }
  const store = await open(disk, warm.resolveSource);
  const sources = await store.prepare({ sources: sourceReferences, pages: [] });
  assert.equal(store.view.count, 0);
  assert.deepEqual(store.publish(sources), { ok: true, revision: 1, count: 1967 });
  const published = store.currentImages();
  const original = { at: originalCell, asset: 'pack1:007', numericId: 15, orientation: 0, variant: 'lower' };
  assert.deepEqual(store.readRow(originalCell), original);
  const removed = store.prepareEdits([{ key: manual14ChunkKey(originalCell), changes: [{ at: originalCell, row: null }] }]);
  assert.deepEqual(store.publish(removed), { ok: true, revision: 2, count: 1966 });
  assert.equal(store.currentImages().previousGood, published.primary);
  const saved = disk.snapshot();

  const cold = await productionRegistry();
  const reopened = await open(memoryStorage(saved), cold.resolveSource);
  assert.equal(reopened.state, 'current');
  assert.equal(reopened.revision, 2);
  assert.equal(reopened.view.count, 1966);
  assert.equal(reopened.readRow(originalCell), null);
  assert.deepEqual(reopened.readSourceRow(originalCell), original);
  assert.deepEqual(new Set(cold.fetched), new Set(sourceReferences.map(({ sourceVersion }) => sourceVersion)));
  assert.deepEqual(reopened.currentImages(), store.currentImages());
  t.diagnostic(JSON.stringify({ sources: 2, sourceRows: sources.count, coldRows: reopened.view.count, directory: reopened.view.directory.size,
    primaryBytes: Buffer.byteLength(reopened.view.raw), previousGoodBytes: Buffer.byteLength(published.primary),
    coldProducerReads: cold.fetched.length }));

  const damaged = memoryStorage(saved);
  damaged.setItem(converted.keys.primary, 'incomplete publication');
  const beforeRecovery = damaged.snapshot();
  const previousGood = await open(damaged, cold.resolveSource);
  assert.equal(previousGood.state, 'previous-good');
  assert.equal(previousGood.writable, false);
  assert.equal(previousGood.view.revision, 1);
  assert.deepEqual(previousGood.view.readRow(originalCell), original);
  assert.deepEqual(damaged.snapshot(), beforeRecovery);

  for (const [fault, reason] of [['missing', /HTTP 404/], ['changed', /content mismatch/]]) await t.test(fault, async () => {
    const degraded = await productionRegistry({ [fault]: large.sourceVersion });
    const recoveredDisk = memoryStorage(saved);
    const refused = await open(recoveredDisk, degraded.resolveSource);
    assert.equal(refused.state, 'refused');
    assert.match(refused.reason, reason);
    assert.equal(refused.view, null);
    assert.equal(refused.writable, false);
    assert.ok(degraded.fetched.includes(medium.sourceVersion));
    assert.ok(degraded.fetched.includes(large.sourceVersion));
    assert.deepEqual(recoveredDisk.snapshot(), saved);
  });
});
