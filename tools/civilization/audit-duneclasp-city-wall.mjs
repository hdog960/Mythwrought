import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManual14SavedBridge } from '../../src/builder-assets/manual14-layer.mjs';
import { encodeVillagePlacementStage, MAX_VILLAGE_PLACEMENT_STAGE_LENGTH } from '../../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverSettlementSite, settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { pack2NormalizeState } from '../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openVillageDraft } from './village-plot-replay.mjs';

const [builder, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
assert.ok(builder && !extra.length && (stageFlag === undefined || stagePath), 'Pass the pinned Builder checkout.');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = text => createHash('sha256').update(text).digest('hex');
const [{ inherited, builderHead }, { planNativeWallSite }, { rows: [original] }, scouting] = await Promise.all([
  openPinnedBuilderSources(builder),
  import(pathToFileURL(resolve(builder, 'tools/building-pool/native-wall-site.mjs'))),
  read(resolve(builder, 'docs/building-pool/unified/qualification/duneclasp-natural-wall-site.json')),
  read(new URL('v318-duneclasp-city-siting.json', archive)),
]);
const { canonicalId, version, terrain } = original;
assert.equal(scouting.canonicalId, canonicalId);
assert.equal(scouting.version, version);
assert.equal(scouting.builderHead, builderHead);
const { generator } = scouting;
const { seed, site: knownSite, accepted } = scouting.explored.find(row => row.accepted);
const [regionX, regionZ] = knownSite.id.split(':').slice(-2).map(Number);
const { origin, turns } = accepted;
assert.equal(turns, original.turns);
assert.equal(turns, 2);
const blueprint = await inherited.inspectBlueprint(canonicalId, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'city', version }), null);

const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const pristine = world.save();
const site = discoverSettlementSite(world, regionX, regionZ);
assert.deepEqual(site, knownSite);
assert.equal(site.classification, 'city');
const foundationLimit = terrain.foundationFill;
const { plan, contract, approaches, approachFill } = planNativeWallSite(blueprint, version,
  { origin, turns, maximumFillDepth: terrain.maximumFillDepth, foundationFill: foundationLimit }, world);
assert.ok(plan.ok, plan.reason);
assert.equal(hash(JSON.stringify(plan)), accepted.naturalPlanDigest);
assert.equal(plan.foundationCells, accepted.foundationCells);
assert.deepEqual(approaches, accepted.approaches);
const [w, , d] = contract.placement.dimensions;
assert.ok(origin[0] >= regionX * 768 && origin[0] + w <= (regionX + 1) * 768);
assert.ok(origin[2] >= regionZ * 768 && origin[2] + d <= (regionZ + 1) * 768);

for (const { min: [x0, y0, z0], max: [x1, y1, z1] } of plan.reservations)
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++)
    assert.equal(settlementCellProtected(world, x, y, z), false, 'Wall reservation overlaps an original protected cell');
const { storage, staged, layers, before } = await openVillageDraft(world);
for (const { x, z, fromY, toYExclusive } of [...plan.foundation, ...approachFill]) {
  for (let y = fromY; y < toYExclusive; y++) {
    assert.equal(settlementCellProtected(world, x, y, z), false, 'Wall support overlaps an original protected cell');
    assert.equal(staged.get(x, y, z), BLOCK.AIR);
  }
}
const candidate = { plan, approaches, approachFill };
const survey = { site, plots: [{ candidate }], isCurrent: () => true };
await assert.rejects(prepareSettlementMaterializer({ world, survey, catalog: inherited }), /did not admit/);
// This catalog port admits only the independently verified original wall and exact disposable site.
const reviewedCatalog = {
  loadBlueprint(id, scope) {
    assert.equal(id, canonicalId);
    assert.deepEqual(scope, { settlement: 'city', version });
    return blueprint;
  },
};
const missingGate = { ...reviewedCatalog,
  loadBlueprint: () => ({ ...blueprint, gateAssemblies: blueprint.gateAssemblies.slice(1) }) };
await assert.rejects(prepareSettlementMaterializer({ world, survey, catalog: missingGate }), /complete gate assembly/);
const materializer = await prepareSettlementMaterializer({ world, survey, catalog: reviewedCatalog });
const [placed] = materializer.place(staged, layers);
assert.deepEqual(placed.plan, plan);

