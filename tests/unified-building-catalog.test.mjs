import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createBuildingCatalog, openUnifiedBuildingCatalog } from '../src/building-pool/unified/catalog.mjs';
import { loadInheritedBuilding } from '../src/building-pool/unified/source-loader.mjs';
import { validateBlueprint } from '../src/building-pool/roadmap-4a/schema.mjs';
import { validateBlueprint as validateHousing } from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import { validateBlueprint as validateService } from '../src/building-pool/roadmap-1b/legacy-stable-schema.mjs';
import { validateBlueprint as validateTrade } from '../src/building-pool/roadmap-2b/schema.mjs';
import { validateBlueprint as validateInstitutions } from '../src/building-pool/roadmap-4b/schema.mjs';

const root = new URL('../', import.meta.url);
const directory = new URL('docs/building-pool/unified/', root);
const readJson = async name => JSON.parse(await readFile(new URL(name, directory)));
const ledger = await readJson('ownership-ledger.json');
const recovery = await readJson('recovered-state-knowledge.json');
const moreSources = await readJson('recovered-published-sources.json');
const services = await readJson('recovered-regional-services.json');
const tradeLineage = await readJson('recovered-sunquill-lineage.json');
const civicSources = await readJson('bound-roadmap-4a.json');
const fortificationSources = await readJson('bound-roadmap-3b.json');
const hearthSources = await readJson('bound-roadmap-1a.json');
const sha256 = value => createHash('sha256').update(value).digest('hex');

test('CIV DEV reads exact source placement data and matching fixture evidence', async () => {
  let fixtureReads = 0;
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => {
    if (url.pathname.endsWith('/fixture-placement-candidates.json')) fixtureReads++;
    return JSON.parse(await readFile(url));
  } });
  const houseId = 'r1:house:desert:large:001';
  const houseVersion = catalog.get(houseId).sourceVersion;
  assert.equal(await catalog.inspectPlacementSource(houseId, '0'.repeat(64)), null);
  assert.equal(await catalog.inspectPlacementSource('r3:city-wall:desert:medium:0'), null);
  assert.equal(fixtureReads, 0);

  const house = await catalog.inspectPlacementSource(houseId, houseVersion);
  assert.equal(house.entry.sourceVersion, houseVersion);
  assert.equal(house.fixture.sourceVersion, houseVersion);
  assert.ok(house.fixture.testedSite.grading.cut > 0);
  assert.deepEqual(house.foundations, house.fixture.placement.foundations);
  assert.ok(house.baseFootprint.length >= house.foundations.length);
  assert.deepEqual(house.entrances[0].at, house.blueprint.portals[0].at);
  assert.deepEqual(house.navigation.walkable, house.blueprint.walkable);
  assert.deepEqual(house.entry.settlements, []);

  for (const id of [
    'r1:bathhouse:desert:large:001', 'r2:bakery:desert:large:01', 'r2:bookshop:desert:large:01',
    'r3a:armorer:desert:large:1', 'r3:city-wall:desert:large:1',
    'r4:castle-palace:desert:large:01', 'r4:arcane-academy:desert:large:01',
  ]) {
    const source = await catalog.inspectPlacementSource(id, catalog.get(id).sourceVersion);
    assert.ok(source.baseFootprint.length > 0, id);
    assert.ok(source.entrances.length > 0, id);
    assert.ok(source.entrances.every(entrance => entrance.at.every(Number.isInteger)), id);
    assert.ok(source.navigation, id);
    assert.deepEqual(source.entry.settlements, []);
  }
  assert.equal(fixtureReads, 1);
});

test('the creator decision releases the 17 former ownership holds', async () => {
  const resolution = await readJson('ownership-resolution-7379570370.json');
  assert.equal(resolution.rows.length, 17);
  assert.equal(new Set(resolution.rows.map(row => row.canonicalId)).size, 17);
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  for (const { canonicalId, predecessorPartition } of resolution.rows) {
    const entry = catalog.get(canonicalId);
    assert.equal(entry.predecessorBuilder, predecessorPartition);
    assert.equal(entry.disposition, 'provisional');
    assert.ok(entry.sourceVersion);
  }
});

test('the final three services complete all 435 Roadmap 1B geometries', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const services = catalog.query().filter(entry => entry.allocation === 'roadmap-1b');
  assert.equal(services.length, 435);
  assert.ok(services.every(entry => entry.sourceVersion));
  for (const name of ['rushlight', 'sandhalter', 'lockmere']) {
    const [record] = (await readJson(`authored-${name}.json`)).rows;
    const source = await catalog.inspectPlacementSource(record.canonicalId, record.version);
    assert.equal(sha256(JSON.stringify(source.blueprint)), record.version);
    assert.equal(source.fixture.sourceVersion, record.version);
  }
});

test('the 11 released temples complete the 75-temple roster and all Roadmap 2B slots', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const trade = catalog.query().filter(entry => entry.allocation === 'roadmap-2b');
  const temples = catalog.query({ category: 'temple' });
  assert.equal(trade.length, 420);
  assert.equal(temples.length, 75);
  assert.ok(trade.every(entry => entry.sourceVersion));
  const { rows } = await readJson('qualification/released-temples-native.json');
  assert.equal(rows.length, 11);
  for (const { canonicalId, version } of rows) {
    const source = await catalog.inspectPlacementSource(canonicalId, version);
    assert.equal(sha256(JSON.stringify(source.blueprint)), version);
    assert.ok(source.blueprint.rooms.some(room => room.uses.includes('altar')));
    assert.equal(source.fixture.sourceVersion, version);
  }
});

test('the three Session 58 walls complete the 3030-slot geometry catalog', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query();
  assert.equal(entries.length, 3030);
  assert.ok(entries.every(entry => entry.sourceVersion && ['source-reported', 'provisional'].includes(entry.disposition)));
  assert.equal(catalog.query({ category: 'city-wall' }).length, 45);
  const { rows: fixtures } = await readJson('qualification/session58-medium-walls-mesh-stream.json');
  const { rows: placements } = await readJson('qualification/session58-medium-walls-placement.json');
  assert.equal(fixtures.length, 3);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    const placement = placements.find(row => row.canonicalId === fixture.canonicalId);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(fixture.replay.stairRuns, 2);
    assert.equal(fixture.replay.nativeGatePanels, 6 * blueprint.openings.length);
    assert.equal(placement.sourceVersion, fixture.version);
    assert.equal(placement.rotations.length, 4);
  }
});

test('the complete catalog filters by canonical metadata and withholds unqualified designs', async () => {
  const catalog = createBuildingCatalog(ledger, {
    sources: recovery.rows,
    loadSource: () => assert.fail('metadata and settlement refusal must stay lazy'),
  });
  assert.equal(catalog.query().length, 3030);
  assert.deepEqual([
    ...new Set(catalog.query({ category: 'embassy', biome: 'snow' }).map(row => row.biome)),
  ], ['snow']);
  assert.equal(catalog.query({ category: 'embassy', biome: 'snow', size: 'medium' }).length, 3);
  for (const settlement of ['village', 'town', 'city']) {
    assert.deepEqual(catalog.query({ settlement }), []);
    assert.equal(await catalog.loadBlueprint(recovery.rows[0].canonicalId, { settlement }), null);
  }
});

