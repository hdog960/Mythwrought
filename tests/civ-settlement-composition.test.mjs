import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { MANUAL14_MAX_CELLS } from '../src/builder-assets/manual14-layer.mjs';
import { PACK3_RUNTIME_LIMIT, Pack3ChunkBudgetExceeded } from '../src/builder-assets/pack3-runtime.mjs';
import { commitExploredSettlement } from '../src/civilization/ordinary-settlement-generation.mjs';
import { createHearthRoofScreen, housePositions, validateHearthRoofBudget } from '../src/civilization/hearth-materializer.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
import { createCityPlotBudgetScreen } from '../src/civilization/settlement-materializer.mjs';
import { describeOrdinarySettlementLocation, enableOrdinarySettlementSlot, readOrdinarySettlementIndex,
  storeOrdinarySettlementLocation } from '../src/civilization/ordinary-settlement-index.mjs';
import { villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { inspectSettlementCatalogCapacity, openSettlementCatalogOffer,
  originalSettlementBuildingCount } from '../src/civilization/settlement-catalog-offer.mjs';
import { createIndexedFoundationScreen, createSettlementBearingTerrainReader, scanVillageBearingTerrain,
  screenIndexedFoundation } from '../src/civilization/settlement-foundation-centers.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { createPlotClearanceCache } from '../src/civilization/village-plot.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { screenRoadFooting } from '../tools/civilization/rank-road-ready-parcels.mjs';

const site = { id: 'civ:surface-v1:180:4:-2', biome: 'temperate', classification: 'village' };
const sourceVersion = 'd'.repeat(64);

test('overlapping plot checks reuse exact air and obstruction evidence within the terrain revision', () => {
  const reads = [], protections = [];
  let obstruction = 12;
  const world = {
    get(x, y, z) { reads.push([x, y, z]); return y === obstruction ? BLOCK.STONE : BLOCK.AIR; },
    edits: new Map(),
    naturalUnderworldCutAt(x, y, z) { protections.push([x, y, z]); return y === 17; },
    environmentCaves: { get: () => undefined },
  };
  const clearance = createPlotClearanceCache(world);
  assert.equal(clearance.isColumnClear(2, 3, 8, 12), true);
  assert.equal(clearance.isColumnClear(2, 3, 10, 15), false);
  assert.equal(clearance.isColumnClear(2, 3, 9, 14), false);
  assert.equal(clearance.isColumnClear(2, 3, 11, 12), true);
  assert.equal(clearance.isColumnClear(2, 3, 15, 19), false);
  assert.equal(clearance.isColumnClear(2, 3, 16, 18), false);
  assert.equal(clearance.isColumnClear(2, 3, 13, 16), true);
  assert.equal(clearance.isColumnClear(2, 3, 14, 17), true);
  assert.deepEqual(reads.map(([, y]) => y), [8, 9, 10, 11, 12, 15, 16, 17, 13, 14, 15, 16]);
  assert.deepEqual(protections.map(([, y]) => y), [8, 9, 10, 11, 15, 16, 17, 13, 14, 15, 16]);
  obstruction = 9;
  clearance.clear();
  assert.equal(clearance.isColumnClear(2, 3, 8, 12), false);
});

test('the placement roof screen preserves the original institution footprint and roof facing', async () => {
  const entry = { canonicalId: 'r4:civic-hall:desert:medium:01', sourceVersion };
  const roof = { at: [3, 8, 2], facing: 'east', asset: 'pack3:023' };
  const blueprint = { id: entry.canonicalId, schema: 'mythwrought.building-pool.roadmap-4.v1', type: 'civic-hall',
    biome: 'desert', bounds: [16, 10, 16], openings: [{ at: [3, 1, 0], kind: 'entrance', facing: 'south' }],
    dependencies: [], navigation: [], cells: [roof] };
  const { overlay } = originalInstitutionPlacement(blueprint, sourceVersion);
  const catalog = { async loadBlueprint(id, scope) {
    assert.equal(id, entry.canonicalId);
    assert.deepEqual(scope, { settlement: 'city', version: sourceVersion });
    return blueprint;
  } };
  const screening = createHearthRoofScreen(catalog, () => assert.fail('Institution must use its original placement owner'));
  await screening.preparePlot(entry, { classification: 'city' });
  for (const [turns, facing] of ['north', 'east', 'south', 'west'].entries()) {
    const plan = { origin: [4, 9, 17], turns, entrances: [{ facing }] };
    assert.doesNotThrow(() => validateHearthRoofBudget(overlay, plan, housePositions(overlay, plan).at));
    assert.equal(screening.verifyPlot(entry, { plan }), true);
  }

  const dense = { ...entry };
  blueprint.cells = Array.from({ length: 180 }, (_, index) =>
    ({ ...roof, at: [index % 15, 8, Math.floor(index / 15)] }));
  await screening.preparePlot(dense, { classification: 'city' });
  const plan = { origin: [0, 9, 16], turns: 0, entrances: [{ facing: 'north' }] };
  assert.throws(() => {
    const { overlay } = originalInstitutionPlacement(blueprint, sourceVersion);
    validateHearthRoofBudget(overlay, plan, housePositions(overlay, plan).at);
  }, Pack3ChunkBudgetExceeded);
  assert.equal(screening.verifyPlot(dense, { plan }), false);
});

test('a roof above the seed-wide Pack 3 cap refuses every pose without requiring a section check', async () => {
  const entry = { canonicalId: 'r1:house:temperate:large:050', sourceVersion };
  const blueprint = { id: entry.canonicalId, footprint: { width: 1280, depth: 1280 } };
  let count = 5080;
  const catalog = { async loadBlueprint() { return blueprint; } };
  const screening = createHearthRoofScreen(catalog, original => ({ original,
    staticPlacements: Array.from({ length: count }, (_, i) => ({
      at: [16 * (i % 80), 0, 16 * Math.floor(i / 80)], asset: 'pack3:023', orientation: 0,
    })),
  }));
  await screening.preparePlot(entry, site);
  for (const [origin, turns] of [[[0, 18, 0], 0], [[-5, 45, -19], 3]])
    assert.equal(screening.verifyPose(entry, { origin, turns }), false);

  count = PACK3_RUNTIME_LIMIT;
  const boundary = { ...entry };
  await screening.preparePlot(boundary, site);
  assert.equal(screening.verifyPose(boundary, { origin: [0, 18, 0], turns: 0 }), true);
});

test('roof budget reuse keeps distinct native section crossings', async () => {
  const entry = { canonicalId: 'r1:house:temperate:small:001', sourceVersion };
  const blueprint = { id: entry.canonicalId, footprint: { width: 10, depth: 10 } };
  const cells = Array.from({ length: 200 }, (_, i) => ({
    at: [i % 10, Math.floor(i / 100), Math.floor(i % 100 / 10)],
    asset: 'pack3:023', orientation: 0,
  }));
  const screen = createHearthRoofScreen({ async loadBlueprint() { return blueprint; } },
    original => ({ original, staticPlacements: cells }));
  await screen.preparePlot(entry, site);
  const refused = 'pack3-section-budget';
  for (const [height, result] of [[-6, refused], [-5, refused], [-4, true], [-3, refused], [18, refused],
    [19, true], [20, refused], [21, refused], [19, true], [-4, true]]) {
    assert.equal(screen.screenPose(entry, { origin: [-32, height, -16], turns: 0 }), result);
  }
});

test('the City module screen checks exact section fit only within the seed-wide Manual 1/4 cap', async () => {
  const entry = { canonicalId: 'r3:blacksmith:desert:large:050', sourceVersion };
  const city = { ...site, biome: 'desert', classification: 'city' };
  let count = MANUAL14_MAX_CELLS + 1;
  const catalog = { async loadBlueprint(id) {
    return { id, type: 'blacksmith', envelope: { width: 1024, depth: 1024 }, modules: [{
      cells: Array.from({ length: count }, (_, i) => [16 * (i % 64), 0, 16 * Math.floor(i / 64), 'pack1:001']),
    }] };
  } };
  const screening = createCityPlotBudgetScreen(catalog, () => assert.fail('Module must use its original placement owner'));
  const plan = { origin: [0, 18, 0], turns: 0 };
  await screening.preparePlot(entry, city);
  assert.equal(screening.verifyPlot(entry, { plan }), false);

  count = MANUAL14_MAX_CELLS;
  const boundary = { ...entry };
  await screening.preparePlot(boundary, city);
  assert.equal(screening.verifyPlot(boundary, { plan }), true);
});

test('an original City wall refuses invariant material or Pack 3 count before any terrain pose', async () => {
  const city = { ...site, classification: 'city' };
  const material = { canonicalId: 'r3:city-wall:desert:small:1', sourceVersion };
  const capacity = { canonicalId: 'r3:city-wall:temperate:small:1', sourceVersion };
  const boundary = { canonicalId: 'r3:city-wall:temperate:small:2', sourceVersion };
  let reads = 0;
  const catalog = { async loadBlueprint(id) {
    reads++;
    let cells;
    if (id === material.canonicalId) cells = [[0, 1, 0, 'pack5:002']];
    else {
      const size = id === capacity.canonicalId ? PACK3_RUNTIME_LIMIT + 1 : PACK3_RUNTIME_LIMIT;
      cells = Array.from({ length: size }, (_, x) => [x, 1, 0, 'pack3:019']);
    }
    return { id, type: 'city-wall', envelope: { width: cells.length, height: 2, depth: 1 }, modules: [{ cells }] };
  } };
  const screen = createCityPlotBudgetScreen(catalog, () => assert.fail('Walls retain their original owner'));
  assert.deepEqual(await screen.preparePlot(material, city), { sourceRefusal: 'original-wall-material' });
  assert.deepEqual(await screen.preparePlot(capacity, city), { sourceRefusal: 'original-wall-pack3-capacity' });
  assert.deepEqual(await screen.preparePlot(capacity, city), { sourceRefusal: 'original-wall-pack3-capacity' });
  assert.equal(await screen.preparePlot(boundary, city), undefined);
  assert.equal(reads, 3);
  assert.equal(screen.verifyPose(material, { origin: [0, 5, 0], turns: 0 }), false);
  assert.equal(screen.verifyPose(capacity, { origin: [160, 15, 0], turns: 3 }), false);
});

test('original building counts are available independently of catalog and terrain capacity', () => {
  const forest = { id: 'civ:surface-v1:17666723:-1:-1', biome: 'enchanted-forest', classification: 'village' };
  const catalog = { query: () => [], get: () => null, planPlacement: () => null };
  assert.equal(originalSettlementBuildingCount(forest), 8);
  assert.deepEqual(openSettlementCatalogOffer({ catalog, site: forest, isGeographicallyEligible: () => true,
    preserveBuildingCount: true }), { ok: false, state: 'insufficient-eligible-buildings', eligible: 0, minimum: 6, selectedCount: 8 });
  assert.equal(originalSettlementBuildingCount({ id: 'civ:surface-v1:1775983142:13:-2', classification: 'city' }), 20);
  assert.equal(originalSettlementBuildingCount({ ...forest, classification: 'city' }), undefined);
  assert.equal(originalSettlementBuildingCount({ ...forest, id: 'civ:surface-v1:017666723:-1:-1' }), undefined);
});

test('indexed bearing refuses impossible rotated Town plots and leaves exact owner checks for the rest', () => {
  const world = { seed: 1775983142 }, town = { biome: 'desert', center: [1179, 11, 1925] };
  const [x, , z] = town.center;
  const index = read => {
    const scan = scanVillageBearingTerrain(world, town, read, () => true, 5);
    let step = scan.next();
    while (!step.done) step = scan.next();
    return step.value;
  };
  const contract = { dimensions: [3, 4, 2], setbacks: 1, foundations: [[0, 0], [2, 0]],
    maxFoundationDepth: 3, maxSurfaceRise: 2, maxFoundationCells: 4 };
  const flat = index(() => ({ topY: 10 }));
  for (const turns of [0, 1, 2, 3]) assert.equal(screenIndexedFoundation(flat, contract, x, z, turns), undefined);
  assert.equal(screenIndexedFoundation(flat, contract, x + 5, z, 1), undefined);

  const lostBearing = index((px, pz) => px === x - 1 && pz === z + 3 ? null : { topY: 10 });
  assert.equal(screenIndexedFoundation(lostBearing, contract, x, z, 1), 'plot-surface');
  assert.equal(screenIndexedFoundation(lostBearing, contract, x, z, 0), undefined);

  const relief = index((px, pz) => ({ topY: px === x + 1 && pz === z ? 6 : 10 }));
  assert.equal(screenIndexedFoundation(relief, contract, x, z, 1), 'foundation-depth');
  assert.equal(screenIndexedFoundation(relief, contract, x, z, 0), undefined);
  assert.equal(screenIndexedFoundation(relief, { ...contract, maxFoundationDepth: 4 }, x, z, 1), 'surface-rise');

  // Feed the existing small bearing index through the exact stock footing
  // probe. These are synthetic contact and paver observations, not site proof.
  const projection = { x, z, dx: 1, dy: 1, dz: 1, tx: 1, tz: 0, box: [x-1,x+3,z-1,z+4] };
  const socket = [x+4,11,z+1];
  const capture = (terrain, chosen, samples, shiftX = 0) => {
    const calls = [];
    const [left, right, front, back] = projection.box;
    const pose = { ...projection, x: x + shiftX, box: [left + shiftX, right + shiftX, front, back] };
    const bearing = (px, pz) => {
      if (terrain === lostBearing && px === x - 1 && pz === z + 3) return null;
      return { topY: terrain.top[(pz-terrain.startZ)*terrain.size+px-terrain.startX], id: 3 };
    };
    const memo = {
      column(px, pz) { calls.push(['column',px,pz]); return { inRegion: true, kind: true, bearing: bearing(px,pz) }; },
      read(px, pz) { calls.push(['read',px,pz]); return bearing(px,pz); },
    };
    const output = screenRoadFooting({ site: town, contract: chosen, projection: pose, turns: 1, socket, reach: 3, offset: 0,
      memo, pavers: new Set([socket[0]+','+socket[2]]), retainedBoxes: [[x+4,x+5,z,z+1]] }, samples);
    return { output, calls };
  };
  const disabled = capture(relief, contract);
  const samples = { foundation: [], setback: [] };
  for (const shift of [-2, -1, 0]) capture(lostBearing, contract, samples, shift);
  assert.deepEqual(samples.setback.map(sample => sample.origin), [[x-2,null,z],[x-1,null,z],[x,null,z]]);
  assert.ok(samples.setback.every(sample => sample.reason === 'no-bearing' &&
    sample.authoredRoadEntrance.at[1] === null && !Object.hasOwn(sample, 'contact')));
  assert.deepEqual(samples.foundation, []);

  const enabled = capture(relief, contract, samples);
  assert.deepEqual(enabled.calls, disabled.calls);
  assert.equal(JSON.stringify(enabled.output), JSON.stringify(disabled.output));
  assert.deepEqual(disabled.output, { reason: 'foundation-depth', at: [x+1,z], gap: 4 });
  assert.deepEqual(samples.foundation[0], {
    origin: [x,11,z], turns: 1, reason: 'foundation-depth', phase: 'foundation',
    firstRefusedColumn: [x+1,z], contact: { topY: 6, gap: 4, minObservedContactY: 6, maxObservedContactY: 6 },
    setbackBox: projection.box, observedSetbackColumns: 20,
    authoredRoadEntrance: { at: [x+1,12,z+1], facing: 'east' }, retainedRoadFeet: socket, reach: 3, lateralOffset: 0,
    reservations: { paverColumnsChecked: 20, retainedPaverConflict: false, retainedLotOverlap: false },
    routeVerified: false, grantsPlacementAuthority: false,
  });
  capture(relief, { ...contract, maxFoundationDepth: 4 }, samples);
  assert.equal(samples.foundation[1].reason, 'surface-rise');
  assert.deepEqual(samples.foundation[1].contact, { topY: 10, gap: 0, minObservedContactY: 6, maxObservedContactY: 10 });
  capture(relief, contract, samples);
  assert.deepEqual(capture(relief, contract, samples), disabled);
  assert.deepEqual([samples.foundation.length, samples.setback.length], [3, 3]);
  const screen = createIndexedFoundationScreen(relief);
  const deeper = { ...contract, maxFoundationDepth: 4 };
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal(screen(contract, x, z, 1), 'foundation-depth');
    assert.equal(screen(deeper, x, z, 1), 'surface-rise');
    assert.equal(screen(contract, x, z, 0), undefined);
    assert.equal(screen(contract, x - 6, z + 1, 1), undefined);
  }
  assert.equal(createIndexedFoundationScreen(flat)(contract, x, z, 1), undefined);

  const stoneBudget = index((px, pz) => ({ topY: px === x + 1 && (pz === z || pz === z + 2) ? 7 : 10 }));
  assert.equal(screenIndexedFoundation(stoneBudget, contract, x, z, 1), 'foundation-budget');
  assert.equal(screenIndexedFoundation(stoneBudget, contract, x, z, 1, 2), 'foundation-budget');
  const fillable = { ...contract, maxFoundationDepth: 2, maxFoundationCells: 6 };
  assert.equal(screenIndexedFoundation(stoneBudget, fillable, x, z, 1, 1), 'footing-grade-budget');
  assert.equal(screenIndexedFoundation(stoneBudget, fillable, x, z, 1, 2), undefined);
  const oneShallowLow = index((px, pz) => ({ topY: px === x + 1 && pz === z ? 7 : 10 }));
  assert.equal(screenIndexedFoundation(oneShallowLow, contract, x, z, 1), 'surface-rise');
  assert.equal(screenIndexedFoundation(oneShallowLow, contract, x, z, 1, 1), undefined);
  assert.equal(screenIndexedFoundation(relief, contract, x, z, 1, 1), 'surface-rise');
  // The highest interior cell is deliberately absent from the lower-bound sample.
  // Its clearance and foundation effects still belong to the exact planner.
  const interiorPeak = index((px, pz) => ({ topY: px === x && pz === z + 2 ? 17 : 10 }));
  assert.equal(screenIndexedFoundation(interiorPeak, contract, x, z, 1), undefined);
});

