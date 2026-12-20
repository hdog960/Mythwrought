import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, fstatSync, lstatSync, mkdtempSync, openSync, readFileSync, readSync, renameSync, rmdirSync,
  rmSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const branch = 'dev/business/mythwrought-alpha-civilization-20261203';
const ref = 'refs/heads/' + branch;
const ownerPath = 'docs/developer-checkpoints/active-development.json';
const checkpointPath = 'docs/developer-checkpoints/world-ascension.json';
const handoffManifest = 'docs/developer-checkpoints/alpha-handoff-files.txt';
const offlineManifest = 'nonblock-stage-assets.json';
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

function handoffEntries(revision, record) {
  const standard = git('show', revision + ':' + handoffManifest).split(/\r?\n/).filter(Boolean);
  assert.ok(standard.includes(ownerPath) && standard.includes(checkpointPath), 'Handoff must contain ownership and checkpoint records');
  const requested = [...(record.files ?? []), ...(record.recovery ?? [])].map(path => path.split('#', 1)[0]);
  const candidates = requested.filter(path => /^(?:docs|src|tests|tools|assets|scripts)\/[\w./ -]+$/.test(path) &&
    path.split('/').every(part => part && part !== '..' && part !== '.'));
  const tracked = new Map(execFileSync('git', ['ls-tree', '-rz', '--full-tree', revision],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\0').filter(Boolean).map(entry =>
      [entry.slice(entry.indexOf('\t') + 1), entry]));
  const wanted = new Set([...standard, ...candidates, handoffManifest]);
  if (tracked.has('sw-m5.js')) assert.ok(tracked.has(offlineManifest), 'Offline shell manifest missing');
  if (tracked.has(offlineManifest)) {
    wanted.add(offlineManifest);
    verifyOfflineAssets(revision, tracked, wanted);
  }
  const selected = [];
  const found = new Set();
  for (const [path, entry] of tracked) {
    let parent = path;
    let included = false;
    while (parent) {
      if (wanted.has(parent)) {
        found.add(parent);
        included = true;
      }
      const separator = parent.lastIndexOf('/');
      parent = separator < 0 ? '' : parent.slice(0, separator);
    }
    if (included) selected.push(entry);
  }
  for (const path of standard) assert.ok(found.has(path), 'Handoff source file missing: ' + path);
  return selected;
}

function verifyOfflineAssets(revision, tracked, wanted) {
  const { assets } = readAt(revision, offlineManifest);
  assert.ok(assets && Object.keys(assets).length, 'Offline shell manifest has no assets');
  const blobs = new Map();
  for (const [url, digest] of Object.entries(assets)) {
    const path = url === './' ? 'index.html' : url.slice(2);
    assert.ok(url.startsWith('./') && path.split('/').every(part => part && part !== '.' && part !== '..') &&
      /^[a-f0-9]{64}$/.test(digest), 'Invalid offline shell asset: ' + url);
    const source = tracked.get(path);
    assert.ok(source, 'Offline shell asset missing: ' + path);
    const [mode, type, blob] = source.slice(0, source.indexOf('\t')).split(' ');
    assert.ok(type === 'blob' && mode.startsWith('100') && sha(blob), 'Offline shell asset is not a file: ' + path);
    const prior = blobs.get(blob);
    if (prior) assert.equal(prior.digest, digest, 'Conflicting offline shell digest: ' + path);
    else blobs.set(blob, { digest, path });
    wanted.add(path);
  }
  const bytes = execFileSync('git', ['cat-file', '--batch'],
    { input: [...blobs.keys()].join('\n') + '\n', maxBuffer: 512 * 1024 * 1024 });
  let offset = 0;
  for (const [blob, { path, digest }] of blobs) {
    const headerEnd = bytes.indexOf(10, offset);
    assert.ok(headerEnd >= offset, 'Offline shell blob header missing: ' + path);
    const [name, type, length] = bytes.subarray(offset, headerEnd).toString().split(' ');
    const end = headerEnd + 1 + Number(length);
    assert.ok(name === blob && type === 'blob' && /^\d+$/.test(length) &&
      bytes[end] === 10, 'Invalid offline shell blob: ' + path);
    assert.equal(createHash('sha256').update(bytes.subarray(headerEnd + 1, end)).digest('hex'),
      digest, 'Offline shell digest mismatch: ' + path);
    offset = end + 1;
  }
  assert.equal(offset, bytes.length);
}

function labelHandoffRevision(archive, revision) {
  const fd = openSync(archive, 'r+');
  try {
    // Git writes an empty ZIP comment for a tree. Identify the published
    // revision in the same record used by git archive on a commit.
    const endRecord = Buffer.alloc(22), offset = fstatSync(fd).size - endRecord.length;
    assert.equal(readSync(fd, endRecord, 0, endRecord.length, offset), endRecord.length);
    assert.equal(endRecord.readUInt32LE(0), 0x06054b50, 'Invalid Git ZIP end record');
    assert.equal(endRecord.readUInt16LE(20), 0, 'Unexpected Git tree archive comment');
    const comment = Buffer.alloc(2 + revision.length);
    comment.writeUInt16LE(revision.length);
    comment.write(revision, 2, 'ascii');
    assert.equal(writeSync(fd, comment, 0, comment.length, offset + 20), comment.length);
  } finally {
    closeSync(fd);
  }
}

