import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../../src/world-ascension/aetherwilds-gateway.mjs';
import { discoverProceduralSettlementSite, discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt,
  settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...flags] = process.argv.slice(2);
const connectedGalleries = flags.includes('--connected-galleries');
const allCenterPositions = flags.includes('--all-center-positions');
const outerDistrict = flags.includes('--outer-district');
const regionalLarge = flags.includes('--regional-large');
const authoredLarge = flags.includes('--authored-large');
const biomePrefilter = flags.includes('--biome-prefilter');
const qualifyBiomeMatches = flags.includes('--qualify-biome-matches');
const archiveFlag = flags.find(flag => flag.startsWith('--archive='));
const archive = archiveFlag?.slice('--archive='.length);
const generatedSite = flags.find(flag => /^--v(?:52|55)-site=/.test(flag));
const currentAlpha = generatedSite?.startsWith('--v55-site=');
const mountainFlag = flags.find(flag => /^--derive-mountain-medium=[1-3]$/.test(flag));
const siteMediumFlag = flags.find(flag => /^--derive-site-medium=(?:[1-3]|all)$/.test(flag));
const derivedWallFlag = mountainFlag ?? siteMediumFlag;
assert.ok(builder && flags.length === new Set(flags).size &&
  flags.every(flag => flag === generatedSite || flag === derivedWallFlag || flag === archiveFlag ||
    ['--connected-galleries', '--all-center-positions', '--outer-district', '--regional-large', '--authored-large', '--biome-prefilter',
      '--qualify-biome-matches'].includes(flag)) &&
  (!derivedWallFlag || currentAlpha) &&
  (!(regionalLarge || authoredLarge) || currentAlpha && !derivedWallFlag && !(regionalLarge && authoredLarge)) &&
  (!(biomePrefilter || qualifyBiomeMatches) || currentAlpha && !(biomePrefilter && qualifyBiomeMatches)) &&
  (!archiveFlag || archive && (regionalLarge || authoredLarge)) &&
  (!generatedSite || !connectedGalleries && (currentAlpha ? /^--v55-site=-?\d+,-?\d+,-?\d+$/ : /^--v52-site=-?\d+,-?\d+$/).test(generatedSite)) &&
  (!allCenterPositions || !outerDistrict && (connectedGalleries || generatedSite)) && (!outerDistrict || generatedSite),
  'Pass the pinned Builder checkout with --connected-galleries, --v52-site=X,Z or --v55-site=SEED,X,Z. Use --all-center-positions or --outer-district where applicable. Use --derive-site-medium=1, 2, 3 or all to screen original walls with the existing medium-wall support rules. Use --regional-large for Shalegate or Reedcross, or --authored-large for the original Duneclasp or Alderroot dry-run contract. Add --archive=DIR to read either large wall from a verified archive. On v55, --biome-prefilter counts footprints with all footings in the native biome and --qualify-biome-matches runs native placement checks on those footprints.');
const generator = currentAlpha ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR :
  generatedSite ? WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR :
  connectedGalleries ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : WORLD_ASCENSION_PEAKS_ATLAS_GENERATOR;
const { builderHead, inherited, readSourceBlob } = await openPinnedBuilderSources(builder);
const { createWallPlacementContract, planWallPlacement } = await import(pathToFileURL(
  resolve(builder, 'src/building-pool/unified/wall-placement.mjs')));
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const placementEvidence = readSourceBlob('docs/building-pool/unified/qualification/' +
  (authoredLarge ? 'large-city-wall-placement-contract.json' :
    regionalLarge ? 'regional-city-wall-placement.json' : 'session58-medium-walls-placement.json'));
const { rows, dryRuns } = JSON.parse(placementEvidence);
const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const distribution = generatedSite ? null : await readJson(new URL(connectedGalleries ?
  '2026-12-04/civ-v45-site-distribution.json' : '2026-12-04/civ-site-distribution.json', evidence));
if (connectedGalleries) assert.equal(distribution.generator, generator);
const additionalDesertSites = connectedGalleries ? await Promise.all([
  readJson(new URL('2026-12-04/v318-duneclasp-city-native.json', evidence)),
  readJson(new URL('2026-12-10/v390-seed42-reviewed-catalog.json', evidence)),
]) : [];
for (const { scope } of additionalDesertSites) assert.equal(scope.generator, generator);
const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const offsets = Array.from({ length: 13 }, (_, i) => (i - 6) * 8);
const coreOffsets = connectedGalleries || generatedSite ? Array.from({ length: 33 }, (_, i) => i - 16) : [];
const centers = offsets.flatMap(dz => offsets.map(dx => [dx, dz]));
for (const dz of coreOffsets) for (const dx of coreOffsets) if (dx % 8 || dz % 8) centers.push([dx, dz]);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