test('fortification and industry bindings replay the authenticated producers and preserve open city walls', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  assert.equal(fortificationSources.rows.length, 353);
  for (const id of ['r3:watchtower:temperate:small:1', 'r3:gatehouse:desert:small:1', 'r3:lumberyard:snow:large:3']) {
    const source = fortificationSources.rows.find(row => row.canonicalId === id);
    const blueprint = await catalog.inspectBlueprint(id, source.version);
    assert.equal(blueprint.id, id);
    assert.equal(blueprint.modules.reduce((total, module) => total + module.cells.length, 0), source.placements);
    assert.equal(sha256(JSON.stringify(blueprint)), source.version);
    assert.equal(await catalog.loadBlueprint(id, { settlement: 'city' }), null);
  }
  assert.equal(fortificationSources.open.filter(row => row.disposition === 'reserved').length, 3);
  assert.equal(fortificationSources.open.filter(row => row.disposition === 'unresolved').length, 4);
  const authoredWallIds = new Set([
    'r3:city-wall:desert:large:1', 'r3:city-wall:enchanted-forest:large:1',
  ]);
  for (const { canonicalId, disposition } of fortificationSources.open) {
    if (authoredWallIds.has(canonicalId)) {
      assert.equal(catalog.get(canonicalId).disposition, 'provisional');
      continue;
    }
    assert.equal(catalog.get(canonicalId).disposition, disposition);
    assert.equal(await catalog.inspectBlueprint(canonicalId), null);
  }
});

for (const [name, expectedCells, expectedStairs, expectedGates] of [
  ['duneclasp', 157573, 56, 2], ['alderroot', 191245, 64, 1],
]) {
  test(`${name} preserves its wall and exposes native full-height gate assemblies`, async () => {
    const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
    const [record] = (await readJson(`authored-${name}.json`)).rows;
    const { canonicalId, version } = record;
    const repair = (await readJson('physical-source-repairs.json')).rows
      .find(row => row.canonicalId === canonicalId);
    const blueprint = await catalog.inspectBlueprint(canonicalId, repair.version);
    const original = await loadInheritedBuilding(record);
    assert.equal(sha256(JSON.stringify(original)), version);
    assert.equal(sha256(JSON.stringify(blueprint)), repair.version);
    assert.equal(repair.predecessor.version, version);
    assert.equal(catalog.get(canonicalId).sourceVersion, repair.version);
    assert.deepEqual(blueprint.modules, original.modules);
    assert.deepEqual(blueprint.navigation, original.navigation);
    assert.equal(blueprint.modules.flatMap(row => row.cells).length, expectedCells);
    assert.equal(blueprint.modules.find(row => row.role === 'stair').cells.length, expectedStairs);
    assert.equal(blueprint.gateAssemblies.length, expectedGates);
    for (const [index, gate] of blueprint.gateAssemblies.entries()) {
      const { id, x, y, width, height } = blueprint.openings[index];
      assert.equal(gate.openingId, id);
      assert.equal(gate.asset, 'pack2:020');
      assert.equal(gate.defaultState.open, true);
      assert.deepEqual(gate.cells, Array.from({ length: width }, (_, lane) =>
        Array.from({ length: height }, (_, level) => [x + lane, y + level, 6])).flat());
    }
    assert.equal(blueprint.fortification.stairRuns.length, 2);
    assert.equal(blueprint.navigation.nodes.length, record.navigation);
    const [physical, historical, visual] = await Promise.all([
      readJson(record.physicalEvidence), readJson(record.historicalComparison), readJson(record.visualEvidence),
    ]);
    const evidence = physical.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(evidence.version, version);
    assert.equal(evidence.directlyConnectedCells, expectedCells);
    assert.equal(evidence.openPerimeter.interiorReachable, true);
    assert.equal(evidence.sealedPerimeter.interiorReachable, false);
    const comparison = historical.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(comparison.version, version);
    assert.equal(comparison.comparisonCount, 39);
    assert.deepEqual(comparison.failures, []);
    assert.equal(visual.version, version);
    assert.equal(visual.totalImages, 6);
    const [native, repairedVisual] = await Promise.all([readJson(repair.nativeEvidence), readJson(repair.visualEvidence)]);
    const nativeRow = native.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(nativeRow.version, repair.version);
    assert.equal(nativeRow.replay.nativeGatePanels, expectedGates * 6);
    assert.ok(nativeRow.replay.sealedGateSamples > 0);
    assert.equal(repairedVisual.version, repair.version);
    assert.equal(repairedVisual.totalImages, 6);
    assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: repair.version }), null);
  });
}

test('the unified catalog replays the Frostwillow repair and keeps the exact Master Builder source', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const id = 'r1:house:snow:small:018';
  const source = hearthSources.rows.find(row => row.canonicalId === id);
  const repair = (await readJson('physical-source-repairs.json')).rows.find(row => row.canonicalId === id);
  assert.equal(hearthSources.rows.length, 351);
  assert.equal(hearthSources.rows.filter(row => row.frozenPublication).length, 260);
  assert.equal(catalog.query().filter(row => row.allocation === 'roadmap-1a' && row.sourceVersion).length, 393);
  assert.equal(catalog.get(id).disposition, 'provisional');
  assert.equal(sha256(JSON.stringify(await loadInheritedBuilding(source))), source.version);
  assert.equal(repair.predecessor.version, source.version);
  assert.equal(catalog.get(id).sourceVersion, repair.version);
  assert.equal(await catalog.inspectBlueprint(id, source.version), null);
  const blueprint = await catalog.inspectBlueprint(id, repair.version);
  assert.equal(validateHousing(blueprint), true);
  assert.equal(blueprint.placements.length, 4612);
  assert.equal(sha256(JSON.stringify(blueprint)), repair.version);
  assert.deepEqual(blueprint.placements.find(cell => cell.asset === 'pack4:064').at, [24, 1, 13]);
  assert.ok(blueprint.placements.filter(cell => cell.role === 'roof').every(cell => cell.asset === 'live:wood'));
  assert.equal(await catalog.loadBlueprint(id, { settlement: 'village' }), null);
});

