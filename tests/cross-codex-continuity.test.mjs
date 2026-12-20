import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const branch = 'dev/business/mythwrought-alpha-civilization-20261203';
const tool = 'tools/devkit/continuity.mjs';
const owner = 'docs/developer-checkpoints/active-development.json';
const checkpoint = 'docs/developer-checkpoints/world-ascension.json';
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
const run = (cwd, ...args) => JSON.parse(execFileSync(process.execPath, [tool, ...args],
  { cwd, encoding: 'utf8', stdio: 'pipe' }));
const json = (path, body) => writeFileSync(path, JSON.stringify(body));
const expect = head => ['--expected', head];
const session = id => ['--session', id];

test('independent repositories transfer both ways and recover interrupted ownership', async t => {
  const root = mkdtempSync(join(tmpdir(), 'mythwrought-continuity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const remote = join(root, 'origin.git'), personal = join(root, 'personal');
  const credentials = cwd => {
    git(cwd, 'config', 'user.name', 'Mythwrought Continuity Fixture');
    git(cwd, 'config', 'user.email', 'continuity@example.invalid');
  };
  git(root, 'init', '--bare', '--initial-branch=' + branch, remote);
  git(root, 'clone', '--quiet', remote, personal);
  credentials(personal);
  writeFileSync(join(personal, '.gitattributes'), '* text eol=lf\n');
  mkdirSync(join(personal, 'tools/devkit'), { recursive: true });
  mkdirSync(join(personal, 'docs/developer-checkpoints'), { recursive: true });
  writeFileSync(join(personal, tool), readFileSync(new URL('../' + tool, import.meta.url)));
  json(join(personal, owner), { schema: 1, sequence: 1,
    active: { operator: 'personal', session: 'personal-01' }, nextOperator: null, lastAction: { type: 'initialize' } });
  json(join(personal, checkpoint), { schema: 1, branch, done: 'Initial fixture' });
  writeFileSync(join(personal, 'docs/developer-checkpoints/alpha-handoff-files.txt'), [owner, checkpoint, tool, ''].join('\n'));
  const initialShell = '<title>Offline fixture</title>\n';
  const initialWorker = '// Fixture offline worker\n';
  const digest = content => createHash('sha256').update(content).digest('hex');
  writeFileSync(join(personal, 'index.html'), initialShell);
  writeFileSync(join(personal, 'sw-m5.js'), initialWorker);
  const offline = { './': digest(initialShell), './sw-m5.js': digest(initialWorker) };
  const assetDirectory = 'assets/long-runtime-cache-paths/required-content-and-rendering';
  mkdirSync(join(personal, assetDirectory), { recursive: true });
  const runtimeAssets = Array.from({ length: 512 }, (_, index) =>
    assetDirectory + '/authoritative-runtime-file-' + index + '.mjs');
  for (const path of runtimeAssets) {
    const source = 'export const original = true;\n';
    offline['./' + path] = digest(source);
    writeFileSync(join(personal, path), source);
  }
  json(join(personal, 'nonblock-stage-assets.json'), { assets: offline });
  git(personal, 'add', '.');
  git(personal, 'commit', '-m', 'Fixture development state');
  git(personal, 'push', 'origin', branch);

  const business = join(root, 'business'), stale = join(root, 'stale');
  for (const clone of [business, stale]) {
    git(root, 'clone', '--quiet', remote, clone);
    credentials(clone);
  }
  const initial = run(business, 'status');
  assert.equal(initial.state.active.operator, 'personal');
  assert.throws(() => run(business, 'claim', '--operator', 'business', ...session('business-01'), ...expect(initial.head)));
  const record = join(root, 'milestone.json');
  json(record, { phase: 'CIV2 fixture', done: 'Implemented and checked', remaining: 'Next milestone',
    blocker: '', next: 'Validate terrain', tests: ['Fixture checks passed'], files: ['docs/feature.txt', 'https://example.com/fixture'],
    recovery: ['Read current ownership'] });
  writeFileSync(join(personal, 'docs/feature.txt'), 'shared implementation\n');
  git(personal, 'add', 'docs/feature.txt');
  git(personal, 'commit', '-m', 'Meaningful implementation');
  const code = git(personal, 'rev-parse', 'HEAD');
  const bundle = join(root, 'handoff.zip');
  const published = run(personal, 'checkpoint', ...session('personal-01'), ...expect(initial.head), '--record', record,
    '--handoff-zip', bundle);
  assert.equal(published.handoffZip, bundle);
  const archive = readFileSync(bundle);
  assert.equal(archive.subarray(-40).toString(), published.publishedHead);
  assert.ok(archive.includes(owner) && archive.includes(checkpoint) && archive.includes('docs/feature.txt'));
  assert.ok(archive.includes('index.html') && archive.includes('nonblock-stage-assets.json'));
  for (const path of runtimeAssets) assert.ok(archive.includes(path), path);
  assert.throws(() => run(stale, 'handoff', ...expect(initial.head), '--handoff-zip', bundle));
  assert.deepEqual(readFileSync(bundle), archive);
  unlinkSync(bundle);
  assert.equal(run(stale, 'handoff', '--handoff-zip', bundle).publishedHead, published.publishedHead);
  assert.deepEqual(readFileSync(bundle), archive);
  assert.equal(run(business, 'status').checkpoint.head, code);
  const released = run(personal, 'release', '--to', 'business', ...session('personal-01'), ...expect(published.publishedHead));
  assert.throws(() => run(stale, 'claim', '--operator', 'business', ...session('business-01'), ...expect(initial.head)));
  git(business, 'pull', '--ff-only', 'origin', branch);
  assert.equal(readFileSync(join(business, 'docs/feature.txt'), 'utf8'), 'shared implementation\n');
  assert.throws(() => run(business, 'claim', '--operator', 'personal', ...session('personal-02'), ...expect(released.publishedHead)));
  const claim = run(business, 'claim', '--operator', 'business', ...session('business-01'), ...expect(released.publishedHead));
  assert.throws(() => run(personal, 'release', '--to', 'business', ...session('personal-01'), ...expect(claim.publishedHead)));
  const back = run(business, 'release', '--to', 'personal', ...session('business-01'), ...expect(claim.publishedHead));
  git(personal, 'pull', '--ff-only', 'origin', branch);
  const personalClaim = run(personal, 'claim', '--operator', 'personal', ...session('personal-02'), ...expect(back.publishedHead));
  git(business, 'pull', '--ff-only', 'origin', branch);
  assert.throws(() => run(business, 'recover', '--operator', 'business', ...session('business-02'),
    ...expect(personalClaim.publishedHead)));
  const recovered = run(business, 'recover', '--operator', 'business', ...session('business-02'),
    ...expect(personalClaim.publishedHead), '--authorization', 'Fixture creator decision',
    '--reason', 'Prior simulated writer stopped');
  assert.equal(recovered.active.session, 'business-02');
  assert.equal(run(stale, 'status').checkpoint.head, code);
  assert.equal(run(stale, 'status').state.lastAction.previousHead, personalClaim.publishedHead);

  const raceHead = run(business, 'release', '--to', 'personal', ...session('business-02'),
    ...expect(recovered.publishedHead)).publishedHead;
  const contenders = ['contender-a', 'contender-b'].map(name => {
    const clone = join(root, name);
    git(root, 'clone', '--quiet', remote, clone);
    credentials(clone);
    return { clone, name };
  });
  const execute = promisify(execFile);
  const claims = await Promise.allSettled(contenders.map(({ clone, name }) => execute(process.execPath,
    [tool, 'claim', '--operator', 'personal', ...session(name), ...expect(raceHead)], { cwd: clone })));
  assert.equal(claims.filter(result => result.status === 'fulfilled').length, 1);
  const winner = claims.findIndex(result => result.status === 'fulfilled');
  assert.equal(run(stale, 'status').state.active.session, contenders[winner].name);
  const winningHead = run(stale, 'status').head;
  const { clone, name } = contenders[winner];
  const vacant = run(clone, 'release', '--to', 'business', ...session(name), ...expect(winningHead));
  assert.throws(() => run(clone, 'recover', '--operator', 'personal', ...session('personal-03'),
    ...expect(vacant.publishedHead), '--reason', 'Creator redirected the release'));
  const redirected = run(clone, 'recover', '--operator', 'personal', ...session('personal-03'),
    ...expect(vacant.publishedHead), '--authorization', 'Fixture creator decision',
    '--reason', 'Creator ended the Business assignment before the release was claimed');
  assert.deepEqual(redirected.active, { operator: 'personal', session: 'personal-03' });
  assert.equal(redirected.lastAction.releasedTo, 'business');
  assert.equal(redirected.lastAction.previousHead, vacant.publishedHead);
  assert.equal(run(stale, 'status').checkpoint.head, code);

  git(stale, 'pull', '--ff-only', 'origin', branch);
  writeFileSync(join(stale, runtimeAssets.at(-1)), 'export const invalid = true;\n');
  git(stale, 'add', runtimeAssets.at(-1));
  git(stale, 'commit', '-m', 'Simulate a published shell with stale asset digests');
  git(stale, 'push', 'origin', branch);
  assert.throws(() => run(stale, 'handoff', '--handoff-zip', bundle),
    error => error.stderr.includes('Offline shell digest mismatch'));
  assert.deepEqual(readFileSync(bundle), archive);
});

test('checkpoint guarded non-force fast-forward checks the actual advertised ancestor', t => {
  const root = mkdtempSync(join(tmpdir(), 'mythwrought-continuity-ff-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const remote = join(root, 'origin.git'), repo = join(root, 'publisher');
  const ref = 'refs/heads/' + branch, getHead = () => git(remote, 'rev-parse', ref);
  git(root, 'init', '--bare', '--initial-branch=' + branch, remote);
  // All pushes in this test target this newly created local bare repository.
  git(root, 'clone', '--quiet', remote, repo);
  git(repo, 'config', 'user.name', 'Continuity Test');
  git(repo, 'config', 'user.email', 'continuity@example.invalid');
  assert.equal(git(repo, 'remote', 'get-url', '--push', 'origin'), remote);
  mkdirSync(join(repo, 'tools/devkit'), { recursive: true });
  mkdirSync(join(repo, 'docs/developer-checkpoints'), { recursive: true });
  writeFileSync(join(repo, tool), readFileSync(new URL('../' + tool, import.meta.url)));
  const actor = { operator: 'personal', session: 'test-ff-01' };
  json(join(repo, owner), { schema: 1, sequence: 1, active: actor, nextOperator: null,
    lastAction: { type: 'initialize' } });
  json(join(repo, checkpoint), { schema: 1, branch, done: 'Initial fixture', fixturePreserved: true });
  writeFileSync(join(repo, 'docs/developer-checkpoints/alpha-handoff-files.txt'), [owner, checkpoint, tool, ''].join('\n'));
  git(repo, 'add', '.');
  git(repo, 'commit', '-m', 'Initial continuity fixture');
  git(repo, 'push', 'origin', 'HEAD:' + ref);
  const first = getHead(), record = join(root, 'record.json');
  json(record, { phase: 'Fixture', done: 'Verified', remaining: 'None', blocker: '', next: 'Read',
    tests: ['Verified'], files: [tool], recovery: ['Read checkpoint'] });
  const checkpointArgs = old => ['checkpoint', '--fast-forward-only', ...session(actor.session), ...expect(old), '--record', record];
  writeFileSync(join(repo, 'implementation.txt'), 'append-only\n');
  git(repo, 'add', 'implementation.txt');
  git(repo, 'commit', '-m', 'Fixture implementation');
  const implementation = git(repo, 'rev-parse', 'HEAD'), zip = join(root, 'fast-forward.zip');
  const published = run(repo, ...checkpointArgs(first), '--handoff-zip', zip);
  assert.equal(getHead(), published.publishedHead);
  assert.deepEqual(published.active, actor);
  assert.equal(published.sequence, 2);
  assert.equal(published.lastAction.previousHead, first);
  assert.equal(readFileSync(zip).subarray(-40).toString(), published.publishedHead);
  assert.equal(run(repo, 'status').checkpoint.head, implementation);
  assert.equal(run(repo, 'status').checkpoint.fixturePreserved, true);

  const hook = git(repo, 'rev-parse', '--git-path', 'hooks/pre-push');
  writeFileSync(join(repo, hook), '#!/bin/sh\nexit 1\n', { mode: 0o700 });
  assert.throws(() => run(repo, ...checkpointArgs(published.publishedHead)), e => e.stderr.includes('existing pre-push hook'));
  assert.equal(git(repo, 'rev-parse', 'HEAD'), published.publishedHead);
  unlinkSync(join(repo, hook));

  writeFileSync(join(repo, 'shared-race-ancestor.txt'), 'An independently advanced ancestor\n');
  git(repo, 'add', 'shared-race-ancestor.txt');
  git(repo, 'commit', '-m', 'Implementation known to both fixture writers');
  const ancestor = git(repo, 'rev-parse', 'HEAD');
  git(repo, 'push', 'origin', ancestor + ':refs/heads/fixture-ancestor');
  const quote = s => "'" + s.replaceAll("'", "'\\''") + "'";
  const postCommit = join(repo, git(repo, 'rev-parse', '--git-path', 'hooks/post-commit'));
  // Race after the original ls-remote/owner check but before the actual
  // push. This remote head is already an ancestor of the proposed commit,
  // so an ordinary unguarded FF push would incorrectly succeed.
  writeFileSync(postCommit, '#!/bin/sh\nexec git --git-dir=' + quote(remote.replaceAll('\\', '/')) +
    ' update-ref ' + ref + ' ' + ancestor + ' ' + published.publishedHead + '\n', { mode: 0o700 });
  assert.throws(() => run(repo, ...checkpointArgs(published.publishedHead)),
    e => e.stderr.includes('unexpected advertised ref or OID'));
  assert.equal(getHead(), ancestor);
  assert.equal(git(repo, 'rev-parse', 'HEAD^'), ancestor);
  assert.equal(run(repo, 'status').state.sequence, 2);
  assert.throws(() => run(repo, ...checkpointArgs(published.publishedHead)), e => e.stderr.includes('Remote HEAD changed'));
  assert.ok(!git(repo, 'config', '--get-regexp', '^core\.').includes('hooksPath'));
});
