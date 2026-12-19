import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { preparePrefabReviewPacket, prefabChecks } from '../tools/civilization/prepare-prefab-review-packet.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile(new URL('./fixtures/civilization/prefab-review-controls.json', import.meta.url)));
const [saffroncup, pearvesper] = manifest.candidates;
const archived = { ...saffroncup, dependencies: 'recorded' };
const approved = name => readFile(join(root, 'docs/developer-checkpoints/evidence/2026-12-17', name, 'prefab-receipt.json'), 'utf8').then(JSON.parse);
const run = candidates => preparePrefabReviewPacket({ root, manifest: { ...manifest, candidates } });
const only = async candidate => (await run([candidate])).results[0];
const reasons = result => (result.missing ?? []).map(({ check, reason }) => check + ':' + reason);

test('archived approved Pearvesper and Saffroncup reproduce their exact receipts and never count as new', async () => {
  const candidates = [archived, pearvesper];
  const first = await run(candidates), second = await run(candidates);
  assert.deepEqual(first, second);
  assert.deepEqual([first.examined, first.newCandidates, first.counts.readyForOwnerReview, first.counts.controlsHistorical], [2, 0, 0, 2]);
  const [s, p] = first.results;
  assert.equal(s.status, 'control-verified-historical');
  assert.deepEqual(JSON.parse(s.unsignedReceipt), await approved('saffroncup-general'));
  assert.equal(p.status, 'control-verified-historical');
  assert.deepEqual(JSON.parse(p.unsignedReceipt), await approved('pearvesper-general'));
  // Historical verification reports known runtime drift. Do not require every other file to stay unchanged.
  assert.ok(s.currentDependencyDrift.includes('src/civilization/settlement-materializer.mjs'));
  for (const path of ['src/civilization/settlement-materializer.mjs',
    'src/civilization/village-connection.mjs', 'src/civilization/ordinary-desert-village.mjs']) {
    assert.ok(p.currentDependencyDrift.includes(path), path);
  }
  assert.equal(first.unsigned, true);
});

test('current dependency verification refuses both archived controls after runtime drift', async () => {
  const witness = JSON.parse(await readFile(join(root, pearvesper.artifact)));
  const packet = await run([saffroncup, { ...pearvesper, dependencies: 'current',
    closure: witness.closures.map(([path]) => path) }]);
  assert.equal(packet.newCandidates, 0);
  assert.deepEqual(packet.results.map(result => result.status), ['control-refused', 'control-refused']);
  assert.deepEqual(packet.results.map(reasons), [['subject:stale-dependency'], ['subject:stale-dependency']]);
  assert.ok(packet.results.every(result => result.unsignedReceipt === undefined));
});

test('wrong pins, stale bytes, contract or source are refused with exact reasons', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'prefab-review-'));
  try {
    const bytes = await readFile(join(root, archived.artifact));
    const edited = join(dir, 'edited.json');
    await writeFile(edited, bytes.toString('utf8').replace('"structuralCells":4234', '"structuralCells":4235'));
    assert.deepEqual(reasons(await only({ ...archived, artifactSha256: '0'.repeat(64) })), ['artifact:stale-artifact']);
    assert.deepEqual(reasons(await only({ ...archived, artifact: edited })), ['artifact:stale-artifact']);
    const contract = JSON.parse(await readFile(join(root, archived.placement)));
    assert.deepEqual(reasons(await only({ ...archived, placement: { ...contract, setbacks: contract.setbacks + 1 } })),
      ['subject:stale-subject']);
    assert.deepEqual(reasons(await only({ ...archived, payload: pearvesper.payload })), ['identity:stale-source']);
    assert.deepEqual(reasons(await only({ ...archived, artifactSha256: undefined })), ['artifact:unpinned-artifact']);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('preview-only, metadata-only, missing artifacts and missing Builder evidence never pass', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'prefab-review-'));
  try {
    const authored = JSON.parse(await readFile(join(root, archived.artifact)));
    const write = async (name, value) => { const bytes = Buffer.from(JSON.stringify(value)); await writeFile(join(dir, name), bytes); return { artifact: join(dir, name), artifactSha256: sha(bytes) }; };
    assert.deepEqual(reasons(await only({ ...archived, ...await write('preview.json', { ...authored, builderVisualsStatus: 'preview' }) })),
      ['visual:preview-only']);
    const metadata = await only({ ...archived, ...await write('metadata.json', { subject: authored.subject, sourceBlob: authored.sourceBlob,
      builderHead: authored.builderHead, builderTree: authored.builderTree, closure: authored.closure }) });
    assert.deepEqual(reasons(metadata), prefabChecks.map(check => check + ':metadata-only'));
    assert.deepEqual(reasons(await only({ ...archived, artifact: join(dir, 'absent.json') })), ['artifact:missing-artifact']);
    const builder = await preparePrefabReviewPacket({ root, manifest: { ...manifest, candidates: [archived] }, builderEvidence: dir });
    assert.deepEqual(reasons(builder.results[0]), ['builder:missing-builder-evidence']);
    const twice = await run([archived, archived]);
    assert.deepEqual(twice.results.map(result => result.status), ['control-verified-historical', 'duplicate-subject']);
    for (const packet of [builder, twice]) assert.equal(packet.newCandidates, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