test('the regional houses, inns and taverns use their native and visual evidence versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const candidates = await readJson('qualification/fixture-placement-candidates.json');
  const expectedComparisons = {
    brookmere: 360, fernweft: 360, marrowdune: 360, shalewind: 360,
    boughcross: 365, emberwell: 365, granitefold: 365, reedfold: 365, rimesill: 365,
    alderlamps: 370, brassfan: 370, ivorybirch: 370, slatehook: 370, willowspan: 370,
    hawthorn: 376, quarrystone: 376, meltglass: 376, spinnerbrook: 376, saffroncup: 376, clovercask: 376,
    elmguard: 383, ridgekettle: 383, cloudhollow: 383, snowhaven: 383, ochrebowl: 383, duneflute: 383, hearthspruce: 383,
    micasill: 392, saltbough: 392, greenbriar: 392, wrenfold: 392, ferncourt: 392,
    larkhollow: 392, shalefinch: 392, flintwater: 392, reedwarm: 392,
  };
  for (const [name, count] of Object.entries(expectedComparisons)) {
    const { rows: [row] } = await readJson(`authored-${name}.json`);
    const blueprint = await catalog.inspectBlueprint(row.canonicalId, row.version);
    assert.equal(validateHousing(blueprint), true);
    assert.equal(sha256(JSON.stringify(blueprint)), row.version);
    const [native, history, visual] = await Promise.all([
      readJson(row.nativeEvidence), readJson(row.historicalComparison), readJson(row.visualEvidence),
    ]);
    const replay = native.rows.find(receipt => receipt.canonicalId === row.canonicalId);
    assert.equal(replay.version, row.version);
    assert.equal(replay.naturalTerrain, name !== 'ochrebowl');
    assert.equal(replay.replay.reachableFromEntrance, blueprint.walkable.length);
    assert.equal(replay.replay.preservedDoorPairs, blueprint.portals.length);
    const comparison = history.rows.find(receipt => receipt.canonicalId === row.canonicalId);
    assert.equal(comparison.comparisonCount, count);
    assert.deepEqual(comparison.failures, []);
    assert.equal(visual.version, row.version);
    assert.equal(visual.totalImages, 6);
    const contract = candidates.rows.find(candidate => candidate.canonicalId === row.canonicalId);
    if (replay.naturalTerrain) {
      assert.equal(contract.sourceVersion, row.version);
      assert.deepEqual(contract.testedSite.origin, replay.origin);
    } else {
      assert.equal(contract, undefined);
      assert.ok(replay.grading.cut > 0 && replay.grading.fill > 0);
    }
    assert.equal(await catalog.loadBlueprint(row.canonicalId, { settlement: 'village' }), null);
  }
  for (const category of ['inn', 'tavern']) {
    const entries = catalog.query({ category });
    assert.equal(entries.length, 75);
    assert.ok(entries.every(row => row.sourceVersion));
  }
  const smallHouses = catalog.query({ category: 'house', size: 'small' });
  assert.equal(smallHouses.length, 100);
  assert.ok(smallHouses.every(row => row.sourceVersion));
});

test('regional services and civic trade replay pinned sources and their authenticated repairs', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const service = await readJson('bound-roadmap-1b.json');
  const lineages = await readJson('bound-roadmap-1b-successors.json');
  const trade = await readJson('bound-roadmap-2b.json');
  assert.equal(service.rows.length, 379);
  assert.equal(trade.rows.length, 309);
  assert.equal(lineages.rows.length, 29);
  assert.equal(catalog.query().filter(row => row.allocation === 'roadmap-1b' && row.sourceVersion).length, 432);
  const bath = 'r1:bathhouse:desert:medium:001';
  const bathBlueprint = await catalog.inspectBlueprint(bath);
  assert.equal(validateService(bathBlueprint), true);
  assert.equal(sha256(JSON.stringify(bathBlueprint)), catalog.get(bath).sourceVersion);
  const saffronrein = 'r1:stable:desert:small:005';
  const repairedStable = await catalog.inspectBlueprint(saffronrein);
  assert.equal(validateService(repairedStable), true);
  assert.equal(repairedStable.placements.length, 3937);
  assert.equal(sha256(JSON.stringify(repairedStable)), catalog.get(saffronrein).sourceVersion);
  for (const [id, count] of [['r2:market-square:temperate:small:01', 1393],
    ['r2:market-square:enchanted-forest:large:04', 10671], ['r2:bookshop:temperate:large:03', 10768],
    ['r2:market-square:mountain:medium:04', 6609], ['r2:jeweler:enchanted-forest:medium:01', 5774]]) {
    const row = trade.rows.find(source => source.canonicalId === id);
    const blueprint = await catalog.inspectBlueprint(id);
    assert.equal(validateTrade(blueprint).voxels, count);
    assert.equal(sha256(JSON.stringify(blueprint)), row.version);
  }
  assert.deepEqual(trade.pending, []);
});

test('new trade and culture venues bind the versions tested on natural terrain and in four rotations', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const contracts = await readJson('qualification/fixture-placement-candidates.json');
  for (const name of ['mossknife', 'cairnfacet', 'hoarfold', 'amberstep', 'willowcue']) {
    const { rows: [row] } = await readJson(`authored-${name}.json`);
    const blueprint = await catalog.inspectBlueprint(row.canonicalId, row.version);
    assert.equal(validateTrade(blueprint).voxels, row.placements);
    assert.equal(sha256(JSON.stringify(blueprint)), row.version);
    const [native, history, visual] = await Promise.all([
      readJson(row.nativeEvidence), readJson(row.historicalComparison), readJson(row.visualEvidence),
    ]);
    const replay = native.rows.find(receipt => receipt.canonicalId === row.canonicalId);
    assert.equal(replay.version, row.version);
    assert.equal(replay.replay.navigation.reachedPositions, row.navigation);
    assert.equal(replay.replay.navigation.verifiedStairs, name === 'willowcue' ? 4 : 0);
    assert.deepEqual(replay.rotations.map(rotation => rotation.turns), [0, 1, 2, 3]);
    assert.ok(replay.rotations.every(rotation => rotation.rendering.maximumUpperBytes <= native.upperSectionBudgetBytes));
    const comparison = history.rows.find(receipt => receipt.canonicalId === row.canonicalId);
    assert.equal(comparison.version, row.version);
    assert.equal(comparison.comparisonCount, 342);
    assert.deepEqual(comparison.violations, []);
    assert.equal(visual.version, row.version);
    assert.equal(visual.totalImages, 6);
    const contract = contracts.rows.find(receipt => receipt.canonicalId === row.canonicalId);
    assert.equal(contract.sourceVersion, row.version);
    assert.deepEqual(contract.testedSite.entrances, replay.entrances);
    assert.equal(await catalog.loadBlueprint(row.canonicalId, { settlement: 'town' }), null);
  }
});

test('regional services bind exact geometry with native land placement evidence', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const contracts = await readJson('qualification/fixture-placement-candidates.json');
  const expectedComparisons = {
    cairnspring: 420, netwillow: 420, tidalroot: 420, stonebridle: 420,
    mossbasin: 425, palecreel: 425, cliffnet: 425, highfetter: 425, greenhalter: 425,
  };
  for (const [name, count] of Object.entries(expectedComparisons)) {
    const { rows: [row] } = await readJson(`authored-${name}.json`);
    const blueprint = await catalog.inspectBlueprint(row.canonicalId, row.version);
    assert.equal(validateService(blueprint), true);
    assert.equal(sha256(JSON.stringify(blueprint)), row.version);
    const [native, history, visual] = await Promise.all([
      readJson(row.nativeEvidence), readJson(row.historicalComparison), readJson(row.visualEvidence),
    ]);
    const receipt = native.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(receipt.grading, null);
    assert.equal(receipt.replay.reachableFromEntrance, blueprint.walkable.length);
    assert.equal(receipt.replay.preservedDoorPairs, blueprint.portals.length);
    const comparison = history.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(comparison.version, row.version);
    assert.equal(comparison.comparisonCount, count);
    assert.deepEqual(comparison.failures, []);
    assert.equal(visual.version, row.version);
    assert.equal(visual.totalImages, 6);
    const contract = contracts.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(contract.sourceVersion, row.version);
    assert.deepEqual(contract.testedSite.entrances, receipt.entrances);
  }
});