test('same-site bearing terrain reuse stays within the exact source revision and extent', () => {
  const world = { seed: 1775983142, get() {} };
  const town = { id: 'civ:surface-v1:1775983142:1:2', biome: 'desert', center: [1179, 11, 1925] };
  let current = true, observed = 0, height = 10;
  const readTerrain = createSettlementBearingTerrainReader(world, () => (source, _x, _z, biome) => {
    assert.equal(source, world);
    assert.equal(biome, town.biome);
    observed++;
    return { topY: height };
  });
  const read = (candidate = town, reach = 5) => {
    const iterator = readTerrain(candidate, () => current, reach);
    let step = iterator.next();
    let rows = 0;
    while (!step.done) {
      rows++;
      step = iterator.next();
    }
    return { rows, terrain: step.value };
  };

  const first = read();
  const firstObservations = observed;
  assert.equal(first.rows, 11);
  assert.ok(firstObservations > 0);
  assert.deepEqual(read(), { rows: 0, terrain: first.terrain });
  assert.equal(observed, firstObservations);

  const alternative = read({ ...town, center: [1180, 11, 1925] });
  assert.equal(alternative.rows, 11);
  assert.equal(alternative.terrain.startX, first.terrain.startX + 1);
  assert.equal(read(town, 6).rows, 13);

  height = 8;
  markMobSourceMutation(world);
  const changed = read(town, 6);
  assert.equal(changed.rows, 13);
  assert.equal(changed.terrain.top[6 * changed.terrain.size + 6], height);

  current = false;
  assert.deepEqual(read(town, 6), { rows: 0, terrain: null });
  current = true;
  const interrupted = readTerrain(town, () => current, 7);
  assert.equal(interrupted.next().done, false);
  current = false;
  assert.deepEqual(interrupted.next(), { done: true, value: null });
  current = true;
  assert.equal(read(town, 7).rows, 15);
});

