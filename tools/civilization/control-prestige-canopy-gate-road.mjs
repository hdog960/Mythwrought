// Optional read-only control on the archived v120 Pinewick before-image. The
// terrain, Canopy Gate and court are native. The two road ends and their one
// cobble are test-only because no archived Pinewick road comes near the gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { groundCell } from '../../src/block-packs/pack-2/ground.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createPrestigeRoadPlanner } from '../../src/civilization/prestige-road-detour.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { paveVillageRoad, prepareVillageRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const archive = '../../docs/developer-checkpoints/evidence/2026-12-14/original-frostgate-pinewick-v120-independent-stage-pair.json.gz';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archived = await readFile(new URL(archive, import.meta.url));
const { placement } = JSON.parse(gunzipSync(archived));
const scope = villagePlacementStageScope(placement);
const { before } = openVillagePlacementStage(placement, scope).stage;
const reservedAt = () => false;

function open() {
  const storage = storageForVillageImage(scope.seed, before);
  const { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const image = () => sha(JSON.stringify([world.save(), world.pack2Snapshot(),
    Array.from({ length: storage.length }, (_, i) => [storage.key(i), storage.getItem(storage.key(i))])]));
  return { world, image };
}

function control(name, feature, [sx, sz], [ex, ez], bounds) {
  const { world, image } = open();
  const site = discoverProceduralSettlementSite(world, -3, 3);
  assert.equal(site.id, scope.site);
  const ground = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
  const from = ground(sx, sz), to = ground(ex, ez);
  const start = [sx, from.topY + 1, sz], end = [ex, to.topY + 1, ez];
  const direct = [];
  for (let x = sx, z = sz; ; x += Math.sign(ex - x), z += x === ex ? Math.sign(ez - z) : 0) {
    direct.push([x, (ground(x, z)?.topY ?? from.topY) + 1, z]);
    if (x === ex && z === ez) break;
  }
  assert.ok(paveVillageRoad(world, [{ at: [ex, to.topY, ez], prior: to.id, state: groundCell(VILLAGE_ROAD_PAVING_ID, 0) }]));
  const plan = world.base.liveDistrictAt(...feature.near)[feature.name];
  const owned = new Set(plan.cells.map(([x, , z]) => x + ',' + z));
  const directStockPlan = prepareVillageRoad(world, { site, routes: [direct], reserved: reservedAt, retainNaturalApproaches: true });
  const source = () => JSON.stringify(plan.cells.map(([x, y, z]) => world.get(x, y, z)));
  const initial = image(), standing = source();
  const planner = createPrestigeRoadPlanner({ world, site, reservedAt });
  const road = planner.connect(start, end, bounds);
  assert.equal(road.ok, true, road.reason);
  assert.deepEqual([road.route[0], road.route.at(-1)], [start, end]);
  assert.equal(road.route.some(([x, , z]) => owned.has(x + ',' + z)), false);
  const replay = createPrestigeRoadPlanner({ world, site, reservedAt }).connect(start, end, bounds);
  assert.deepEqual(replay, road);
  assert.equal(image(), initial);
  // Pave this disposable image only, then walk the physical cobble.
  assert.ok(paveVillageRoad(world, road.cells));
  assert.deepEqual(verifyPavedVillageConnections(world, [road.route]), { ok: true });
  assert.equal(source(), standing);
  return { name, feature: feature.name, origin: plan.origin, cells: plan.cells.length, start, end,
    directPoints: direct.length, directFeatureColumns: direct.filter(([x, , z]) => owned.has(x + ',' + z)).length,
    directStockPlan: Boolean(directStockPlan), detourPoints: road.route.length, pavers: road.cells.length,
    route: road.route, beforeImage: initial, unchanged: true, walked: 'forward-and-reverse', ...planner.report() };
}

const lot = { min: [0, 0, 0], max: [0, 0, 0] };
console.log(JSON.stringify({ scope, archiveSha256: sha(archived), controls: [
  control('canopy-gate', { name: 'canopyGate', near: [-1904, 2756] }, [-1904, 2751], [-1904, 2760], lot),
  control('court-floor', { name: 'court', near: [-1936, 2848] }, [-1941, 2840], [-1936, 2840], lot),
] }, null, 1));
