import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, mode, earlierIndex, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && !extra.length && (mode === '--resume-refused' ? earlierIndex :
  !earlierIndex && [undefined, '--resume-published-progress'].includes(mode)),
  'Pass the detached Builder checkout, a fresh output directory and optional --resume-published-progress or --resume-refused INDEX');
const { builderHead, builderTree, git, eager } = await openPinnedBuilderSources(builder);
const hash = value => createHash('sha256').update(value).digest('hex');
const groupsByProducer = new Map();
for (const { sourcePath, sourceExport, canonicalId, version } of eager) {
  const key = sourcePath + ':' + sourceExport;
  const group = groupsByProducer.get(key) ?? { sourcePath, sourceExport, versions: new Map() };
  group.versions.set(canonicalId, version);
  groupsByProducer.set(key, group);
}
const groups = [...groupsByProducer.values()].sort((a, b) =>
  a.sourcePath.localeCompare(b.sourcePath, 'en') || a.sourceExport.localeCompare(b.sourceExport, 'en'));
const artifactAt = index => String(index + 1).padStart(3, '0');
const results = new Array(groups.length);
const run = promisify(execFile);

let previousReceipt;
if (mode === '--resume-published-progress') {
  const commit = '1a3ae9e928391d12360d03b1a4ea239bc21aa2be';
  const path = 'docs/developer-checkpoints/evidence/2026-12-04/civ-bounded-builder-progress.json';
  const { stdout } = await run('git', ['show', `${commit}:${path}`], { cwd: import.meta.dirname });
  const previous = JSON.parse(stdout);
  assert.equal(previous.builderHead, builderHead);
  assert.equal(previous.eagerVersions, eager.length);
  assert.equal(previous.eagerGroups, groups.length);
  assert.equal(previous.settledGroups, previous.groups.length);
  assert.equal(previous.settledVersions, previous.groups.reduce((total, group) => total + group.versions, 0));
  for (const { artifact, producerPath, producerExport, producerBlob, versions, manifestSha256, largestReadBytes } of previous.groups) {
    const index = Number(artifact) - 1;
    const group = groups[index];
    assert.ok(group && artifact === artifactAt(index) && !results[index]);
    assert.equal(group.sourcePath, producerPath);
    assert.equal(group.sourceExport, producerExport);
    assert.equal(group.versions.size, versions);
    assert.equal(git('rev-parse', `${builderHead}:${producerPath}`), producerBlob);
    assert.match(manifestSha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(largestReadBytes) && largestReadBytes > 0);
    results[index] = { state: 'verified', evidence: 'published-receipt', artifact, sourcePath: producerPath,
      sourceExport: producerExport, versions, manifestSha256, largestReadBytes };
  }
  previousReceipt = { commit, path, sha256: hash(stdout), groups: previous.settledGroups, versions: previous.settledVersions };
}
if (mode === '--resume-refused') {
  const expected = '403d4b33faa1ee24a9dc93edbea827e89fb7944c3eeaac9b3a102ccd945b61ba';
  const { archiveIndexSha256, ...previous } = JSON.parse(await readFile(earlierIndex, 'utf8'));
  assert.equal(archiveIndexSha256, expected);
  assert.equal(hash(JSON.stringify(previous) + '\n'), expected);
  assert.equal(previous.builderHead, builderHead);
  assert.equal(previous.builderTree, builderTree);
  assert.equal(previous.eagerVersions, eager.length);
  assert.equal(previous.eagerGroups, groups.length);
  assert.equal(previous.groups.length, groups.length);
  for (const [index, prior] of previous.groups.entries()) {
    const { sourcePath, sourceExport, versions } = groups[index];
    assert.equal(prior.sourcePath, sourcePath);
    assert.equal(prior.sourceExport, sourceExport);
    assert.equal(prior.versions, versions.size);
    if (prior.state === 'refused') continue;
    assert.equal(prior.state, 'verified');
    assert.equal(prior.artifact, artifactAt(index));
    assert.match(prior.manifestSha256, /^[a-f0-9]{64}$/);
    results[index] = { state: 'verified', evidence: 'previous-index', artifact: prior.artifact, sourcePath, sourceExport,
      versions: prior.versions, manifestSha256: prior.manifestSha256, largestReadBytes: prior.largestReadBytes };
  }
  const carried = results.filter(Boolean);
  assert.equal(carried.length, previous.verifiedGroups);
  assert.equal(carried.reduce((total, group) => total + group.versions, 0), previous.verifiedVersions);
  previousReceipt = { archiveIndexSha256, groups: previous.verifiedGroups, versions: previous.verifiedVersions };
}
await mkdir(directory);

const builderTool = fileURLToPath(new URL('./build-bounded-builder-source.mjs', import.meta.url));
let nextGroup = 0;
async function buildGroups() {
  while (nextGroup < groups.length) {
    const index = nextGroup++;
    if (results[index]) continue;
    const { sourcePath, sourceExport, versions } = groups[index];
    const artifact = artifactAt(index);
    try {
      const { stdout } = await run(process.execPath, [builderTool, builder, sourcePath, sourceExport, join(directory, artifact)]);
      const report = JSON.parse(stdout);
      assert.equal(report.builderHead, builderHead);
      assert.equal(report.producerPath, sourcePath);
      assert.equal(report.producerExport, sourceExport);
      assert.equal(report.productionAdmissions, 0);
      assert.equal(report.independentlyVerifiedVersions, versions.size);
      assert.deepEqual(new Map(report.records.map(({ canonicalId, version }) => [canonicalId, version])), versions);
      results[index] = { state: 'verified', artifact, sourcePath, sourceExport, versions: versions.size,
        manifestSha256: report.manifestSha256, totalGeometryBytes: report.totalGeometryBytes, largestReadBytes: report.largestReadBytes };
    } catch (error) {
      results[index] = { state: 'refused', sourcePath, sourceExport, versions: versions.size,
        reason: (error.stderr || error.message).trim().slice(0, 1400) };
    }
  }
}
await Promise.all([buildGroups(), buildGroups()]);

const verified = results.filter(result => result.state === 'verified');
const versions = verified.reduce((total, group) => total + group.versions, 0);
const archivedGeometryBytes = verified.reduce((total, group) => total + (group.totalGeometryBytes ?? 0), 0);
const index = { builderHead, builderTree, eagerVersions: eager.length, eagerGroups: groups.length,
  verifiedVersions: versions, verifiedGroups: verified.length, remainingVersions: eager.length - versions,
  ...(previousReceipt ? { previousReceipt, archivedGeometryBytes } : { totalGeometryBytes: archivedGeometryBytes }),
  largestReadBytes: Math.max(0, ...verified.map(group => group.largestReadBytes)), groups: results };
const bytes = JSON.stringify(index) + '\n';
await writeFile(join(directory, 'index.json'), bytes, { flag: 'wx' });
console.log(JSON.stringify({ ...index, archiveIndexSha256: hash(bytes) }, null, 2));
