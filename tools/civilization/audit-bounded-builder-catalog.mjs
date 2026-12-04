import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && !extra.length, 'Pass the detached Builder checkout and a fresh output directory');
const { builderHead, builderTree, eager } = await openPinnedBuilderSources(builder);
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
await mkdir(directory);

const run = promisify(execFile);
const builderTool = fileURLToPath(new URL('./build-bounded-builder-source.mjs', import.meta.url));
const results = new Array(groups.length);
let nextGroup = 0;
async function buildGroups() {
  while (nextGroup < groups.length) {
    const index = nextGroup++;
    const { sourcePath, sourceExport, versions } = groups[index];
    const artifact = String(index + 1).padStart(3, '0');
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
const index = { builderHead, builderTree, eagerVersions: eager.length, eagerGroups: groups.length,
  verifiedVersions: versions, verifiedGroups: verified.length, remainingVersions: eager.length - versions,
  totalGeometryBytes: verified.reduce((total, group) => total + group.totalGeometryBytes, 0),
  largestReadBytes: Math.max(0, ...verified.map(group => group.largestReadBytes)), groups: results };
const bytes = JSON.stringify(index) + '\n';
await writeFile(join(directory, 'index.json'), bytes, { flag: 'wx' });
console.log(JSON.stringify({ ...index, archiveIndexSha256: hash(bytes) }, null, 2));