test('workshops, markets and small temples bind their generated-site versions and preserve open courts', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const native = await readJson('qualification/workshops-and-markets-native.json');
  const temples = await readJson('qualification/small-temples-native.json');
  const contracts = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(native.rows.length, 6);
  assert.equal(temples.rows.length, 8);
  for (const fixture of [...native.rows, ...temples.rows]) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(fixture.replay.preservedDoorPairs, 2);
    assert.deepEqual(fixture.replay.rendering.refusedSections, []);
    if (blueprint.openCourtyard) {
      const [x0, z0, x1, z1] = blueprint.openCourtyard;
      assert.ok(!blueprint.voxels.some(cell => cell.kind === 'roof' &&
        cell.x >= x0 && cell.x <= x1 && cell.z >= z0 && cell.z <= z1));
    }
    const contract = contracts.rows.find(r => r.canonicalId === fixture.canonicalId);
    assert.equal(contract.sourceVersion, fixture.version);
  }
  const smallTemples = catalog.query({ category: 'temple', size: 'small' });
  assert.equal(smallTemples.length, 25);
  assert.ok(smallTemples.every(row => row.sourceVersion));
});

test('nine medium houses retain rooms, doors and generated-site placement versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const { rows: fixtures } = await readJson('qualification/medium-dwellings-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 9);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(blueprint.size, 'medium');
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.rooms.length, fixture.rooms);
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('all desert and woodland medium houses expose exact source geometry and the new fixtures', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  for (const biome of ['desert', 'enchanted-forest']) {
    const entries = catalog.query({ category: 'house', size: 'medium', biome });
    assert.equal(entries.length, 20);
    assert.ok(entries.every(row => row.sourceVersion));
  }
  const { rows: fixtures } = await readJson('qualification/desert-and-woodland-dwellings-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 9);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.rooms.length, fixture.rooms);
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('all mountain and snow medium houses expose the eight new native placement versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  for (const biome of ['mountain', 'snow']) {
    const entries = catalog.query({ category: 'house', size: 'medium', biome });
    assert.equal(entries.length, 20);
    assert.ok(entries.every(row => row.sourceVersion));
  }
  const { rows: fixtures } = await readJson('qualification/mountain-and-snow-dwellings-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 8);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('all one hundred medium houses expose source geometry and the last six site contracts', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query({ category: 'house', size: 'medium' });
  assert.equal(entries.length, 100);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/temperate-medium-dwellings-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 6);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.biome, 'temperate');
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('large desert and woodland houses bind nine exact source and site versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const { rows: fixtures } = await readJson('qualification/desert-and-woodland-large-houses-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 9);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    const placement = placements.find(row => row.canonicalId === fixture.canonicalId);
    assert.equal(placement.sourceVersion, fixture.version);
    assert.deepEqual(placement.testedSite.grading ?? null, fixture.grading);
  }
});

test('large highland and winter houses bind eight natural terrain site versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const { rows: fixtures } = await readJson('qualification/highland-and-winter-large-houses-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 8);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    const placement = placements.find(row => row.canonicalId === fixture.canonicalId);
    assert.equal(placement.sourceVersion, fixture.version);
    assert.equal(placement.placement.maxFoundationCells, fixture.maxFoundationCells ?? 3000);
    assert.equal(fixture.naturalTerrain, true);
  }
});

test('all 300 houses expose source geometry and the last eight site contracts', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const houses = catalog.query({ category: 'house' });
  assert.equal(houses.length, 300);
  assert.ok(houses.every(entry => entry.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/winter-and-temperate-large-houses-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 8);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.portals.length, fixture.replay.preservedDoorPairs);
    const placement = placements.find(row => row.canonicalId === fixture.canonicalId);
    assert.equal(placement.sourceVersion, fixture.version);
    assert.equal(placement.placement.maxFoundationCells, fixture.maxFoundationCells ?? 3000);
    assert.deepEqual(placement.testedSite.grading ?? null, fixture.grading);
  }
});

test('the market square roster binds the historical Ironpass version and all five original markets', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const recovery = await readJson('recovered-ironpass-market.json');
  const [source] = recovery.rows;
  const blueprint = await catalog.inspectBlueprint(source.canonicalId, source.version);
  assert.equal(validateTrade(blueprint).voxels, 5110);
  assert.equal(sha256(JSON.stringify(blueprint)), source.version);
  assert.equal(recovery.lineage.repair.sourceBlob, source.sourceBlob);
  const markets = catalog.query({ category: 'market-square' });
  assert.equal(markets.length, 60);
  assert.ok(markets.every(row => row.sourceVersion));
  const native = await readJson('qualification/regional-markets-native.json');
  assert.equal(native.rows.length, 5);
  for (const row of native.rows) {
    assert.equal(catalog.get(row.canonicalId).sourceVersion, row.version);
    assert.ok(row.replay.navigation.reachedPositions > 0);
    assert.deepEqual(row.replay.rendering.refusedSections, []);
  }
});

test('six jeweler originals complete the category and bind their native fixtures', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const jewelers = catalog.query({ category: 'jeweler' });
  assert.equal(jewelers.length, 60);
  assert.ok(jewelers.every(row => row.sourceVersion));
  const native = await readJson('qualification/regional-jewelers-native.json');
  const { rows: placement } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(native.rows.length, 6);
  for (const fixture of native.rows) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.ok(blueprint.rooms.some(room => room.uses.includes('secure-workroom')));
    assert.ok(placement.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('the completed bookshop and butcher rosters expose the seven new placement versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  for (const category of ['bookshop', 'butcher']) {
    const entries = catalog.query({ category });
    assert.equal(entries.length, 60);
    assert.ok(entries.every(row => row.sourceVersion));
  }
  const { rows: fixtures } = await readJson('qualification/bookshops-and-butchers-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 7);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    const required = blueprint.category === 'bookshop' ? 'book-repair' : 'cold-storage';
    assert.ok(blueprint.rooms.some(room => room.uses.includes(required)));
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('all eligible medium temples resolve with preserved altar routes and placements', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query({ category: 'temple', size: 'medium' });
  assert.equal(entries.length, 25);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/medium-temples-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 8);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.ok(blueprint.rooms.some(room => room.uses.includes('altar')));
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('the eligible wall roster exposes both new circuits and their gate placement contracts', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query({ category: 'city-wall' });
  assert.equal(entries.length, 45);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: contracts } = await readJson('qualification/regional-city-wall-placement.json');
  const { rows: fixtures } = await readJson('qualification/regional-city-wall-mesh-stream.json');
  assert.equal(contracts.length, 2);
  for (const { canonicalId, sourceVersion, rotations } of contracts) {
    const blueprint = await catalog.inspectBlueprint(canonicalId, sourceVersion);
    assert.equal(sha256(JSON.stringify(blueprint)), sourceVersion);
    assert.equal(rotations.length, 4);
    const { replay } = fixtures.find(row => row.canonicalId === canonicalId && row.version === sourceVersion);
    assert.equal(replay.nativeGatePanels, 6 * blueprint.openings.length);
    assert.ok(replay.rendering.checkedMeshOwners > 0);
  }
});

test('the completed tailor roster exposes fittings, workrooms and six placement versions', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query({ category: 'tailor' });
  assert.equal(entries.length, 60);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/regional-tailors-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 6);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    for (const use of ['fitting-area', 'workroom']) assert.ok(blueprint.rooms.some(room => room.uses.includes(use)));
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('the completed theater roster retrieves raised stages and native stair routes', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query({ category: 'theater' });
  assert.equal(entries.length, 45);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/regional-theaters-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 7);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    const stairs = blueprint.voxels.filter(cell => cell.kind === 'stair');
    assert.ok(stairs.length > 0);
    assert.equal(stairs.length, fixture.replay.navigation.verifiedStairs);
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('six large temple courts keep their exact altar and foundation requirements', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const { rows: fixtures } = await readJson('qualification/large-temple-courts-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 6);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.equal(blueprint.size, 'large');
    assert.ok(blueprint.rooms.some(room => room.uses.includes('altar')));
    const contract = placements.find(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version);
    assert.equal(contract.testedSite.foundationFill, fixture.foundationCells);
    assert.equal(contract.placement.maxFoundationCells, fixture.maxFoundationCells ?? 3_000);
  }
});

