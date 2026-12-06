import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, fixturePath] = process.argv.slice(2);
assert.ok(builder && fixturePath, 'Pass the pinned Builder checkout and twelve-building seed-19 town stage.');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/civ-v45-seed19-desert-town-east-residence-native.json', import.meta.url);
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited, git }, { record }, placement] =
  await Promise.all([openPinnedBuilderSources(builder), parse(fixturePath), parse(evidence)]);
assert.equal(hash(record), placement.replay.stage.sha256);
const scope = villagePlacementStageScope(record);
assert.deepEqual(scope, { site: placement.site, seed: placement.seed, generator: placement.generator });
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(stage.plots.length, 12);

const builderDocs = 'docs/building-pool/unified';
const paths = git('ls-files', '--', builderDocs + '/qualification').split('\n')
  .filter(path => path.endsWith('/manifest.json'));
const wantedVersions = new Set(stage.plots.map(({ sourceVersion }) => sourceVersion));
const visuals = new Map();
for (const path of paths) {
  const manifestBytes = await readFile(resolve(builder, path));
  const { version, captures } = JSON.parse(manifestBytes);
  if (!wantedVersions.has(version) || !Array.isArray(captures) || !captures.length) continue;
  for (const { file, sha256, bytes } of captures) {
    const capture = await readFile(resolve(builder, dirname(path), file));
    assert.equal(capture.length, bytes);
    assert.equal(hash(capture), sha256);
  }
  const matching = visuals.get(version) ?? [];
  matching.push({ path, sha256: hash(manifestBytes), captures: captures.length });
  visuals.set(version, matching);
}

const buildings = [];
for (const plan of stage.plots) {
  const { canonicalId, sourceVersion } = plan;
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
  assert.equal(fixture.qualification, 'provisional');
  const path = builderDocs + '/' + fixture.testedSite.evidence;
  const nativeBytes = await readFile(resolve(builder, path));
  assert.equal(hash(nativeBytes), fixture.testedSite.evidenceSha256);
  const { replay } = JSON.parse(nativeBytes).rows.find(row => row.canonicalId === canonicalId);
  assert.equal(replay.snapshotSha256 ?? replay.snapshotDigest, fixture.testedSite.snapshotSha256);
  buildings.push({
    ...plan, title: blueprint.title, size: entry.size, sourceQualification: fixture.qualification,
    builderNative: { path, sha256: hash(nativeBytes), snapshot: fixture.testedSite.snapshotSha256 },
    builderVisuals: visuals.get(sourceVersion) ?? [],
    approvedSettlementClasses: entry.settlements,
  });
}
console.log(JSON.stringify({
  builderHead, scope, placementSha256: hash(record), buildings,
  exactBuilderNativeVersions: buildings.length,
  exactBuilderVisualVersions: buildings.filter(({ builderVisuals }) => builderVisuals.length).length,
  townAdmissions: buildings.filter(({ approvedSettlementClasses }) => approvedSettlementClasses.includes('town')).length,
}, null, 2));