function catalogFor(categories, scope = site, size = 'small') {
  const entries = categories.map((category, index) => {
    const canonicalId = ['r1', category, scope.biome, size, index].join(':');
    return { canonicalId, category, sourceVersion, size, biome: scope.biome, settlements: [scope.classification],
      placement: { canonicalId, sourceVersion } };
  });
  return { query: () => entries, get: id => entries.find(entry => entry.canonicalId === id), planPlacement() {} };
}

test('an approved house-only settlement cannot satisfy procedural village composition', () => {
  const catalog = catalogFor(Array(8).fill('house'));
  const host = { catalog, site, isGeographicallyEligible: () => true };
  assert.equal(openSettlementCatalogOffer(host).ok, true);
  assert.deepEqual(openSettlementCatalogOffer({ ...host, requireFunctionalComposition: true }), {
    ok: false, state: 'insufficient-settlement-functions', missing: ['agriculture', 'rural-production', 'local-service'],
  });
});

test('a bounded procedural offer allocates essential functions before residential infill', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'bakery', 'greenhouse', 'tavern', 'general-store']);
  const host = { catalog, site, requireFunctionalComposition: true,
    isGeographicallyEligible: entry => entry.category !== 'tavern' };
  const offer = openSettlementCatalogOffer(host);
  assert.ok(offer.ok);
  const selected = [];
  const categories = [];
  for (let index = 0; index < offer.count; index++) {
    const [first] = offer.candidates(index, selected, 1);
    assert.ok(first);
    categories.push(first.category);
    selected.push(first.canonicalId);
  }
  assert.deepEqual(categories.slice(0, 4), ['house', 'greenhouse', 'bakery', 'general-store']);
  assert.deepEqual(offer.missingFunctions(selected), []);
  assert.deepEqual(offer.missingFunctions(selected.slice(0, 2)), ['rural-production', 'local-service']);
  assert.deepEqual(offer.missingFunctions(['unknown-original', ...selected]), []);
});

