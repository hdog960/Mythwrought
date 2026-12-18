import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { preparePrefabReviewPacket, prefabChecks } from '../tools/civilization/prepare-prefab-review-packet.mjs';

const root = new URL('..', import.meta.url).pathname;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile(new URL('./fixtures/civilization/prefab-review-controls.json', import.meta.url)));
const [saffroncup, pearvesper] = manifest.candidates;
const approved = name => readFile(join(root, 'docs/developer-checkpoints/evidence/2026-12-17', name, 'prefab-receipt.json'), 'utf8').then(JSON.parse);
const run = candidates => preparePrefabReviewPacket({ root, manifest: { ...manifest, candidates } });
const only = async candidate => (await run([candidate])).results[0];
const reasons = result => (result.missing ?? []).map(({ check, reason }) => check + ':' + reason);

test('approved Pearvesper and Saffroncup evidence reproduces their exact receipts and never counts as new', async () => {
  const first = await run(manifest.candidates), second = await run(manifest.candidates);
  assert.deepEqual(first, second);
  assert.deepEqual([first.examined, first.newCandidates, first.counts.readyForOwnerReview], [2, 0, 0]);
  const [s, p] = first.results;
  assert.equal(s.status, 'control-verified');
  assert.deepEqual(JSON.parse(s.unsignedReceipt), await approved('saffroncup-general'));
  assert.equal(p.status, 'control-verified-historical');
  assert.deepEqual(JSON.parse(p.unsignedReceipt), await approved('pearvesper-general'));
  // The authored Pearvesper evidence is unchanged, but its runtime closure has since drifted at this checkout.
  assert.deepEqual(p.currentDependencyDrift, ['src/civilization/ordinary-desert-village.mjs']);
  assert.equal(first.unsigned, true);
});

test('wrong pins, stale bytes, contract, source or dependencies are refused with exact reasons', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'prefab-review-'));
  try {
    const bytes = await readFile(join(root, saffroncup.artifact));
    const edited = join(dir, 'edited.json');
    await writeFile(edited, bytes.toString('utf8').replace('"structuralCells":4234', '"structuralCells":4235'));
    assert.deepEqual(reasons(await only({ ...saffroncup, artifactSha256: '0'.repeat(64) })), ['artifact:stale-artifact']);
    assert.ok(reasons(await only({ ...saffroncup, artifact: edited })).includes('artifact:stale-artifact'));
    const contract = JSON.parse(await readFile(join(root, saffroncup.placement)));
    assert.deepEqual(reasons(await only({ ...saffroncup, placement: { ...contract, setbacks: contract.setbacks + 1 } })),
      ['subject:stale-subject']);
    assert.ok(reasons(await only({ ...saffroncup, payload: pearvesper.payload })).includes('identity:stale-source'));
    assert.deepEqual(reasons(await only({ ...saffroncup, closure: [...saffroncup.closure, 'src/civilization/ordinary-desert-village.mjs'] })),
      ['subject:stale-dependency']);
    assert.deepEqual(reasons(await only({ ...pearvesper, dependencies: 'current', closure: (JSON.parse(await readFile(join(root, pearvesper.artifact)))).closures.map(([path]) => path) })),
      ['subject:stale-dependency']);
    assert.deepEqual(reasons(await only({ ...saffroncup, artifactSha256: undefined })), ['artifact:unpinned-artifact']);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('preview-only, metadata-only, missing artifacts and missing Builder evidence never pass', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'prefab-review-'));
  try {
    const authored = JSON.parse(await readFile(join(root, saffroncup.artifact)));
    const write = async (name, value) => { const bytes = Buffer.from(JSON.stringify(value)); await writeFile(join(dir, name), bytes); return { artifact: join(dir, name), artifactSha256: sha(bytes) }; };
    assert.deepEqual(reasons(await only({ ...saffroncup, ...await write('preview.json', { ...authored, builderVisualsStatus: 'preview' }) })),
      ['visual:preview-only']);
    const metadata = await only({ ...saffroncup, ...await write('metadata.json', { subject: authored.subject, sourceBlob: authored.sourceBlob,
      builderHead: authored.builderHead, builderTree: authored.builderTree }) });
    assert.deepEqual(reasons(metadata), prefabChecks.map(check => check + ':metadata-only'));
    assert.deepEqual(reasons(await only({ ...saffroncup, artifact: join(dir, 'absent.json') })), ['artifact:missing-artifact']);
    const builder = await preparePrefabReviewPacket({ root, manifest: { ...manifest, candidates: [saffroncup] }, builderEvidence: dir });
    assert.deepEqual(reasons(builder.results[0]), ['builder:missing-builder-evidence']);
    const twice = await run([saffroncup, saffroncup]);
    assert.deepEqual(twice.results.map(result => result.status), ['control-verified', 'duplicate-subject']);
    for (const packet of [builder, twice]) assert.equal(packet.newCandidates, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