test('all eligible trade and culture slots resolve after the final temples are bound', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const entries = catalog.query().filter(row => row.allocation === 'roadmap-2b');
  assert.equal(entries.length, 420);
  assert.ok(entries.every(row => row.sourceVersion));
  const { rows: fixtures } = await readJson('qualification/large-temple-halls-native.json');
  const { rows: placements } = await readJson('qualification/fixture-placement-candidates.json');
  assert.equal(fixtures.length, 6);
  for (const fixture of fixtures) {
    const blueprint = await catalog.inspectBlueprint(fixture.canonicalId, fixture.version);
    assert.equal(sha256(JSON.stringify(blueprint)), fixture.version);
    assert.ok(blueprint.rooms.some(room => room.uses.includes('altar')));
    assert.ok(placements.some(row => row.canonicalId === fixture.canonicalId && row.sourceVersion === fixture.version));
  }
});

test('regional lighthouses bind the sources with native routes to their beacon decks', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const contracts = await readJson('qualification/fixture-placement-candidates.json');
  for (const name of ['briarwatch', 'moonbark', 'slatecrown', 'gritsill', 'palegale', 'celandine']) {
    const { rows: [row] } = await readJson(`authored-${name}.json`);
    const blueprint = await catalog.inspectBlueprint(row.canonicalId, row.version);
    assert.equal(validateService(blueprint), true);
    assert.equal(sha256(JSON.stringify(blueprint)), row.version);
    const [native, history, visual] = await Promise.all([
      readJson(row.nativeEvidence), readJson(row.historicalComparison), readJson(row.visualEvidence),
    ]);
    const { replay } = native.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(replay.reachableFromEntrance, blueprint.walkable.length);
    assert.equal(replay.inspection.beaconReached, true);
    assert.equal(replay.inspection.stairs, row.verticalNavigation.stairs);
    assert.equal(replay.inspection.upperPositions, blueprint.architecturalIdentity.upperRoute.upperWalk.length);
    assert.deepEqual(replay.inspection.rendering.refusedSections, []);
    const comparison = history.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(comparison.version, row.version);
    assert.equal(comparison.comparisonCount, 431);
    assert.deepEqual(comparison.failures, []);
    assert.equal(visual.version, row.version);
    assert.equal(visual.totalImages, 6);
    const contract = contracts.rows.find(r => r.canonicalId === row.canonicalId);
    assert.equal(contract.sourceVersion, row.version);
  }
});

test('Rimebank enters its reserved canonical slot with a supported seven-room source', async () => {
  const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  const [record] = (await readJson('authored-rimebank.json')).rows;
  const blueprint = await catalog.inspectBlueprint(record.canonicalId, record.version);
  assert.equal(validateService(blueprint), true);
  assert.equal(sha256(JSON.stringify(blueprint)), record.version);
  assert.equal(blueprint.placements.length, 5013);
  assert.equal(blueprint.rooms.length, 7);
  assert.equal(blueprint.portals.length, 7);
  assert.ok(blueprint.placements.every(({ at: [x, , z] }) => x < 24 || x > 28 || z < 24 || z > 28));
  assert.equal(catalog.get(record.canonicalId).disposition, 'provisional');
  assert.equal(await catalog.loadBlueprint(record.canonicalId, { settlement: 'village' }), null);
});

for (const [name, cells, positions] of [['sunshale', 3634, 542], ['frostbloom', 3831, 546]]) {
  test(`${name} registers exact temple geometry and its generated-site evidence`, async () => {
    const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
    const [originalRecord] = (await readJson(`authored-${name}.json`)).rows;
    const record = (await readJson('physical-source-repairs.json')).rows
      .find(row => row.canonicalId === originalRecord.canonicalId);
    const { canonicalId, version } = record;
    const blueprint = await catalog.inspectBlueprint(canonicalId, version);
    const original = await loadInheritedBuilding(originalRecord);
    assert.equal(sha256(JSON.stringify(original)), originalRecord.version);
    assert.equal(record.predecessor.version, originalRecord.version);
    assert.deepEqual(blueprint.voxels, original.voxels);
    assert.equal(sha256(JSON.stringify(blueprint)), version);
    assert.equal(validateTrade(blueprint).voxels, cells);
    assert.equal(blueprint.rooms.length, 5);
    const stone = new Set(blueprint.nativeMaterialOverrides.filter(row => row.asset === 'live:stone')
      .map(row => row.at.join(',')));
    assert.ok(blueprint.voxels.filter(cell => cell.kind === 'foundation')
      .every(({ x, y, z }) => stone.has([x, y, z].join(','))));
    const [native, visual, history] = await Promise.all([
      readJson(record.nativeEvidence), readJson(record.visualEvidence), readJson(record.historicalComparison),
    ]);
    const replay = native.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(replay.version, version);
    assert.equal(replay.replay.navigation.reachedPositions, positions);
    assert.deepEqual(replay.rotations.map(row => row.turns), [0, 1, 2, 3]);
    assert.ok(replay.predecessorUpperRejections.refusedSections.length > 0);
    assert.ok(replay.rotations.every(row => row.rendering.maximumUpperBytes <= native.upperSectionBudgetBytes));
    assert.equal(visual.version, version);
    assert.equal(visual.totalImages, 12);
    const comparisons = history.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(comparisons.version, originalRecord.version);
    assert.equal(comparisons.comparisonCount, 337);
    assert.deepEqual(comparisons.violations, []);
    assert.equal(catalog.get(canonicalId).disposition, 'provisional');
    assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'town', version }), null);
  });
}