test('an ordinary village preserves its seeded count when the current catalog is too small', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'greenhouse', 'bakery', 'tavern']);
  const host = { catalog, site, isGeographicallyEligible: () => true, requireFunctionalComposition: true };
  assert.equal(openSettlementCatalogOffer(host).count, 6);
  assert.deepEqual(openSettlementCatalogOffer({ ...host, preserveBuildingCount: true }), {
    ok: false, state: 'insufficient-eligible-buildings', eligible: 6, minimum: 6, selectedCount: 8,
  });
  const fullCatalog = catalogFor(['house', 'house', 'house', 'house', 'greenhouse', 'bakery', 'tavern', 'stable']);
  assert.equal(openSettlementCatalogOffer({ ...host, catalog: fullCatalog, preserveBuildingCount: true }).count, 8);
});

test('ordinary composition reserves original beds while preserving required working buildings', () => {
  const scope = { id: 'civ:surface-v1:1417612859:-3:2', biome: 'desert', classification: 'village' };
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'greenhouse', 'bakery', 'tavern', 'temple'], scope);
  const host = { catalog, site: scope, isGeographicallyEligible: () => true, requireFunctionalComposition: true,
    preserveBuildingCount: true, residentCapacity: entry => entry.category === 'house' ? 2 : 0 };
  const offer = openSettlementCatalogOffer(host);
  assert.equal(offer.count, 7);
  const selected = [];
  for (let slot = 0; slot < offer.count; slot++) selected.push(offer.candidates(slot, selected, 1)[0].canonicalId);
  assert.equal(offer.placedHousing(selected), 8);
  assert.deepEqual(offer.missingFunctions(selected), []);
  assert.equal(selected.some(id => id.includes('temple')), false);
  const underCapacity = openSettlementCatalogOffer({ ...host, residentCapacity: () => 1 });
  assert.deepEqual(underCapacity, { ok: false, state: 'insufficient-settlement-housing', beds: 4,
    minimumResidents: 8, selectedCount: 7 });
});

