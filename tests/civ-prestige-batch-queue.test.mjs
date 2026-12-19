import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryJournal, planBatch, runBatchDryRun } from '../tools/civilization/prestige-batch-queue.mjs';

const v = id => id.padEnd(64, '0').slice(0, 64).replace(/[^0-9a-f]/g, 'a');
const candidate = (id, extra = {}) => ({ canonicalId: 'r1:' + id, sourceVersion: v(id), priority: 1,
  poses: [{ origin: [0, 10, 0], turns: 0 }, { origin: [4, 10, 0], turns: 0 }, { origin: [8, 10, 0], turns: 1 },
    { origin: [12, 10, 0], turns: 2 }], ...extra });

// Fixture stages: cheap signals read from the candidate, a site stage that passes on one named pose, a writer boundary.
function stages(log, { sitePass = {}, siteCost = 5 } = {}) {
  return {
    cheap: [
      { name: 'scope', version: '1', run: c => c.beta ? { verdict: 'skip', reason: 'outside-alpha-scope' } : { verdict: 'pass' } },
      { name: 'admitted', version: '1', run: c => c.admitted ? { verdict: 'skip', reason: 'already-admitted' } : { verdict: 'pass' } },
      { name: 'save-capacity', version: '1', run: c => c.roofCells > 4096 ?
        { verdict: 'fail', kind: 'capacity', reason: 'pack3-world-cap', detail: { roofCells: c.roofCells, limit: 4096 } } : { verdict: 'pass' } },
      { name: 'roof-estimate', version: '1', run: c => c.roofPeak > 12000 ?
        { verdict: 'triage', reason: 'provisional-roof-over', detail: { peak: c.roofPeak, limit: 12000 } } : { verdict: 'pass' } },
      { name: 'role-contract', version: '1', run: c => c.noRole ? { verdict: 'defer', reason: 'no-authored-role-contract' } : { verdict: 'pass' } },
    ],
    site: { name: 'site-preflight', version: '1', cost: siteCost, run: (c, pose) => {
      log.push([c.canonicalId, pose.origin[0]]);
      return sitePass[c.canonicalId] === pose.origin[0] ? { verdict: 'pass', evidence: { planSha256: v('plan' + pose.origin[0]) } }
        : { verdict: 'refused', reason: 'plot-surface' };
    } },
    handoff: { name: 'writer-boundary', version: '1', run: c => ({ state: 'needs-prefab-receipt', wrote: false }) },
  };
}
const fixtures = () => [
  candidate('beta', { beta: true, priority: 0 }),
  candidate('admitted', { admitted: true }),
  candidate('capacity', { roofCells: 5000 }),
  candidate('roofy', { roofPeak: 13000, priority: 0 }),
  candidate('norole', { noRole: true }),
  candidate('ready', { priority: 2 }),
  candidate('refused', { priority: 2 }),
];
const limits = { posesPerCandidate: 3, attemptsPerCandidate: 3, msPerCandidate: 1000 };
const clock = () => { let t = 0; return { now: () => t, advance: ms => { t += ms; } }; };
const run = async (journal, log, opts = {}) => {
  const c = clock();
  const s = stages(log, opts);
  s.site.run = ((inner, cost) => (cand, pose) => { c.advance(cost); return inner(cand, pose); })(s.site.run, s.site.cost);
  return runBatchDryRun({ candidates: fixtures(), stages: s, limits, journal, clock: c.now, ...opts.extra });
};