let selected;
if (generatedSite) {
  const coordinates = generatedSite.slice(generatedSite.indexOf('=') + 1).split(',').map(Number);
  const [seed, rx, rz] = currentAlpha ? coordinates : [GENERATED_AETHERWILDS_GATEWAY_SEED, ...coordinates];
  assert.equal(seed, seed | 0, 'Expected a signed native world seed');
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const site = (currentAlpha ? discoverProceduralSettlementSite : discoverSettlementSite)(world, rx, rz);
  assert.equal(site?.classification, 'city', 'The selected region must have a native city');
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

function countBiomeFootprints(seed, site, placement, contacts, centers, onMatch) {
  const [cx, , cz] = site.center, [width, , depth] = placement.dimensions;
  const half = Math.floor(Math.max(width, depth) / 2);
  const minX = cx + Math.min(...centers.map(([x]) => x)) - half;
  const minZ = cz + Math.min(...centers.map(([, z]) => z)) - half;
  const maxX = cx + Math.max(...centers.map(([x]) => x)) + half;
  const maxZ = cz + Math.max(...centers.map(([, z]) => z)) + half;
  const spanX = maxX - minX + 1;
  const columns = new Uint8Array(spanX * (maxZ - minZ + 1));
  let checked = 0;
  const standsInBiome = (x, z) => {
    const index = x - minX + (z - minZ) * spanX;
    if (!columns[index]) {
      columns[index] = settlementBiomeAt(x, z, seed) === site.biome ? 1 : 2;
      checked++;
    }
    return columns[index] === 1;
  };
  let matchingBiome = 0, firstMatchingPose;
  for (const turns of placement.orientations) {
    const placed = contacts.map(([x, z]) => orient(x, z, width, depth, turns));
    const [extentX, extentZ] = turns % 2 ? [depth, width] : [width, depth];
    for (const [dx, dz] of centers) {
      const x = cx + dx - Math.floor(extentX / 2), z = cz + dz - Math.floor(extentZ / 2);
      if (!placed.every(([a, b]) => standsInBiome(x + a, z + b))) continue;
      matchingBiome++;
      firstMatchingPose ??= { originXZ: [x, z], turns };
      onMatch?.(x, z, turns);
    }
  }
  return { attempted: centers.length * placement.orientations.length, matchingBiome,
    firstMatchingPose: firstMatchingPose ?? null, biomeColumnsChecked: checked };
}

function survey(world, site, contract, kind) {
  const completeOffsets = allCenterPositions && Array.from({ length: 2 * site.radius + 1 }, (_, index) => index - site.radius);
  const outerStride = 8, outerRadius = site.radius * 4;
  const outerOffsets = outerDistrict && Array.from({ length: 2 * outerRadius / outerStride + 1 },
    (_, index) => index * outerStride - outerRadius);
  const candidateCenters = completeOffsets ? completeOffsets.flatMap(z => completeOffsets.map(x => [x, z])) :
    outerOffsets ? outerOffsets.flatMap(z => outerOffsets.filter(x => Math.max(Math.abs(x), Math.abs(z)) > site.radius)
      .map(x => [x, z])) : centers;
  const [width, , depth] = contract.placement.dimensions;
  const [cx, , cz] = site.center;
  const contacts = orderedContacts(contract.placement.foundations);
  if (biomePrefilter) return countBiomeFootprints(world.seed, site, contract.placement, contacts, candidateCenters);
  const inBiome = qualifyBiomeMatches ? new Set() : null;
  const biomeScreen = inBiome && countBiomeFootprints(world.seed, site, contract.placement, contacts, candidateCenters,
    (x, z, turns) => inBiome.add([x, z, turns].join(',')));
  const surfaces = new Map(), refusals = {};
  let attempted = 0, flat = 0;
  let candidate;
  function surfaceAt(x, z) {
    const key = x + ',' + z;
    if (!surfaces.has(key)) {
      const surface = settlementBiomeAt(x, z, world.seed) === site.biome
        ? readSettlementBearingColumn(world, x, z) : null;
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
      if (inBiome && !inBiome.has([ox, oz, turns].join(','))) continue;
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
          candidate = { origin, turns, entrances: plan.entrances.length, fillCells: plan.foundationCells };
          break search;
        }
        reason = plan.reason;
      }
      refusals[reason] = (refusals[reason] ?? 0) + 1;
    }
  }
  return { attempted, flat, ...(allCenterPositions ? { centerWindowRadius: site.radius } : {}),
    ...(outerDistrict ? { outerDistrict: { innerRadiusExcluded: site.radius, outerRadius, stride: outerStride } } : {}),
    ...(biomeScreen ? { biomeScreen } : {}),
    distinctColumnReads: surfaces.size, refusals, candidate: candidate ?? null };
}

