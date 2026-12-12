import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, nativePath, browserPath, visualDirectory, ...extra] = process.argv.slice(2);
const town = extra.includes('--native-town');
assert.ok(builder && extra.length === Number(town) && (!town || nativePath) &&
  (nativePath === undefined || nativePath && browserPath && visualDirectory),
  'Pass the pinned Builder checkout and optionally a native settlement report, browser report and visual directory. Add --native-town for a v55 native town.');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const nativeFile = nativePath ? resolve(nativePath) : new URL('v316-snow-terrain-corridor-native.json', archive);
const visualFile = browserPath ? resolve(browserPath) : new URL('v316-snow-live-visuals-browser.json', archive);
const [{ builderHead, inherited, eager, readSourceBlob }, nativeBytes, visualBytes] =
  await Promise.all([openPinnedBuilderSources(builder), readFile(nativeFile), readFile(visualFile)]);
const native = JSON.parse(nativeBytes);
const visual = JSON.parse(visualBytes);
assert.equal(native.builderHead, builderHead);
assert.deepEqual({ site: visual.site, seed: visual.seed, generator: visual.generator }, native.scope);
const materialized = town ? native.native : native.materialized;
const placementSha256 = town ? native.placementSha256 : materialized.placementSha256;
const plotted = town ? native.selection.map(({ canonicalId: id, sourceVersion: version, origin, turns }) =>
  ({ id, version, origin, turns })) : native.plotted;
assert.equal(visual.placementSha256, placementSha256);
assert.equal(visual.road.pavingCells, materialized.paved.pavingCells);
const cold = town ? visual.nativeTown : visual.generatedVillage ?? visual.mountainVillage ?? visual.woodlandVillage ?? visual.snowVillage;
assert.equal(cold.exactColdSidecars, true);
assert.equal(cold.exactRoadReceiptRetry, true);
const inspected = new Map(materialized.buildings.map(building => [building.id, building]));
const captures = town ? visual.nativeTownCaptures : visual.generatedVillageCaptures ?? visual.mountainCaptures ??
  visual.woodlandCaptures ?? visual.snowCaptures;
const frames = new Map(captures.map(capture => [capture.canonicalId, capture]));
const visited = new Set(visual.entrances.map(entrance => entrance.id));
assert.ok(town ? native.site.classification === 'town' && plotted.length >= 12 && plotted.length <= 16 : plotted.length === 6);
assert.equal(inspected.size, plotted.length);
assert.equal(frames.size, plotted.length);
assert.equal(visited.size, plotted.length);

const buildings = [];
for (const { id, version, origin, turns } of plotted) {
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(sha256(JSON.stringify(blueprint)), version);
  const replay = inspected.get(id);
  let nativeStandingCells = replay.walkableCellsChecked;
  let nativeDoorPairs = replay.doorPairsChecked;
  if (Array.isArray(blueprint.voxels)) {
    const witness = readSourceBlob('docs/building-pool/unified/' + fixture.testedSite.evidence);
    assert.equal(sha256(witness), fixture.testedSite.evidenceSha256);
    const original = JSON.parse(witness).rows.find(row => row.canonicalId === id).replay;
    assert.equal(original.snapshotDigest ?? original.snapshotSha256, fixture.testedSite.snapshotSha256);
    nativeStandingCells = replay.navigation.reachedPositions;
    nativeDoorPairs = replay.verifiedDoorPairs;
    assert.equal(nativeStandingCells, original.navigation.reachedPositions);
  } else if (blueprint.schema === 'mythwrought.building-pool.roadmap-4b.v1') {
    assert.equal(nativeStandingCells, blueprint.navigation.length);
    assert.equal(nativeDoorPairs, blueprint.openings.filter(({ plannedClosure }) => plannedClosure).length);
  } else {
    assert.equal(nativeStandingCells, blueprint.walkable.length);
  }
  const { file, sourceVersion, sha256: digest, bytes, viewport, render } = frames.get(id);
  assert.equal(sourceVersion, version);
  assert.deepEqual(frames.get(id).origin, origin);
  assert.equal(frames.get(id).turns, turns);
  assert.equal(file, basename(file));
  const image = await readFile(visualDirectory ? resolve(visualDirectory, file) : new URL('v316-snow-live-visuals/' + file, archive));
  assert.equal(image.length, bytes);
  assert.equal(sha256(image), digest);
  assert.equal(render.glError, 0);
  assert.equal(render.contextLost, false);
  assert.ok(visited.has(id));
  assert.equal(await inherited.loadBlueprint(id, { settlement: town ? 'town' : 'village', version }), null);
  buildings.push({ canonicalId: id, sourceVersion: version, title: blueprint.title, origin, turns,
    structural: { sourceCells: (blueprint.placements ?? blueprint.voxels ?? blueprint.cells).length, nativeStandingCells },
    functional: { nativeDoorPairs, stockEntryVerified: true },
    [town ? 'stockVisual' : 'visual']: { file, sha256: digest, viewport, residentOwners: render.owners,
      ...(town ? { origin, turns } : {}) },
    inheritedPlacementFixture: fixture?.qualification ?? null,
    boundedProducer: !eager.some(source => source.canonicalId === id),
    approvedSettlementClasses: entry.settlements,
  });
}
console.log(JSON.stringify({ builderHead, scope: native.scope, placementSha256: visual.placementSha256,
  pavedStageSha256: materialized.paved.stageSha256,
  evidence: { native: { file: basename(nativeFile.pathname ?? nativeFile), sha256: sha256(nativeBytes) },
    browser: { file: basename(visualFile.pathname ?? visualFile), sha256: sha256(visualBytes) } },
  buildings, exactTerrainPlacementEvidence: buildings.length, exactLiveVisualEvidence: buildings.length,
  [town ? 'townAdmissions' : 'existingVillageAdmissions']: buildings.filter(building =>
    building.approvedSettlementClasses.includes(town ? 'town' : 'village')).length,
}, null, 2));
