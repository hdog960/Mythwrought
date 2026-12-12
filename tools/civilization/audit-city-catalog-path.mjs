import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { link, mkdtemp, open, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { prepareCombinedSettlementRoad } from '../../src/civilization/combined-settlement-region.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveySettlement } from '../../src/civilization/settlement-survey.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { prepareOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openTownService } from './town-service-survey.mjs';
import { openPavedSettlementSource, replaySurveyedSettlement } from './village-plot-replay.mjs';

const [builder, geometry, ...flags] = process.argv.slice(2);
const writeLease = flags.includes('--lease');
const admissionOnly = flags.includes('--admission-only');
const browserIndex = flags.includes('--browser-index');
const browserApprovals = flags.includes('--browser-approvals');
const hearthVillage = flags.includes('--hearth-village');
const detourApproach = flags.includes('--snow-road-detour');
const desertTown = flags.includes('--desert-town');
const nativeTown = flags.includes('--native-town');
const town = desertTown || nativeTown;
const surveyedHearths = hearthVillage || town;
const settlement = hearthVillage ? 'village' : town ? 'town' : 'city';
const approvedFlag = flags.find(flag => flag.startsWith('--approved-sheet='));
const approvedPath = approvedFlag?.slice('--approved-sheet='.length);
const sheetFlag = flags.find(flag => flag.startsWith('--candidate-sheet='));
const sheetPath = sheetFlag?.slice('--candidate-sheet='.length);
const streetFlag = flags.find(flag => flag.startsWith('--street-routes='));
const streetPath = streetFlag?.slice('--street-routes='.length);
const nativeFlag = flags.find(flag => flag.startsWith('--native-report='));
const intakeFlag = flags.find(flag => flag.startsWith('--admission-report='));
const priorFlag = flags.find(flag => flag.startsWith('--after-paving='));
const priorPath = priorFlag?.slice('--after-paving='.length);
const nativeReport = nativeFlag?.slice('--native-report='.length);
const intakeReport = intakeFlag?.slice('--admission-report='.length);
assert.ok(builder && geometry && (!sheetFlag || sheetPath) && (!streetFlag || streetPath) &&
  [desertTown, nativeTown, hearthVillage].filter(Boolean).length <= 1 &&
  (!browserIndex || !writeLease && !sheetPath && !streetPath && !approvedPath && !admissionOnly) &&
  (!browserApprovals || admissionOnly) && (!approvedFlag || approvedPath) && (!admissionOnly || approvedPath && !writeLease && !sheetPath && !streetPath) &&
  (!(nativeFlag || intakeFlag || surveyedHearths) || nativeReport && intakeReport) &&
  (!detourApproach || hearthVillage && writeLease) &&
  (!priorFlag || priorPath && writeLease && surveyedHearths) &&
  new Set(flags.map(flag => flag.split('=', 1)[0])).size === flags.length &&
  flags.every(flag => ['--lease', '--admission-only', '--browser-index', '--browser-approvals', '--hearth-village', '--desert-town', '--native-town', '--snow-road-detour',
    approvedFlag, sheetFlag, streetFlag, nativeFlag, intakeFlag, priorFlag].includes(flag)),
  'Pass pinned Builder and bounded geometry. Pair --native-report=PATH and --admission-report=PATH for --hearth-village, --desert-town or --native-town. Use --lease to verify both native stages, --after-paving=PATH to verify a previously paved world, --candidate-sheet=PATH to write the candidates, and --street-routes=PATH to write approach and street positions. Use --approved-sheet=PATH for a reviewed copy with approval receipts and --admission-only to check it without surveying. Use --browser-index for the unsigned index or add --browser-approvals to package a verified review.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const nativePath = 'v333-seed42-continued-city-native.json', intakePath = 'v334-seed42-continued-city-admission.json';
const [{ builderHead, inherited, createBuildingCatalog, ledger, sources }, { createHearthFixtureContract },
  { createPlacementContract }, leasePorts,
  manifestBytes, nativeBytes, intakeBytes] = await Promise.all([
  openPinnedBuilderSources(builder),
  import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs'))),
  import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs'))),
  writeLease ? import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))) : null,
  readFile(join(geometry, 'manifest.json')), readFile(nativeReport ?? new URL(nativePath, archive)),
  readFile(intakeReport ?? new URL(intakePath, archive)),
]);
const manifest = JSON.parse(manifestBytes), report = JSON.parse(nativeBytes), intake = JSON.parse(intakeBytes);
const nativeTownReport = Boolean(town && report.site?.classification === 'town' && report.native);
assert.ok(!nativeTown || nativeTownReport, 'A native town requires its own exact surveyed stage report');
const native = surveyedHearths && !nativeTownReport ? {
  builderHead: report.builderHead, scope: report.scope, placementSha256: report.materialized.placementSha256,
  native: { ...report.materialized, linkLengths: report.linkLengths },
  selection: report.plotted.map(({ id: canonicalId, version: sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns })),
} : report;
assert.equal(manifest.builderHead, builderHead);
assert.equal(native.builderHead, builderHead);
assert.equal(intake.builderHead, builderHead);
assert.equal(hearthVillage ? intake.existingVillageAdmissions : town ? intake.townAdmissions : intake.cityAdmissions, 0);
assert.equal(surveyedHearths ? intake.placementSha256 : intake.cityStageSha256, native.placementSha256);
assert.equal(intake.pavedStageSha256, native.native.paved.stageSha256);
assert.deepEqual(intake.scope, native.scope);
const byVersion = new Map(manifest.records.map(record => [record.canonicalId, record.version]));
assert.deepEqual(byVersion, new Map(native.selection.map(({ canonicalId, sourceVersion }) => [canonicalId, sourceVersion])));
assert.deepEqual(native.selection, intake.buildings.map(({ canonicalId, sourceVersion, origin, turns }) => ({
  canonicalId, sourceVersion, origin, turns,
})));
const projectedSources = native.selection.map(({ canonicalId, sourceVersion }) => {
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  return { ...source, sourceSelection: 'bounded' };
});
const biome = surveyedHearths ? inherited.get(native.selection[0].canonicalId).biome : native.site.biome;
const snowHearths = hearthVillage && biome === 'snow';
assert.ok(!detourApproach || snowHearths, 'Supported approach detours require a reviewed Snow village');
if (town) {
  if (desertTown) assert.equal(biome, 'desert');
  if (nativeTown) assert.equal(biome, report.site.biome);
  if (nativeTownReport) assert.ok(native.selection.length >= 12 && native.selection.length <= 16);
  else assert.equal(native.selection.length, 12);
  if (nativeTown || intake.exactLiveVisualEvidence === native.selection.length) {
    assert.equal(intake.exactLiveVisualEvidence, native.selection.length);
    assert.equal(intake.exactTerrainPlacementEvidence, native.selection.length);
    assert.equal(intake.evidence.native.sha256, hash(nativeBytes));
    assert.ok(intake.buildings.every(building => building.functional.stockEntryVerified && building.stockVisual));
  } else {
    assert.equal(intake.exactBuilderNativeVersions, 12);
    assert.equal(intake.exactBuilderVisualVersions, 12);
  }
}
if (hearthVillage) {
  assert.equal(intake.exactTerrainPlacementEvidence, 6);
  assert.equal(intake.exactLiveVisualEvidence, 6);
  assert.equal(native.selection.length, 6);
  assert.equal(intake.evidence.native.sha256, hash(nativeBytes));
  assert.ok(intake.buildings.every(building => building.functional.stockEntryVerified && building.visual));
}