for (const [name, expectedCells, expectedRooms, expectedDoors] of [
  ['ochreshade', 3320, 8, 8],
  ['reedglass', 2223, 6, 7],
]) {
  test(`${name} keeps its exact predecessor and resolves the native-checked repair`, async () => {
    const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
    const [predecessor] = (await readJson(`authored-${name}.json`)).rows;
    const record = (await readJson('physical-source-repairs.json')).rows
      .find(row => row.canonicalId === predecessor.canonicalId);
    const { canonicalId, version } = record;
    const blueprint = await catalog.inspectBlueprint(canonicalId, version);
    const entry = catalog.get(canonicalId);
    const original = await loadInheritedBuilding(predecessor);
    assert.equal(sha256(JSON.stringify(original)), predecessor.version);
    assert.equal(record.predecessor.version, predecessor.version);
    assert.notEqual(version, predecessor.version);
    assert.equal(await catalog.inspectBlueprint(canonicalId, predecessor.version), null);
    assert.deepEqual(blueprint.placements.map(row => row.at), original.placements.map(row => row.at));
    assert.deepEqual(blueprint.walkable, original.walkable);
    assert.equal(validateService(blueprint), true);
    assert.equal(entry.disposition, 'provisional');
    assert.equal(sha256(JSON.stringify(blueprint)), version);
    assert.equal(blueprint.placements.length, expectedCells);
    assert.equal(blueprint.rooms.length, expectedRooms);
    assert.equal(blueprint.portals.length, expectedDoors);
    assert.deepEqual(Object.values(blueprint.footprint), record.dimensions);
    assert.equal(blueprint.architecturalIdentity.uncovered.length, name === 'ochreshade' ? 2 : 3);

    const producer = await import(new URL(record.sourcePath, root));
    const overlay = producer[record.pairedDoorOverlay.sourceExport]();
    assert.equal(sha256(JSON.stringify(overlay.doors)), record.pairedDoorOverlay.version);
    const native = (await readJson(record.nativeEvidence)).rows.find(row => row.canonicalId === canonicalId);
    const visual = await readJson(record.visualEvidence);
    assert.equal(native.version, version);
    assert.equal(native.replay.reachableFromEntrance, blueprint.walkable.length);
    assert.equal(native.replay.preservedDoorPairs, expectedDoors);
    assert.equal(visual.version, version);
    assert.equal(visual.sourceBlob, record.sourceBlob);
    assert.equal(visual.totalImages, 12);
    if (name === 'ochreshade') {
      assert.equal(blueprint.placements.find(cell => cell.purpose === 'tack bench').asset, 'pack4:058');
      assert.equal(blueprint.placements.find(cell => cell.purpose === 'grooming table').asset, 'pack4:059');
    } else {
      const counter = blueprint.placements.find(cell => cell.purpose === 'registry counter');
      assert.equal(counter.asset, 'pack5:086');
      assert.equal(counter.variant, 'ledger-service');
      assert.equal(native.replay.pack5Instances, 1);
    }
    for (const settlement of ['village', 'town', 'city']) {
      assert.equal(await catalog.loadBlueprint(canonicalId, { settlement, version }), null);
    }
  });
}

for (const [name, expectedCells, expectedRooms, expectedStairs] of [
  ['fenwillow', 5066, 5, 0],
  ['redwash', 2849, 4, 0],
  ['cragwick', 5559, 5, 4],
]) {
  test(`${name} keeps the original layout and binds the tested native material repair`, async () => {
    const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
    const [original] = (await readJson(`authored-${name}.json`)).rows;
    const { canonicalId } = original;
    const record = (await readJson('physical-source-repairs.json')).rows.find(row => row.canonicalId === canonicalId);
    const { version } = record;
    const blueprint = await catalog.inspectBlueprint(canonicalId, version);
    assert.equal(validateTrade(blueprint).voxels, expectedCells);
    assert.equal(blueprint.rooms.length, expectedRooms);
    assert.equal(sha256(JSON.stringify(blueprint)), version);
    assert.equal(catalog.get(canonicalId).disposition, 'provisional');
    assert.equal(catalog.get(canonicalId).sourceVersion, version);
    assert.equal(record.predecessor.version, original.version);
    const archived = await loadInheritedBuilding(original);
    assert.equal(sha256(JSON.stringify(archived)), original.version);
    const [firstRepair] = record.priorRepairs;
    const former = await loadInheritedBuilding(firstRepair);
    assert.equal(sha256(JSON.stringify(former)), firstRepair.version);
    assert.deepEqual(blueprint.voxels, former.voxels);
    const coordinates = row => row.voxels.map(cell => [cell.x, cell.y, cell.z, cell.kind]);
    assert.deepEqual(coordinates(blueprint), coordinates(archived));
    const [physical, historical, native, visual] = await Promise.all([
      readJson(original.physicalEvidence), readJson(original.historicalComparison),
      readJson(record.nativeEvidence), readJson(record.visualEvidence),
    ]);
    const clearance = physical.rows.find(row => row.canonicalId === canonicalId);
    const originality = historical.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(clearance.version, original.version);
    assert.equal(clearance.reachedPositions, record.navigation);
    assert.equal(clearance.verifiedStairs, expectedStairs);
    assert.equal(originality.version, original.version);
    const replay = native.rows.find(row => row.canonicalId === canonicalId);
    assert.equal(replay.version, version);
    assert.equal(replay.predecessorVersion, firstRepair.version);
    assert.equal(replay.replay.navigation.reachedPositions, record.navigation);
    assert.deepEqual(replay.rotations.map(row => row.turns), [0, 1, 2, 3]);
    assert.ok(replay.rotations.every(row => row.openPositionChecks === record.navigation &&
      row.rendering.maximumUpperBytes <= native.upperSectionBudgetBytes));
    assert.equal(originality.comparisonCount, 335);
    assert.deepEqual(originality.violations, []);
    assert.equal(visual.version, version);
    assert.equal(visual.sourceBlob, record.sourceBlob);
    assert.equal(visual.totalImages, 12);
    assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'town', version }), null);
  });
}

for (const [name, expectedCells, expectedPositions, expectedDoors, natural] of [
  ['brumewick', 3779, 386, 7, true],
  ['siltarch', 4655, 738, 9, false],
]) {
  test(`${name} exposes the exact voxel source and scoped native replay`, async () => {
    const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
    const [record] = (await readJson(`authored-${name}.json`)).rows;
    const { canonicalId, version } = record;
    const blueprint = await catalog.inspectBlueprint(canonicalId, version);
    assert.equal(validateHousing(blueprint), true);
    assert.equal(sha256(JSON.stringify(blueprint)), version);
    assert.equal(blueprint.placements.length, expectedCells);
    assert.equal(blueprint.walkable.length, expectedPositions);
    assert.equal(blueprint.portals.length, expectedDoors);
    const native = (await readJson(record.nativeEvidence)).rows.find(row => row.canonicalId === canonicalId);
    assert.equal(native.version, version);
    assert.equal(native.naturalTerrain, natural);
    assert.equal(native.replay.reachableFromEntrance, expectedPositions);
    assert.equal(native.replay.preservedDoorPairs, expectedDoors);
    assert.equal(catalog.get(canonicalId).disposition, 'provisional');
    assert.equal(await catalog.loadBlueprint(canonicalId, { settlement: 'town', version }), null);
  });
}

test('the recovered 4A blueprints replay from the pinned original producers and schema', async () => {
  const catalog = createBuildingCatalog(ledger, { sources: recovery.rows, loadSource: loadInheritedBuilding });
  assert.equal(recovery.rows.length, 17);
  const validatedPaths = new Set();
  for (const source of recovery.rows) {
    if (!validatedPaths.has(source.sourcePath)) {
      const bytes = await readFile(new URL(source.sourcePath, root));
      const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
      assert.equal(blob, source.sourceBlob);
      validatedPaths.add(source.sourcePath);
    }
    const blueprint = await catalog.inspectBlueprint(source.canonicalId, source.version);
    const report = validateBlueprint(blueprint);
    assert.equal(report.occupiedCells, source.placements);
    assert.equal(report.walkableCells, source.navigation);
    assert.equal(report.rooms, source.rooms);
    assert.deepEqual(blueprint.bounds, source.dimensions);
    assert.equal(sha256(JSON.stringify(blueprint)), source.version);
  }
});