test('cheap proven blockers stop a candidate before any site work, with distinct reasons', async () => {
  const log = [];
  const result = await run(createMemoryJournal(), log, { sitePass: { 'r1:ready': 4 } });
  const by = Object.fromEntries(result.records.map(r => [r.canonicalId, r]));
  assert.deepEqual([by['r1:beta'].state, by['r1:beta'].reason], ['skipped', 'outside-alpha-scope']);
  assert.deepEqual([by['r1:admitted'].state, by['r1:admitted'].reason], ['skipped', 'already-admitted']);
  assert.deepEqual([by['r1:capacity'].state, by['r1:capacity'].kind, by['r1:capacity'].reason], ['failed', 'capacity', 'pack3-world-cap']);
  assert.deepEqual([by['r1:norole'].state, by['r1:norole'].reason], ['deferred', 'no-authored-role-contract']);
  for (const id of ['r1:beta', 'r1:admitted', 'r1:capacity', 'r1:norole']) assert.ok(!log.some(([c]) => c === id), id + ' reached site work');
  // A provisional roof estimate only triages: the candidate still gets its site work, after untriaged candidates.
  assert.deepEqual(by['r1:roofy'].triage, [{ stage: 'roof-estimate', reason: 'provisional-roof-over', detail: { peak: 13000, limit: 12000 } }]);
  assert.ok(log.some(([c]) => c === 'r1:roofy'));
  assert.ok(result.order.indexOf('r1:roofy') > result.order.indexOf('r1:refused'));
  assert.notEqual(by['r1:roofy'].state, 'failed');
});

test('site work is bounded per building, stops at the first pass and hands a pending claim to the writer boundary', async () => {
  const log = [];
  const result = await run(createMemoryJournal(), log, { sitePass: { 'r1:ready': 4 } });
  const by = Object.fromEntries(result.records.map(r => [r.canonicalId, r]));
  assert.deepEqual(log.filter(([c]) => c === 'r1:ready').map(([, x]) => x), [0, 4]);
  assert.equal(by['r1:ready'].state, 'pending-owner-review');
  assert.equal(by['r1:ready'].claim.status, 'pending-owner-review');
  assert.deepEqual(by['r1:ready'].boundary, { stage: 'writer-boundary', state: 'needs-prefab-receipt', wrote: false });
  assert.doesNotMatch(JSON.stringify(result), /"approved"|"status":"approved"|"signed"/);
  assert.deepEqual(log.filter(([c]) => c === 'r1:refused').map(([, x]) => x), [0, 4, 8], 'only the first three ranked poses');
  assert.equal(by['r1:refused'].state, 'site-refused');
  assert.deepEqual(by['r1:refused'].attempts.map(a => a.reason), ['plot-surface', 'plot-surface', 'plot-surface']);
  // Time budget: a slow site stage defers the building once its budget is spent, then the queue moves on.
  const slow = await run(createMemoryJournal(), [], { siteCost: 600 });
  const late = Object.fromEntries(slow.records.map(r => [r.canonicalId, r]));
  assert.equal(late['r1:refused'].state, 'deferred');
  assert.equal(late['r1:refused'].reason, 'building-time-budget');
  assert.equal(late['r1:refused'].attempts.length, 2);
  assert.ok(slow.records.length === 7);
});

test('the order is deterministic and a repeat run is identical', async () => {
  assert.deepEqual(planBatch(fixtures(), limits).order, planBatch(fixtures().reverse(), limits).order);
  const a = await run(createMemoryJournal(), [], { sitePass: { 'r1:ready': 4 } });
  const b = await run(createMemoryJournal(), [], { sitePass: { 'r1:ready': 4 } });
  assert.deepEqual(a.records, b.records);
  assert.deepEqual(a.order, b.order);
});

test('an interrupted run resumes with no repeated work and no duplicate records, at every cut and on a torn line', async () => {
  const full = await run(createMemoryJournal(), [], { sitePass: { 'r1:ready': 4 } });
  const units = full.work.executed;
  for (let cut = 0; cut <= units; cut++) {
    const journal = createMemoryJournal({ failAfter: cut });
    const log = [];
    await assert.rejects(run(journal, log, { sitePass: { 'r1:ready': 4 } }), /journal interrupted/).catch(() => {});
    journal.resume();
    const resumed = await run(journal, log, { sitePass: { 'r1:ready': 4 } });
    assert.deepEqual(resumed.records, full.records, 'cut ' + cut);
    assert.equal(resumed.work.executed + resumed.work.reused, units, 'cut ' + cut);
    assert.equal(journal.lines().length, units, 'cut ' + cut + ': one journal line per unit of work');
    const again = await run(journal, [], { sitePass: { 'r1:ready': 4 } });
    assert.deepEqual([again.work.executed, again.records], [0, full.records], 'replay is +0');
  }
  const torn = createMemoryJournal();
  await run(torn, [], { sitePass: { 'r1:ready': 4 } });
  torn.tear();
  const repaired = await run(torn, [], { sitePass: { 'r1:ready': 4 } });
  assert.equal(repaired.work.executed, 1, 'only the torn unit runs again');
  assert.deepEqual(repaired.records, full.records);
});