async function readGeometry(name, size) {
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
}
let reads = 0;
const loadSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, readBytes(name, size) {
  reads++;
  return readGeometry(name, size);
} });
async function reportAndExit(report) {
  await new Promise(resolve => process.stdout.write(JSON.stringify(report, null, 2) + '\n', resolve));
  process.exit(0);
}

const browserIndexBytes = () => Buffer.from(JSON.stringify({
  schema: 'mythwrought.bounded-builder-catalog.v1', geometry: manifest, ledger, sources: projectedSources,
}) + '\n');

async function publishBrowserFile(name, bytes) {
  const path = join(geometry, name);
  const temporary = await mkdtemp(join(geometry, '.catalog-package-'));
  try {
    const candidate = join(temporary, name);
    await writeFile(candidate, bytes, { flag: 'wx' });
    await link(candidate, path);
  } finally { await rm(temporary, { recursive: true, force: true }); }
  return { path, bytes: bytes.length, sha256: hash(bytes) };
}

if (browserIndex) {
  const unapproved = createBuildingCatalog(ledger, { sources: projectedSources, loadSource });
  assert.equal(unapproved.query().length, 3030);
  assert.equal(unapproved.query().filter(entry => entry.sourceVersion).length, native.selection.length);
  assert.equal(unapproved.query({ settlement }).length, 0);
  assert.equal(reads, 0);
  const index = await publishBrowserFile('catalog.json', browserIndexBytes());
  await reportAndExit({ builderHead, scope: native.scope, versions: native.selection.length, path: index.path,
    indexSha256: index.sha256, indexBytes: index.bytes, geometryReads: reads, productionAdmitted: false });
}

