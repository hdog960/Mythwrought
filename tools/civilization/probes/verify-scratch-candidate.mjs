import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { checkScratchCandidate, scratchCandidateSchema } from '../check-scratch-candidate.mjs';

const [repository, builderRepository, blueprintPath] = process.argv.slice(2);
const read = path => readFileSync(resolve(repository, path));
const load = path => import(pathToFileURL(resolve(repository, path)).href);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const shaJson = value => digest(JSON.stringify(value));
const baseSha = '629f157d72258cb1dc9e1d93a4689d8ed923ab24';
const canonicalId = 'r1:house:desert:small:008';
const version = 'e6c6f5c640f2f4eb67059e1789498802b332dfeb0e519ded696458cb456bf49b';
const nativeStripPath = 'docs/developer-checkpoints/evidence/2026-12-14/pack3-strip-certified-hearth-receiving/desert.json';

const setupStarted = performance.now();
const [{ openPinnedBuilderSources }, { storageForVillageImage },
  { openVillagePlacementStage, villagePlacementStageScope, consecutiveVillageRoadStages }, { openM2World, planM2WorldChoice },
  { mountSettlementConstruction }, { markMobSourceMutation }] = await Promise.all([
  load('tools/civilization/pinned-builder-sources.mjs'),
  load('tools/civilization/village-plot-replay.mjs'),
  load('src/civilization/placement-stage.mjs'),
  load('src/manual-biomes/m2-runtime-bridge.mjs'),
  load('src/civilization/settlement-materializer.mjs'),
  load('src/mobs/source-edit-epoch.mjs'),
]);
const frozen = await openPinnedBuilderSources(builderRepository);
const expectedSource = frozen.sources.get(canonicalId);
assert.equal(expectedSource.version, version);
const blueprintBytes = readFileSync(blueprintPath);
assert.equal(digest(blueprintBytes), version);
const source = { canonicalId, version, producerId: expectedSource.producerId ?? canonicalId,
  sourceBlob: expectedSource.sourceBlob, sourcePath: expectedSource.sourcePath,
  sourceExport: expectedSource.sourceExport, bytes: blueprintBytes.length };
const stripBytes = read(nativeStripPath);
assert.equal(digest(stripBytes), '47f4505800df1296a24c6bff31fba34a04c9e20011a02615f7729e4161293b5d');
const { placement } = JSON.parse(stripBytes).result.results.find(row => row.canonicalId === canonicalId);
const exactRoad = read('docs/developer-checkpoints/evidence/2026-12-16/business-v1319-desert-008-road.json');
assert.equal(digest(exactRoad), '8f312cbaf3d3a5d8782e34880de7610e075fc9e1fec50e2186d3d8ad994ccd79');
const routeProof = JSON.parse(exactRoad);
const originalArchive = 'docs/developer-checkpoints/evidence/2026-12-13/ordinary-desert-production-six-';
const gzip = read(originalArchive + 'stages.json.gz');
assert.equal(digest(gzip), routeProof.archiveSha256);
const pair = JSON.parse(gunzipSync(gzip));
const stageScope = villagePlacementStageScope(pair.placement);
assert.deepEqual(stageScope, routeProof.scope);
assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, stageScope));
const { stage } = openVillagePlacementStage(pair.paving, stageScope);
const { stage: entryStage } = openVillagePlacementStage(pair.placement, stageScope);
assert.equal(shaJson(stage.staged), routeProof.postPavingSha256);
const native = read(originalArchive + 'native.json.gz');
assert.equal(digest(native), 'ad06089146e5205ee6a8ed75ea3ca1561b132b503c9baeed997652eaf1e1c946');
const historical = JSON.parse(gunzipSync(native)).rows.find(row => row.site.id === stageScope.site);
assert.deepEqual([historical.placementSha256, historical.pavingSha256], [digest(pair.placement), digest(pair.paving)]);
const storage = storageForVillageImage(stageScope.seed, stage.staged);
const { world, source: saveSource } = openM2World(storage, planM2WorldChoice(String(stageScope.seed)));
assert.equal(saveSource, 'primary');
mountSettlementConstruction(world, storage);
const { world: siteWorld, source: siteSource } = openM2World(storageForVillageImage(stageScope.seed, entryStage.before),
  planM2WorldChoice(String(stageScope.seed)));