function publishHandoff(revision, destination, record, publish) {
  // Keep the prior ZIP until verification and the remote lease succeed.
  const entries = handoffEntries(revision, record);
  const output = resolve(destination);
  const directory = mkdtempSync(join(dirname(output), '.mythwrought-handoff-'));
  const archive = join(directory, 'handoff.zip');
  const index = join(directory, 'index');
  const env = { ...process.env, GIT_INDEX_FILE: index };
  try {
    // Feed the portable copy of the selected tree through stdin so a large
    // offline shell never exceeds the Windows command-line length limit.
    execFileSync('git', ['update-index', '-z', '--index-info'], { env, input: entries.join('\0') + '\0' });
    const tree = execFileSync('git', ['write-tree'], { env, encoding: 'utf8' }).trim();
    const time = git('show', '-s', '--format=%cI', revision);
    git('archive', '--format=zip', '--mtime=' + time, '--output=' + archive, tree);
    labelHandoffRevision(archive, revision);
    publish?.();
    renameSync(archive, output);
    return output;
  } finally {
    for (const file of [archive, index, index + '.lock']) rmSync(file, { force: true });
    rmdirSync(directory);
  }
}

function requireUnshadowedPushHook() {
  // Do not override or skip any site-mandated hook. Unknown custom locations
  // fail before the continuity commit; use the separately supported policy.
  const config = spawnSync('git', ['config', '--get-all', 'core.hooksPath'], { encoding: 'utf8' });
  assert.ok(!config.error && config.status === 1, 'Guarded push refuses configured hook paths');
  const hook = git('rev-parse', '--git-path', 'hooks/pre-push');
  try { lstatSync(hook); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
  throw Error('Guarded push refuses to shadow an existing pre-push hook');
}

function guardedFastForward(expected, publishedHead) {
  requireUnshadowedPushHook();
  assert.ok(sha(expected) && sha(publishedHead));
  const directory = mkdtempSync(join(tmpdir(), 'mythwrought-continuity-push-'));
  const hook = join(directory, 'pre-push'), probe = join(directory, 'probe');
  const path = process.platform === 'win32' ? directory.replaceAll('\\', '/') : directory;
  const config = ['-c', 'core.hooksPath=' + path];
  try {
    // Git's advertised old OID is the same one the receive transaction will
    // compare under its ref lock. Protect even stale ancestor advertisements.
    writeFileSync(hook, [
      '#!/bin/sh',
      'reject() { echo "Guarded checkpoint rejected unexpected advertised ref or OID" >&2; exit 1; }',
      '[ "$1" = origin ] || reject',
      'IFS=" " read -r local_ref local_oid remote_ref remote_oid || reject',
      '[ "$local_oid" = "' + publishedHead + '" ] && [ "$remote_ref" = "' + ref + '" ] && [ "$remote_oid" = "' + expected + '" ] || reject',
      'if IFS= read -r another || [ -n "$another" ]; then reject; fi',
      'exit 0',
      ''
    ].join('\n'), { mode: 0o700 });
    // Validate dispatchability before any actual push (including Windows).
    writeFileSync(probe, publishedHead + ' ' + publishedHead + ' ' + ref + ' ' + expected + '\n');
    git(...config, 'hook', 'run', '--to-stdin=' + probe, 'pre-push', '--', 'origin');
    git(...config, 'push', '--verify', '--no-mirror', '--no-follow-tags', 'origin', publishedHead + ':' + ref);
    const [head, name] = git('ls-remote', '--exit-code', 'origin', ref).split(/\s+/);
    assert.ok(head === publishedHead && name === ref, 'Unexpected remote HEAD after guarded checkpoint');
  } finally {
    for (const file of [hook, probe]) rmSync(file, { force: true });
    rmdirSync(directory);
  }
}

function append(expected, state, action, active, nextOperator, checkpoint = null, handoff = null, fastForwardOnly = false) {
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
  const push = fastForwardOnly ? () => guardedFastForward(expected, publishedHead) :
    () => git('push', '--force-with-lease=' + ref + ':' + expected, 'origin', 'HEAD:' + ref);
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
    record: { type: 'string' }, 'handoff-zip': { type: 'string' }, 'fast-forward-only': { type: 'boolean' }
  } });
  const [action] = positionals;
  if (positionals.length !== 1 || !['status', 'handoff', 'claim', 'checkpoint', 'release', 'recover'].includes(action))
    throw Error('Usage: node tools/devkit/continuity.mjs status|handoff|claim|checkpoint|release|recover');

  const fastForwardOnly = values['fast-forward-only'] === true;
  if (fastForwardOnly) assert.equal(action, 'checkpoint', 'Use --fast-forward-only with checkpoint');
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
  // Legacy portable checkpoints can contain an offline shell without the staged package.
  if (existsSync('sw-nonblock-stage.js'))
    execFileSync(process.execPath, ['scripts/ci/build-stage-cache-manifest.mjs', '--check']);
  if (fastForwardOnly) {
    requireUnshadowedPushHook();
    const urls = mode => git('remote', 'get-url', '--all', ...(mode ? ['--push'] : []), 'origin').split(/\r?\n/);
    const fetch = urls(false), push = urls(true);
    assert.ok(fetch.length === 1 && push.length === 1 && push[0] === fetch[0],
      'Guarded checkpoint needs one identical origin fetch/push endpoint');
  }
  return append(head, state, { type: action, codeHead }, state.active, null, record, handoff, fastForwardOnly);
}

try {
  console.log(JSON.stringify(run(), null, 2));
} catch (error) {
  console.error(error.message);
  console.error('If publication failed after a local commit, keep it and follow the interrupted-session recovery instructions.');
  process.exitCode = 1;
}