test('catalog preflight reports which original village counts have enough functions and beds', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'farm-barn', 'butcher', 'bathhouse']);
  const report = inspectSettlementCatalogCapacity({ catalog, biome: site.biome, classification: site.classification,
    residentCapacity: () => 2 });
  assert.equal(report.qualifiedVersions, 7);
  assert.deepEqual(report.missingRoles, []);
  assert.equal(report.minimumResidents, 8);
  assert.deepEqual(report.byCount, [
    { count: 6, possibleBeds: 6, state: 'insufficient-settlement-housing' },
    { count: 7, possibleBeds: 8, state: 'ready-for-terrain-survey' },
    { count: 8, possibleBeds: 8, state: 'insufficient-eligible-buildings' },
  ]);
});

test('the actual layout planner rechecks catalog identity and geography after candidate selection', () => {
  const catalog = catalogFor(['house', 'house', 'house', 'house', 'farm-barn', 'butcher', 'bathhouse']);
  const plans = [];
  catalog.planPlacement = (...args) => plans.push(args);
  let eligible = true;
  const offer = openSettlementCatalogOffer({ catalog, site, isGeographicallyEligible: () => eligible });
  assert.ok(offer.ok);
  const [candidate] = offer.candidates(0, [], 1);
  const terrain = {};
  const placement = { origin: [1, 2, 3], turns: 1 };
  assert.equal(offer.plan(candidate, placement, terrain), 1);
  assert.deepEqual(plans, [[candidate.canonicalId, { ...placement, settlement: 'village', version: sourceVersion }, terrain]]);
  assert.equal(offer.plan({ ...candidate }, placement, terrain), null);
  eligible = false;
  assert.equal(offer.plan(candidate, placement, terrain), null);
  assert.equal(plans.length, 1);
});

