import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../assets/civilization/seed42/catalog-runtime.mjs';
import { review } from '../assets/civilization/seed180-duneflute/review.mjs';
import { openReviewedBoundedSettlementCatalog } from '../src/civilization/bounded-building-source.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { buildReviewedHearthOverlay } from '../src/civilization/reviewed-hearth-overlay.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { preparePrestigeSettlement, prestigeProposalKind } from '../src/civilization/settlement-prestige.mjs';
import { preflightPrestigeParcels } from '../src/civilization/settlement-prestige-preflight.mjs';
import { discoverProceduralSettlementSite, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { prepareTownRoad, VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { createMountainV8CandidateWorld } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { at, openPlain, openPreflight, parcel, row, straight } from './helpers/prestige-road-fixture.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const seed = 180, generator = 'mythwrought-world-ascension-v120';
const canonicalId = 'r1:tavern:desert:large:002';
const sourceVersion = 'bc09cf4463eb94efe17346a5394f074f1a596462af9dcf7a8cdbe5944ca40b04';
const origin = [2532, 12, 2703], support = [2542, 11, 2702];
const exactRow = { x: 2542, z: 2702, fromY: 11, toYExclusive: 12 };
const approach = [[2542, 12, 2702], [2542, 11, 2701], [2542, 11, 2700], [2542, 11, 2699], [2542, 11, 2698]];
const route = [[2542, 11, 2698], [2542, 11, 2697], [2542, 11, 2696], [2542, 11, 2695]];
const inFootprint = (x, z) => x >= origin[0] && x < origin[0] + 39 && z >= origin[2] && z < origin[2] + 39;
let fixturePromise;

// Tracked Builder payload and approved historical Town catalog are read-only fixture inputs. The
// positive uses freshly generated native v120 terrain and detached staging, not the historical save
// or historical approval as a current offer or an installed browser/commerce witness.
function sharedNativeFixture() {
  return fixturePromise ??= (async () => {
    const asset = new URL('../assets/civilization/seed180-duneflute/', import.meta.url);
    const { catalog } = await openReviewedBoundedSettlementCatalog('http://localhost/duneflute-test/', {
      createBuildingCatalog, expectedScope: review.scope, expectedBuilderHead: review.builderHead,
      expectedIndexBytes: review.indexBytes, expectedIndexSha256: review.indexSha256,
      expectedApprovalBytes: review.approvalBytes, expectedApprovalSha256: review.approvalSha256,
      async fetchGeometry(url) {
        const name = new URL(url).pathname.split('/').at(-1);
        return new Response(gunzipSync(await readFile(new URL(name + '.gz', asset))));
      },
    });
    assert.equal(catalog.get(canonicalId).sourceVersion, sourceVersion);
    const map = new Map();
    const storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)),
      removeItem: key => map.delete(key), key: i => [...map.keys()][i] ?? null, get length() { return map.size; } };
    const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, storage, generator,
      factory: { databases: async () => [], open() { throw Error('Native regression must not open IndexedDB'); } },
      locks: { request: (name, { mode }, run) => run({ name, mode }) }, allowSurveyedFrontierFallback: true,
      allowRotatedStairFallback: true });
    assert.equal(world.base.generationProfile.generator, generator);
    const site = discoverProceduralSettlementSite(world, 3, 3);
    assert.deepEqual([site?.id, site?.classification, site?.biome], ['civ:surface-v1:180:3:3', 'town', 'desert']);
    mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
    assert.equal(world.get(...support), BLOCK.AIR);
    assert.equal(world.get(support[0], support[1] - 1, support[2]), 257);
    const snapshot = () => JSON.stringify(readVillagePlacementSave(storage, seed, { includePack3: true }));
    const before = snapshot(), scope = { site: site.id, seed, generator };
    const paved = prepareTownRoad(world, { site, routes: [route], retainNaturalApproaches: true,
      reserved: (x,z) => inFootprint(x,z) || inFootprint(x-1,z-1) || inFootprint(x+1,z+1) });
    assert.ok(paved?.cells.length);
    const road = { route, cells: paved.cells };
    const reservedAt = (...cell) => Boolean(settlementCellProtected(world, ...cell) || world.getPack2State(...cell));
    const proposal = { kind: prestigeProposalKind, scope, beforeSha256: hash(before), original: { canonicalId, sourceVersion },
      pose: { origin, turns: 0 }, approach, road };
    const request = { world, storage, site, catalog, reservedAt, proposal,
      buildHearthsDoorSuccessor: bp => buildReviewedHearthOverlay(bp, sourceVersion, review, buildHearthsDoorSuccessor) };
    const reviewed = { id: 'retained-duneflute-pose', pose: proposal.pose, approach, road, roadAnchor: route.at(-1) };
    const preflight = { world, storage, site, catalog, reservedAt, original: proposal.original, beforeSha256: hash(before),
      reviewedParcels: [reviewed] };
    return { world, before, snapshot, request, preflight, reviewed, scope };
  })();
}

