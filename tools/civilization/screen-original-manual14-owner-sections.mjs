import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey } from '../../src/builder-assets/manual14-mesh.mjs';
import { meshPack3PhysicalAsset, PACK3_RUNTIME_INDEX_INPUT_LIMIT, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { isHearthLiveMaterial, resolveHearthCell, validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { PACK5_BUILDER_MAX_INSTANCES } from '../../src/pack5-integration/construction-layer.mjs';
import { chunkCoord } from '../../src/voxel.mjs';
import { physicalCellY, runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, geometryCache, reportPath, ...ids] = process.argv.slice(2);
assert.ok(builder && geometryCache && reportPath && ids.length && new Set(ids).size === ids.length,
  'Pass the frozen Builder checkout, private geometry cache, fresh .json.gz report and unique source IDs');
assert.ok(reportPath.endsWith('.json.gz'));
const phaseOffsets = [0, 4, 8, 12];
const started = performance.now();
const { builderHead, builderTree, git, sources, inherited } = await openPinnedBuilderSources(builder);
const sha = value => createHash('sha256').update(value).digest('hex');
const receivingCode = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const roofVertexCounts = new Map();

function projectedSection([x, y, z]) {
  return runtimeMeshKey(chunkCoord(x), chunkCoord(z), runtimeSectionForY(y));
}

function roofCellsWithRawCounts(roof) {
  return roof.map(cell => {
    const { orientation } = resolveHearthCell(cell);
    const key = [cell.asset, orientation].join(':');
    if (!roofVertexCounts.has(key)) {
      roofVertexCounts.set(key, meshPack3PhysicalAsset(cell.asset, orientation).vertexCount);
    }
    return { cell, raw: roofVertexCounts.get(key) };
  });
}

function ownerPhases({ placements, manual, roof, pack2, pack5, knownRoof }) {
  const phases = [];
  for (const x of phaseOffsets) for (const z of phaseOffsets) {
    const plan = { origin: [x, 20, z], turns: 0 };
    const at = (cell) => cell.map((value, axis) => value + plan.origin[axis]);
    assert.ok(placements.every(cell => physicalCellY(at(cell.at)[1])));
    const manual14Sections = [...Map.groupBy(manual, cell => manual14ChunkKey(at(cell.at)))].map(([section, rows]) => {
      try {
        const { busiestVertices } = validateHearthManual14Budget(rows, plan, at, true);
        return { section, cells: rows.length, busiestVertices };
      } catch (error) {
        return { section, cells: rows.length, refusal: error.message };
      }
    });
    const orderedRoofRows = [...Map.groupBy(knownRoof, ({ cell }) => projectedSection(at(cell.at)))].map(([section, rows]) => ({
      section, vertices: rows.reduce((sum, row) => sum + row.raw, 0),
    }));
    let pack3Refusal = null;
    try {
      if (roof.length) validateHearthRoofBudget({ staticPlacements: roof }, plan, at);
    } catch (error) {
      pack3Refusal = error.message;
    }
    const ownerPeak = cells => Math.max(0, ...[...Map.groupBy(cells, cell => projectedSection(at(cell.at))).values()].map(rows => rows.length));
    phases.push({ origin: plan.origin, manual14Sections,
      pack3PeakRawInput: Math.max(0, ...orderedRoofRows.map(row => row.vertices)),
      pack3AboveRawInputWindow: orderedRoofRows.filter(row => row.vertices > PACK3_RUNTIME_INDEX_INPUT_LIMIT),
      pack3Refusal, pack2PeakCells: ownerPeak(pack2), pack5PeakCells: ownerPeak(pack5) });
  }
  return phases;
}

const results = [];
for (const canonicalId of ids) {
  const source = sources.get(canonicalId);
  assert.ok(source && source.sourceBlob === git('rev-parse', builderHead + ':' + source.sourcePath));
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, source, geometryCache);
  assert.ok(blueprint.modules?.length, canonicalId + ' must use authored original modules');
  const authored = blueprint.modules.flatMap(module => module.cells);
  assert.equal(new Set(authored.map(row => row.slice(0, 3).join(','))).size, authored.length);
  let exact = null;
  let inheritedReceivingRefusal = null;
  try {
    exact = originalModuleStaticPlacements(blueprint, source.version);
    assert.equal(exact.length, authored.length);
  } catch (error) {
    inheritedReceivingRefusal = error.message;
  }
  // A refused receiving row can still have independent source-only owner diagnostics.
  const placements = exact ?? authored.map(([x, y, z, asset, known]) => ({
    at: [x, y, z], asset, orientation: known?.orientation, variant: known?.variant,
  }));
  const owners = Map.groupBy(placements, ({ asset }) => isHearthLiveMaterial(asset) ? 'base' : asset.slice(0, 5));
  const manual = [...(owners.get('pack1') ?? []), ...(owners.get('pack4') ?? [])];
  const roof = owners.get('pack3') ?? [];
  const pack2 = owners.get('pack2') ?? [];
  const pack5 = owners.get('pack5') ?? [];
  assert.ok(manual.length > MANUAL14_MAX_CELLS);
  const knownRoof = roofCellsWithRawCounts(roof);
  const phases = ownerPhases({ placements, manual, roof, pack2, pack5, knownRoof });
  const pack3WithinOwnerCount = roof.length <= PACK3_RUNTIME_LIMIT;
  const pack5WithinOwnerCount = pack5.length <= PACK5_BUILDER_MAX_INSTANCES;
  const noManual14SectionRefusal = phase => !phase.manual14Sections.some(row => row.refusal);
  const separatedSectionCandidates = phases.filter(phase => exact && pack3WithinOwnerCount && pack5WithinOwnerCount &&
    noManual14SectionRefusal(phase) && !phase.pack3Refusal && phase.pack3PeakRawInput <= PACK3_RUNTIME_INDEX_INPUT_LIMIT)
    .map(phase => phase.origin);
  const sourceReport = { canonicalId, sourceVersion: source.version, sourcePath: source.sourcePath, sourceBlob: source.sourceBlob,
    originalJsonSha256: sha(JSON.stringify(blueprint)), archiveRead, authoredCells: authored.length,
    receiverCellCount: exact?.length ?? null, inheritedReceivingRefusal, envelope: blueprint.envelope,
    openings: blueprint.openings, authoredFeatures: blueprint.features, spaces: blueprint.spaces, navigation: blueprint.navigation,
    legacyManual14Overage: manual.length - MANUAL14_MAX_CELLS,
    ownerCounts: Object.fromEntries([...owners].map(([owner, cells]) => [owner, cells.length])),
    pack2StateIds: [...new Set(pack2.map(cell => resolveHearthCell(cell).numericId))].sort((a, b) => a - b),
    pack5Sources: [...Map.groupBy(pack5, ({ asset, variant }) => asset + '/' + (variant ?? 'unresolved'))]
      .map(([source, rows]) => ({ source, cells: rows.length })),
    pack3WithinOwnerCount, pack5WithinOwnerCount,
    minimumSampledWorstPack3RawInput: Math.min(...phases.map(phase => phase.pack3PeakRawInput)),
    manual14PhasesWithoutSectionRefusal: phases.filter(noManual14SectionRefusal).length,
    roofPhasesWithoutSectionRefusal: phases.filter(phase => !phase.pack3Refusal).length,
    separatedSectionCandidates, phases, terrainQualified: false, combinedResidentGpuQualified: false,
    functionalQualified: false, productionQualified: false };
  results.push(sourceReport);
}
const report = {
  scope: 'Stationary source-only screen at sixteen north Y20 alignments. Pack2 and Pack5 report source identity and cell counts only.',
  receiverCodeBase: receivingCode, builderHead, builderTree, rendererWorldCountUnchanged: true,
  combinedWorldsBuilt: 0, results, elapsedMilliseconds: Math.round(performance.now() - started),
};
const gzip = gzipSync(JSON.stringify(report) + '\n', { level: 9 });
await writeFile(reportPath, gzip, { flag: 'wx' });
for (const { canonicalId, inheritedReceivingRefusal, authoredCells, legacyManual14Overage,
  minimumSampledWorstPack3RawInput, manual14PhasesWithoutSectionRefusal, roofPhasesWithoutSectionRefusal,
  separatedSectionCandidates } of results) {
  console.log(JSON.stringify({ canonicalId, inheritedReceivingRefusal, authoredCells, legacyManual14Overage,
    minimumSampledWorstPack3RawInput, manual14PhasesWithoutSectionRefusal, roofPhasesWithoutSectionRefusal,
    separatedSectionCandidates }));
}
console.log(JSON.stringify({ sha256: sha(gzip), elapsedMilliseconds: report.elapsedMilliseconds, cases: results.length }));