assert.equal(siteSource, 'primary');
const scope = { ...stageScope, region: [4, -2], siteCandidate: 0, biome: 'desert', classification: 'village', role: 'housing' };
const isHeld = ({ min, max }, x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
const heldPlots = historical.plots;
const heldRoad = new Set(stage.road.map(({ at: [x, , z] }) => x + ',' + z));
assert.deepEqual([heldPlots.length, heldRoad.size], [6, 493]);
const snapshot = () => shaJson([world.save(), world.pack2Snapshot(),
  Array.from({ length: storage.length }, (_, i) => [storage.key(i), storage.getItem(storage.key(i))])]);
const before = snapshot();
const freshness = { beforeSha256: shaJson(stage.staged), catalogSha256: shaJson(frozen.ledger),
  siteSurveySha256: shaJson(entryStage.before),
  runtimeSha256: digest(read('src/civilization/village-plot.mjs')), reservationsSha256: shaJson([heldPlots, stage.road]) };
const receipt = { schema: scratchCandidateSchema, baseSha, scope, source, placement,
  pose: { origin: [3383, 13, -1271], turns: 0 }, freshness, road: routeProof.route,
  plotPolicy: { supportApproach: true, detourApproach: true } };
const trusted = { expectedBaseSha: baseSha, expectedScope: scope, repository, builderRepository, catalog: frozen.inherited,
  expectedSource, blueprintBytes, getWorld: () => world, getSiteWorld: () => siteWorld, readFreshness: () => freshness,
  storage, approvedRoadJunction: routeProof.route[0], receivingPlots: historical.plots,
  isReserved: (x, z) => heldPlots.some(({ bounds }) => isHeld(bounds, x, z)) || heldRoad.has(x + ',' + z),
  acceptsRole: ({ entry, scope, blueprint, contract }) => scope.role === 'housing' &&
    entry.category === 'house' && blueprint.id === canonicalId && contract.entrances.some(entrance => entrance.road) &&
    blueprint.placements.some(({ asset, variant }) => asset === 'pack5:082' && variant === 'wanderer-quilt'),
};
const setupMs = Math.round(performance.now() - setupStarted);

async function check(label, input, options, want) {
  const start = performance.now();
  const receiptBytes = Buffer.from(JSON.stringify(input));
  const result = await checkScratchCandidate({ receiptBytes, expectedSha256: digest(receiptBytes), ...trusted, ...options });
  assert.equal(result.state, want, JSON.stringify(result));
  assert.equal(snapshot(), before, 'A scratch preflight changed world or save bytes');
  console.log(JSON.stringify({ label, ms: Math.round(performance.now() - start), state: result.state, refusals: result.refusals,
    origin: result.candidate?.plan.origin, foundationCells: result.candidate?.plan.foundationCells,
    approachCells: result.candidate?.approaches.map(approach => approach.length), road: result.road, reason: result.reason }));
  return result;
}

console.log(JSON.stringify({ setupMs, baseSha, canonicalId, version }));
const qualified = await check('exact existing signed Desert 008 terrain control', receipt, {}, 'scratch-placement-candidate');
assert.deepEqual(qualified.candidate.plan.origin, receipt.pose.origin);
assert.equal(qualified.candidate.plan.foundationCells, 768);
assert.deepEqual(qualified.candidate.approaches.map(approach => approach.length), [5]);
const reserved = await check('real solver reserved ground negative', receipt,
  { isReserved: (x, z) => (x === receipt.pose.origin[0] && z === receipt.pose.origin[2]) || trusted.isReserved(x, z) },
  'placement-refused');
assert.deepEqual(reserved.refusals, { 'plot-reserved': 1 });
const changedPose = await check('real solver wrong vertical phase negative',
  { ...receipt, pose: { ...receipt.pose, origin: [receipt.pose.origin[0], receipt.pose.origin[1] + 1, receipt.pose.origin[2]] } },
  {}, 'placement-refused');
assert.deepEqual(changedPose.refusals, { 'pose-changed': 1 });
await check('absent independent road junction', receipt, { approvedRoadJunction: null }, 'road-unavailable');
await check('reviewer pin mismatch', receipt, { expectedSha256: '0'.repeat(64) }, 'receipt-digest-mismatch');
await check('role refusal', receipt, { acceptsRole: () => false }, 'role-ineligible');
await check('source mismatch', { ...receipt, source: { ...source, sourceBlob: '0'.repeat(40) } }, {}, 'original-source-mismatch');
await check('payload tamper', receipt, { blueprintBytes: Buffer.alloc(blueprintBytes.length) }, 'blueprint-refused');
await check('stale owner edit during screen', receipt, {
  screenPose() { markMobSourceMutation(world); return true; },
}, 'stale-input');

const protectedStagePath = process.argv[5];
if (protectedStagePath) {
  const protectedReport = JSON.parse(read(
    'docs/developer-checkpoints/evidence/2026-12-16/business-v1320-desert-008-protected-terrain-refusal.json'));
  const protectedRaw = readFileSync(protectedStagePath, 'utf8');
  const protectedStageScope = villagePlacementStageScope(protectedRaw);
  assert.deepEqual(protectedStageScope, protectedReport.scope);
  const { stage: protectedStage } = openVillagePlacementStage(protectedRaw, protectedStageScope);
  assert.equal(shaJson(protectedStage.before), '9df1828309c40753f95c2af334e9e8c353062d787fb90dd0f01b9352a426a244');
  const protectedStorage = storageForVillageImage(protectedStageScope.seed, protectedStage.before);
  const { world: protectedWorld, source: primary } =
    openM2World(protectedStorage, planM2WorldChoice(String(protectedStageScope.seed)));
  assert.equal(primary, 'primary');
  const protectedScope = { ...scope, ...protectedStageScope, region: [0, -3] };
  const protectedFreshness = { ...freshness, beforeSha256: shaJson(protectedStage.before),
    siteSurveySha256: shaJson(protectedStage.before), reservationsSha256: shaJson([]) };
  const protectedInput = { ...receipt, scope: protectedScope, freshness: protectedFreshness, road: undefined,
    pose: { origin: protectedReport.origin, turns: protectedReport.turns } };
  const protectedBefore = shaJson([protectedWorld.save(), protectedWorld.pack2Snapshot()]);
  const failedGround = await check('independent signed protected terrain refusal', protectedInput, {
    expectedScope: protectedScope, getWorld: () => protectedWorld, getSiteWorld: () => protectedWorld,
    storage: protectedStorage, readFreshness: () => protectedFreshness, isReserved: () => false,
  }, 'placement-refused');
  assert.deepEqual(failedGround.refusals, { 'plot-surface': 1 });
  assert.equal(shaJson([protectedWorld.save(), protectedWorld.pack2Snapshot()]), protectedBefore);
}
