import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const branch = 'dev/business/mythwrought-alpha-civilization-20261203';
const ref = 'refs/heads/' + branch;
const ownerPath = 'docs/developer-checkpoints/active-development.json';
const checkpointPath = 'docs/developer-checkpoints/world-ascension.json';
const handoffManifest = 'docs/developer-checkpoints/alpha-handoff-files.txt';
const operators = new Set(['personal', 'business']);
const sha = value => /^[a-f0-9]{40}$/.test(value ?? '');
const sessionId = value => /^[a-zA-Z0-9][a-zA-Z0-9._-]{5,95}$/.test(value ?? '');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const readAt = (revision, path) => JSON.parse(git('show', revision + ':' + path));
const write = (path, record) => writeFileSync(path, JSON.stringify(record, null, 2) + '\n');
const actor = (operator, session) => {
  assert.ok(operators.has(operator), 'Operator must be personal or business');
  assert.ok(sessionId(session), 'Supply a distinct session ID of at least six characters');
  return { operator, session };
};

function remoteHead() {
  const [head, name] = git('ls-remote', '--exit-code', 'origin', ref).split(/\s+/);
  assert.ok(sha(head) && name === ref, 'Canonical remote branch is unavailable');
  git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', ref);
  return head;
}

function validateOwner(state) {
  assert.ok(state.schema === 1 && Number.isSafeInteger(state.sequence) && state.sequence >= 1);
  assert.ok(state.nextOperator === null || operators.has(state.nextOperator));
  if (state.active !== null) {
    actor(state.active.operator, state.active.session);
    assert.equal(state.nextOperator, null);
  }
  return state;
}

function requireOwner(state, session) {
  assert.ok(sessionId(session) && state.active?.session === session,
    'The remote owner record does not match this development session');
}

function requireCleanCheckout(expected, allowAdvance) {
  assert.equal(git('symbolic-ref', '--short', 'HEAD'), branch, 'Use the canonical development branch');
  assert.equal(git('status', '--porcelain'), '', 'Preserve local changes in a commit before publishing');
  const head = git('rev-parse', 'HEAD');
  if (allowAdvance) {
    git('merge-base', '--is-ancestor', expected, head);
    assert.deepEqual(readAt(head, ownerPath), readAt(expected, ownerPath), 'Ownership state was edited outside the protocol');
  } else {
    assert.equal(head, expected, 'The local branch needs a clean fast-forward to the current remote HEAD');
  }
  return head;
}

