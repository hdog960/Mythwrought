import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { WORLD_MAX_Y } from '../../src/depth.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { maxSettlementFootprintCuts, planSettlementFootprintCuts } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { maxSettlementFootingFills } from '../../src/civilization/settlement-footing-fills.mjs';
import { maxSettlementTerrainCutDepth } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length);
const started = performance.now();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = name => readFile(new URL(name, evidence));
const [priorBytes, sourceBytes, shelfBytes] = await Promise.all([
  read('original-whitehook-v1271-pinewick-bounded-before-native.json'),
  read('original-six-snow-v1214-final-owner-native.json.gz'),
  read('original-frostgate-pinewick-v120-independent-stage-pair.json.gz'),
]);
assert.deepEqual([sha(priorBytes), sha(sourceBytes), sha(shelfBytes)], [
  'ae8225c03ec4d9d01aed3935378c8f6cf085a87313e85f018309af4e469ab4cc',
  'a719c588b45157992cd29655b383e51a966c11e9a7909f03337014d23f4d24a8',
  '56ff7210126544aa026c6e55d6c448c6e170a52b796c13bb65b262c9eee7c43e',
]);
const prior = JSON.parse(priorBytes);
const { canonicalId, sourceVersion, centers, attempts } = prior.results[0];
assert.deepEqual([canonicalId, centers, attempts], ['r1:farm-barn:snow:small:003', 0, 0]);
const { placement: contract } = JSON.parse(gunzipSync(sourceBytes)).results.find(row => row.canonicalId === canonicalId);
assert.equal(contract.sourceVersion, sourceVersion);
assert.deepEqual(contract.orientations, [0]);
const { scope } = prior.sourcePlacementStage;
const { placement } = JSON.parse(gunzipSync(shelfBytes));
const { stage } = openVillagePlacementStage(placement, scope);
const storage = storageForVillageImage(scope.seed, stage.before);
const opened = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(opened.source, 'primary');
const world = opened.world, options = { includePack3: Boolean(stage.before.pack3), allowCompactPack1: true };
mountSettlementConstruction(world, storage, options);
const site = discoverProceduralSettlementSite(world, -3, 3);
assert.deepEqual(site, prior.site);
const verifyStoredSave = () => assert.deepEqual(readVillagePlacementSave(storage, scope.seed, options), stage.before);
verifyStoredSave();

const [width, , depth] = contract.dimensions;
const margin = contract.setbacks;
const reach = prior.terrainReach, [cx, cz] = prior.terrainCenter;
const startX = cx - reach, startZ = cz - reach, size = 2 * reach + 1, stride = size + 1;
const columns = new Map();
const origins = ['differentBiome', 'water', 'missingNaturalBearing'];
const sums = Object.fromEntries(origins.map(reason => [reason, new Uint32Array(stride * stride)]));
for (let iz = 0; iz < size; iz++) for (let ix = 0; ix < size; ix++) {
  const x = startX + ix, z = startZ + iz;
  const biome = settlementBiomeAt(x, z, world.seed);
  const inRegion = settlementRegionContains(-3, 3, x, z);
  const bearing = biome === site.biome && inRegion && readSettlementPlotBearing(world, x, z, site.biome);
  const reason = biome !== site.biome || !inRegion ? 'differentBiome' : bearing?.water ? 'water' :
    bearing ? null : 'missingNaturalBearing';
  columns.set(x + ',' + z, { reason, biome, bearing, inRegion });
  const at = (iz + 1) * stride + ix + 1;
  for (const key of origins) {
    const table = sums[key];
    table[at] = table[at - 1] + table[at - stride] - table[at - stride - 1] + Number(key === reason);
  }
}
const spanX = width + margin * 2, spanZ = depth + margin * 2;
let best, footprints = 0;
for (let iz = 0; iz <= size - spanZ; iz++) for (let ix = 0; ix <= size - spanX; ix++) {
  const x = startX + ix + margin, z = startZ + iz + margin;
  const distance = Math.abs(x + Math.floor(width / 2) - cx) + Math.abs(z + Math.floor(depth / 2) - cz);
  if (distance > reach) continue;
  const at = iz * stride + ix, bottom = at + spanZ * stride;
  const blocked = Object.fromEntries(origins.map(key => {
    const table = sums[key];
    return [key, table[bottom + spanX] - table[bottom] - table[at + spanX] + table[at]];
  }));
  const total = Object.values(blocked).reduce((sum, count) => sum + count, 0);
  const score = total * 1024 + distance;
  footprints++;
  if (!best || score < best.score) best = { origin: [x, z], distance, blocked, total, score };
}
assert.ok(best?.total > 0, 'The exact prior rank mask had no natural origins');
const [x, z] = best.origin;
const missing = [];
let low = Infinity, high = -Infinity;
for (let pz = z - margin; pz < z + depth + margin; pz++) for (let px = x - margin; px < x + width + margin; px++) {
  const { reason, biome, bearing } = columns.get(px + ',' + pz);
  if (!reason) {
    low = Math.min(low, bearing.topY);
    high = Math.max(high, bearing.topY);
    continue;
  }
  let y = WORLD_MAX_Y;
  while (y > 1 && world.get(px, y, pz) === BLOCK.AIR) y--;
  const at = [px, y, pz], material = world.get(...at);
  const check = inspectTerrainPreparationCell(world, at, 'cut');
  missing.push({ at, material, reason, biome, cutAllowedBySharedOwner: check.ok, cutReason: check.reason,
    insideOriginalFootprint: px >= x && px < x + width && pz >= z && pz < z + depth });
}
const attemptsAtExactPose = Array.from({ length: maxSettlementTerrainCutDepth }, (_, index) => {
  const baseY = high - index;
  const prepared = planSettlementFootprintCuts(world, site, contract, { origin: [x, baseY, z], turns: 0 });
  return { baseY, ok: prepared.ok, reason: prepared.reason, at: prepared.at, cutCount: prepared.cuts?.length ?? 0 };
});
verifyStoredSave();
const report = {
  status: 'One exact protected Whitehook Pinewick adaptation diagnostic',
  scope, canonicalId, sourceVersion, priorRefusalSha256: sha(priorBytes), sourceShelfBeforeSha256: sha(shelfBytes),
  sourceContract: { dimensions: contract.dimensions, setbacks: margin, foundations: contract.foundations.length,
    maxFoundationDepth: contract.maxFoundationDepth, maxFoundationCells: contract.maxFoundationCells },
  caps: { footprintCuts: maxSettlementFootprintCuts, footingFills: maxSettlementFootingFills,
    maxTerrainCutDepth: maxSettlementTerrainCutDepth },
  shelf: { center: prior.terrainCenter, reach, testedRectangles: footprints }, closest: { ...best, existingBearingY: [low, high], missing },
  attemptsAtExactPose, geometryReads: 0, savedImageUnchanged: true, physicalPlacementExecuted: false, productionQualified: false,
  elapsedMilliseconds: Math.round(performance.now() - started),
};
const encoded = JSON.stringify(report, null, 2) + '\n';
await writeFile(output, encoded, { flag: 'wx' });
console.log(JSON.stringify({ ...report, sha256: sha(encoded), closest: { ...best, existingBearingY: [low, high],
  obstructionSummary: Object.fromEntries(Object.entries(Object.groupBy(missing, row => [row.reason, row.material, row.cutReason].join(':')))
    .map(([key, rows]) => [key, rows.length])) } }));
