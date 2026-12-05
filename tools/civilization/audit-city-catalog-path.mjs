import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { open, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveySettlement } from '../../src/civilization/settlement-survey.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, geometry, ...extra] = process.argv.slice(2);
assert.ok(builder && geometry && !extra.length, 'Pass pinned Builder and the continued city bounded geometry directory.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const nativePath = 'v333-seed42-continued-city-native.json', intakePath = 'v334-seed42-continued-city-admission.json';
const [{ builderHead, inherited, createBuildingCatalog, ledger, sources }, { createHearthFixtureContract },
  manifestBytes, nativeBytes, intakeBytes] = await Promise.all([
  openPinnedBuilderSources(builder),
  import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs'))),
  readFile(join(geometry, 'manifest.json')), readFile(new URL(nativePath, archive)), readFile(new URL(intakePath, archive)),
]);
const manifest = JSON.parse(manifestBytes), native = JSON.parse(nativeBytes), intake = JSON.parse(intakeBytes);
assert.equal(manifest.builderHead, builderHead);
assert.equal(native.builderHead, builderHead);
assert.equal(intake.builderHead, builderHead);
assert.equal(intake.cityAdmissions, 0);
assert.equal(intake.cityStageSha256, native.placementSha256);
assert.equal(intake.pavedStageSha256, native.native.paved.stageSha256);
assert.deepEqual(intake.scope, native.scope);
const { seed, generator, site: siteId } = native.scope;
const [, , , rx, rz] = siteId.split(':');
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, Number(rx), Number(rz));
assert.equal(site?.id, siteId);
assert.equal(site.classification, 'city');
const before = world.save();

const byVersion = new Map(manifest.records.map(record => [record.canonicalId, record.version]));
const projectedSources = [], technicalCandidates = [], tradeIds = new Set();
const structural = 'sha256:' + hash(manifestBytes), functional = 'sha256:' + hash(nativeBytes);
const visual = 'sha256:' + hash(intakeBytes), placement = 'sha256:' + native.placementSha256;
assert.deepEqual(byVersion, new Map(native.selection.map(({ canonicalId, sourceVersion }) => [canonicalId, sourceVersion])));
assert.deepEqual(native.selection, intake.buildings.map(({ canonicalId, sourceVersion, origin, turns }) => ({
  canonicalId, sourceVersion, origin, turns,
})));
for (const { canonicalId, sourceVersion, turns, builderVisuals, stockVisual } of intake.buildings) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.ok(builderVisuals.length || stockVisual, 'Missing exact visual evidence for ' + canonicalId);
  assert.ok(native.native.buildings.some(building => building.id === canonicalId), 'Missing native evidence for ' + canonicalId);
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  projectedSources.push({ ...source, sourceSelection: 'bounded' });
  if (Array.isArray(blueprint.voxels)) tradeIds.add(canonicalId);
  const originalPlacement = fixture?.placement ?? createHearthFixtureContract(blueprint, {
    sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
  });
  assert.ok(originalPlacement.orientations.includes(turns));
  technicalCandidates.push({ canonicalId, sourceVersion, settlements: ['city'],
    placement: { ...originalPlacement, orientations: [turns] },
    receipts: {
      structural: structural + '#' + canonicalId,
      functional: functional + '#' + canonicalId,
      visual: visual + '#' + canonicalId,
      placement,
    },
  });
}

let reads = 0;
const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, async readBytes(name, size) {
  reads++;
  const file = await open(join(geometry, name), 'r');
  try {
    const buffer = Buffer.alloc(size + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await file.read(buffer, length, buffer.length - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    return buffer.subarray(0, length);
  } finally { await file.close(); }
} });
assert.throws(() => createBuildingCatalog(ledger, { sources: projectedSources, loadSource, admissions: technicalCandidates }),
  /Admission evidence is incomplete or stale/);

// Exercise the owner's normal planning interface in memory with a test receipt.
// This catalog is not exported and has no placement writer.
const projected = createBuildingCatalog(ledger, { sources: projectedSources, loadSource,
  admissions: technicalCandidates.map(candidate => ({ ...candidate,
    receipts: { ...candidate.receipts, approval: 'isolated-planner-rehearsal-only' },
  })),
});
assert.equal(projected.query().length, 3030);
assert.equal(projected.query({ biome: 'desert', settlement: 'city' }).length, native.selection.length);
const candidates = new Map(native.selection.map(row => [row.canonicalId, row]));
const ordered = [];
const survey = surveySettlement({ getWorld: () => world, regionX: Number(rx), regionZ: Number(rz),
  catalog: projected, isGeographicallyEligible: entry => candidates.has(entry.canonicalId),
  candidatesPerPlot: native.selection.length,
  plotOptions(entry) {
    if (entry.canonicalId !== native.selection[ordered.length]?.canonicalId) return { centers: [] };
    const { origin: [x, y, z], turns } = candidates.get(entry.canonicalId);
    const [width, , depth] = entry.placement.dimensions;
    return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
      z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
    supportApproach: !tradeIds.has(entry.canonicalId), tradeApproach: tradeIds.has(entry.canonicalId) };
  },
  verifyPlot(entry, { plan }) {
    const { origin, turns } = candidates.get(entry.canonicalId);
    if (plan.turns !== turns || !plan.origin.every((value, axis) => value === origin[axis])) return false;
    ordered.push({ canonicalId: entry.canonicalId, sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns });
    return true;
  },
});
if (!survey.ok) assert.fail(JSON.stringify(survey));
assert.deepEqual(ordered, native.selection);
assert.equal(survey.links.length, native.native.linkLengths.length);
assert.equal(reads, 0);
const first = native.selection[0];
assert.ok(await projected.loadBlueprint(first.canonicalId, { settlement: 'city', version: first.sourceVersion }));
assert.equal(await projected.loadBlueprint(first.canonicalId, { settlement: 'town', version: first.sourceVersion }), null);
assert.equal(reads, 1);
assert.deepEqual(world.save(), before);

console.log(JSON.stringify({ builderHead, scope: native.scope, technicalCandidates: technicalCandidates.length,
  reviewedVersions: technicalCandidates.map(({ canonicalId, sourceVersion, placement, receipts }) => ({
    canonicalId, sourceVersion, testedTurns: placement.orientations[0], receipts,
  })),
  missingApprovalRefused: true, originalCatalogIdentities: projected.query().length,
  exactReadOnlyPlannerPlacements: ordered.length, bidirectionalLinks: survey.links.length,
  geometryReadsBeforeExplicitRequest: 0, geometryReadsAfterExplicitRequest: reads, isolatedTestReceipt: true,
  productionAdmitted: false }, null, 2));
