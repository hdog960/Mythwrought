// Optional in-memory install replay of the two real Pinewick detours from
// control-prestige-canopy-gate-road.mjs. The stock road owner stages, installs
// and reopens each road on an independent store. The road ends are test-only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { groundCell } from '../../src/block-packs/pack-2/ground.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createPrestigeRoadPlanner, pavingProtection } from '../../src/civilization/prestige-road-detour.mjs';
import { prepareVillageRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { paveVillageRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-frostgate-pinewick-v120-independent-stage-pair.json.gz', import.meta.url);
const sha = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const { paving } = JSON.parse(gunzipSync(await readFile(archive)));
const scope = villagePlacementStageScope(paving);
// The archived village: its original inn is mounted and its own road is paved.
const { staged: village, plots } = openVillagePlacementStage(paving, scope).stage;
const owners = { includePack3: true, allowCompactPack1: true };
const reservedAt = () => false;

function open(storage) {
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, owners);
  return { world, storage, site: discoverProceduralSettlementSite(world, -3, 3), read: () => readVillagePlacementSave(storage, scope.seed, owners) };
}

async function replay(name, feature, near, [sx, sz], [ex, ez]) {
  const prepared = open(storageForVillageImage(scope.seed, village));
  const ground = (x, z) => readSettlementPlotBearing(prepared.world, x, z, prepared.site.biome);
  const from = ground(sx, sz), to = ground(ex, ez);
  assert.ok(paveVillageRoad(prepared.world, [{ at: [ex, to.topY, ez], prior: to.id, state: groundCell(VILLAGE_ROAD_PAVING_ID, 0) }]));
  assert.equal(saveM2World(prepared.storage, prepared.world).ok, true);
  const before = prepared.read(), beforeSha256 = sha(before);
  const image = () => storageForVillageImage(scope.seed, before);

  const source = open(image());
  const plan = source.world.base.liveDistrictAt(...near)[feature];
  const road = createPrestigeRoadPlanner({ ...source, reservedAt })
    .connect([sx, from.topY + 1, sz], [ex, to.topY + 1, ez], { min: [0, 0, 0], max: [0, 0, 0] });
  assert.equal(road.ok, true);
  assert.ok(road.cells.every(({ at }) => pavingProtection(source.world, at) === null));
  const prepare = ({ world, storage, site }) => prepareVillageRoadPlacement({ getWorld: () => world, storage, site, plots,
    routes: [road.route], reserved: reservedAt, retainNaturalApproaches: true, verifyNavigation: true, retainPack3Owner: true });
  const staged = prepare(source);
  assert.ok(staged.ok, staged.state);
  assert.equal(sha(source.read()), beforeSha256, 'staging wrote to its source');
  assert.equal(prepare(open(image())).record, staged.record, 'an independent replay differs');
  const { stage } = openVillagePlacementStage(staged.record, scope);
  assert.deepEqual(stage.road, road.cells);

  const result = await staged.place({ record: staged.record, storage: source.storage, isolated: false,
    verifyWriteAuthority: identity => identity.seed === scope.seed && identity.site === scope.site,
    locks: { request: (lock, { mode }, run) => run({ name: lock, mode }) } });
  assert.equal(result.state, 'staged');
  assert.deepEqual(source.read(), stage.staged);
  const reopened = open(draftVillagePlacementStorage(scope.seed, source.read()));
  assert.deepEqual(verifyPavedVillageConnections(reopened.world, [road.route]), { ok: true });
  assert.ok(road.cells.every(({ at }) => reopened.world.getPack2State(...at)?.id === VILLAGE_ROAD_PAVING_ID));
  const untouched = open(image()).world;
  assert.ok(plan.cells.every(([x, y, z]) => reopened.world.get(x, y, z) === untouched.get(x, y, z)), 'the feature changed');
  // The save adds exactly the planned pavers.
  const floors = value => new Set(JSON.parse(value.pack2[0]).cells.map(cell => JSON.stringify(cell)));
  const prior = floors(before), added = [...floors(stage.staged)].filter(cell => !prior.has(cell));
  assert.equal(added.length, road.cells.length);
  assert.equal(JSON.parse(stage.staged.base[0]).edits.length - JSON.parse(before.base[0]).edits.length, road.cells.length);
  return { name, state: result.state, routePoints: road.route.length, pavers: road.cells.length, featureCells: plan.cells.length,
    beforeSha256, recordSha256: sha(staged.record), stagedSha256: sha(stage.staged), reopened: 'walked forward and reverse' };
}

console.log(JSON.stringify({ scope, installs: [
  await replay('court-floor', 'court', [-1936, 2848], [-1941, 2840], [-1936, 2840]),
  await replay('canopy-gate', 'canopyGate', [-1904, 2756], [-1904, 2751], [-1904, 2760]),
] }, null, 1));