let wallRows = authoredLarge ? dryRuns.filter(row => row.turns === 0) : rows;
if (derivedWallFlag) {
  const { biome } = selected.site;
  if (mountainFlag) assert.equal(biome, 'mountain');
  const variant = derivedWallFlag.split('=')[1];
  const variants = variant === 'all' ? ['1', '2', '3'] : [variant];
  const { orientations, maxFoundationDepth, maxSurfaceRise } = rows[0].criteria;
  assert.ok(rows.every(({ criteria }) => criteria.maxFoundationDepth === maxFoundationDepth &&
    criteria.maxSurfaceRise === maxSurfaceRise && JSON.stringify(criteria.orientations) === JSON.stringify(orientations)));
  wallRows = [];
  for (const number of variants) {
    const canonicalId = 'r3:city-wall:' + biome + ':medium:' + number;
    const entry = inherited.get(canonicalId);
    assert.equal(entry?.biome, biome);
    const { sourceVersion } = entry;
    const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
    const maxFoundationCells = blueprint.modules.filter(group => group.role === 'foundation')
      .reduce((count, group) => count + group.cells.length, 0);
    wallRows.push({ canonicalId, sourceVersion, criteria: { sourceVersion, orientations, surfaceKinds: [biome],
      maxFoundationDepth, maxFoundationCells, maxSurfaceRise }, blueprint });
  }
}
const results = [];
for (const { canonicalId, sourceVersion, criteria: recordedCriteria, blueprint: scannedSource } of wallRows) {
  if (selected && inherited.get(canonicalId)?.biome !== selected.site.biome) continue;
  const encoded = archive && await readFile(resolve(archive, sourceVersion + '.json'));
  if (encoded) assert.equal(createHash('sha256').update(encoded).digest('hex'), sourceVersion);
  const provided = scannedSource ?? (encoded ? JSON.parse(encoded) : null);
  const { blueprint, entry } = provided ? { blueprint: provided, entry: inherited.get(canonicalId) } :
    await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(entry?.sourceVersion, sourceVersion);
  assert.equal(digest(blueprint), sourceVersion);
  let criteria = recordedCriteria;
  if (authoredLarge) {
    const originalRuns = dryRuns.filter(row => row.canonicalId === canonicalId);
    assert.deepEqual(originalRuns.map(row => row.turns), [0, 1, 2, 3]);
    const maxFoundationCells = blueprint.modules.find(row => row.role === 'foundation').cells.length;
    assert.ok(originalRuns.every(row => row.sourceVersion === sourceVersion && row.foundationCells === maxFoundationCells));
    criteria = { sourceVersion, orientations: originalRuns.map(row => row.turns), surfaceKinds: [entry.biome],
      maxFoundationDepth: 1, maxFoundationCells, maxSurfaceRise: 0 };
  }
  assert.equal(criteria.maxSurfaceRise, 0);
  assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion }), null);
  if (scannedSource && !Array.isArray(blueprint.gateAssemblies)) {
    results.push({ canonicalId, sourceVersion, criteria, state: 'authored-gate-assemblies-missing',
      declaredOpenings: blueprint.openings.length, site: selected.site.id, originalSavePreserved: true });
    continue;
  }
  const contract = createWallPlacementContract(blueprint, criteria);
  if (regionalLarge || authoredLarge) {
    assert.deepEqual(blueprint.gateAssemblies.map(gate => gate.openingId).sort(), blueprint.openings.map(gate => gate.id).sort());
    assert.ok(blueprint.gateAssemblies.every(gate => gate.cells.length && gate.defaultState.open));
  }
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
      cases.push({ id, seed, center: site.center, ...survey(world, site, contract, kind) });
    }
    assert.deepEqual(world.save(), prior);
  }
  results.push({ canonicalId, sourceVersion, dimensions: contract.placement.dimensions,
    contacts: contract.placement.foundations.length, criteria,
    ...(regionalLarge || authoredLarge ? { authoredGateAssemblies: blueprint.gateAssemblies.length } : {}), cases });
}
assert.ok(results.length, 'There is no matching wall placement contract for this biome');
console.log(JSON.stringify({ builderHead, generator, ...(derivedWallFlag ? { technicalScreen: 'derived-from-original-' + selected.site.biome + '-geometry' } : {}),
  ...(regionalLarge ? { regionalLarge: true, placementEvidenceSha256: createHash('sha256').update(placementEvidence).digest('hex') } : {}),
  ...(authoredLarge ? { authoredLarge: true, placementEvidenceSha256: createHash('sha256').update(placementEvidence).digest('hex') } : {}),
  ...(archive ? { archivedPayloadVerified: true } : {}),
  ...(biomePrefilter ? { evidenceKind: 'wall-footing-biome-prefilter', productionAdmitted: false } : {}),
  ...(outerDistrict ? { outerDistrict: true } : allCenterPositions ? { allCenterPositions: true } : { offsets,
    ...(coreOffsets.length ? { coreOffsets, centersPerOrientation: centers.length } : {}) }), results }, null, 2));
