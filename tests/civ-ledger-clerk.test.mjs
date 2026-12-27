import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { inspectLedgerClerk, ledgerService, ledgerSource, ledgerSources, readLedgerPlacements } from '../src/civilization/ordinary-ledger-clerk.mjs';
import { guildLedgerSpace, originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
import { authorizeOrdinaryInstitutionHill, supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { draftVillagePlacementStorage } from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementReceiptReference,
  villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../src/environment-ground.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const unknown = '0'.repeat(64);
const guild = ledgerSources.find(row => row.canonicalId === 'r4:guildhall:temperate:small:02');
const scope = { site: 'civ:surface-v1:1775983142:-18:-3', seed: 1775983142, generator };
const plot = { canonicalId: guild.canonicalId, sourceVersion: guild.sourceVersion, origin: [-13477, 8, -1929], turns: 0 };

function receipts(scope, placements, placementSha256 = '1'.repeat(64), pavedStageSha256 = '2'.repeat(64)) {
  const reference = villagePlacementReceiptReference(scope, placementSha256, 'placement');
  const road = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  return { scope, placementSha256, pavedStageSha256,
    placement: { revision: 1, claim: scope.site, request: { source: 'civ:placement', evidence: reference },
      outcome: JSON.stringify({ reference, placements }) },
    paving: { revision: 2, claim: scope.site + ':road', request: { source: 'civ:road', expectedRevision: 1, evidence: road }, outcome: road } };
}

test('ledger clerks require distinct exact Alpha originals at their registered orientation', () => {
  assert.equal(new Set(ledgerSources.map(row => row.canonicalId)).size, ledgerSources.length);
  assert.equal(new Set(ledgerSources.map(row => row.sourceVersion)).size, ledgerSources.length);
  for (const row of ledgerSources) {
    assert(allowsNewAlphaBuilding(row));
    assert.equal(row.category, row.canonicalId.split(':')[1]);
    assert.match(row.placementSha256, /^[0-9a-f]{64}$/);
    assert.equal(ledgerSource({ ...row, turns: 0 }), row);
    for (const turns of [undefined, 1, 2, 3]) assert.equal(ledgerSource({ ...row, turns }), undefined);
    assert.equal(ledgerSource({ ...row, turns: 0, sourceVersion: unknown }), undefined);
  }
  assert.equal(ledgerSource({ ...plot, sourceVersion: ledgerSources.find(row => row.category === 'bank').sourceVersion }), undefined);
  assert.equal(ledgerService('civic-hall'), null);
  const services = ['bank', 'guildhall', 'embassy'].flatMap(category => {
    const { arrival, destination } = ledgerService(category);
    return [arrival, destination];
  });
  assert.equal(new Set(services).size, 6);
});

const world = { seed: scope.seed, base: { generationProfile: { generator } }, get: () => assert.fail('Premature terrain read') };
test('invalid placement, road, site and turn are refused before catalog access', async () => {
  const unexpected = { get: () => assert.fail('Invalid placement reached the catalog') };
  const valid = receipts(scope, [plot]);
  const reject = async (input, current = true) =>
    assert.deepEqual(await readLedgerPlacements(world, input, unexpected, () => current), []);
  await reject(valid, false);
  await reject(null);
  await reject({ ...valid, placement: { ...valid.placement, revision: 2 } });
  await reject({ ...valid, placement: { ...valid.placement, outcome: valid.paving.outcome } });
  await reject({ ...valid, paving: { ...valid.paving, claim: scope.site } });
  await reject({ ...valid, paving: { ...valid.paving, request: { ...valid.paving.request, expectedRevision: 0 } } });
  await reject({ ...valid, pavedStageSha256: valid.placementSha256 });
  await reject(receipts({ ...scope, generator: 'foreign' }, [plot]));
  await reject(receipts({ ...scope, seed: scope.seed + 1 }, [plot]));
  for (const change of [{ turns: 1 }, { sourceVersion: unknown }, { origin: [0, 8, 0] }])
    await reject(receipts(scope, [{ ...plot, ...change }]));
});

test('wrong catalog metadata or a changed placement contract cannot load a clerk blueprint', async () => {
  const valid = receipts(scope, [plot]);
  const entry = { ...guild, settlements: ['village'], get placement() { assert.fail('Invalid catalog metadata reached contract lookup'); } };
  const reject = async value => {
    let reads = 0;
    const catalog = { get(id) { reads++; assert.equal(id, plot.canonicalId); return value; },
      loadBlueprint: () => assert.fail('Refused catalog row loaded a blueprint') };
    assert.deepEqual(await readLedgerPlacements(world, valid, catalog, () => true), []);
    assert.equal(reads, 1);
  };
  await reject(undefined);
  for (const wrong of [{ canonicalId: 'r4:guildhall:temperate:small:01' }, { sourceVersion: unknown },
    { category: 'bank' }, { size: 'large' }, { biome: 'mountain' }, { settlements: ['town'] }])
    await reject(Object.assign(Object.create(entry), wrong));
  await reject({ ...guild, settlements: ['village'], placement: {} });
});

test('town guild clerks are scoped by settlement, biome, source and orientation', async () => {
  const town = { site: 'civ:surface-v1:1775983142:4:-2', seed: 1775983142, generator };
  const exact = ledgerSources.find(r => r.canonicalId === 'r4:guildhall:temperate:large:01');
  const site = { classification: 'town', biome: 'temperate' };
  const row = { canonicalId: exact.canonicalId, sourceVersion: exact.sourceVersion, origin: [3288,9,-1191], turns: 0 };
  assert.equal(exact.settlement, 'town');
  assert(supportsOrdinaryInstitutionHillSite(site, row));
  assert(supportsOrdinaryInstitutionHillSite(site, { ...row, orientations: [0] }));
  for (const changes of [{ sourceVersion: unknown }, { turns: 1 }, { orientations: [0,1] }, { orientations: [] }])
    assert.equal(supportsOrdinaryInstitutionHillSite(site, { ...row, ...changes }), false);
  assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, biome: 'snow' }, row), false);
  assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, classification: 'city' }, row), false);
  let reads = 0;
  const check = async (at, placement) => {
    assert.deepEqual(await readLedgerPlacements(world, receipts(at, [placement]),
      { get() { reads++; return undefined; } }, () => true), []);
  };
  await check(scope, { ...row, origin: plot.origin });
  await check(town, { ...plot, origin: row.origin });
  assert.equal(reads, 0);
  await check(town, row);
  assert.equal(reads, 1);
});

