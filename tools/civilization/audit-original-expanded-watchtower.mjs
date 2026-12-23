import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openManual14ExpandedStore } from '../../src/builder-assets/manual14-expanded-store.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { resolveHearthCell, validateHearthManual14Budget, validateHearthRoofBudget }
  from '../../src/civilization/hearth-materializer.mjs';
import { openManual14ConstructionWorldStorage } from '../../src/civilization/manual14-construction-world-storage.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { isSettlementSizeEligible } from '../../src/civilization/settlement-catalog-offer.mjs';
import { mountSettlementConstruction, originalModuleStaticPlacements, prepareSettlementMaterializer }
  from '../../src/civilization/settlement-materializer.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, collides, meshChunk } from '../../src/voxel.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';

const [builder, reportPath, ...options] = process.argv.slice(2);
const smallOriginal = options.includes('--small-original');
const [archivePath, ...rest] = options.filter(value => value !== '--small-original');
assert.ok(builder && reportPath && !rest.length && options.length === Number(Boolean(archivePath)) + Number(smallOriginal),
  'Pass PINNED_BUILDER NEW_REPORT.json [NEW_EXACT_STAGE.json.gz] [--small-original]');
const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const canonicalId = 'r3:watchtower:temperate:' + (smallOriginal ? 'small:1' : 'large:1');
const version = smallOriginal ? '5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10' :
  '4eacfe7051512366eb44bd8cb1b0ded4b6c3b8337cfd89a66e3000a1fb26a17b';
const seed = -1777979795, generator = 'mythwrought-world-ascension-v120';
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz',
  import.meta.url);
const worldArchive = await readFile(archive);
const worldArchiveSha256 = 'e73203ab1154ec39772c42490eafb046818fb95495fa89e2ca823d306b01f4d2';
assert.equal(sha(worldArchive), worldArchiveSha256);
const { placement } = JSON.parse(gunzipSync(worldArchive));
const identity = villagePlacementStageScope(placement);
assert.deepEqual(identity, { seed, generator, site: 'civ:surface-v1:-1777979795:-2:0' });
const { stage: signed } = openVillagePlacementStage(placement, identity);
const storage = draftVillagePlacementStorage(seed, signed.before);
const snapshot = () => readVillagePlacementSave(storage, seed, {
  includePack3: Object.hasOwn(signed.before, 'pack3'), includeConstructionFence: true,
});
const before = snapshot();
const choice = planM2WorldChoice(String(seed));
const { world, source } = openM2World(storage, choice);
assert.equal(source, 'primary');
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });

const [{ builderHead, builderTree, sources, inherited }, { createPlacementContract, planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(builder), import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs'))),
]);
const pin = sources.get(canonicalId);
assert.equal(pin.version, version);
const { blueprint, archiveRead } = smallOriginal ?
  await readOriginalGeometryTransfer(inherited, pin, process.env.CIV_WATCHTOWER_GEOMETRY_DIRECTORY) :
  await readPinnedBlueprint(inherited, pin);
const contract = createPlacementContract(originalModulePlacement(blueprint, version, 'temperate'));
const cells = originalModuleStaticPlacements(blueprint, version);
const manual = cells.filter(row => /^pack[14]:/.test(row.asset));
const roofs = cells.filter(row => row.asset.startsWith('pack3:'));
const pack2 = cells.filter(row => row.asset.startsWith('pack2:'));
const stone = cells.filter(row => row.asset === 'builtin:stone');
assert.deepEqual([cells.length, manual.length, roofs.length, pack2.length, stone.length],
  smallOriginal ? [1564, 1192, 44, 28, 300] : [3365, 2628, 65, 28, 644]);
const catalog = {
  async loadBlueprint(id, options) {
    assert.equal(id, canonicalId);
    assert.equal(options.version, version);
    assert.ok(isSettlementSizeEligible(options.settlement, blueprint.size));
    return blueprint;
  },
};
const resolver = { resolveSource() { assert.fail('A literal placed-row draft must reopen without a recipe lookup'); } };
const owners = { includePack3: true, includeConstructionFence: !smallOriginal, allowCompactPack1: true };
const notices = blueprint.features.filter(feature => feature.unresolvedDependency);
const candidates = smallOriginal ? [
  // Match the exact previously walked Town approach while surveying the smaller original at its real ground height.
  { region: [-4, -2], origin: [-2703, 10, -1090] },
  { region: [-4, -2], origin: [-2703, 10, -1091] },
  { region: [-4, -2], origin: [-2702, 10, -1090] },
] : [
  { region: [-4, -2], origin: [-2707, 10, -1098] },
  { region: [-4, -2], origin: [-2707, 10, -1100] },
  { region: [-1, -2], origin: [-440, 8, -1046] },
  { region: [-1, -2], origin: [-438, 8, -1046] },
];

