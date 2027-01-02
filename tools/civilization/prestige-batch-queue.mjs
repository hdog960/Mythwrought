import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, truncateSync } from 'node:fs';

// Bounded dry-run queue for Prestige candidates. Orchestration only: the caller supplies the stages (existing candidate,
// preflight and writer-boundary tools). The queue orders the work, runs cheap proven blockers for every candidate before
// any site work, bounds each building's site attempts and time, journals every unit so an interrupted run resumes with
// no repeated work, and hands a ready result to the writer boundary as a pending claim. It never writes or signs a
// catalog, approval or pin, and nothing it outputs is an approval.
export const batchSchema = 'mythwrought.prestige-batch-dry-run.v1';
const sha = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const bounded = (value, max) => Number.isSafeInteger(value) && value >= 1 && value <= max;
const verdicts = new Set(['pass', 'skip', 'defer', 'fail', 'triage']);

function validate(candidates, limits) {
  if (!Array.isArray(candidates) || !candidates.length || candidates.length > 256) throw Error('Expected 1 to 256 candidates');
  if (!bounded(limits?.posesPerCandidate, 8) || !bounded(limits?.attemptsPerCandidate, 8) ||
      !Number.isFinite(limits?.msPerCandidate) || limits.msPerCandidate <= 0 || limits.msPerCandidate > 600000)
    throw Error('Limits must be bounded: 1-8 poses, 1-8 attempts, at most 600000 ms per building');
  const seen = new Set();
  for (const c of candidates) {
    if (typeof c?.canonicalId !== 'string' || !/^[0-9a-f]{64}$/.test(c.sourceVersion ?? '') || !Number.isFinite(c.priority ?? 0))
      throw Error('Malformed candidate');
    if (seen.has(c.canonicalId)) throw Error('Refusing a duplicate candidate: ' + c.canonicalId);
    seen.add(c.canonicalId);
  }
}

/** Deterministic priority order (lower first, then canonical id) and the pre-ranked poses each building may try. */
export function planBatch(candidates, limits) {
  validate(candidates, limits);
  const sorted = [...candidates].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0) ||
    (a.canonicalId < b.canonicalId ? -1 : a.canonicalId > b.canonicalId ? 1 : 0));
  return { order: sorted.map(c => c.canonicalId),
    poses: Object.fromEntries(sorted.map(c => [c.canonicalId, (c.poses ?? []).slice(0, limits.posesPerCandidate)])) };
}

/** In-memory journal for tests: failAfter interrupts the run after that many appended units; tear() cuts the last line. */
export function createMemoryJournal({ failAfter = Infinity } = {}) {
  const raw = [];
  let limit = failAfter;
  return {
    lines: () => raw.filter(line => { try { JSON.parse(line); return true; } catch { return false; } }),
    read() { return this.lines().map(line => JSON.parse(line)); },
    append(entry) {
      if (raw.filter(Boolean).length >= limit) throw Error('journal interrupted');
      raw.push(JSON.stringify(entry));
    },
    resume() { limit = Infinity; },
    tear() { raw[raw.length - 1] = raw.at(-1).slice(0, Math.floor(raw.at(-1).length / 2)); },
  };
}

/** Single-writer log. Parse once, truncate only an incomplete crash tail. Never
 * concatenate the whole prior history to append a record or hide bad middle rows. */
export function createFileJournal(path) {
  let initialized = false, separator = '';
  return {
    read() {
      initialized = false;
      separator = '';
      const raw = existsSync(path) ? readFileSync(path) : Buffer.alloc(0);
      const rows = [];
      let start = 0;
      while (start < raw.length) {
        const newline = raw.indexOf(10, start);
        const last = newline < 0;
        const line = raw.toString('utf8', start, last ? raw.length : newline);
        if (line.trim()) {
          let row;
          try { row = JSON.parse(line); }
          catch {
            if (!last) throw Error('Corrupt Prestige journal at byte ' + start);
            truncateSync(path, start);
            break;
          }
          if (row.digest !== undefined) {
            const { digest, ...entry } = row;
            if (sha(entry) !== digest) throw Error('Changed Prestige journal at byte ' + start);
          }
          rows.push(row);
        }
        if (last) { separator = '\n'; break; }
        start = newline + 1;
      }
      initialized = true;
      return rows;
    },
    append(entry) {
      if (!initialized) this.read();
      const line = JSON.stringify({ ...entry, digest: sha(entry) });
      appendFileSync(path, separator + line + '\n');
      separator = '';
    },
  };
}