test('changed inputs or stage versions are never served from the journal; a stale world stops the run', async () => {
  const journal = createMemoryJournal();
  await run(journal, [], { sitePass: { 'r1:ready': 4 } });
  const refreshed = await run(journal, [], { sitePass: { 'r1:ready': 4 }, extra: { priorScope: 'new-catalog-and-runtime' } });
  assert.equal(refreshed.work.reused, 0, 'changed catalog or runtime is never served from the old journal');
  assert.ok(refreshed.work.executed > 0);
  const log = [];
  const c = clock();
  const s = stages(log, { sitePass: { 'r1:ready': 4 } });
  s.site.version = '2';
  const changed = await runBatchDryRun({ candidates: fixtures(), stages: s, limits, journal, clock: c.now });
  assert.ok(log.length > 0, 'a new site stage version reruns site work');
  assert.equal(changed.work.reused > 0, true, 'unchanged cheap stages are reused');
  // A changed candidate input is new work for that building only, and never a stale journal answer.
  const moved = [];
  const edited = fixtures().map(c => c.canonicalId === 'r1:refused' ? { ...c, roofPeak: 13000 } : c);
  const rerun = await runBatchDryRun({ candidates: edited, stages: stages(moved, { sitePass: { 'r1:ready': 4 } }), limits, journal, clock: clock().now });
  assert.deepEqual([...new Set(moved.map(([c]) => c))], ['r1:refused']);
  assert.equal(rerun.records.find(r => r.canonicalId === 'r1:refused').triage[0].reason, 'provisional-roof-over');
  // The attempt cap applies even when more ranked poses are allowed.
  const capped = [];
  const few = await runBatchDryRun({ candidates: fixtures(), stages: stages(capped), limits: { ...limits, attemptsPerCandidate: 2 },
    journal: createMemoryJournal(), clock: clock().now });
  assert.equal(capped.filter(([c]) => c === 'r1:refused').length, 2);
  assert.equal(few.records.find(r => r.canonicalId === 'r1:refused').state, 'site-refused');
  let calls = 0;
  const stale = await runBatchDryRun({ candidates: fixtures(), stages: stages([], {}), limits, journal: createMemoryJournal(),
    clock: clock().now, isCurrent: () => ++calls < 4 });
  assert.equal(stale.state, 'stale-input');
  assert.ok(stale.records.length < 7);
  await assert.rejects(runBatchDryRun({ candidates: [candidate('x'), candidate('x')], stages: stages([]), limits,
    journal: createMemoryJournal(), clock: clock().now }), /duplicate candidate/);
  await assert.rejects(runBatchDryRun({ candidates: fixtures(), stages: stages([]), limits: { ...limits, posesPerCandidate: 99 },
    journal: createMemoryJournal(), clock: clock().now }), /bounded/);
});

test('advisory pass never becomes a pending claim or reuses a normal site unit', async () => {
  const log = [], journal = createMemoryJournal();
  await run(journal, log, { sitePass: { 'r1:ready': 0 } });
  const screened = await run(journal, [], { sitePass: { 'r1:ready': 0 }, extra: { screenOnly: true } });
  const ready = screened.records.find(r => r.canonicalId === 'r1:ready');
  assert.equal(screened.work.reused, 0);
  assert.equal(ready.state, 'advisory-screened');
  assert.deepEqual(ready.attempts.map(row => row.verdict), ['screened', 'refused', 'refused']);
  assert.ok(!ready.claim && !ready.boundary);
});
