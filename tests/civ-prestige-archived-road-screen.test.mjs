import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = 'tests/fixtures/civ/archived-road-screen-candidates.json';
const sha = async path => createHash('sha256').update(await readFile(path)).digest('hex');

test('real pinned ordinary road archives run serially as advisory only, including refusal and retained-world controls', { timeout: 150_000 }, async () => {
  const temp = await mkdtemp(join(tmpdir(), 'mythwrought-archived-road-test-'));
  try {
    const journal = join(temp, 'journal.jsonl'), report = join(temp, 'report.json');
    const { candidates } = JSON.parse(await readFile(join(root, fixture)));
    const paths = [...new Set(candidates.flatMap(c => [c.intrinsic.report, ...c.poses.map(p => p.archive)])),
      'assets/civilization/ordinary-desert-production/production-approvals.json.gz',
      'assets/civilization/ordinary-desert-production/catalog-pins.mjs'];
    const snapshot = () => Promise.all(paths.map(p => sha(join(root, p))));
    const before = await snapshot();
    const command = ['tools/civilization/prestige-batch-dry-run.mjs', fixture, journal, report,
      '--screen-only', '--site-harness=tools/civilization/prestige-archived-road-screen.mjs'];
    await run(process.execPath, command, { cwd: root });
    const result = JSON.parse(await readFile(report));
    assert.equal(result.grantsPlacementAuthority, false);
    assert.deepEqual(result.counts, { 'advisory-screened': 2 });
    assert.ok(result.records.every(r => !r.boundary && !r.claim));
    const [[wrongPin, knownNoFit], [held]] = result.records.map(r => r.attempts);
    assert.equal(wrongPin.reason, 'unpinned-road-stage-pair');
    assert.equal(knownNoFit.reason, 'no-road-ready-pose-in-bound');
    assert.deepEqual(knownNoFit.advisory.refusals, { 'no-bearing': 44 });
    assert.equal(held.reason, 'road-column-budget-exhausted');
    assert.equal(held.advisory.nativeSiteBasis, 'trusted-pristine-before');
    assert.equal(held.advisory.counts.columnReads, 256);
    assert.equal(held.advisory.counts.columnBudgetSpent, true);
    assert.ok([knownNoFit, held].every(p => p.advisory.reviewOnly && !p.advisory.grantsPlacementAuthority &&
      /^[a-f0-9]{64}$/.test(p.advisory.ownerImageSha256)));
    const rows = (await readFile(journal,'utf8')).trim().split('\n').map(JSON.parse);
    assert.deepEqual(rows.filter(r => r.stage === 'site-preflight').map(r => r.result.reason),
      [wrongPin.reason, knownNoFit.reason, held.reason]);
    assert.ok(rows.every(r => r.stage !== 'writer-boundary' && r.ms >= 0));
    await run(process.execPath, command, { cwd: root });
    const resumed = JSON.parse(await readFile(report));
    assert.equal(resumed.work.executed, 0);
    assert.equal(resumed.work.reused, 15);
    assert.deepEqual(resumed.records, result.records);
    assert.deepEqual(await snapshot(), before);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
