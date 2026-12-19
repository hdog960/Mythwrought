import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { prestigeFootingCandidates, scoutCatalogFooting } from '../src/civilization/prestige-footing-scout.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../src/civilization/settlement-materializer.mjs';
import { preflightPrestigeParcels } from '../src/civilization/settlement-prestige-preflight.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, scanHearthPlot, surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { createMobSourceRevision, markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
const withoutTime = result => JSON.parse(JSON.stringify(result, (key, value) => key === 'milliseconds' ? undefined : value));
// Road detours have their own lane. This stub only lets focused footing tests finish; it proves no road.
const roadStub = () => ({ ok: true, stub: true });
const log = (label, value) => console.log('# ' + label + ' ' + JSON.stringify(value));

test('candidate order is deterministic, door-anchored, gated by approved turns, and adds road sockets only when asked', () => {
  const contract = { dimensions: [5, 4, 3], orientations: [0, 1, 2], entrances: [{ at: [2, 1, 0], facing: 'north', road: true }] };
  const parcel = { id: 'p', pose: { origin: [100, 10, 200], turns: 0 }, roadAnchor: [102, 10, 192], reviewedTurns: [1] };
  const pavers = new Set(['110,192', '96,190']);
  const memo = { read: (x, z) => pavers.has(x + ',' + z) ? { topY: 9, id: 71 } : { topY: 9, id: 1 } };
  const first = prestigeFootingCandidates(contract, parcel, memo, 71, { doorRadius: 1 }, false);
  assert.deepEqual(first, prestigeFootingCandidates(contract, parcel, memo, 71, { doorRadius: 1 }, false));
  assert.deepEqual(first[0], { source: 'original', origin: [100, 10, 200], turns: 0, door: [102, 200], facing: 'north', cost: 0, ring: 0 });
  // Turn 2 is in the contract but not reviewed for this lot, so it is never generated.
  assert.deepEqual([...new Set(first.map(row => row.turns))], [0, 1]);
  assert.equal(first.filter(row => row.source === 'road-socket').length, 0);
  // Rings grow outward: every ring-1 pose precedes every ring-2 pose.
  assert.deepEqual(first.map(row => row.ring), [0, 0, ...Array(16).fill(1)]);
  for (const row of first) {
    const sideways = row.turns === 1;
    const door = sideways ? [3 - 1 - 0, 2] : [2, 0];
    assert.ok(Math.abs(row.origin[0] + door[0] - 102) <= 1 && Math.abs(row.origin[2] + door[1] - 200) <= 1);
  }
  const unsound = prestigeFootingCandidates(contract, parcel, memo, 71, { doorRadius: 1 }, true);
  const sockets = unsound.filter(row => row.source === 'road-socket');
  assert.deepEqual(sockets.map(row => [row.door, row.turns]), [[[96, 196], 0], [[90, 190], 1], [[110, 198], 0], [[104, 192], 1]]);
  assert.equal(prestigeFootingCandidates(contract, parcel, memo, 71, { doorRadius: 3, maxCandidates: 10 }, true).length, 10);
});

async function openProduction() {
  const assetOrigin = new URL('http://localhost/assets/civilization/');
  const localAssets = new URL('../assets/civilization/', import.meta.url);
  return openOrdinaryDesertProduction({ assets: assetOrigin, async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice(assetOrigin.pathname.length), localAssets)));
  } });
}