test('a crowded role keeps a place for another building category within the same probe limit', () => {
  const small = catalogFor(['house', 'house', 'house', 'house', 'bakery', 'tavern', 'greenhouse',
    ...Array(96).fill('farm-barn')]).query();
  const medium = catalogFor(Array(8).fill('farm-barn'), site, 'medium').query();
  const entries = [...small, ...medium];
  const catalog = { query: () => entries, get: id => entries.find(entry => entry.canonicalId === id),
    planPlacement() {} };
  const offer = openSettlementCatalogOffer({ catalog, site, requireFunctionalComposition: true,
    isGeographicallyEligible: () => true });
  assert.ok(offer.ok);
  const selected = [offer.candidates(0, [], 1)[0].canonicalId];
  const full = offer.candidates(1, selected);
  assert.ok(full.findIndex(entry => entry.category === 'greenhouse') >= 16);
  const bounded = offer.candidates(1, selected, 16);
  assert.equal(bounded.length, 16);
  assert.equal(new Set(bounded).size, 16);
  assert.equal(bounded[0], full[0]);
  assert.ok(bounded.some(entry => entry.category === 'greenhouse'));
  assert.deepEqual(new Set(bounded.map(entry => entry.size)), new Set(['small', 'medium']));
  assert.deepEqual(offer.candidates(1, selected, 16), bounded);
});