/**
 * stages: { cheap: [{ name, version, run(candidate) -> { verdict: pass|skip|defer|fail|triage, reason, kind, detail } }],
 *           site: { name, version, run(candidate, pose) -> { verdict: pass|refused, reason, evidence } },
 *           handoff: { name, version, run(candidate, claim) -> { state, ... } } }
 * In screenOnly mode, the same bounded site hook supplies advisory facts only; no writer handoff.
 * Time per building is the sum of its units' measured milliseconds, journaled, so a resumed run makes the same choices.
 */
export async function runBatchDryRun({ candidates, stages, limits, journal, priorScope = null, clock = () => performance.now(), isCurrent = () => true, screenOnly = false }) {
  const plan = planBatch(candidates, limits);
  if (!Array.isArray(stages?.cheap) || typeof stages.site?.run !== 'function' || typeof stages.handoff?.run !== 'function')
    throw Error('Expected cheap, site and handoff stages');
  const done = new Map();
  for (const entry of journal.read()) {
    if (typeof entry?.key !== 'string' || !Number.isFinite(entry.ms) || entry.ms < 0 ||
        !entry.result || typeof entry.result !== 'object') throw Error('Invalid Prestige journal entry');
    if (!done.has(entry.key)) done.set(entry.key, entry);
  }
  const byId = new Map(candidates.map(c => [c.canonicalId, c]));
  const work = { executed: 0, reused: 0 };
  const units = new Map(plan.order.map(id => [id, { ms: 0, executed: 0, reused: 0 }]));
  const records = new Map();
  let stale = false;
  // Hash large pose lists once. A downstream unit also depends on its actual
  // upstream results, even if a caller forgets to change the handoff version.
  const identities = new Map(candidates.map(({ priority, ...inputs }) => [inputs.canonicalId, sha(inputs)]));
  const history = new Map();
  const scopeHash = sha(['prestige-journal-v2', priorScope, screenOnly]);
  const note = (id, key, result) => history.set(id, sha([history.get(id), key, result]));
  async function unit(stage, c, pose, call) {
    if (stale || !isCurrent()) { stale = true; return null; }
    const id = c.canonicalId;
    const key = sha([scopeHash, stage.name, String(stage.version ?? ''), identities.get(id),
      history.get(id), pose ?? null]);
    const tally = units.get(c.canonicalId);
    const prior = done.get(key);
    if (prior) {
      work.reused++; tally.reused++; tally.ms += prior.ms;
      note(id, key, prior.result);
      return structuredClone(prior.result);
    }
    const started = clock();
    const result = structuredClone(await call());
    if (!isCurrent()) { stale = true; return null; }
    if (!result || typeof result !== 'object' || Array.isArray(result) ||
        (stage === stages.site && !['pass', 'refused'].includes(result.verdict)) ||
        (stage !== stages.site && stage !== stages.handoff && !verdicts.has(result.verdict)))
      throw Error('Unknown verdict from ' + stage.name);
    const ms = Math.round((clock() - started) * 100) / 100;
    work.executed++; tally.executed++; tally.ms += ms;
    const entry = { key, stage: stage.name, canonicalId: c.canonicalId, ...(pose && { pose }), ms, result };
    journal.append(entry);
    done.set(key, entry);
    note(id, key, result);
    return result;
  }
  const finish = (id, record) => records.set(id, { canonicalId: id, sourceVersion: byId.get(id).sourceVersion, ...record });

  // 1. Cheap proven blockers for every building before any site work.
  const triage = new Map();
  for (const id of plan.order) {
    const c = byId.get(id);
    for (const stage of stages.cheap) {
      const result = await unit(stage, c, null, () => stage.run(c));
      if (!result) break;
      if (!verdicts.has(result.verdict)) throw Error('Unknown verdict from ' + stage.name);
      if (result.verdict === 'pass') continue;
      if (result.verdict === 'triage') {
        (triage.get(id) ?? triage.set(id, []).get(id)).push({ stage: stage.name, reason: result.reason, ...(result.detail && { detail: result.detail }) });
        continue;
      }
      const state = { skip: 'skipped', defer: 'deferred', fail: 'failed' }[result.verdict];
      finish(id, { state, stage: stage.name, reason: result.reason, ...(result.kind && { kind: result.kind }),
        ...(result.detail && { detail: result.detail }) });
      break;
    }
    if (stale) break;
  }

  // 2. Bounded site work: untriaged buildings first, then those a provisional estimate flagged.
  const order = stale ? [] : plan.order.filter(id => !records.has(id) && !triage.has(id))
    .concat(plan.order.filter(id => !records.has(id) && triage.has(id)));
  for (const id of order) {
    const c = byId.get(id), tally = units.get(id);
    const flagged = triage.get(id);
    const attempts = [];
    let passed = null;
    const poses = plan.poses[id];
    for (const pose of poses.slice(0, limits.attemptsPerCandidate)) {
      if (tally.ms >= limits.msPerCandidate) break;
      const result = await unit(stages.site, c, pose, () => stages.site.run(c, pose));
      if (!result) break;
      attempts.push({ pose, verdict: result.verdict, ...(result.reason && { reason: result.reason }) });
      if (screenOnly) {
        if (result.verdict === 'pass') attempts.at(-1).verdict = 'screened';
        attempts.at(-1).advisory = result.evidence ?? null;
        continue;
      }
      if (result.verdict === 'pass') { passed = { pose, evidence: result.evidence ?? null }; break; }
    }
    if (stale) break;
    const base = { attempts, ...(flagged && { triage: flagged }) };
    if (passed) {
      const claim = { status: 'pending-owner-review', canonicalId: id, sourceVersion: c.sourceVersion, pose: passed.pose,
        evidence: passed.evidence, note: 'A dry-run claim. Only the receiving owner reviews and pins receipts; nothing here is an approval.' };
      const boundary = await unit(stages.handoff, c, passed.pose, () => stages.handoff.run(c, claim));
      if (!boundary) break;
      finish(id, { state: 'pending-owner-review', ...base, claim, boundary: { stage: stages.handoff.name, ...boundary } });
    } else if (!poses.length) finish(id, { state: 'deferred', reason: 'no-reviewed-poses', ...base });
    else if (attempts.length < Math.min(poses.length, limits.attemptsPerCandidate) && tally.ms >= limits.msPerCandidate)
      finish(id, { state: 'deferred', reason: 'building-time-budget', ...base });
    else finish(id, { state: screenOnly ? 'advisory-screened' : 'site-refused', ...base });
  }
  // A change during the last asynchronous stage invalidates even earlier
  // nominations. Keep diagnostics, but never hand back a stale pending claim.
  stale ||= !isCurrent();
  if (stale) for (const [id, row] of records) {
    if (!row.claim) continue;
    const { claim, boundary, ...facts } = row;
    records.set(id, { ...facts, state: 'deferred', reason: 'stale-input' });
  }
  // Records carry only deterministic work facts; how much came from the journal is reported separately.
  const sorted = plan.order.filter(id => records.has(id)).map(id => {
    const { ms, executed, reused } = units.get(id);
    return { ...records.get(id), work: { units: executed + reused, ms: Math.round(ms * 100) / 100 } };
  });
  return { schema: batchSchema, dryRun: true, ...(screenOnly && { advisoryOnly: true, grantsPlacementAuthority: false }), state: stale ? 'stale-input' : 'complete', order, records: sorted,
    work: { ...work, units: work.executed + work.reused, perCandidate: Object.fromEntries(units) },
    counts: Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(sorted, r => r.state)).map(([k, v]) => [k, v.length])) : null };
}