function inspectObservationRoute(world, at) {
  const { nodes, edges, entry } = blueprint.navigation;
  const byId = new Map(nodes.map(row => [row.id, row])), poses = [], courses = [];
  function segment(a, b) {
    const length = Math.abs(b.x - a.x) + Math.abs(b.z - a.z);
    assert.ok(length && (a.x === b.x || a.z === b.z), 'A native walk segment must follow one grid axis');
    return Array.from({ length: length + 1 }, (_, index) => [
      a.x + index * Math.sign(b.x - a.x), a.y + index * (b.y - a.y) / length,
      a.z + index * Math.sign(b.z - a.z),
    ]);
  }
  function ground(points) {
    const route = [];
    for (const point of points) {
      const [x, y, z] = at(point);
      const feet = [y, y - .5, y + .5].find(height =>
        !collides(world, x + .5, height, z + .5) && collides(world, x + .5, height - .002, z + .5));
      if (feet === undefined) return { ok: false, reason: 'original-position-has-no-stock-support', at: [x, y, z] };
      route.push({ x, feet, z });
    }
    const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
    return { ok: forward.ok && reverse.ok, forward, reverse, route };
  }
  let cursor = entry;
  for (const { from, to, kind } of edges) {
    assert.equal(from, cursor, 'The original watchtower witness requires the ordered stair chain');
    cursor = to;
    const a = byId.get(from), b = byId.get(to);
    const diagonal = a.x !== b.x && a.z !== b.z;
    assert.ok(!diagonal || kind === 'level' && a.y === b.y, 'A stair edge needs an authored grid direction');
    const lanes = diagonal ? [{ x: a.x, y: a.y, z: b.z }, { x: b.x, y: a.y, z: a.z }].map(turn =>
      [...segment(a, turn), ...segment(turn, b).slice(1)]) : [segment(a, b)];
    const attempted = lanes.map(ground);
    const connected = attempted.find(row => row.ok);
    courses.push({ edge: [from, to], alternatives: attempted.map(({ route, ...outcome }) => ({ ...outcome, positions: route?.length })) });
    if (!connected) return { ok: false, reason: 'original-observation-route-obstructed', edge: [from, to], courses };
    poses.push(...connected.route.slice(poses.length ? 1 : 0));
  }
  const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
  return { ok: forward.ok && reverse.ok, forward, reverse, poses, courses };
}

