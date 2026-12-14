import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';

const [checkout, output] = process.argv.slice(2);
assert.ok(checkout && output, 'Pass the Recorder-only checkout and a new verification-source directory');
const implementation = '79fa9cb28a99df2ddefeb46fc2a9cdd8663bf1d4';
const git = args => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
assert.equal(git(['rev-parse', 'HEAD']), implementation);
assert.equal(git(['status', '--porcelain', '--untracked-files=no']), '');
const sha = raw => createHash('sha256').update(raw).digest('hex');
const oldRelease = '20261214-original-hearth-jambs-rc1';
const release = '20261214-recorder-lifecycle-private-rc1';
const oldVersion = '20261214-v1224';
const version = '20261214-v1224079';
const inventory = JSON.parse(await readFile(resolve(checkout, 'nonblock-stage-assets.json'), 'utf8'));
assert.equal(inventory.version, oldVersion);
const files = Object.keys(inventory.assets).filter(name => name !== './');
assert.ok(files.includes('./src/gameplay-recorder.mjs') && !files.includes('./recover.html'));
await mkdir(output);
for (let offset = 0; offset < files.length; offset += 32) {
  await Promise.all(files.slice(offset, offset + 32).map(async file => {
    assert.match(file, /^\.\/[\w./-]+$/);
    assert.ok(!file.includes('..'));
    const original = await readFile(resolve(checkout, file));
    if (file !== './src/gameplay-recorder.mjs') assert.equal(sha(original), inventory.assets[file], file);
    const target = resolve(output, file);
    await mkdir(dirname(target), { recursive: true });
    const content = file === './sw-m5.js' ? original.toString('utf8').replaceAll(oldRelease, release) :
      file === './sw-nonblock-stage.js' ? original.toString('utf8').replaceAll(oldRelease, release).replace(oldVersion, version) : original;
    await writeFile(target, content, { flag: 'wx' });
  }));
}
const recovery = await readFile(resolve(checkout, 'recover.html'));
await writeFile(resolve(output, 'recover.html'), recovery, { flag: 'wx' });
const snapshot = file => sha(execFileSync('git', ['show', implementation + ':' + file], { cwd: checkout }));
const stagedRecorder = sha(await readFile(resolve(output, 'src/gameplay-recorder.mjs')));
assert.equal(stagedRecorder, snapshot('src/gameplay-recorder.mjs'));
console.log(JSON.stringify({ implementation, baseline: git(['rev-parse', 'HEAD^']), release, version,
  recorderSha256: stagedRecorder, runnerSha256: snapshot('tests/gameplay-recorder-browser.mjs'), assets: files.length + 1 }));
