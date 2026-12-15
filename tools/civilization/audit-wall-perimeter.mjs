import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { deriveOriginalWallGateContract, originalPlacedWallGateGroups } from '../../src/civilization/original-wall-gate-assemblies.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,
  WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../../src/world-ascension/aetherwilds-gateway.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt,
  settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { maxSettlementEntranceCuts, maxSettlementTerrainCutDepth } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { maxSettlementFootprintCuts } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...flags] = process.argv.slice(2);
const connectedGalleries = flags.includes('--connected-galleries');
const allCenterPositions = flags.includes('--all-center-positions');
const compareFootprintCuts = flags.includes('--compare-footprint-cuts');
const comparePreparedFootprint = flags.includes('--compare-prepared-footprint');
const generatedSite = flags.find(flag => flag.startsWith('--v52-site='));
const ordinarySite = flags.find(flag => flag.startsWith('--ordinary-site='));
const ordinaryGenerator = flags.find(flag => flag.startsWith('--generator='));
const districtOption = flags.find(flag => flag.startsWith('--ordinary-district='));
const groupOption = flags.find(flag => flag.startsWith('--grouped-wall-evidence='));
const wallOption = flags.find(flag => flag.startsWith('--wall='));
const groupPath = groupOption?.slice('--grouped-wall-evidence='.length);
const wallId = wallOption?.slice('--wall='.length);
const ordinaryIdentity = ordinarySite?.match(/^--ordinary-site=civ:surface-v1:(-?\d+):(-?\d+):(-?\d+)$/)?.slice(1).map(Number);
const nativeGenerator = ordinaryGenerator?.slice('--generator='.length);
const district = districtOption ? Number(districtOption.slice('--ordinary-district='.length)) : 0;
assert.ok(builder && flags.length === new Set(flags).size &&
  flags.every(flag => [generatedSite, ordinarySite, ordinaryGenerator, districtOption, groupOption, wallOption,
    '--connected-galleries', '--all-center-positions', '--compare-footprint-cuts', '--compare-prepared-footprint'].includes(flag)) &&
  Boolean(ordinarySite) === Boolean(ordinaryGenerator) && (!ordinaryGenerator || nativeGenerator) &&
  (!districtOption || ordinarySite && Number.isSafeInteger(district) && district >= 0 && districtOption === '--ordinary-district=' + district) &&
  (!groupOption || ordinarySite && groupPath) &&
  (!wallOption || groupOption && /^r3:city-wall:[a-z-]+:(?:small|medium|large):\d+$/.test(wallId)) &&
  (!ordinarySite || !generatedSite && !connectedGalleries && ordinaryIdentity?.every(Number.isSafeInteger) &&
    ordinaryIdentity[0] === (ordinaryIdentity[0] | 0)) &&
  (!generatedSite || !connectedGalleries && /^--v52-site=-?\d+,-?\d+$/.test(generatedSite)) &&
  (!allCenterPositions || connectedGalleries || generatedSite || ordinarySite) &&
  (!(compareFootprintCuts || comparePreparedFootprint) || ordinarySite && wallOption) &&
  !(compareFootprintCuts && comparePreparedFootprint),
  'Pass the pinned Builder checkout and an existing site scope, with --generator=ID for --ordinary-site=SITE. Use --ordinary-district=N for a retained alternate and --wall=ID with grouped wall evidence to select one original.');
const generator = nativeGenerator ?? (generatedSite ? WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR :
  connectedGalleries ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR);
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const { createWallPlacementContract, planWallPlacement } = await import(pathToFileURL(
  resolve(builder, 'src/building-pool/unified/wall-placement.mjs')));
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const { rows } = await readJson(resolve(builder,
  'docs/building-pool/unified/qualification/session58-medium-walls-placement.json'));
const groupedBytes = groupPath && await readFile(groupPath);
const grouped = groupedBytes && JSON.parse(groupPath.endsWith('.gz') ? gunzipSync(groupedBytes) : groupedBytes);
if (grouped) assert.deepEqual([grouped.builderHead, grouped.builderTree], [builderHead, builderTree]);
const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const distribution = generatedSite || ordinarySite ? null : await readJson(new URL(connectedGalleries ?
  '2026-12-04/civ-v45-site-distribution.json' : '2026-12-04/civ-site-distribution.json', evidence));