test('service requires a specific records bay, ledger or the original belfry waypoint', () => {
  const source = { type: 'guildhall', id: 'r4:guildhall:enchanted-forest:medium:01' };
  const bay = { kind: 'records-bridge', id: 'glass-link-ledger-bay' };
  assert.equal(guildLedgerSpace({ ...source, spaces: [bay] }), bay);
  assert.equal(guildLedgerSpace({ ...source, spaces: [{ ...bay, id: 'shared-facility' }] }), undefined);
  assert.equal(guildLedgerSpace({ ...source, id: guild.canonicalId, spaces: [bay] }), undefined);
  const arm = { type: 'guildhall', id: 'r4:guildhall:mountain:small:01',
    architecturalNotes: { structuralSignature: ['cruciform',31,28,'west-guild-meeting','east-tools-shop','north-ledger-belfry'] },
    navigation: [{ mode: 'walk', at: [15,1,22] }] };
  assert.deepEqual(guildLedgerSpace(arm).access, arm.navigation[0].at);
  assert.equal(guildLedgerSpace({ ...arm, navigation: [] }), undefined);
  assert.equal(guildLedgerSpace({ ...arm, architecturalNotes: {} }), undefined);
  assert.equal(guildLedgerSpace({ ...arm, type: 'library' }), undefined);
});

