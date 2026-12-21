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
import { createPrestigeRoadPlanner } from '../src/civilization/prestige-road-detour.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { groundCell } from '../src/block-packs/pack-2/ground.mjs';
import { inspectWalkableSettlementEntrance, verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { paveVillageRoad, prepareTownRoad, VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { createMountainV8CandidateWorld } from '../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { shortConnectorTreadLane } from '../src/civilization/settlement-hillside.mjs';
import { deriveInitialTwoTread, deriveRetainedTwoTread } from '../src/civilization/settlement-first-exterior-footing.mjs';
import { previewSettlementEntranceCuts } from '../src/civilization/settlement-entrance-cuts.mjs';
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

test('controlled native retained socket stages the one tread, walks both ways after reopen, and refuses reserved support', async () => {
  const { request, scope, before } = await sharedNativeFixture();
  const initial = storageForVillageImage(seed, JSON.parse(before));
  const { world, source } = openM2World(initial, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, initial, { includePack3: true, allowCompactPack1: true });
  // Controlled retained paver in a disposable copy of the stock terrain.
  // It is present before the receiving request, with no deferred/new road.
  const end = approach.at(-1), floor = [end[0], end[1] - 1, end[2]];
  const oldBlock = world.get(...floor);
  assert.notEqual(oldBlock, BLOCK.AIR);
  const paver = groundCell(VILLAGE_ROAD_PAVING_ID);
  assert.ok(paveVillageRoad(world, [{ at: floor, prior: oldBlock, state: paver }]));
  assert.ok(saveM2World(initial, world).ok);
  const snapshot=()=>JSON.stringify(readVillagePlacementSave(initial,seed,{includePack3:true}));
  const beforeImage=snapshot(), pack2=JSON.stringify(world.pack2Snapshot());
  const natural=[[support[0],11,support[2]],...approach.slice(1)];
  const {road:_noNewRoad,...priorProposal}=request.proposal;
  const proposal={...priorProposal,beforeSha256:hash(beforeImage),approach:natural};
  const reservedAt=(...at)=>Boolean(settlementCellProtected(world,...at)||world.getPack2State(...at));
  const inputs={...request,world,storage:initial,proposal,reservedAt};
  const staged=await preparePrestigeSettlement(inputs);
  assert.equal(staged.ok,true,JSON.stringify(staged));
  assert.equal(staged.paving,undefined);
  const plan=JSON.parse(staged.planBytes);
  assert.deepEqual(plan.derivedApproachFill,[exactRow]);
  assert.deepEqual(plan.approaches[0].slice(-approach.length),approach);
  assert.deepEqual(proposal.approach,natural);
  const {stage}=openVillagePlacementStage(staged.placement,scope);
  const pavers=image=>JSON.parse(image.pack2[0]).cells.filter(row=>row[3]===VILLAGE_ROAD_PAVING_ID);
  assert.deepEqual(pavers(stage.before),pavers(stage.staged));
  assert.equal(JSON.stringify(stage.before),beforeImage);
  const beforeWrites=new Map(JSON.parse(stage.before.base[0]).edits.filter(([x,,z])=>!inFootprint(x,z)).map(row=>[row.slice(0,3).join(','),row]));
  const afterWrites=new Map(JSON.parse(stage.staged.base[0]).edits.filter(([x,,z])=>!inFootprint(x,z)).map(row=>[row.slice(0,3).join(','),row]));
  assert.deepEqual([...new Set([...beforeWrites.keys(),...afterWrites.keys()])]
    .filter(key=>JSON.stringify(beforeWrites.get(key))!==JSON.stringify(afterWrites.get(key)))
    .map(key=>afterWrites.get(key)),[[...support,BLOCK.STONE]]);
  const coldStorage=storageForVillageImage(seed,stage.staged);
  const cold=openM2World(coldStorage,planM2WorldChoice(String(seed)));
  assert.equal(cold.source,'primary');
  mountSettlementConstruction(cold.world,coldStorage,{includePack3:true,allowCompactPack1:true});
  assert.equal(cold.world.get(...support),BLOCK.STONE);
  assert.deepEqual(cold.world.getPack2State(...floor),paver);
  assert.equal(verifyPavedVillageConnections(cold.world,[plan.approaches[0].slice(-approach.length)]).ok,true);
  const refused=await preparePrestigeSettlement({...inputs,reservedAt:(...at)=>reservedAt(...at)||
    at.every((n,i)=>n===support[i])});
  assert.equal(refused.state,'blocked-entry');
  assert.equal(refused.placement,undefined);
  assert.equal(world.get(...support),BLOCK.AIR);
  assert.equal(JSON.stringify(world.pack2Snapshot()),pack2);
  assert.equal(snapshot(),beforeImage);
});

test('controlled stock owned support projects two one-step treads only for the three-block drop', async () => {
  const { request, before } = await sharedNativeFixture();
  const storage=storageForVillageImage(seed,JSON.parse(before));
  const {world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const [x,feet,z]=approach.at(-1), floor=[x,feet-1,z], paving=groundCell(VILLAGE_ROAD_PAVING_ID);
  assert.ok(paveVillageRoad(world,[{at:floor,prior:world.get(...floor),state:paving}]));
  const natural=[[support[0],11,support[2]],...approach.slice(1)], threshold=[support[0],14,support[2]+1];
  const cut=new Map(), view=previewSettlementEntranceCuts(world,new Set());
  const owned=()=>JSON.stringify([world.save(),world.pack2Snapshot(),world.manual14Layer.snapshot(),world.pack5Layer.snapshot()]);
  const unchanged=owned();
  const reservedAt=(...at)=>Boolean(settlementCellProtected(world,...at)||world.getPack2State(...at));
  const inputs={world,view,site:request.site,approach:natural,threshold,inFootprint,
    knownEmptyOwners:[],cuts:cut,reservedAt};
  const grade=deriveRetainedTwoTread(inputs);
  assert.ok(grade);
  assert.deepEqual(grade.rows,[{x:2542,z:2702,fromY:11,toYExclusive:13},{x:2542,z:2701,fromY:11,toYExclusive:12}]);
  assert.equal(verifyPavedVillageConnections(grade.view,[grade.approach]).ok,true);
  assert.equal(deriveRetainedTwoTread({...inputs,threshold:[threshold[0],15,threshold[2]]}),null);
  assert.equal(deriveRetainedTwoTread({...inputs,reservedAt:(...at)=>reservedAt(...at)||(at[0]===2542&&at[1]===10&&at[2]===2701)}),null);
  assert.deepEqual(world.getPack2State(...floor),paving);
  assert.equal(owned(),unchanged);
});

test('short deferred connector rejects forged paver position and reserved candidate write', () => {
  const approach=[[447,9,-1142],[447,9,-1143],[447,9,-1144]];
  const at=[448,8,-1144], route=[approach.at(-1),[448,9,-1144],[448,10,-1145]];
  const world={get:()=>258,getPack2State:()=>null};
  const site={id:'civ:surface-v1:0:0:-2',center:[432,10,-1113],boundaryMode:'region'};
  const base={world,site,approach,local:()=>false};
  const road={route,cells:[{at,prior:258,state:{id:71,rotation:0}}]};
  let checked=0;
  assert.equal(shortConnectorTreadLane({...base,road:{...road,cells:[{...road.cells[0],at:[447,8,-1144]}]},
    reservedAt:()=>{throw Error('misbound write got to reservation');}}),null);
  assert.equal(shortConnectorTreadLane({...base,road,reservedAt:(...cell)=>{
    assert.deepEqual(cell,at); checked++; return true;
  }}),null);
  assert.equal(checked,1);
});

test('natural first road supports exactly two straight treads and preserves reservations and water', async () => {
  const { world, request, before, snapshot } = await sharedNativeFixture();
  const inputs = { world, view: previewSettlementEntranceCuts(world, new Set()), site: request.site,
    approach: [[2542,13,2702], [2542,12,2701], ...approach.slice(2)], threshold: [2542,14,2703],
    road: request.proposal.road, heading: [0,-1], cuts: new Map(), inFootprint,
    reservedAt: request.reservedAt, knownEmptyOwners: [] };
  const plan = patch => deriveInitialTwoTread({ ...inputs, ...patch });
  const result = plan({});
  assert.deepEqual(result?.rows, [{ ...exactRow, toYExclusive: 13 }, { ...exactRow, z: 2701 }]);
  assert.deepEqual(result.approach, inputs.approach);
  assert.equal(plan({ reservedAt: (x,y,z) => x === 2542 && y === 11 && z === 2701 || request.reservedAt(x,y,z) }), null);
  assert.equal(plan({ road: { ...inputs.road, route: [...route.slice(0,-1), [2542,15,2695]] } }), null);
  assert.equal(plan({ heading: [1,0] }), null);
  const flooded = Object.create(world);
  flooded.get = (x,y,z) => x === 2541 && y === 12 && z === 2703 ? 76 : world.get(x,y,z);
  assert.equal(plan({ world: flooded }), null);
  assert.equal(snapshot(), before);
});

test('long final connector stages a consecutive pair and preserves the retained socket on reopen', async t => {
  const { request, scope, before, reviewed } = await sharedNativeFixture();
  const storage = storageForVillageImage(seed, JSON.parse(before));
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const x = 2542, z = 2654;
  const bearing = readSettlementPlotBearing(world, x, z, request.site.biome);
  assert.ok(bearing && !bearing.water);
  const floor = [x, bearing.topY, z], roadAnchor = [x, bearing.topY + 1, z];
  assert.equal(Boolean(settlementCellProtected(world, ...floor)), false);
  const paver = groundCell(VILLAGE_ROAD_PAVING_ID);
  assert.ok(paveVillageRoad(world, [{ at: floor, prior: world.get(...floor), state: paver }]));
  assert.ok(saveM2World(storage, world).ok);
  const snapshot = () => JSON.stringify(readVillagePlacementSave(storage, seed, { includePack3: true }));
  const prior = snapshot();
  // Only the read-only, already mounted endpoint may be shared with the owner.
  const reservedAt = (...at) => !at.every((n, i) => n === floor[i]) &&
    Boolean(settlementCellProtected(world, ...at) || world.getPack2State(...at));
  const input = { ...request, world, storage, reservedAt, original: request.proposal.original, beforeSha256: hash(prior),
    reviewedParcels: [{ id: reviewed.id, pose: reviewed.pose, approach, roadAnchor }] };
  const contract = request.catalog.get(canonicalId).placement, trials = [];
  const [w, h, d] = contract.dimensions, s = contract.setbacks, [ox, oy, oz] = origin;
  const bounds = { min: [ox - s, oy, oz - s], max: [ox + w + s, oy + h, oz + d + s] };
  const planned = createPrestigeRoadPlanner(input).roads(input.reviewedParcels[0], bounds, trials, contract).next().value;
  assert.ok(planned, JSON.stringify(trials));
  input.reviewedParcels[0].road = planned.road;
  const result = await preflightPrestigeParcels(input);
  assert.ok(result.ok, JSON.stringify([result.roadDetours, result.candidates.map(c => c.conflicts.slice(0, 2))]));
  const { proposal } = result;
  const staged = await preparePrestigeSettlement({ ...input, proposal });
  assert.ok(staged.ok, staged.state);
  assert.ok(consecutiveVillageRoadStages(staged.placement, staged.paving, scope));
  assert.equal(snapshot(), prior);
  const { stage } = openVillagePlacementStage(staged.paving, scope);
  const coldStorage = storageForVillageImage(seed, stage.staged);
  const cold = openM2World(coldStorage, planM2WorldChoice(String(seed)));
  assert.equal(cold.source, 'primary');
  mountSettlementConstruction(cold.world, coldStorage, { includePack3: true, allowCompactPack1: true });
  assert.deepEqual(cold.world.getPack2State(...floor), paver);
  assert.deepEqual(stage.road, proposal.road.cells);
  const mounted = JSON.parse(staged.planBytes).approaches[0];
  assert.deepEqual(mounted.at(-1), proposal.road.route[0]);
  // Use the stock open-leaf offset and actual deck height. Count each road
  // column once, omitting the interior point and the duplicated terminal.
  const walk = inspectWalkableSettlementEntrance(cold.world,
    { plan: { entrances: [proposal.entrance] }, approaches: [mounted] }, proposal.entrance);
  assert.ok(walk?.forward.ok && walk.reverse.ok);
  const prefix = walk.course.slice(2, -1).toReversed().map(({ x, feet, z }) => [x, feet, z]);
  const fullWalk = [...prefix, ...proposal.road.route];
  assert.deepEqual(fullWalk.at(-1), roadAnchor);
  assert.deepEqual(verifyPavedVillageConnections(cold.world, [fullWalk]), { ok: true });
  const steps = fullWalk.length - 1;
  t.diagnostic(JSON.stringify({ steps, threshold: fullWalk[0], roadAnchor, pavers: stage.road.length,
    placement: hash(staged.placement), paving: hash(staged.paving) }));
  assert.equal(steps, 50);
});