if (connectedGalleries) assert.equal(distribution.generator, generator);
const additionalDesertSites = connectedGalleries ? await Promise.all([
  readJson(new URL('2026-12-04/v318-duneclasp-city-native.json', evidence)),
  readJson(new URL('2026-12-10/v390-seed42-reviewed-catalog.json', evidence)),
]) : [];
for (const { scope } of additionalDesertSites) assert.equal(scope.generator, generator);
const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const offsets = Array.from({ length: 13 }, (_, i) => (i - 6) * 8);
const coreOffsets = connectedGalleries || generatedSite || ordinarySite ? Array.from({ length: 33 }, (_, i) => i - 16) : [];
const centers = offsets.flatMap(dz => offsets.map(dx => [dx, dz]));
for (const dz of coreOffsets) for (const dx of coreOffsets) if (dx % 8 || dz % 8) centers.push([dx, dz]);
const bearingByWorld = new WeakMap();

let selected;
if (generatedSite) {
  const [rx, rz] = generatedSite.slice('--v52-site='.length).split(',').map(Number);
  const seed = GENERATED_AETHERWILDS_GATEWAY_SEED;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = discoverSettlementSite(world, rx, rz);
  assert.equal(site?.classification, 'city', 'The selected v52 region must have a native city');
  selected = { site, world };
}
if (ordinaryIdentity) {
  const [seed, rx, rz] = ordinaryIdentity;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = discoverProceduralSettlementSite(world, rx, rz, district);
  assert.equal(site?.classification, 'city', 'The selected ordinary region must have a native City');
  assert.equal(site.id, ordinarySite.slice('--ordinary-site='.length));
  selected = { site, world };
}

// Spread early reads around the perimeter, then check every remaining original
// foundation column before invoking the more expensive clearance planner.
function orderedContacts(points) {
  const priority = [0];
  const nearest = new Float64Array(points.length).fill(Infinity);
  while (priority.length < Math.min(24, points.length)) {
    const [x, z] = points[priority.at(-1)];
    for (const [i, [px, pz]] of points.entries()) {
      nearest[i] = Math.min(nearest[i], (x - px) ** 2 + (z - pz) ** 2);
    }
    let next = 0;
    for (let i = 1; i < nearest.length; i++) if (nearest[i] > nearest[next]) next = i;
    priority.push(next);
  }
  const prioritized = new Set(priority);
  return [...priority.map(i => points[i]), ...points.filter((_, i) => !prioritized.has(i))];
}

function orient(x, z, width, depth, turns) {
  switch (turns) {
    case 1: return [depth - z - 1, x];
    case 2: return [width - x - 1, depth - z - 1];
    case 3: return [z, width - x - 1];
    default: return [x, z];
  }
}

// A lowering-only level terrace must clear every contact down to the lowest
// bearing. Each partial sum is already a lower bound on the final excavation.
function measureCutLowerBound(contacts, surfaceAt, maxCells, maxColumnDepth) {
  let lowest = Infinity, highest = -Infinity, sum = 0, count = 0;
  for (const [x, z] of contacts) {
    const surface = surfaceAt(x, z);
    if (!surface) return { refusal: 'missing-bearing' };
    lowest = Math.min(lowest, surface.topY);
    highest = Math.max(highest, surface.topY);
    if (highest - lowest > maxColumnDepth) return { refusal: 'cut-depth-lower-bound' };
    sum += surface.topY;
    count++;
    const cells = sum - count * lowest;
    if (cells > maxCells) return { refusal: 'cut-count-lower-bound' };
  }
  return { topY: lowest, cells: sum - count * lowest };
}