test('detached preflight discloses the one derived step but grants neither the unpaved socket nor a proposal', async () => {
  const { preflight, reviewed, snapshot, before } = await sharedNativeFixture();
  const run = input => preflightPrestigeParcels(input);
  const result = await run(preflight);
  const row = result.candidates.find(({ step }) => step === 'reviewed');
  assert.equal(result.ok, false);
  assert.equal(row.state, 'refused');
  assert.equal(result.proposal, undefined);
  assert.deepEqual(row.firstExteriorSupportAdvisory, { state: 'pending-native-receiver', rows: [exactRow] });
  assert.deepEqual(row.conflicts.map(c => c.reason), ['missing-reviewed-road-socket']);
  const withFakeRows = await run({ ...preflight, reviewedParcels: [{ ...reviewed,
    approachFill: [{ x: 0, z: 0, fromY: 1, toYExclusive: 99 }] }] });
  assert.deepEqual(withFakeRows.candidates[0].firstExteriorSupportAdvisory, row.firstExteriorSupportAdvisory);
  const reservedAt = (...at) => preflight.reservedAt(...at) || at.every((n,i) => n === support[i]);
  const held = await run({ ...preflight, reservedAt });
  assert.equal(held.candidates[0].firstExteriorSupportAdvisory, undefined);
  assert.equal(held.proposal, undefined);
  assert.equal(snapshot(), before);
});

test('the native receiver derives the first tread, stages only that outside-footprint edit, and preserves pavement cold', async () => {
  const { world, request, scope, snapshot, before } = await sharedNativeFixture();
  const staged = await preparePrestigeSettlement(request);
  assert.equal(staged.ok, true, staged.state);
  assert.deepEqual(JSON.parse(staged.planBytes).derivedApproachFill, [exactRow]);
  assert.ok(consecutiveVillageRoadStages(staged.placement, staged.paving, scope));
  const placed = openVillagePlacementStage(staged.placement, scope).stage;
  const mapOutside = image => new Map(JSON.parse(image.base[0]).edits.filter(([x,,z]) => !inFootprint(x,z))
    .map(row => [row.slice(0,3).join(','),row]));
  const a = mapOutside(placed.before), b = mapOutside(placed.staged);
  const diff = [...new Set([...a.keys(),...b.keys()])].filter(k => JSON.stringify(a.get(k)) !== JSON.stringify(b.get(k)))
    .map(k => b.get(k) ?? ['cleared',k]);
  assert.deepEqual(diff, [[...support, BLOCK.STONE]]);
  const { stage: paved } = openVillagePlacementStage(staged.paving, scope);
  const storage = storageForVillageImage(seed, paved.staged);
  const { world: cold, source } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(cold, storage, { includePack3: true, allowCompactPack1: true });
  assert.equal(cold.get(...support), BLOCK.STONE);
  assert.equal(paved.road.length, 2);
  assert.ok(paved.road.every(({ at }) => cold.get(...at) === VILLAGE_ROAD_PAVING_ID));
  assert.equal(world.get(...support), BLOCK.AIR);
  assert.equal(snapshot(), before);
});

test('the receiver still refuses supplied fill, protected footing, two missing treads and a stale before-image', async () => {
  const { request, snapshot, before } = await sharedNativeFixture();
  const call = overrides => preparePrestigeSettlement({ ...request, ...overrides });
  assert.equal((await call({ proposal: { ...request.proposal, approachFill: [exactRow] } })).state, 'unverified-paved-route-permit');
  const two = structuredClone(request.proposal);
  two.approach[1][1]++;
  assert.equal((await call({ proposal: two })).state, 'blocked-entry');
  const reservedAt = (...at) => request.reservedAt(...at) || at.every((n,i) => n === support[i]);
  assert.equal((await call({ reservedAt })).state, 'blocked-entry');
  assert.equal((await call({ proposal: { ...request.proposal, beforeSha256: '0'.repeat(64) } })).state, 'wrong-prestige-before-image');
  assert.equal(snapshot(), before);
});

test('tracked level-road fixture keeps its prior reviewed proposal with no derived support', async () => {
  const road = straight(4);
  const opened = await openPreflight(openPlain({ trunk: row(-12, 12, -4) }), [parcel(at(0, -4), { road })]);
  const before = opened.image(), result = await preflightPrestigeParcels(opened.input);
  assert.equal(result.ok, true);
  assert.deepEqual(result.proposal.road, road);
  assert.equal(result.candidates[0].firstExteriorSupportAdvisory, undefined);
  assert.equal(opened.image(), before);
});
