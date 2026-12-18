// Node, read-only: open the exact Prestige v120 Craggrove pair, verify pins, list the mounted plot and pavers, and
// derive the shortest grounded walk from the nearest paver through the north entrance to the authored public cell
// with the stock collision model on the staged world. Output is the browser input; the repo is not written.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
const R = process.env.REPO, [out] = process.argv.slice(2);
const imp = p => import(R + '/' + p);
const sha = b => createHash('sha256').update(b).digest('hex');
const PAIR = process.env.PAIR, PLAN = process.env.PLAN;
const archive = await readFile(PAIR);
const { placement, paving } = JSON.parse(archive);
const planBytes = await readFile(PLAN);
const prestigePlan = JSON.parse(planBytes);
const scope = { site: 'civ:surface-v1:167826651:' + (process.env.REGION ?? '9,8').replace(',', ':'), seed: 167826651, generator: 'mythwrought-world-ascension-v120' };
const { openVillagePlacementStage, consecutiveVillageRoadStages } = await imp('src/civilization/placement-stage.mjs');
const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { storageForVillageImage } = await imp('tools/civilization/village-plot-replay.mjs');
const { openM2World, planM2WorldChoice } = await imp('src/manual-biomes/m2-runtime-bridge.mjs');
const { mountSettlementConstruction } = await imp('src/civilization/settlement-materializer.mjs');
const { collides } = await imp('src/voxel.mjs');
const { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } = await imp('src/civilization/village-road.mjs');
const { describeProceduralSettlement } = await imp('src/civilization/settlement-identity.mjs');
const { originalScreeledgeBath } = await imp('src/civilization/original-screeledge-bath.mjs');
const { tradePlacementTransform } = await imp('src/civilization/trade-materializer.mjs');
const port = storageForVillageImage(scope.seed, paved.staged);
const { world } = openM2World(port, planM2WorldChoice(String(scope.seed)));
assert.equal(world.base.generationProfile.generator, scope.generator);
mountSettlementConstruction(world, port, { includePack3: true, allowCompactPack1: true });
const plot = paved.plots.find(p => p.canonicalId === originalScreeledgeBath.canonicalId);
assert.deepEqual(plot, { canonicalId: 'r1:bathhouse:mountain:small:001', sourceVersion: originalScreeledgeBath.sourceVersion, ...prestigePlan.pose });
assert.equal(paved.plots.length, 1);
const [ox, oy, oz] = plot.origin;
const at = tradePlacementTransform(originalScreeledgeBath, plot);
const interior = originalScreeledgeBath.routeOffset.map(p => at(p, 0));
const publicCell = at(originalScreeledgeBath.publicCell);
const pavers = paved.road.map(c => c.at);
// Feet of a standable cell: paver slabs resolve through the stock road position; otherwise integer feet.
const stand = (x, y, z) => {
  const feet = world.get(x, y - 1, z) === VILLAGE_ROAD_PAVING_ID ? pavedRoadPosition(world, x, y, z).feet : y;
  return !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5) ? feet : null;
};
// BFS from the doorway threshold outward to the nearest paver stance (4-neighbour, step <= 1).
const door = [ox + 9, oy + 1, oz + 1];
assert.notEqual(stand(...door), null, 'doorway threshold is not standable');
const key = c => c.join(','), prev = new Map([[key(door), null]]), queue = [door];
const paverStance = new Set(pavers.map(([x, y, z]) => key([x, y + 1, z])));
let goal = null;
while (queue.length && !goal) {
  const [x, y, z] = queue.shift();
  for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) for (const dy of [0, 1, -1]) {
    const n = [x + dx, y + dy, z + dz], k = key(n);
    if (prev.has(k) || Math.abs(n[0] - door[0]) > 48 || Math.abs(n[2] - door[2]) > 48) continue;
    if (n[2] >= oz + 1 && n[0] >= ox && n[0] < ox + 19) continue; // outside the footprint (the porch row is open)
    if (stand(...n) === null) continue;
    prev.set(k, [x, y, z]); queue.push(n);
    if (paverStance.has(k)) { goal = n; break; }
  }
}
assert.ok(goal, 'no grounded path from the doorway to a paver');
const outward = [];
for (let c = goal; c; c = prev.get(key(c))) outward.push(c);
const roadToDoor = outward; // goal ... door
const stance = c => [c[0] + .5, stand(...c), c[2] + .5];
// Every staged world edit must belong to the footprint, the planned footing columns or a planned paver.
const footing = new Set(prestigePlan.foundation.map(r => r.x + ',' + r.z));
const paverSet = new Set(pavers.map(c => c.join(',')));
const stray = JSON.parse(paved.staged.base[0]).edits.filter(([x, y, z]) => !(x >= ox && x < ox + 19 && z >= oz && z < oz + 23) &&
  !footing.has(x + ',' + z) && !paverSet.has([x, y, z].join(',')));
assert.deepEqual(stray, [], 'staged edits outside the Prestige plan');
const outsideFootprintEdits = JSON.parse(paved.staged.base[0]).edits.filter(([x, , z]) => !(x >= ox && x < ox + 19 && z >= oz && z < oz + 23)).length;
const result = { outsideFootprintEdits, scope, label: 'prestige', prestigePlanSha256: sha(planBytes), archiveSha256: sha(archive), placementSha256: sha(placement), pavedStageSha256: sha(paving),
  name: describeProceduralSettlement({ id: scope.site, biome: 'mountain', classification: 'village' }).name,
  plots: paved.plots, pavers: pavers.length, paverCells: pavers, door, roadToDoor: roadToDoor.map(stance),
  doorToRoute: [[door[0] + .5, door[1], door[2] + 1.5], [door[0] + .5, door[1], door[2] + 2.5]].filter(([x, y, z]) => stand(Math.floor(x), y, Math.floor(z)) !== null),
  interior, publicCell, placementRecord: placement, pavingRecord: paving,
  stagedSha256: sha(Buffer.from(JSON.stringify(paved.staged))), beforeEdits: JSON.parse(placed.before.base[0]).edits.length };
await writeFile(out, JSON.stringify(result) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ name: result.name, plots: result.plots.map(p => p.canonicalId), pavers: result.pavers,
  roadToDoor: result.roadToDoor, doorToRoute: result.doorToRoute, publicCell, beforeEdits: result.beforeEdits }));