// Supply a private site directory to exercise the real recovered construction.
for (const [category, directory] of [['guildhall', process.env.GUILD_PROOF], ['embassy', process.env.EMBASSY_PROOF]]) {
if (directory) test('the recovered ' + category + ' needs the original tables and its live paved street', async () => {
  const read = file => JSON.parse(readFileSync(resolve(directory, file)));
  const blueprint = read('original.json'), survey = read('native-report.json'), { placement, paving } = read('native-pair.json');
  const scope = villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const paved = openVillagePlacementStage(paving, scope).stage, [plot] = paved.plots;
  const source = ledgerSource(plot), [result] = survey.results;
  assert.equal(source.category, category);
  assert.deepEqual([survey.saveUnchanged, survey.productionQualified, survey.site.id, plot.canonicalId, plot.sourceVersion,
    result.state, result.accepted.stageSha256, result.accepted.pavedStageSha256],
  [true, false, scope.site, blueprint.id, sha(JSON.stringify(blueprint)), 'native-placement', sha(placement), sha(paving)]);
  const storage = draftVillagePlacementStorage(scope.seed, paved.staged);
  const { world, source: restored } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(restored, 'primary');
  mountSettlementConstruction(world, storage, { allowCompactPack1: true, includePack3: true });

  // Serialize the Builder contract in its recorded field order for the turn-zero receiver.
  const { canonicalId, sourceVersion, dimensions, foundations, entrances, surfaceKinds, setbacks,
    maxFoundationDepth, maxFoundationCells, maxSurfaceRise } = originalInstitutionPlacement(blueprint, plot.sourceVersion).placement;
  const contract = { canonicalId, sourceVersion, dimensions, foundations, entrances, orientations: [0], surfaceKinds,
    setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise };
  assert.equal(sha(JSON.stringify(contract)), source.placementSha256);
  assert.equal(source.settlement, survey.site.classification);
  if (source.settlement === 'town') {
    assert(await authorizeOrdinaryInstitutionHill(survey.site, blueprint, contract));
    assert.equal(await authorizeOrdinaryInstitutionHill(survey.site, { ...blueprint, cells: blueprint.cells.slice(1) }, contract), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(survey.site, blueprint, { ...contract, setbacks: 0 }), null);
  }
  const custody = receipts(scope, [plot], sha(placement), sha(paving));
  const load = (data, current = () => true) => readLedgerPlacements(world, custody, {
    get: () => ({ ...source, settlements: [source.settlement], placement: contract }), loadBlueprint: data,
  }, current);
  assert.deepEqual(await load(() => blueprint), [{ plot, source, blueprint }]);
  assert.deepEqual(await load(() => ({ ...blueprint, cells: blueprint.cells.slice(1) })), []);
  let active = true;
  assert.deepEqual(await load(() => { active = false; return blueprint; }, () => active), []);

  const roads = paved.road.map(row => row.at.join());
  const inspect = (world, street = roads) => inspectLedgerClerk(world, blueprint, plot, scope, street);
  const { outbound, returning, ...expected } = result.accepted.interiors.clerk;
  assert(outbound.ok && returning.ok);
  assert.deepEqual(inspect(world), expected);
  assert.equal(inspect(world, []), null);
  if (category === 'embassy') {
    const access = kind => blueprint.spaces.find(space => space.kind === kind).access.map((v, i) => v + plot.origin[i]);
    assert.deepEqual(expected.records, access('consular-office'));
    assert.deepEqual(expected.council, access(source.recordsRoom));
    for (const kind of ['consular-office', source.recordsRoom]) {
      const spaces = blueprint.spaces.filter(room => room.kind !== kind);
      assert.equal(inspectLedgerClerk(world, { ...blueprint, spaces }, plot, scope, roads), null);
    }
    for (const [x, y, z] of [expected.records, expected.council]) {
      assert.equal(expected.floor, world.get(x, y - 1, z));
      const missing = Object.create(world, { get: { value: (a, b, c) =>
        a === x && b === y - 1 && c === z ? 0 : world.get(a, b, c) } });
      assert.equal(inspect(missing), null);
    }
  }
  const table = expected.fixtures.find(f => f.pack2);
  assert(table);
  const rotated = Object.create(world, { getPack2State: { value(...at) {
    const state = world.getPack2State(...at);
    return at.join() === table.at.join() ? { ...state, rotation: (state.rotation + 1) % 4 } : state;
  } } });
  assert.equal(inspect(rotated), null);
  // Removing a paver removes both the voxel and its Pack 2 state.
  const unpaved = Object.create(world, {
    get: { value: (...at) => roads.includes(at.join()) ? 0 : world.get(...at) },
    getPack2State: { value: (...at) => roads.includes(at.join()) ? null : world.getPack2State(...at) },
  });
  assert.equal(inspect(unpaved), null);
  assert.deepEqual(inspect(world), expected);
});
}