const observations = [];
// Ordinary non-Hearth modules use the trade approach at the first outside cell.
const approachOptions = { tradeApproach: true, detourApproach: true };
for (const { region, origin } of candidates) {
  const site = discoverSettlementSite(world, ...region);
  assert.equal(site?.biome, 'temperate');
  const scope = { seed, generator, site: site.id };
  const [x, y, z] = origin, [width, , depth] = contract.dimensions;
  const search = scanHearthPlot(world, site, contract, planBuildingPlacement, site.classification, {
    centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 1, stride: 1,
    ...approachOptions,
    screenFoundation: (px, pz) => px === x && pz === z ? undefined : 'different-pose',
  });
  let step = search.next();
  while (!step.done) step = search.next();
  const { candidate, refusals } = step.value;
  if (!candidate || !smallOriginal && candidate.plan.origin[1] !== y) {
    observations.push({ scope, origin, state: 'natural-plot-refusal', actual: candidate?.plan.origin, refusals });
    continue;
  }
  const { plan } = candidate;
  const at = point => point.map((value, axis) => value + plan.origin[axis]);
  const result = { scope, origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches: candidate.approaches };
  let phase = 'physical-preflight';
  try {
    result.manual14Preflight = validateHearthManual14Budget(manual, plan, at, true);
    validateHearthRoofBudget({ staticPlacements: roofs }, plan, at);
    phase = smallOriginal ? 'ordinary-materializer' : 'expanded-materializer';
    const survey = { site, plots: [{ contract, candidate, ...approachOptions }],
      isCurrent: () => before.base[0] === JSON.stringify(world.save()) };
    const materializer = await prepareSettlementMaterializer({ world, survey, catalog,
      buildHearthsDoorSuccessor: () => assert.fail('The watchtower owns its original module plan') });
    let readback;
    const capture = value => { readback = value; };
    const draft = smallOriginal ? materializer.stage(storage, capture) :
      await materializer.stageForWorld(storage, { resolveManual14Source: resolver.resolveSource }, capture);
    assert.ok(draft.ok, JSON.stringify(draft));
    const { stage } = openVillagePlacementStage(draft.record, scope);
    assert.deepEqual(readVillagePlacementSave(readback.storage, seed, owners), stage.staged);
    phase = 'cold-physical-owners';
    const coldStorage = draftVillagePlacementStorage(seed, stage.staged);
    const expanded = smallOriginal ? null : await openManual14ExpandedStore(coldStorage, { ...scope, ...resolver });
    const port = smallOriginal ? coldStorage : openManual14ConstructionWorldStorage(coldStorage, { ...scope,
      constructionFence: stage.staged.constructionFence[0], manual14: stage.staged.manual14 });
    const cold = openM2World(port, choice);
    assert.equal(cold.source, 'primary');
    const layers = mountSettlementConstruction(cold.world, port, { ...owners, expandedManual14Store: expanded });
    const upper = layers.validateUpperFurnishings();
    assert.equal(smallOriginal ? layers.manual14.layer.size() : expanded.view.count, manual.length);
    for (const row of manual) {
      const shape = resolveHearthCell(row), actual = cold.world.manual14Layer.get(at(row.at));
      assert.deepEqual([actual.asset, actual.orientation, actual.variant, actual.shape.collisionBoxes],
        [row.asset, shape.orientation, shape.variant, shape.collisionBoxes]);
    }
    for (const row of roofs) assert.equal(cold.world.pack3Runtime.get(at(row.at)).asset, row.asset);
    for (const row of stone) assert.equal(cold.world.get(...at(row.at)), BLOCK.STONE);
    for (const row of pack2) {
      const shape = resolveHearthCell(row), position = at(row.at);
      assert.equal(cold.world.get(...position), shape.numericId);
      assert.equal(cold.world.getPack2State(...position)?.rotation, shape.orientation);
    }
    assert.deepEqual(readVillagePlacementSave(coldStorage, seed, owners), stage.staged);
    phase = 'composed-surface';
    const keys = new Set(cells.map(row => manual14ChunkKey(at(row.at))));
    const surface = [];
    for (const key of keys) {
      const section = key.split(',').map(Number);
      if (section[2] !== 0) continue;
      const fittings = meshManual14Chunk(layers.manual14.layer, ...section);
      const draw = composeTerrainMesh(meshChunk(cold.world, ...section), cold.world.pack3Runtime, fittings.opaque, null,
        ...section, fittings.packedOpaque, fittings.indexedOpaque);
      surface.push({ key, bytes: draw.vertices.byteLength + (draw.indices?.byteLength ?? 0) });
    }
    phase = 'original-navigation';
    const publicEntrance = hasWalkableSettlementEntrance(cold.world, candidate);
    const navigation = inspectObservationRoute(cold.world, at);
    const state = publicEntrance && navigation.ok ? 'original-observation-route-native' : 'original-route-refusal';
    observations.push({ ...result, state, publicEntrance, navigation, surface, upper,
      exactStageSha256: sha(draft.record), exactStageBytes: Buffer.byteLength(draft.record),
      constructionBytes: stage.staged.manual14.map(bytes => bytes === null ? 0 : Buffer.byteLength(bytes)) });
    if (state === 'original-observation-route-native') {
      if (archivePath) await writeFile(archivePath, gzipSync(draft.record), { flag: 'wx' });
      break;
    }
  } catch (error) {
    observations.push({ ...result, state: 'native-refusal', phase, reason: error.message, sectionKey: error.sectionKey });
  }
}
assert.deepEqual(snapshot(), before);
const report = { canonicalId, version, builderHead, builderTree, worldArchiveSha256, originalOwners: { manual14: manual.length,
  pack3: roofs.length, pack2: pack2.length, base: stone.length, pack5: 0 }, approachOptions, observations,
  unresolvedOriginalFeatures: notices, scope: 'One reviewed native original fixture. No production or signal-mechanism approval.',
  elapsedMs: Math.round(performance.now() - start),
  ...(smallOriginal && { archiveReads: Number(archiveRead), transferReads: Number(!archiveRead), legacyManual14: true }) };
await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ original: canonicalId, rows: report.originalOwners, observations: observations.map(
  ({ scope: { site }, origin, state, phase, reason, publicEntrance, navigation, exactStageSha256 }) =>
    ({ site, origin, state, phase, reason, publicEntrance, navigation: navigation && { ok: navigation.ok,
      reason: navigation.reason, edge: navigation.edge, forward: navigation.forward, reverse: navigation.reverse },
    exactStageSha256 })), elapsedMs: report.elapsedMs }));
