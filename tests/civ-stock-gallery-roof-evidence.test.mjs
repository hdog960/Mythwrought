import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { verifyStockGalleryRoof } from '../tools/civilization/verify-stock-gallery-roof.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-16/', import.meta.url);
const proof = new URL('business-v1322-desert-008-stock-gallery-evidence.json', evidence);
const readJson = async path => JSON.parse(await readFile(path));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const data = await readJson(proof);
const frozen = await readJson(new URL('../2026-12-14/pack3-strip-certified-hearth-receiving/desert.json', evidence));
const result = frozen.result.results.find(row => row.canonicalId === data.canonicalId);
const geometry = new URL('../assets/civilization/ordinary-desert-production/housing/' + result.sourceVersion + '.json.gz', import.meta.url);
const original = gunzipSync(await readFile(geometry));
assert.equal(sha(original), result.sourceVersion);
const inputs = { path: fileURLToPath(proof), data, blueprint: JSON.parse(original), result,
  localLamp: [10, 3, 2], localBacking: [10, 3, 1] };

test('signed gallery evidence binds the original mounted roof phase and both independent terrain stages', async () => {
  const verified = await verifyStockGalleryRoof(inputs);
  assert.deepEqual(verified.phase, [7, 13, 9]);
  assert.notDeepEqual(verified.phase, result.roofAlignment.origin);
  assert.deepEqual(verified.sections, ['211,-79,0', '212,-80,0']);
  assert.deepEqual(verified.terrain.map(row => row.scope.seed), [1467945716, -2096607461]);
  assert.deepEqual(verified.recovered.light, { asset: 'pack4:064', orientation: 2, supports: [[3393, 16, -1270]] });
  assert.deepEqual(verified.recovered.wall, { asset: 'pack5:080', variant: 'hearth-running-bond' });
});

test('the gallery rejects altered signed bytes and native fingerprints for a different mounted phase', async t => {
  const damaged = structuredClone(data);
  damaged.witness.stage.sha256 = '0'.repeat(64);
  await assert.rejects(verifyStockGalleryRoof({ ...inputs, data: damaged }), /Changed stock gallery evidence/);

  const scratch = await mkdtemp(resolve(tmpdir(), 'mythwrought-gallery-proof-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const wrongPhase = structuredClone(data);
  await Promise.all(Object.values(wrongPhase.witness).map(({ file }) =>
    symlink(fileURLToPath(new URL(file, evidence)), resolve(scratch, file))));
  const incorrect = await readJson(new URL(wrongPhase.witness.native.file, evidence));
  incorrect.fingerprints[1].owner[0]++;
  const bytes = Buffer.from(JSON.stringify(incorrect));
  wrongPhase.witness.native = { file: 'wrong-owner.json', sha256: sha(bytes) };
  await writeFile(resolve(scratch, wrongPhase.witness.native.file), bytes, { flag: 'wx' });
  await assert.rejects(verifyStockGalleryRoof({ ...inputs, path: resolve(scratch, 'proof.json'), data: wrongPhase }),
    /Installed roof fingerprints do not match the exact mounted source phase/);
});