test('concurrent loads for the same version share work and refused loads do not leak capacity', async () => {
  let release;
  let loads = 0;
  const catalog = createBuildingCatalog(ledger, {
    sources: recovery.rows,
    maxConcurrentLoads: 1,
    loadSource: source => {
      loads++;
      return new Promise(resolve => { release = () => resolve({ id: source.canonicalId }); });
    },
  });
  const [first, second] = recovery.rows;
  assert.equal(await catalog.inspectBlueprint(first.canonicalId, 'old-version'), null);
  const pending = catalog.inspectBlueprint(first.canonicalId);
  const duplicate = catalog.inspectBlueprint(first.canonicalId);
  await assert.rejects(catalog.inspectBlueprint(second.canonicalId), /load limit/);
  release();
  assert.strictEqual(await pending, await duplicate);
  assert.equal(loads, 1);
  const next = catalog.inspectBlueprint(second.canonicalId);
  await Promise.resolve();
  release();
  assert.equal((await next).id, second.canonicalId);
});

test('settlement access requires a complete admission for the exact geometry version', async () => {
  const source = recovery.rows[0];
  const admission = {
    canonicalId: source.canonicalId,
    sourceVersion: source.version,
    settlements: ['city', 'town'],
    receipts: {
      structural: 'fixture/structure', functional: 'fixture/function', visual: 'fixture/visual',
      placement: 'fixture/placement', approval: 'fixture/approval',
    },
    placement: {
      canonicalId: source.canonicalId, sourceVersion: source.version, dimensions: source.dimensions,
      foundations: [[1, 1]], entrances: [{ at: [1, 1, 0], facing: 'north', road: true }],
      orientations: [0], setbacks: 0, surfaceKinds: ['ground'],
      maxFoundationDepth: 0, maxFoundationCells: 0, maxSurfaceRise: 0,
    },
  };
  const options = { sources: [source], loadSource: loadInheritedBuilding };
  assert.throws(() => createBuildingCatalog(ledger, {
    ...options, admissions: [{ ...admission, sourceVersion: 'old-version' }],
  }), /incomplete or stale/);
  assert.throws(() => createBuildingCatalog(ledger, {
    ...options, admissions: [{ ...admission, receipts: {} }],
  }), /incomplete or stale/);

  const catalog = createBuildingCatalog(ledger, { ...options, admissions: [admission] });
  const available = catalog.query({ settlement: 'city', biome: 'snow' });
  assert.deepEqual(available.map(row => row.canonicalId), [source.canonicalId]);
  assert.equal(await catalog.loadBlueprint(source.canonicalId, { settlement: 'village' }), null);
  assert.equal(await catalog.loadBlueprint(source.canonicalId, {
    settlement: 'town', version: 'old-version',
  }), null);
  const building = await catalog.loadBlueprint(source.canonicalId, { settlement: 'town' });
  assert.equal(building.id, source.canonicalId);

  const request = { settlement: 'city', origin: [0, 10, 0], turns: 0 };
  const world = {
    surfaceAt: () => ({ topY: 9, kind: 'ground', bearing: true }),
    isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
  };
  assert.equal(catalog.planPlacement(source.canonicalId, request, world).ok, true);
  assert.equal(catalog.planPlacement(source.canonicalId, { ...request, settlement: 'village' }, world), null);
});


