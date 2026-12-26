import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { inspectLedgerClerk, ledgerService, ledgerSource, ledgerSources, readLedgerPlacements } from '../src/civilization/ordinary-ledger-clerk.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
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
  const services = ['bank', 'guildhall'].flatMap(category => {
    const { arrival, destination } = ledgerService(category);
    return [arrival, destination];
  });
  assert.equal(new Set(services).size, 4);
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

// Supply a private guildhall site directory to exercise the real recovered construction.
if (process.env.GUILD_PROOF) test('the recovered guildhall needs the original tables and its live paved street', async () => {
  const read = file => JSON.parse(readFileSync(resolve(process.env.GUILD_PROOF, file)));
  const blueprint = read('original.json'), survey = read('native-report.json'), { placement, paving } = read('native-pair.json');
  const scope = villagePlacementStageScope(placement);
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const paved = openVillagePlacementStage(paving, scope).stage, [plot] = paved.plots;
  const source = ledgerSource(plot), [result] = survey.results;
  assert.equal(source.category, 'guildhall');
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
  const custody = receipts(scope, [plot], sha(placement), sha(paving));
  const load = (data, current = () => true) => readLedgerPlacements(world, custody, {
    get: () => ({ ...source, settlements: ['village'], placement: contract }), loadBlueprint: data,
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