function survey(world, site, contract, kind) {
  const completeOffsets = allCenterPositions && Array.from({ length: 2 * site.radius + 1 }, (_, index) => index - site.radius);
  const candidateCenters = completeOffsets ? completeOffsets.flatMap(z => completeOffsets.map(x => [x, z])) : centers;
  const [width, , depth] = contract.placement.dimensions;
  const [cx, , cz] = site.center;
  const contacts = orderedContacts(contract.placement.foundations);
  if (comparePreparedFootprint) assert.deepEqual([
    contract.placement.maxSurfaceRise, contract.placement.maxFoundationDepth, contract.placement.maxFoundationCells,
  ], [0, 1, contacts.length], 'Prepared-footprint bound requires a flat wall with one footing per contact');
  const surfaces = new Map(), refusals = {};
  if (!bearingByWorld.has(world)) bearingByWorld.set(world, new Map());
  const bearing = bearingByWorld.get(world);
  let attempted = 0, flat = 0, nativeColumnReads = 0, reusedBearingReads = 0;
  let candidate;
  const cutComparison = compareFootprintCuts || comparePreparedFootprint ? {
    maxCells: Math.min(comparePreparedFootprint ? maxSettlementFootprintCuts : maxSettlementEntranceCuts,
      contract.placement.maxFoundationCells),
    maxColumnDepth: maxSettlementTerrainCutDepth, tested: 0, refusals: {}, belowBounds: 0, firstBelowBounds: null,
    ...(comparePreparedFootprint && { mixedFillLeavesNoOriginalFooting: true, raisedNonflatMinimum: contacts.length + 1 }),
  } : null;
  function surfaceAt(x, z) {
    const key = x + ',' + z;
    if (!surfaces.has(key)) {
      const matchingBiome = settlementBiomeAt(x, z, world.seed) === site.biome;
      if (matchingBiome && !bearing.has(key)) {
        bearing.set(key, readSettlementBearingColumn(world, x, z));
        nativeColumnReads++;
      } else if (matchingBiome) reusedBearingReads++;
      const surface = matchingBiome ? bearing.get(key) : null;
      surfaces.set(key, surface && !surface.water ? { ...surface, kind, bearing: true } : null);
    }
    return surfaces.get(key);
  }
  function isClear({ min: [x0, y0, z0], max: [x1, y1, z1] }) {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      for (let y = y0; y < y1; y++) {
        if (world.get(x, y, z) !== BLOCK.AIR || settlementCellProtected(world, x, y, z)) return false;
      }
    }
    return true;
  }
  function canUseEntrance({ at: [x, y, z], facing }) {
    const [dx, dz] = directions[facing], route = [];
    let previous = y;
    for (let step = 1; step <= 10; step++) {
      const ax = x + step * dx, az = z + step * dz;
      const surface = surfaceAt(ax, az);
      if (!surface || Math.abs(surface.topY + 1 - previous) > 1) return false;
      previous = surface.topY + 1;
      route.push({ x: ax, feet: previous, z: az });
    }
    return traverseRetainedDescent(world, route).ok && traverseRetainedDescent(world, route.toReversed()).ok;
  }

  search: for (const turns of contract.placement.orientations) {
    const placed = contacts.map(([x, z]) => orient(x, z, width, depth, turns));
    const [extentX, extentZ] = turns % 2 ? [depth, width] : [width, depth];
    for (const [dx, dz] of candidateCenters) {
      const ox = cx + dx - Math.floor(extentX / 2), oz = cz + dz - Math.floor(extentZ / 2);
      attempted++;
      let top, reason;
      for (const [x, z] of placed) {
        const surface = surfaceAt(ox + x, oz + z);
        if (!surface) { reason = 'surface'; break; }
        if (top !== undefined && surface.topY !== top) { reason = 'surface-rise'; break; }
        top = surface.topY;
      }
      if (!reason) {
        flat++;
        const origin = [ox, top + 1, oz];
        const plan = planWallPlacement(contract, { origin, turns }, {
          surfaceAt, isClear, canUseEntrance, canConnectRoad: canUseEntrance,
        });
        if (plan.ok) {
          candidate = { origin, turns, entrances: plan.entrances.length, fillCells: plan.foundationCells,
            ...(wallOption && { entranceAnchors: plan.entrances.map(({ at, facing, openingId }) => ({ at, facing, openingId })) }) };
          break search;
        }
        reason = plan.reason;
      }
      refusals[reason] = (refusals[reason] ?? 0) + 1;
      if (cutComparison && reason === 'surface-rise') {
        cutComparison.tested++;
        const result = measureCutLowerBound(placed, (x, z) => surfaceAt(ox + x, oz + z),
          cutComparison.maxCells, cutComparison.maxColumnDepth);
        if (result.refusal) cutComparison.refusals[result.refusal] = (cutComparison.refusals[result.refusal] ?? 0) + 1;
        else {
          cutComparison.belowBounds++;
          cutComparison.firstBelowBounds ??= { origin: [ox, result.topY + 1, oz], turns, minimumCuts: result.cells };
        }
      }
    }
  }
  return { attempted, flat, ...(allCenterPositions ? { centerWindowRadius: site.radius } : {}),
    ...(compareFootprintCuts && { contactOnlyLoweringComparison: cutComparison }),
    ...(comparePreparedFootprint && { preparedContactLowerBound: cutComparison }),
    distinctColumnReads: surfaces.size, nativeColumnReads, reusedBearingReads, refusals, candidate: candidate ?? null };
}

