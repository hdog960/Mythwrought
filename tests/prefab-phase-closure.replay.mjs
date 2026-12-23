// Opt-in, because it reads two real commits: node --test tests/prefab-phase-closure.replay.mjs
// The evidence is Snowbud's checked-in physical report. The mode-qualified copy is a control: what that run would have
// recorded with the phase rule. It is never saved, and it does not make the real report current.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { assessIntrinsicReuse, harnessClosure, modeHarness, qualifierEntry } from '../tools/civilization/prefab-intrinsic-reuse.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = resolve(root, 'docs/developer-checkpoints/evidence/2026-12-21/snowbud-catalog');
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), hash = value => sha(JSON.stringify(value));
const artifact = digest => readFileSync(resolve(folder, 'artifacts', digest));
const authored = JSON.parse(artifact(JSON.parse(readFileSync(resolve(folder, 'prefab.unsigned.json'))).evidence.structure.artifactSha256));
const original = artifact(authored.archivedPhysicalSha256), report = JSON.parse(original[0] === 0x1f ? gunzipSync(original) : original);
const qualified = 'c1e9493447f100f857ed4352f3541ecb7f62ba65', willowcue = 'f48195d5ae55bf0154bced400adcbb7877c0a2ea';
const pins = 'assets/civilization/ordinary-desert-production/catalog-pins.mjs', writer = 'tools/civilization/write-original-service-production.mjs';

// Reads the recorded closure, and nothing else, from one commit.
function reader(commit, edit = (path, bytes) => bytes) {
  const paths = authored.closure.map(([path]) => path), files = new Map();
  const out = execFileSync('git', ['cat-file', '--batch'], { cwd: root, maxBuffer: 2 ** 28, input: paths.map(path => commit + ':' + path + '\n').join('') });
  let at = 0;
  for (const path of paths) {
    const start = out.indexOf('\n', at) + 1, size = Number(/ blob (\d+)$/.exec(out.toString('latin1', at, start - 1))[1]);
    files.set(path, out.subarray(start, start + size));
    at = start + size + 1;
  }
  return async file => {
    const path = relative(root, file).split(sep).join('/');
    if (!files.has(path)) throw Error('Outside the recorded closure: ' + path);
    return edit(path, files.get(path));
  };
}
const [row] = report.results;
const assess = (bytes, read) => assessIntrinsicReuse({ root, reportBytes: bytes, reportSha256: sha(bytes), read, runtime: report.runtime,
  approvedBuilderHead: report.builderHead, builder: { head: report.builderHead, tree: report.builderTree, fixtureSha256: report.originalFixtureSha256, clean: true },
  request: { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, mode: report.scopeMode, allowCompactPack1: report.allowCompactPack1,
    placementContractSha256: hash(row.placement), turns: row.turns } });
const control = async (change = {}) => Buffer.from(JSON.stringify({ ...report, harness: await modeHarness(root, report.scopeMode, reader(qualified)), ...change }));

test('Willowcue\'s publication no longer stales a mode-qualified Snowbud closure, and the real old report stays stale', async () => {
  assert.deepEqual(await harnessClosure(root, qualifierEntry, reader(qualified)), report.harness.files);
  const { files, excluded } = await modeHarness(root, report.scopeMode, reader(qualified));
  assert.deepEqual([report.harness.files.length, files.length, excluded.length], [649, 566, 83]);
  assert.ok([pins, writer].every(path => excluded.includes(path)));
  assert.deepEqual(report.dependencies.files.filter(([path]) => excluded.includes(path)), []);
  const old = await assess(original, reader(willowcue)), scoped = await assess(await control(), reader(willowcue));
  assert.deepEqual([old.decision, old.reasons], ['fresh', [{ check: 'harness', reason: 'harness-drift', detail: [pins] }]]);
  assert.deepEqual([scoped.decision, scoped.reasons], ['reuse', []]);
});

test('a changed file that the run loaded is refused as stale', async () => {
  const [loaded] = report.dependencies.files.find(([path]) => path.startsWith('src/civilization/'));
  const read = reader(willowcue, (path, bytes) => path === loaded ? Buffer.concat([bytes, Buffer.from('\n')]) : bytes);
  const { decision, reasons } = await assess(await control(), read);
  assert.notEqual(decision, 'reuse');
  assert.deepEqual(reasons[0], { check: 'dependencies', reason: 'dependency-drift', detail: [loaded] });
});

test('an excluded module that loads refuses the report, and only the one phase import is excluded', async () => {
  const files = [...report.dependencies.files, [pins, sha(await reader(qualified)(resolve(root, pins)))]];
  const leaked = await assess(await control({ dependencies: { files, digest: hash(files) } }), reader(qualified));
  assert.deepEqual([leaked.decision, leaked.reasons], ['fresh', [{ check: 'harness', reason: 'excluded-phase-loaded', detail: [pins] }]]);
  const relabelled = await assess(await control({ harness: { ...await modeHarness(root, '--selected-houses', reader(qualified)) } }), reader(qualified));
  assert.equal(relabelled.reasons[0].reason, 'missing-harness-provenance');
  const add = line => reader(qualified, (path, bytes) => path === qualifierEntry ? Buffer.from(line + bytes) : bytes);
  for (const line of ['import \'./builder-handoff-reconciliation.mjs\';\n', 'await import(\'./builder-handoff-reconciliation.mjs\');\n'])
    assert.deepEqual((await modeHarness(root, report.scopeMode, add(line))).excluded, []);
  // In the qualifier itself, the hook must start before the first dynamic import.
  const text = readFileSync(resolve(root, qualifierEntry), 'utf8');
  assert.ok(text.indexOf('= registerHooks(') > 0 && text.indexOf('= registerHooks(') < text.indexOf('await import('));
});