test('regional source recoveries retain precise blob identities and lazy geometry adapters', async () => {
  const sources = [...moreSources.rows, ...services.rows];
  const catalog = createBuildingCatalog(ledger, { sources, loadSource: loadInheritedBuilding });
  assert.equal(sources.length, 45);
  const blobs = new Map();
  for (const source of sources) {
    if (!blobs.has(source.sourcePath)) {
      const bytes = await readFile(new URL(source.sourcePath, root));
      blobs.set(source.sourcePath, createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'));
    }
    assert.equal(blobs.get(source.sourcePath), source.sourceBlob);
    assert.equal(catalog.get(source.canonicalId).sourceVersion, source.version);
  }

  const replay = new Map([
    ['roadmap-1a', validateHousing], ['roadmap-1b', validateService],
    ['roadmap-2b', validateTrade], ['roadmap-4b', validateInstitutions],
  ]);
  for (const [allocation, validate] of replay) {
    const source = sources.find(source => source.slot.startsWith(allocation + '/'));
    const blueprint = await catalog.inspectBlueprint(source.canonicalId, source.version);
    validate(blueprint);
    const geometry = blueprint.cells ?? blueprint.voxels ?? blueprint.placements;
    assert.equal(geometry.length, source.placements);
    const signature = sha256(JSON.stringify(geometry));
    assert.equal(signature, source.signature);
    const version = source.versionBasis === 'compiled-cells-and-source' ?
      sha256(source.sourceBlob + '\n' + signature) : sha256(JSON.stringify(blueprint));
    assert.equal(version, source.version);
  }

  const [sunquill] = tradeLineage.rows;
  const updated = createBuildingCatalog(ledger, { sources: tradeLineage.rows, loadSource: loadInheritedBuilding });
  assert.equal(updated.get(sunquill.canonicalId).disposition, 'provisional');
  const effective = await updated.inspectBlueprint(sunquill.canonicalId, sunquill.version);
  assert.equal(validateTrade(effective).voxels, 2256);
  assert.equal(sha256(JSON.stringify(effective)), sunquill.version);
  assert.deepEqual(tradeLineage.lineage.map(version => version.placements), [1829, 1879, 2256]);
});

test('isolated placement fixtures select real blueprint versions across five biomes and three settlements', async () => {
  const biomes = ['temperate', 'desert', 'snow', 'enchanted-forest', 'mountain'];
  const settlements = [['village', 'small'], ['town', 'medium'], ['city', 'large']];
  const sources = [...recovery.rows, ...moreSources.rows, ...services.rows]
    .filter(source => source.sourceSelection !== 'array')
    .sort((left, right) => left.placements - right.placements);
  const examples = biomes.flatMap(biome => settlements.map(([settlement, size]) => {
    const source = sources.find(row => {
      const [, , rowBiome, rowSize] = row.slot.split('/');
      return rowBiome === biome && rowSize === size;
    });
    assert.ok(source, `fixture source missing for ${biome} and ${size}`);
    return { biome, settlement, size, source };
  }));
  const catalog = createBuildingCatalog(ledger, {
    sources: examples.map(({ source }) => source),
    loadSource: loadInheritedBuilding,
    admissions: examples.map(({ settlement, source }) => {
      const [width, , depth] = source.dimensions;
      return {
        canonicalId: source.canonicalId,
        sourceVersion: source.version,
        settlements: [settlement],
        // The terrain and approvals are fixture inputs, not catalog admissions.
        receipts: {
          structural: 'fixture/structure', functional: 'fixture/function', visual: 'fixture/visual',
          placement: 'fixture/placement', approval: 'fixture/approval',
        },
        placement: {
          canonicalId: source.canonicalId, sourceVersion: source.version, dimensions: source.dimensions,
          foundations: [[0, 0], [width - 1, depth - 1]],
          entrances: [{ at: [1, 1, 0], facing: 'north', road: true }],
          orientations: [0, 1, 2, 3], setbacks: 2, surfaceKinds: ['ground'],
          maxFoundationDepth: 1, maxFoundationCells: 2, maxSurfaceRise: 1,
        },
      };
    }),
  });

  const reservations = [];
  const overlaps = (left, right) => left.min.every((min, axis) =>
    min < right.max[axis] && right.min[axis] < left.max[axis]);
  const terrain = {
    surfaceAt: (x, z) => ({ topY: (x + z) % 2 ? 9 : 10, kind: 'ground', bearing: true }),
    isClear: bounds => reservations.every(reserved => !overlaps(bounds, reserved)),
    canUseEntrance: anchor => anchor.at[1] === 12,
    canConnectRoad: anchor => anchor.road && ['north', 'south', 'east', 'west'].includes(anchor.facing),
  };

  for (const [index, { biome, settlement, size, source }] of examples.entries()) {
    const [entry, other] = catalog.query({ biome, settlement, size });
    assert.equal(entry.canonicalId, source.canonicalId);
    assert.equal(other, undefined);
    const request = {
      settlement, origin: [index * 512, 11, 0], turns: index % 4, version: source.version,
    };
    const plan = catalog.planPlacement(entry.canonicalId, request, terrain);
    assert.equal(plan.ok, true);
    assert.deepEqual(catalog.planPlacement(entry.canonicalId, request, terrain), plan);
    assert.equal((await catalog.loadBlueprint(entry.canonicalId, request)).id, source.canonicalId);
    reservations.push(plan.bounds);
    assert.deepEqual(catalog.planPlacement(entry.canonicalId, request, terrain),
      { ok: false, reason: 'clearance' });
  }
  assert.equal(reservations.length, 15);
});


test('all 315 historical 4A slots are bound to the original versioned source producers', async () => {
  const catalog = createBuildingCatalog(ledger, {
    sources: civicSources.rows, loadSource: loadInheritedBuilding,
  });
  const entries = catalog.query().filter(entry => entry.allocation === 'roadmap-4a');
  assert.equal(entries.length, 315);
  assert.ok(entries.every(entry => entry.sourceVersion && entry.dimensions));
  for (const selected of [civicSources.rows.find(row => row.sourceSelection === 'args'),
    civicSources.rows.find(row => !row.sourceSelection)]) {
    const blueprint = await catalog.inspectBlueprint(selected.canonicalId, selected.version);
    assert.equal(blueprint.id, selected.canonicalId);
    assert.equal(blueprint.cells.length, selected.placements);
    assert.equal(sha256(JSON.stringify(blueprint)), selected.version);
  }
});

test('all 345 industrial sources load under their preserved canonical and producer IDs', async () => {
  const industry = await readJson('bound-roadmap-3a.json');
  const catalog = createBuildingCatalog(ledger, { sources: industry.rows, loadSource: loadInheritedBuilding });
  assert.equal(industry.rows.length, 345);
  const legacy = industry.rows.find(row => row.producerId);
  const linked = industry.rows.find(row => row.evidencePath);
  for (const record of [legacy, linked]) {
    const id = record.producerId ?? record.canonicalId;
    const entry = catalog.get(id);
    assert.equal(entry.canonicalId, record.canonicalId);
    assert.strictEqual(entry, catalog.get(record.canonicalId));
    const blueprint = await catalog.inspectBlueprint(id, record.version);
    assert.equal(blueprint.id, id);
    assert.equal(sha256(JSON.stringify(blueprint)), record.version);
  }
});


test('the repository entry point combines the catalog and source bindings', async () => {
  const catalog = await openUnifiedBuildingCatalog({
    readJson: async url => JSON.parse(await readFile(url)),
  });
  const entries = catalog.query();
  assert.equal(entries.length, 3030);
  const coverage = await readJson('catalog-coverage.json');
  assert.equal(entries.filter(entry => entry.sourceVersion).length, coverage.total.boundGeometry);
  const source = catalog.get('r1:house:desert:small:020');
  assert.equal((await catalog.inspectBlueprint(source.canonicalId, source.sourceVersion)).id,
    source.canonicalId);
  assert.deepEqual(catalog.query({ settlement: 'village' }), []);
});


test('commerce binds only compatible lineage and retains alternate published sources', async () => {
  const commerce = await readJson('bound-roadmap-2a.json');
  const successors = await readJson('bound-roadmap-2a-successors.json');
  assert.equal(commerce.rows.length, 243);
  assert.equal(commerce.alternateSources.length, 177);
  assert.equal(successors.rows.length, 177);
  assert.deepEqual(successors.pending, []);
  assert.equal(new Set([...commerce.rows, ...commerce.alternateSources]
    .map(source => source.canonicalId)).size, 420);
  const catalog = createBuildingCatalog(ledger, { sources: commerce.rows, loadSource: loadInheritedBuilding });
  const [source] = commerce.rows;
  const blueprint = await catalog.inspectBlueprint(source.canonicalId, source.version);
  assert.equal(blueprint.voxels.length, source.placements);
  assert.equal(sha256(JSON.stringify(blueprint)), source.version);
  const [alternative] = commerce.alternateSources;
  assert.equal(await catalog.inspectBlueprint(alternative.canonicalId), null);
  const complete = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
  assert.equal(complete.query().filter(row => row.allocation === 'roadmap-2a' && row.sourceVersion).length, 420);
  for (const [id, count] of [['r2:general-store:snow:medium:03', 7895], ['r2:pet-shop:desert:large:04', 13080],
    ['r2:potion-shop:snow:small:05', 5136]]) {
    const binding = successors.rows.find(row => row.canonicalId === id);
    const blueprint = await complete.inspectBlueprint(id, binding.version);
    assert.equal(sha256(JSON.stringify(blueprint)), binding.version);
    assert.equal(blueprint.voxels.length, count);
    const frozen = commerce.alternateSources.find(row => row.canonicalId === id);
    assert.equal(await complete.inspectBlueprint(id, frozen.version), null);
    assert.equal(await complete.loadBlueprint(id, { settlement: 'town' }), null);
  }
});


test('the institution index binds all 285 slots and preserves historical manifest provenance', async () => {
  const institutions = await readJson('bound-roadmap-4b.json');
  const recovered = moreSources.rows.filter(row => row.slot.startsWith('roadmap-4b/'));
  const catalog = createBuildingCatalog(ledger, {
    sources: [...institutions.rows, ...recovered],
    loadSource: loadInheritedBuilding,
  });
  const entries = catalog.query().filter(entry => entry.allocation === 'roadmap-4b');
  assert.equal(entries.length, 285);
  assert.ok(entries.every(entry => entry.sourceVersion && entry.dimensions));
  const [example] = institutions.rows
    .filter(row => row.evidencePath && row.sourcePath.endsWith('/m1-exemplars.mjs'));
  const exact = institutions.rows
    .filter(row => row.sourceSelection === 'cohort')
    .sort((a, b) => a.sourceGroupSize - b.sourceGroupSize)[0];
  for (const record of [example, exact]) {
    assert.ok(record);
    const blueprint = await catalog.inspectBlueprint(record.canonicalId, record.version);
    assert.equal(blueprint.cells.length, record.placements);
    assert.equal(sha256(JSON.stringify(blueprint)), record.version);
  }
});