const results = [];
const archivedCriteria = new Map(rows.map(row => [row.canonicalId, row.criteria]));
const contracts = grouped ? grouped.results.filter(row => ['existing-authored-assembly', 'native-gate-geometry'].includes(row.state))
  .map(({ canonicalId, sourceVersion }) => ({ canonicalId, sourceVersion, criteria: archivedCriteria.get(canonicalId) })) : rows;
const started = performance.now();
for (const { canonicalId, sourceVersion, criteria: archived } of contracts) {
  if (wallId && canonicalId !== wallId) continue;
  if (selected && inherited.get(canonicalId)?.biome !== selected.site.biome) continue;
  const { blueprint: original, entry } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  const source = sources.get(canonicalId);
  assert.equal(source.version, sourceVersion);
  authenticatePinnedBlueprint(original, source);
  const assembly = !original.gateAssemblies && deriveOriginalWallGateContract(original);
  const blueprint = assembly ? { ...original, gateAssemblies: assembly.assemblies } : original;
  const criteria = archived ?? { sourceVersion, orientations: [0, 1, 2, 3], surfaceKinds: [entry.biome],
    maxFoundationDepth: 1, maxSurfaceRise: 0, maxFoundationCells: original.modules
      .filter(({ role }) => role === 'foundation').reduce((count, { cells }) => count + cells.length, 0) };
  assert.equal(criteria.maxSurfaceRise, 0);
  if (!grouped) assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion }), null);
  const contract = createWallPlacementContract(blueprint, criteria);
  const [kind] = contract.placement.surfaceKinds;
  const cases = [];
  const sites = selected ? [selected.site.id] : distribution.firstWitnesses[entry.biome + '/city'].map(({ id }) => id);
  if (!selected && entry.biome === 'desert') sites.push(...additionalDesertSites.map(record => record.scope.site));
  for (const id of new Set(sites)) {
    const [, , seed, rx, rz] = id.split(':').map(Number);
    const world = selected?.world ?? new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
    const prior = world.save();
    const site = selected?.site ?? discoverSettlementSite(world, rx, rz);
    if (!site) cases.push({ id, seed, result: 'city-site-refused-by-current-profile' });
    else {
      assert.equal(site.id, id);
      assert.equal(site.biome, entry.biome);
      assert.equal(site.classification, 'city');
      const result = survey(world, site, contract, kind);
      if (wallOption && result.candidate) {
        const { origin, turns } = result.candidate;
        result.candidate.gates = originalPlacedWallGateGroups(blueprint, { canonicalId, origin, turns });
        assert.ok(result.candidate.gates?.length, 'The physical wall has no original gate binding');
      }
      cases.push({ id, seed, center: site.center, ...result });
    }
    assert.deepEqual(world.save(), prior);
  }
  results.push({ canonicalId, sourceVersion, dimensions: contract.placement.dimensions,
    contacts: contract.placement.foundations.length, criteria,
    ...(grouped && { criteriaBasis: archived ? 'frozen original' : 'bounded flat bearing comparison' }), cases });
}
assert.ok(results.length, 'There is no original wall source for this biome');
console.log(JSON.stringify({ builderHead, builderTree, generator,
  ...(districtOption && { ordinaryDistrict: district }),
  ...(grouped && { groupedEvidenceSha256: createHash('sha256').update(groupedBytes).digest('hex'),
    geometryReads: results.length, milliseconds: Math.round(performance.now() - started), productionQualified: false }),
  ...(allCenterPositions ? { allCenterPositions: true } : { offsets,
    ...(coreOffsets.length ? { coreOffsets, centersPerOrientation: centers.length } : {}) }), results }, null, 2));