const technicalCandidates = [], tradeIds = new Set(), institutions = new Map();
const structural = 'sha256:' + hash(manifestBytes), functional = 'sha256:' + hash(nativeBytes);
const visual = 'sha256:' + hash(intakeBytes), placement = 'sha256:' + native.placementSha256;
const fixtureIndex = JSON.parse(await readFile(resolve(builder,
  'docs/building-pool/unified/qualification/fixture-placement-candidates.json'), 'utf8'));
assert.equal(fixtureIndex.schema, 'mythwrought.unified-fixture-placement-candidates.v1');
const fixtures = new Map(fixtureIndex.rows.map(entry => [entry.canonicalId, entry]));
const reviewSources = new Map(projectedSources.map(source => [source.canonicalId, source]));
const readBoundedSource = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead, readBytes: readGeometry });
for (const { canonicalId, sourceVersion, origin, turns, builderVisuals = [], stockVisual, visual: hearthCapture } of intake.buildings) {
  assert.ok(builderVisuals.length || stockVisual || hearthVillage && hearthCapture, 'Missing exact visual evidence for ' + canonicalId);
  if (approvedPath && !hearthVillage && !builderVisuals.length) {
    assert.equal(stockVisual.turns, turns, 'Stock visual rotation does not match the reviewed placement for ' + canonicalId);
    assert.deepEqual(stockVisual.origin, origin, 'Stock visual origin does not match the reviewed placement for ' + canonicalId);
  }
  assert.ok(native.native.buildings.some(building => building.id === canonicalId), 'Missing native evidence for ' + canonicalId);
  const blueprint = await readBoundedSource(reviewSources.get(canonicalId));
  const fixture = fixtures.get(canonicalId);
  if (Array.isArray(blueprint.voxels)) tradeIds.add(canonicalId);
  if (blueprint.schema === 'mythwrought.building-pool.roadmap-4b.v1')
    institutions.set(canonicalId, prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract));
  const fixturePlacement = !snowHearths && fixture?.sourceVersion === sourceVersion ? fixture.placement : undefined;
  const originalPlacement = institutions.get(canonicalId)?.contract ?? fixturePlacement ?? createHearthFixtureContract(blueprint, {
    sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
  });
  assert.ok(originalPlacement.orientations.includes(turns));
  technicalCandidates.push({ canonicalId, sourceVersion, settlements: [settlement],
    placement: { ...originalPlacement, orientations: [turns] },
    receipts: {
      structural: structural + '#' + canonicalId,
      functional: functional + '#' + canonicalId,
      visual: visual + '#' + canonicalId,
      placement,
    },
  });
}

assert.throws(() => createBuildingCatalog(ledger, { sources: projectedSources, loadSource, admissions: technicalCandidates }),
  /Admission evidence is incomplete or stale/);

const technicalSheet = { schema: 'mythwrought.' + settlement + '-catalog-technical-candidates.v1',
  builderHead, scope: native.scope, placementSha256: native.placementSha256,
  pavedStageSha256: native.native.paved.stageSha256, selection: native.selection, candidates: technicalCandidates };
const rehearsalReceipt = 'isolated-planner-rehearsal-only';
let reviewSheetSha256;
let admissions;
if (approvedPath) {
  const reviewBytes = await readFile(approvedPath);
  const { candidates: reviewed, ...identity } = JSON.parse(reviewBytes);
  const { candidates: expected, ...expectedIdentity } = technicalSheet;
  assert.deepEqual(identity, expectedIdentity, 'Reviewed sheet does not match the pinned settlement and source evidence');
  assert.ok(Array.isArray(reviewed) && reviewed.length === expected.length, 'Reviewed sheet must cover the exact candidate list');
  const withoutApprovals = reviewed.map(({ receipts, ...candidate }) => {
    const { approval, ...evidence } = receipts ?? {};
    assert.ok(typeof approval === 'string' && approval.trim() && approval.trim() !== rehearsalReceipt,
      'Missing production approval receipt for ' + candidate.canonicalId);
    return { ...candidate, receipts: evidence };
  });
  assert.deepEqual(withoutApprovals, expected, 'Reviewed candidates changed their source, contract, or qualification evidence');
  admissions = reviewed;
  reviewSheetSha256 = hash(reviewBytes);
} else {
  // Keep the test receipt in memory for the disposable rehearsal.
  admissions = technicalCandidates.map(candidate => ({ ...candidate,
    receipts: { ...candidate.receipts, approval: rehearsalReceipt } }));
}
const projected = createBuildingCatalog(ledger, { sources: projectedSources, loadSource, admissions });
assert.equal(projected.query().length, 3030);
assert.equal(projected.query({ biome, settlement }).length, native.selection.length);
if (admissionOnly) {
  assert.equal(reads, 0);
  let browserPacket;
  if (browserApprovals) {
    const index = await readFile(join(geometry, 'catalog.json'));
    assert.ok(index.equals(browserIndexBytes()), 'Existing browser catalog index does not match the reviewed sources');
    const packet = { schema: 'mythwrought.bounded-builder-approvals.v1', builderHead, indexSha256: hash(index),
      scope: native.scope, placementSha256: native.placementSha256, pavedStageSha256: native.native.paved.stageSha256, admissions };
    browserPacket = await publishBrowserFile('approvals.json', Buffer.from(JSON.stringify(packet) + '\n'));
  }
  await reportAndExit({ builderHead, scope: native.scope, reviewSheetSha256,
    versionsValidated: admissions.length, geometryReads: reads, ...(browserPacket ? { browserPacket } : {}), productionActivated: false });
}
const { seed, generator, site: siteId } = native.scope;
const [, , , rx, rz] = siteId.split(':');
assert.equal(Boolean(priorPath), Boolean(report.predecessor), 'The native report must match the requested predecessor');
const { world, priorSave, predecessor } = priorPath ? await openPavedSettlementSource(priorPath, native.scope) :
  { world: new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) };