const [ox, oy, oz] = origin;
const at = ([x, y, z]) => [ox + w - 1 - x, oy + y, oz + d - 1 - z];
const baseIds = new Map([['builtin:stone', BLOCK.STONE], ['builtin:wood', BLOCK.WOOD]]);
const stairs = resolveManualFivePackAsset('pack2:017', { orientation: turns });
const lantern = resolveManualFivePackAsset('pack4:035', { orientation: turns });
let authored = 0, stairsPlaced = 0, fixturesPlaced = 0;
for (const { cells } of blueprint.modules) for (const [x, y, z, asset] of cells) {
  const position = at([x, y, z]);
  if (baseIds.has(asset)) {
    assert.equal(staged.get(...position), baseIds.get(asset));
  } else if (asset === stairs.symbol) {
    assert.equal(staged.get(...position), stairs.numericId);
    assert.equal(staged.getPack2State(...position).rotation, turns);
    stairsPlaced++;
  } else {
    assert.equal(asset, lantern.symbol);
    const fixture = layers.manual14.layer.get(position);
    assert.equal(fixture.asset, lantern.symbol);
    assert.equal(fixture.orientation, turns);
    fixturesPlaced++;
  }
  authored++;
}
assert.equal(authored, original.authoredCells);
assert.equal(stairsPlaced, original.pack2Stairs);
assert.equal(fixturesPlaced, original.pack4Fixtures);
const gatePanels = [];
for (const { asset, orientation, defaultState, cells } of blueprint.gateAssemblies) {
  const rotation = (orientation + turns) % 4;
  const door = resolveManualFivePackAsset(asset, { orientation: rotation, state: defaultState });
  for (const cell of cells) {
    const position = at(cell);
    assert.equal(staged.get(...position), door.numericId);
    assert.deepEqual(staged.getPack2State(...position), pack2NormalizeState(door.numericId, { rotation, ...defaultState }));
    gatePanels.push(position);
  }
}
assert.equal(gatePanels.length, original.nativeGatePanels);
assert.equal(staged.save().edits.length + stairsPlaced + fixturesPlaced, authored + plan.foundationCells + accepted.approachFill);
const saved = saveM2World(storage, staged);
assert.ok(saved.ok, saved.reason);
const exactSave = readVillagePlacementSave(storage, seed);
const historicalNative = await read(new URL('v318-duneclasp-city-native.json', archive));
assert.equal(hash(JSON.stringify(exactSave)), historicalNative.constructionSha256);
const transactionDraft = await openVillageDraft(world);
materializer.writeNative(transactionDraft.storage);
assert.deepEqual(readVillagePlacementSave(transactionDraft.storage, seed), exactSave);
const loaded = openM2World(storage, planM2WorldChoice(String(seed)));
assert.equal(loaded.source, 'primary');
assert.equal(loaded.recovered, false);
assert.deepEqual(loaded.world.save(), staged.save());
assert.deepEqual(loaded.world.pack2Snapshot(), staged.pack2Snapshot());
const nativeFittings = createManual14SavedBridge(loaded.world, storage);
assert.equal(nativeFittings.blocked, null);
loaded.world.manual14Layer = nativeFittings.layer;
loaded.world.manual14Collision = nativeFittings.collision;
assert.deepEqual(nativeFittings.snapshot(), layers.manual14.snapshot());

const routes = approaches.map(({ openingId, threshold, lane }) => {
  // The original gate route samples x + .6 in local coordinates. A
  // half-turn reflects that offset to x + .4 in the live world.
  const route = [threshold, ...lane].map(([x, feet, z]) => ({ x: x - .1, feet, z }));
  const forward = traverseRetainedDescent(loaded.world, route);
  const reverse = traverseRetainedDescent(loaded.world, route.toReversed());
  return { openingId, threshold, routeCells: route.length, forward: forward.reached, reverse: reverse.reached,
    nativeWalk: forward.ok && reverse.ok,
    ...(forward.ok && reverse.ok ? {} : { refusal: { forward, reverse } }) };
});
const openGateState = loaded.world.pack2Snapshot();
for (const position of gatePanels)
  assert.ok(loaded.world.updatePack2State(...position, { ...loaded.world.getPack2State(...position), open: false }));
const gateProof = blueprint.fortification.gateIndices.map(x => {
  const entrance = [ox + w - (x + .6), oy + 1, oz + d - 6.5];
  assert.ok(collides(loaded.world, ...entrance), 'Closed original gate must block native collision');
  return entrance;
});
for (const position of gatePanels)
  assert.ok(loaded.world.updatePack2State(...position, { ...loaded.world.getPack2State(...position), open: true }));
assert.deepEqual(loaded.world.pack2Snapshot(), openGateState);
assert.ok(gateProof.every(point => !collides(loaded.world, ...point)));
assert.deepEqual(world.save(), pristine);
assert.deepEqual(readVillagePlacementSave(storage, seed), exactSave);

const scope = { site: site.id, seed, generator };
const plans = [{ canonicalId, sourceVersion: version, origin, turns }];
let placement;
let witness;
try {
  placement = encodeVillagePlacementStage({ ...scope, plans, before, staged: exactSave });
  witness = { bytes: Buffer.byteLength(placement), sha256: hash(placement) };
} catch (error) {
  if (error.message !== 'Village stage exceeds its save budget') throw error;
  witness = { refusal: error.message, stageLimit: MAX_VILLAGE_PLACEMENT_STAGE_LENGTH };
}
if (stagePath) await writeFile(stagePath, JSON.stringify({ scope, plans, before, staged: exactSave, placement, layout: 'duneclasp-city-wall' }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, canonicalId, version, origin, turns, foundationCells: plan.foundationCells,
  foundationLimit, maximumSupport: accepted.maximumSupport, supportCellsAtGates: accepted.approachFill,
  authored, stairsPlaced, fittings: fixturesPlaced, gatePanels: gatePanels.length, routes,
  sharedWriter: true, exactClosedAndReopenedGates: true, exactNativeSave: true, protectedTerrainRetained: true, constructionSha256: hash(JSON.stringify(exactSave)),
  baseBytes: Buffer.byteLength(exactSave.base[0]), journalBytes: Buffer.byteLength(exactSave.base[1]), witness }, null, 2));