function publishHandoff(revision, destination, record, publish) {
  // Archive exact committed bytes before publishing. Leave the prior ZIP in
  // place if archive creation or the remote lease fails.
  const standard = git('show', revision + ':' + handoffManifest).split(/\r?\n/).filter(Boolean);
  assert.ok(standard.includes(ownerPath) && standard.includes(checkpointPath), 'Handoff must contain ownership and checkpoint records');
  const requested = [...(record.files ?? []), ...(record.recovery ?? [])].map(path => path.split('#', 1)[0]);
  const candidates = requested.filter(path => /^(?:docs|src|tests|tools|assets|scripts)\/[\w./ -]+$/.test(path) &&
    path.split('/').every(part => part && part !== '..' && part !== '.'));
  const tracked = candidates.length ? git('--literal-pathspecs', 'ls-tree', '--name-only', revision, '--', ...candidates).split('\n').filter(Boolean) : [];
  const paths = [...new Set([...standard, ...tracked])];
  const output = resolve(destination);
  const directory = mkdtempSync(join(dirname(output), '.mythwrought-handoff-'));
  try {
    const archive = join(directory, 'handoff.zip');
    git('--literal-pathspecs', 'archive', '--format=zip', '--output=' + archive, revision, '--', ...paths);
    publish?.();
    renameSync(archive, output);
    return output;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function append(expected, state, action, active, nextOperator, checkpoint = null, handoff = null) {
  const next = validateOwner({ schema: 1, sequence: state.sequence + 1, active, nextOperator,
    lastAction: { ...action, previousHead: expected } });
  write(ownerPath, next);
  const paths = [ownerPath];
  if (checkpoint) {
    write(checkpointPath, checkpoint);
    paths.push(checkpointPath);
  }
  git('add', '--', ...paths);
  git('commit', '-m', 'Development continuity: ' + action.type);
  const publishedHead = git('rev-parse', 'HEAD');
  git('merge-base', '--is-ancestor', expected, publishedHead);
  // Check the known remote head atomically. The ancestry guard above keeps
  // this append-only even though Git uses a lease to enforce the exact head.
  const push = () => git('push', '--force-with-lease=' + ref + ':' + expected, 'origin', 'HEAD:' + ref);
  if (!handoff) {
    push();
    return { branch, publishedHead, ...next };
  }
  const handoffZip = publishHandoff(publishedHead, handoff, checkpoint, push);
  return { branch, publishedHead, ...next, handoffZip };
}

function checkpointRecord(head, state, record, prior) {
  for (const key of ['phase', 'done', 'remaining', 'blocker', 'next']) {
    assert.ok(typeof record[key] === 'string' && record[key].length <= 900 &&
      (key === 'blocker' || record[key].trim()), 'Invalid checkpoint field ' + key);
  }
  for (const key of ['tests', 'files', 'recovery']) {
    assert.ok(Array.isArray(record[key]) && record[key].length > 0 &&
      record[key].every(item => typeof item === 'string' && item.trim() && item.length <= 900),
    'Invalid checkpoint entries for ' + key);
  }
  return { ...prior, head, phase: record.phase, session: state.active.session,
    operator: state.active.operator, done: record.done, remaining: record.remaining,
    blocker: record.blocker, next: record.next, tests: record.tests, files: record.files, recovery: record.recovery };
}

function run() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    operator: { type: 'string' }, session: { type: 'string' }, to: { type: 'string' },
    expected: { type: 'string' }, reason: { type: 'string' }, authorization: { type: 'string' },
    record: { type: 'string' }, 'handoff-zip': { type: 'string' }
  } });
  const [action] = positionals;
  if (positionals.length !== 1 || !['status', 'handoff', 'claim', 'checkpoint', 'release', 'recover'].includes(action))
    throw Error('Usage: node tools/devkit/continuity.mjs status|handoff|claim|checkpoint|release|recover');

  const handoff = values['handoff-zip'];
  if (handoff !== undefined) assert.ok(handoff.trim() && ['checkpoint', 'handoff'].includes(action),
    'Use --handoff-zip with checkpoint or handoff');
  const head = remoteHead(), state = validateOwner(readAt(head, ownerPath));
  const prior = readAt(head, checkpointPath);
  if (action === 'status') return { branch, head, state, checkpoint: prior };
  if (action === 'handoff') {
    assert.ok(handoff, 'Supply --handoff-zip to export the published checkpoint');
    if (values.expected !== undefined) assert.equal(values.expected, head, 'Remote HEAD changed');
    return { branch, publishedHead: head, sequence: state.sequence, handoffZip: publishHandoff(head, handoff, prior) };
  }
  assert.equal(values.expected, head, 'Remote HEAD changed or --expected was omitted. Read status again.');
  const codeHead = requireCleanCheckout(head, action === 'checkpoint');

  if (action === 'claim') {
    assert.equal(state.active, null, 'An operator already holds development authority');
    const next = actor(values.operator, values.session);
    assert.ok(state.nextOperator === null || next.operator === state.nextOperator, 'Release names the other operator');
    return append(head, state, { type: action }, next, null);
  }
  if (action === 'recover') {
    assert.ok(values.authorization?.trim() && values.reason?.trim(),
      'Recovery requires an explicit creator authorization reference and a reason');
    const next = actor(values.operator, values.session);
    const decision = { type: action, authorization: values.authorization, reason: values.reason };
    if (state.active) {
      assert.notEqual(next.session, state.active.session, 'Use a new session ID for recovery');
      decision.previousSession = state.active.session;
    } else {
      assert.ok(state.lastAction?.type === 'release' && state.nextOperator && state.nextOperator !== next.operator,
        'Use claim for vacant authority unless the creator redirected an unclaimed release');
      assert.notEqual(next.session, state.lastAction.previousSession, 'Use a new session ID for recovery');
      decision.releasedTo = state.nextOperator;
    }
    return append(head, state, decision, next, null);
  }

  requireOwner(state, values.session);
  if (action === 'release') {
    assert.ok(operators.has(values.to) && values.to !== state.active.operator,
      'Release to the other Codex operator');
    return append(head, state, { type: action, previousSession: state.active.session }, null, values.to);
  }
  assert.ok(values.record, 'Supply a checkpoint JSON file with --record');
  const record = checkpointRecord(codeHead, state, JSON.parse(readFileSync(values.record, 'utf8')), prior);
  return append(head, state, { type: action, codeHead }, state.active, null, record, handoff);
}

try {
  console.log(JSON.stringify(run(), null, 2));
} catch (error) {
  console.error(error.message);
  console.error('If publication failed after a local commit, keep it and follow the interrupted-session recovery instructions.');
  process.exitCode = 1;
}