assert.deepEqual(predecessor, report.predecessor);
const site = discoverSettlementSite(world, Number(rx), Number(rz));
assert.equal(site?.id, siteId);
assert.equal(site.classification, settlement);
assert.equal(site.biome, biome);
const before = world.save();

const candidates = new Map(native.selection.map(row => [row.canonicalId, row]));
const ordered = [];
let withdrawn = false;
const district = native.census;
const neighbors = (native.protectedNeighborSites ?? []).map(id => {
  const [, , , x, z] = id.split(':');
  const neighbor = discoverSettlementSite(world, Number(x), Number(z));
  assert.equal(neighbor?.id, id);
  return neighbor;
});
const isReserved = (x, z) => (district && (x < district.minX || x >= district.minX + district.size ||
  z < district.minZ || z >= district.minZ + district.size)) || neighbors.some(({ center, radius }) =>
  (x - center[0]) ** 2 + (z - center[2]) ** 2 <= radius ** 2);
const survey = surveySettlement({ getWorld: () => world, regionX: Number(rx), regionZ: Number(rz),
  catalog: projected, isGeographicallyEligible: entry => !withdrawn && candidates.has(entry.canonicalId), isReserved,
  candidatesPerPlot: native.selection.length,
  plotOptions(entry) {
    if (entry.canonicalId !== native.selection[ordered.length]?.canonicalId) return { centers: [] };
    const { origin: [x, y, z], turns } = candidates.get(entry.canonicalId);
    const [width, , depth] = entry.placement.dimensions;
    const defaultTownPlot = nativeTownReport && (report.adaptiveCitySearch?.fallbackAfter === null ||
      ordered.length < report.adaptiveCitySearch?.fallbackAfter);
    const hearth = defaultTownPlot ? entry.category === 'house' ||
      entry.canonicalId.startsWith('r1:') && ['tavern', 'stable'].includes(entry.category) :
      !tradeIds.has(entry.canonicalId) && !institutions.has(entry.canonicalId);
    return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
      z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
    supportApproach: hearth, tradeApproach: !hearth, detourApproach };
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
assert.ok(await projected.loadBlueprint(first.canonicalId, { settlement, version: first.sourceVersion }));
assert.equal(await projected.loadBlueprint(first.canonicalId, { settlement: town ? 'city' : 'town', version: first.sourceVersion }), null);
assert.equal(reads, 1);
let leaseProof;
if (leasePorts) {
  const { buildHearthsDoorSuccessor, hearthsDoorCrossing } = leasePorts;
  const [snowSources, snowCottage] = snowHearths ? await Promise.all([
    import(pathToFileURL(resolve(builder, 'src/building-pool/roadmap-1a/m1-physical-sources.mjs'))),
    readFile(new URL('v311-snow-cottage-native.json', archive), 'utf8').then(JSON.parse),
  ]) : [];
  const ochreshade = desertTown ? (await import(pathToFileURL(resolve(builder,
    'src/building-pool/unified/regional-service-furnishing-repairs.mjs')))).buildOchreshadeFurnishingRepairOverlay() : null;
  const expectedTradePositions = new Map();
  let traceTradeNavigation, stageSha256, roadStage;
  for (const id of tradeIds) {
    const trade = await openTownService({ builder, inherited, createPlacementContract }, id,
      candidates.get(id).sourceVersion, settlement);
    traceTradeNavigation = trade.traceTradeNavigation;
    expectedTradePositions.set(id, trade.expectedNavigation);
  }
  const nativeReplay = await replaySurveyedSettlement({ world, survey, catalog: projected, priorSave,
    buildHearthsDoorSuccessor(blueprint) {
      const institution = institutions.get(blueprint.id);
      if (institution) return institution.overlay;
      if (snowHearths) return nativeHearthOverlay(blueprint, {
        buildHearthsDoorSuccessor, auditM1PhysicalSources: snowSources.auditM1PhysicalSources,
        mount: blueprint.id === snowCottage.canonicalId ? snowCottage.mount : undefined,
      }).overlay;
      if (blueprint.id === ochreshade?.original.id) {
        assert.deepEqual(blueprint, ochreshade.original);
        return ochreshade;
      }
      return blueprint.placements.some(cell => cell.role === 'door')
        ? buildHearthsDoorSuccessor(blueprint) : { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
    },
    hearthsDoorCrossing, traceTradeNavigation, expectedTradePositions,
    capture: record => {
      stageSha256 = hash(record);
      roadStage = prepareCombinedSettlementRoad({ scope: native.scope, record, survey });
      assert.ok(roadStage.ok, JSON.stringify(roadStage));
      assert.equal(hash(roadStage.record), native.native.paved.stageSha256);
    },
    retainNaturalApproaches: true,
    captureRoad: record => assert.equal(record, roadStage.record),
    nativeWriter: { withdrawEligibility() {
      withdrawn = true;
      return () => { withdrawn = false; };
    } },
  });
  assert.equal(stageSha256, native.placementSha256);
  assert.equal(nativeReplay.leasedWrite.plots, native.selection.length);
  assert.equal(reads, native.selection.length + 1);
  leaseProof = { stageSha256, ...nativeReplay.leasedWrite, verifiedLinks: nativeReplay.linkLengths.length,
    pavedStageSha256: nativeReplay.paved.stageSha256, pavedCells: nativeReplay.paved.pavingCells,
    geometryReadsIncludingProbe: reads };
}
assert.deepEqual(world.save(), before);

let candidateSheet;
if (sheetPath) {
  const bytes = Buffer.from(JSON.stringify(technicalSheet) + '\n');
  await writeFile(sheetPath, bytes, { flag: 'wx' });
  candidateSheet = { bytes: bytes.length, sha256: hash(bytes), candidates: technicalCandidates.length };
}
let streetRoutes;
if (streetPath) {
  assert.deepEqual(survey.links.map(route => route.length), native.native.linkLengths);
  const approaches = survey.plots.map(({ entry, candidate }) => ({ canonicalId: entry.canonicalId,
    sourceVersion: entry.sourceVersion, entrance: candidate.plan.entrances[0], positions: candidate.approaches[0] }));
  const byApproach = new Map(approaches.map(({ canonicalId, positions }) => [positions.at(-1).join(','), canonicalId]));
  assert.equal(byApproach.size, ordered.length);
  const routes = survey.links.map(positions => {
    const from = byApproach.get(positions[0].join(','));
    const to = byApproach.get(positions.at(-1).join(','));
    assert.ok(from && to && from !== to);
    return { from, to, positions };
  });
  const bytes = Buffer.from(JSON.stringify({ scope: native.scope, placementSha256: native.placementSha256,
    pavedStageSha256: native.native.paved.stageSha256, approaches, routes }, null, 2) + '\n');
  await writeFile(streetPath, bytes, { flag: 'wx' });
  streetRoutes = { sha256: hash(bytes), routes: routes.length };
}
console.log(JSON.stringify({ builderHead, scope: native.scope, technicalCandidates: technicalCandidates.length,
  reviewedVersions: technicalCandidates.map(({ canonicalId, sourceVersion, placement, receipts }) => ({
    canonicalId, sourceVersion, testedTurns: placement.orientations[0], receipts,
  })),
  missingApprovalRefused: true, originalCatalogIdentities: projected.query().length,
  exactReadOnlyPlannerPlacements: ordered.length, bidirectionalLinks: survey.links.length,
  geometryReadsBeforeExplicitRequest: 0, geometryReadsAfterExplicitRequest: 1, isolatedTestReceipt: !approvedPath,
  ...(reviewSheetSha256 ? { reviewSheetSha256 } : {}),
  ...(leaseProof ? { leaseProof } : {}),
  ...(candidateSheet ? { candidateSheet } : {}),
  ...(streetRoutes ? { streetRoutes } : {}),
  productionAdmitted: false }, null, 2));