const real = (async () => {
  const fixture = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/native-stage-pair.json.gz', import.meta.url));
  assert.equal(sha(fixture), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
  const { placement } = JSON.parse(gunzipSync(fixture));
  const scope = villagePlacementStageScope(placement);
  const { stage } = openVillagePlacementStage(placement, scope);
  const storage = storageForVillageImage(scope.seed, stage.before);
  const { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const site = discoverProceduralSettlementSite(world, 9, 8);
  const production = await openProduction();
  const { catalog } = production;
  const planFor = id => (_contract, pose, terrain) =>
    catalog.planPlacement(id, { ...pose, settlement: site.classification, version: catalog.get(id).sourceVersion }, terrain);
  const state = () => sha(JSON.stringify(world.save())) + ':' + sha(JSON.stringify(world.pack2Snapshot())) +
    ':' + createMobSourceRevision(world)();
  return { world, site, catalog, planFor, state, scope, storage, production };
})();

// Every real case goes through the one shared catalog entry point; no building has code of its own.
function scout(env, id, origin, turns, extra = {}) {
  const { world, site, catalog } = env;
  return scoutCatalogFooting({ world, site, catalog, canonicalId: id, sourceVersion: catalog.get(id).sourceVersion,
    parcel: { id, pose: { origin, turns }, roadAnchor: [origin[0], origin[1], origin[2] - 8] }, roadPaving: VILLAGE_ROAD_PAVING_ID,
    connectRoad: roadStub, ...extra });
}

test('real v120 mountain terrain: an unsound footprint yields a sound near-door alternate on the same input', async () => {
  const env = await real;
  assert.deepEqual([env.site.id, env.site.biome, env.scope.generator], ['civ:surface-v1:167826651:9:8', 'mountain', 'mythwrought-world-ascension-v120']);
  const id = 'r1:house:mountain:small:001', bad = [7376, 17, 6505];
  const before = env.state();
  const first = scout(env, id, bad, 0);
  log('bad-footprint-then-alternate-staged', first);
  assert.equal(first.refusals[0].source, 'original');
  assert.equal(first.refusals[0].reason, 'no-bearing');
  assert.equal(first.ok, true);
  assert.equal(first.mode, 'staged');
  assert.equal(first.source, 'near-door');
  assert.equal(first.stage, 'ring-2');
  assert.equal(first.fills, 13);
  assert.equal(first.meetsTarget, true);
  assert.equal(first.optimum, 'not-claimed');
  assert.equal(first.road.stub, true);
  assert.equal(first.counts.stockChecks, 1);
  assert.ok(first.counts.uniqueColumnReads <= first.counts.readBudget);
  const repeat = scout(env, id, bad, 0);
  assert.deepEqual(withoutTime(repeat), withoutTime(first));
  const rescue = scout(env, id, bad, 0, { options: { rescue: true } });
  log('bad-footprint-opt-in-rescue', rescue);
  assert.equal(rescue.mode, 'rescue');
  assert.equal(rescue.fills, 9);
  assert.deepEqual(rescue.parcel.pose.origin, [7373, 17, 6503]);
  assert.deepEqual(withoutTime(scout(env, id, bad, 0, { options: { rescue: true } })), withoutTime(rescue));
  assert.equal(env.state(), before);

  // Old fixed list: the stock sweep over the same door neighbourhood, with no footing pre-screen.
  const contract = env.catalog.get(id).placement;
  let calls = 0;
  const columns = new Set();
  const started = performance.now();
  const sweep = scanHearthPlot(env.world, env.site, contract, env.planFor(id), 'village', {
    centers: [[bad[0] + 6, bad[1], bad[2] + 6]], radius: 3, stride: 1,
    bearingColumnAt: (x, z) => { calls++; columns.add(x + ',' + z); return readSettlementPlotBearing(env.world, x, z, env.site.biome); },
    acceptPlacement: ({ approaches }) => approaches?.[0]?.length >= 3,
  });
  let step = sweep.next();
  while (!step.done) step = sweep.next();
  const old = { attempts: step.value.attempts, refusals: step.value.refusals, uniqueColumnReads: columns.size, bearingCalls: calls,
    milliseconds: Math.round((performance.now() - started) * 10) / 10, origin: step.value.candidate?.plan.origin,
    foundationCells: step.value.candidate?.plan.foundationCells };
  log('old-fixed-list-same-input', old);
  assert.ok(step.value.candidate, 'the old sweep also finds a placement here');
  assert.equal(old.foundationCells, 37);
  assert.ok(first.fills < old.foundationCells && rescue.fills < first.fills);
  assert.equal(env.state(), before);
});

test('real held-out valid controls return their original pose after one footing screen and one stock check', async () => {
  const env = await real;
  for (const [sound, fills] of [[[7364, 17, 6497], 0], [[7368, 17, 6501], 2]]) {
    const result = scout(env, 'r1:house:mountain:small:001', sound, 0);
    log('held-out-valid-control', result);
    assert.equal(result.ok, true);
    assert.equal(result.source, 'original');
    assert.equal(result.stage, 'original');
    assert.deepEqual(result.parcel.pose, { origin: sound, turns: 0 });
    assert.equal(result.fills, fills);
    assert.deepEqual(result.refusals, []);
    assert.equal(result.counts.candidates, 1);
    assert.equal(result.counts.stockChecks, 1);
  }
});

test('real terrain with nothing that fits returns concise reasons, bounded counts and an unchanged world', async () => {
  const env = await real;
  const before = env.state();
  const stockRefused = scout(env, 'r1:house:mountain:small:016', [7407, 8, 6463], 1);
  log('nothing-fits-after-stock', stockRefused);
  assert.equal(stockRefused.ok, false);
  assert.equal(stockRefused.state, 'no-stock-plot');
  assert.equal(stockRefused.stage, 'best-so-far');
  assert.equal(stockRefused.refusals[0].reason, 'foundation-depth');
  assert.equal(stockRefused.counts.stockChecks, 3);
  assert.equal(stockRefused.budgetSpent.stockChecks, true);
  assert.ok(stockRefused.counts.uniqueColumnReads <= stockRefused.counts.readBudget);
  const outside = scout(env, 'r1:house:mountain:small:001', [7700, 17, 6800], 0);
  log('nothing-fits-before-stock', outside);
  assert.equal(outside.state, 'no-sound-footing');
  assert.equal(outside.counts.stockChecks, 0);
  assert.equal(outside.counts.uniqueColumnReads, 0);
  assert.deepEqual(Object.keys(outside.footingReasons), ['outside-site-region']);
  assert.deepEqual(withoutTime(scout(env, 'r1:house:mountain:small:016', [7407, 8, 6463], 1)), withoutTime(stockRefused));
  assert.equal(env.state(), before);
});

test('a stale world refuses before returning any candidate', async () => {
  const env = await real;
  const stale = scout(env, 'r1:house:mountain:small:001', [7364, 17, 6497], 0, { isCurrent: () => false });
  assert.deepEqual([stale.ok, stale.state, stale.candidate], [false, 'stale-world', undefined]);
  let reads = 0;
  const mutating = scout(env, 'r1:house:mountain:small:001', [7364, 17, 6497], 0, { options: { read(world, x, z, biome) {
    if (++reads === 50) markMobSourceMutation(world);
    return readSettlementPlotBearing(world, x, z, biome);
  } } });
  assert.deepEqual([mutating.ok, mutating.state, mutating.candidate], [false, 'stale-world', undefined]);
});

test('real unedited Snow terrain, a different authored building: relocation, native staging, safe refusal, control', async () => {
  // Receiver: the same saved v120 world, at a Snow village with no saved edits anywhere in the world.
  const base = await real;
  const { world, catalog, storage, production } = base;
  assert.equal(world.save().edits.length, 0);
  const site = discoverProceduralSettlementSite(world, 11, 8);
  assert.deepEqual([site.id, site.classification, site.biome], ['civ:surface-v1:167826651:11:8', 'village', 'snow']);
  const id = 'r1:house:snow:small:001';
  const entry = catalog.get(id), contract = entry.placement;
  assert.equal(entry.sourceVersion, 'fe4f348ad2062c1e35a174e86d3b3c6ea52c99c30a84d855bae6620936bc39da');
  const fit = (_contract, pose, terrain) => catalog.planPlacement(id, { ...pose, settlement: 'village', version: entry.sourceVersion }, terrain);
  const env = { world, site, catalog };
  const scope = { site: site.id, seed: base.scope.seed, generator: base.scope.generator };
  const owners = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true, allowCompactPack1: true });
  const state = () => base.state() + ':' + sha(JSON.stringify(owners()));
  const before = state();

  // Known-good control: the stock survey's own pick at this site (radius 48, stride 4), unchanged by the scout.
  const control = [8813, 9, 6421];
  const survey = surveyHearthVillagePlot(world, site, contract, fit, { radius: 48, stride: 4,
    acceptPlacement: ({ approaches }) => approaches?.[0]?.length >= 3 });
  assert.deepEqual(survey.candidate.plan.origin, control);
  const good = scout(env, id, control, 0);
  log('snow-known-good-control', good);
  assert.equal(good.source, 'original');
  assert.equal(good.fills, survey.candidate.plan.foundationCells);
  assert.equal(good.counts.candidates, 1);

  // Preselected bad footprint: two cells east and three south of the control.
  const bad = [8815, 9, 6424];
  const moved = scout(env, id, bad, 0);
  log('snow-bad-footprint', moved);
  assert.deepEqual(moved.refusals[0], { source: 'original', origin: bad, turns: 0, reason: 'no-bearing', at: [8827, 6434] });
  assert.equal(readSettlementPlotBearing(world, 8827, 6434, 'snow'), null);
  assert.equal(moved.ok, true);
  assert.equal(moved.state, 'best-so-far');
  assert.equal(moved.source, 'near-door');
  assert.equal(moved.meetsTarget, false);
  assert.deepEqual(moved.parcel.pose, { origin: [8812, 9, 6422], turns: 0 });
  assert.equal(moved.fills, 88);
  assert.equal(moved.candidate.plan.foundationCells, 88);
  assert.deepEqual(withoutTime(scout(env, id, bad, 0)), withoutTime(moved));
  const contacts = contract.foundations.map(([x, z]) => readSettlementPlotBearing(world, 8812 + x, 6422 + z, 'snow').topY);
  log('snow-bearing-before-after', { refusedOriginalColumn: { at: [8827, 6434], bearing: null },
    relocatedContacts: { count: contacts.length, minTop: Math.min(...contacts), maxTop: Math.max(...contacts), baseY: 9,
      foundationColumns: moved.candidate.plan.foundation.length, foundationCells: moved.candidate.plan.foundationCells,
      deepestColumn: Math.max(...moved.candidate.plan.foundation.map(row => row.toYExclusive - row.fromY)), maxFoundationDepth: contract.maxFoundationDepth } });
  assert.equal(Math.max(...contacts) + 1, 9);
  for (const row of moved.candidate.plan.foundation) {
    assert.ok(row.toYExclusive - row.fromY <= contract.maxFoundationDepth);
    for (let y = row.fromY; y < row.toYExclusive; y++) assert.equal(settlementCellProtected(world, row.x, y, row.z), false);
  }
  assert.equal(state(), before);

  const reviewedParcels = [{ id: 'snow-lot', pose: { origin: bad, turns: 0 },
    approach: moved.approach, roadAnchor: moved.parcel.roadAnchor }];
  const input = { world, site, catalog, storage, original: { canonicalId: id, sourceVersion: entry.sourceVersion },
    beforeSha256: sha(JSON.stringify(readVillagePlacementSave(storage, scope.seed, { includePack3: true }))),
    reservedAt: () => false, knownEmptyOwners: ['manual14', 'pack3', 'pack5'] };
  const exactOnly = await preflightPrestigeParcels({ ...input, reviewedParcels });
  assert.equal(exactOnly.ok, false);
  assert.equal(exactOnly.footing, undefined);
  const withScout = await preflightPrestigeParcels({ ...input,
    reviewedParcels: [{ ...reviewedParcels[0], scoutFooting: true }] });
  assert.equal(withScout.ok, false, 'the old lot cannot approve the new one');
  assert.equal(withScout.proposal, undefined);
  assert.equal(withScout.footing[0].state, 'needs-new-parcel-review');
  assert.deepEqual(withScout.footing[0].suggestion.pose, moved.parcel.pose);
  assert.equal(withScout.footing[0].foundationCells, 88);
  assert.equal(state(), before);

  // Native acceptance by the stock owners: revision-bound plot recheck, then the stock materializer stages it.
  const prepared = prepareHearthVillagePlacement(() => world, site, contract, fit, moved.candidate, {});
  assert.ok(prepared.ok && prepared.recheck().ok);
  const worldBefore = JSON.stringify(world.save());
  const materializer = await prepareSettlementMaterializer({ world, catalog, buildHearthsDoorSuccessor: production.buildHearthsDoorSuccessor,
    survey: { site, plots: [{ candidate: moved.candidate }], isCurrent: () => JSON.stringify(world.save()) === worldBefore } });
  const draft = materializer.stage(storage);
  log('snow-native-stage', { ok: draft.ok, state: draft.state });
  assert.ok(draft.ok, draft.state);
  const { stage } = openVillagePlacementStage(draft.record, scope);
  assert.deepEqual(stage.plots, [{ canonicalId: id, sourceVersion: entry.sourceVersion, origin: [8812, 9, 6422], turns: 0 }]);
  assert.equal(state(), before);

  // Safe refusal on the same input: one cell further east, no pose passes the stock entrance check.
  const refused = scout(env, id, [8816, 9, 6424], 0);
  log('snow-safe-refusal', refused);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, 'no-stock-plot');
  assert.equal(refused.refusals[0].reason, 'no-bearing');
  assert.equal(refused.budgetSpent.stockChecks, true);
  assert.equal(state(), before);
});
