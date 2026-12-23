import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { assembleBrowserEvidence } from '../../scripts/ci/assemble-browser-evidence.mjs';

async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'mythwrought-ci-evidence-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = join(root, 'incoming');
  const destination = join(root, 'artifacts');
  return { source, destination, async write(suite, path, content, attempt = '2') {
    const file = join(source, 'mythwrought-browser-parts-' + attempt + '-' + suite, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  } };
}

const scope = { mode: 'full', attempt: '2', complete: true };

test('full browser evidence retains relative paths and reads only the requested attempt', async t => {
  const { source, destination, write } = await workspace(t);
  await write('native', 'pack2-live-webgl/manifest.json', 'native');
  await write('landscape', 'world.png', 'landscape');
  await write('staged', 'nonblock-parity/manifest.json', 'staged');
  await write('staged', 'earlier.png', 'old', '1');
  assert.deepEqual(await assembleBrowserEvidence(source, destination, scope), { files: 3, missing: [] });
  assert.equal(await readFile(join(destination, 'pack2-live-webgl/manifest.json'), 'utf8'), 'native');
  assert.equal(await readFile(join(destination, 'world.png'), 'utf8'), 'landscape');
  assert.equal(await readFile(join(destination, 'nonblock-parity/manifest.json'), 'utf8'), 'staged');
  await assert.rejects(readFile(join(destination, 'earlier.png')), { code: 'ENOENT' });
});

test('isolated evidence requires native and landscape, and a failed full run retains diagnostics', async t => {
  const { source, destination, write } = await workspace(t);
  await write('native', 'root.json', 'native');
  await write('landscape', 'available.png', 'landscape');
  assert.deepEqual(await assembleBrowserEvidence(source, destination, { ...scope, mode: 'isolated' }),
    { files: 2, missing: [] });
  const failed = join(destination, 'failure');
  await assert.rejects(assembleBrowserEvidence(source, failed, scope), /Missing browser evidence: staged/);
  assert.equal(await readFile(join(failed, 'available.png'), 'utf8'), 'landscape');
  assert.deepEqual(await assembleBrowserEvidence(source, join(destination, 'partial'), { ...scope, complete: false }),
    { files: 2, missing: ['staged'] });
});

test('evidence from different suites cannot overwrite an identical relative path', async t => {
  const { source, destination, write } = await workspace(t);
  await write('native', 'shared/report.json', 'signed');
  await write('landscape', 'shared/report.json', 'changed');
  await assert.rejects(assembleBrowserEvidence(source, destination, scope), /Overlapping browser evidence path/);
  await assert.rejects(readFile(join(destination, 'shared/report.json')), { code: 'ENOENT' });
});