test('towns offer lodging and specialized trade while cities reserve education and government', () => {
  const town = { id: 'civ:surface-v1:180:3:3', biome: 'desert', classification: 'town' };
  const city = { id: 'civ:surface-v1:2026:-3:-2', biome: 'temperate', classification: 'city' };
  const examples = [
    [town, 12, ['house', 'market-square', 'inn', 'blacksmith', 'jeweler']],
    [city, 20, ['house', 'market-square', 'stonemason', 'civic-hall', 'library', 'temple']],
  ];
  for (const [scope, minimum, roles] of examples) {
    const catalog = catalogFor([...roles, ...Array(minimum).fill('house')], scope, 'medium');
    const offer = openSettlementCatalogOffer({ catalog, site: scope, requireFunctionalComposition: true,
      isGeographicallyEligible: () => true });
    assert.ok(offer.ok);
    const selected = [];
    for (const category of roles) {
      const [candidate] = offer.candidates(selected.length, selected, 1);
      assert.equal(candidate.category, category);
      selected.push(candidate.canonicalId);
    }
    assert.deepEqual(offer.missingFunctions(selected), []);
    assert.ok(offer.count >= minimum);
  }
});

test('ordinary world startup binds the exact road pair before writing terrain', async () => {
  const fixture = new URL('../docs/developer-checkpoints/evidence/2026-12-13/v939-business-civ-ordinary-desert-population-second-stage.json.gz',
    import.meta.url);
  const { placement, paving } = JSON.parse(gunzipSync(await readFile(fixture)));
  const scope = villagePlacementStageScope(placement);
  const ready = { scope, state: 'ready', record: placement, roadRecord: paving,
    settlementIdentity: { id: scope.site, name: 'Copperfold' }, survey: { isCurrent: () => true },
    place: () => assert.fail('Terrain changed before the location was durable') };
  const entries = new Map();
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
  enableOrdinarySettlementSlot(storage, scope.seed, scope.generator);
  const location = await describeOrdinarySettlementLocation(ready, scope);
  assert.equal(location.placementSha256, 'f15cc8d3f51ec4db13493e952996edf07c213b03d1b5211d367be43daa2f00d1');
  assert.equal(location.pavedStageSha256, '762ed9e331ef8f3fb4ee9f577b7b20fa465c054dce86298cf5760b2981a5a13e');
  assert.equal(location.roads.length, 523);
  assert.equal(storeOrdinarySettlementLocation(storage, location), true);
  const saved = readOrdinarySettlementIndex(storage, scope.seed, scope.generator);
  assert.equal(storeOrdinarySettlementLocation(storage, { ...location, name: 'Original building title' }), false);
  assert.equal(storeOrdinarySettlementLocation(storage, { ...location, roads: [] }), false);
  assert.equal(readOrdinarySettlementIndex(storage, scope.seed, scope.generator).bytes, saved.bytes);
  assert.deepEqual(readOrdinarySettlementIndex(storage, scope.seed, scope.generator).sites, [location]);
  assert.equal(readOrdinarySettlementIndex(storage, scope.seed + 1, scope.generator), null);
  assert.deepEqual(await commitExploredSettlement(ready, {
    locks: { request: (name, { mode }, run) => run({ name, mode }) },
    verifyWriteAuthority: () => true, beforePlacement: () => false,
  }), { ok: false, state: 'location-save' });
});
