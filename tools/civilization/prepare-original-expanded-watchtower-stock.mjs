import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openManual14ExpandedStore } from '../../src/builder-assets/manual14-expanded-store.mjs';
import { openManual14ConstructionWorldStorage } from '../../src/civilization/manual14-construction-world-storage.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, writeReviewedVillageSave }
  from '../../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { prepareTownRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { discoverSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { findVillageConnection, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK, raycast } from '../../src/voxel.mjs';

const [output, ...extra] = process.argv.slice(2);
const smallOriginal = extra[0] === '--small-original';
assert.ok(output && extra.length === Number(smallOriginal), 'Pass NEW_STOCK_FIXTURE.json.gz [--small-original]');
const started = performance.now();
const dir = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const identity = { seed: -1777979795, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1777979795:-4:-2' };
const { seed } = identity;
const options = { includePack3: true, allowCompactPack1: true, includeConstructionFence: !smallOriginal };
const choice = planM2WorldChoice(String(seed));
const [savedBytes, nativeBytes] = await Promise.all([
  readFile(new URL(smallOriginal ? 'original-temperate-small1-watchtower-v1272-native-placement.json.gz' :
    'original-temperate-watchtower-expanded-placement.json.gz', dir)),
  readFile(new URL(smallOriginal ? 'original-temperate-small1-watchtower-v1272-native.json' : 'original-temperate-watchtower-expanded-native.json', dir)),
]);
assert.equal(hash(savedBytes), smallOriginal ? '3d1bdf3a10e91bcd893008af623d6264c44b93accd22896dea81e984c3dca05f' :
  '6fc9b6865c33b3d3fb5b60c1d32f98a166464955bba3ce68b2dc38ebbc7f4cdb');
if (smallOriginal) assert.equal(hash(nativeBytes), '4eab5eaaf6aef7962e79bf26914bbcec3ccd9c05a6c49bc114081963908e0f25');
const placement = gunzipSync(savedBytes).toString();
const placementSha256 = smallOriginal ? 'eecaaac9e743a372c53892b49f5ddf89a2ff78d8e78d448e6b7cbdcb39dce0e5' :
  '66fcc3ffe34c2232b7a849fcae6f5eb1ee1b267d9cab09cda1c4dc52be79640c';
assert.equal(hash(placement), placementSha256);
const { stage } = openVillagePlacementStage(placement, identity);
const [tower] = stage.plots;
const accepted = JSON.parse(nativeBytes).observations.find(result => result.exactStageSha256 === placementSha256);
assert.ok(accepted?.publicEntrance && accepted.navigation.ok);
assert.deepEqual(tower.origin, accepted.origin);

async function open(snapshot, hasWriteAuthority) {
  const storage = draftVillagePlacementStorage(seed, snapshot);
  const construction = smallOriginal ? undefined : await openManual14ExpandedStore(storage, { ...identity, hasWriteAuthority });
  if (construction) assert.equal(construction.state, 'current');
  const port = smallOriginal ? storage : openManual14ConstructionWorldStorage(storage, { ...identity,
    constructionFence: snapshot.constructionFence[0], manual14: snapshot.manual14 });
  const reopened = openM2World(port, choice);
  assert.equal(reopened.source, 'primary');
  const layer = mountSettlementConstruction(reopened.world, port, { ...options, expandedManual14Store: construction });
  layer.validateUpperFurnishings();
  return { storage, construction, world: reopened.world, layer };
}

const { storage, construction, world } = await open(stage.staged);
const untouched = openM2World(draftVillagePlacementStorage(seed, stage.before), choice);
assert.equal(untouched.source, 'primary');
const site = discoverSettlementSite(untouched.world, -4, -2);
assert.deepEqual([site?.id, site?.classification, site?.biome], [identity.site, 'town', 'temperate']);
const approaches = accepted.approaches;
const siteSize = smallOriginal ? [15, 20, 20] : [23, 24, 28];
const plot = { plan: { bounds: { min: tower.origin, max: tower.origin.map((value, axis) => value + siteSize[axis]) } },
  approaches };
const reserved = hearthPlotReservation(plot);
const start = approaches[0].at(-1);
const [x, , z] = start;
const failures = [];
let road, route;
search: for (const distance of [6, 10]) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
  const tx = x + distance * dx, tz = z + distance * dz;
  if (reserved(tx, tz)) continue;
  const bearing = readSettlementPlotBearing(world, tx, tz, site.biome);
  if (!bearing || bearing.water) continue;
  const target = [tx, bearing.topY + 1, tz];
  const link = findVillageConnection(world, site, start, target, reserved);
  if (!link?.forward.ok || !link.reverse.ok) {
    failures.push({ target, state: 'native-link-refusal', forward: link?.forward, reverse: link?.reverse });
    continue;
  }
  const prepared = prepareTownRoadPlacement({ getWorld: () => world, storage, site, routes: [link.route], reserved, plots: [tower],
    retainNaturalApproaches: true, verifyNavigation: true, expandedManual14Store: construction });
  if (!prepared.ok) {
    failures.push({ target, state: prepared.state });
    continue;
  }
  road = prepared.record;
  route = link.route;
  break search;
}
assert.ok(road && route, JSON.stringify(failures));
assert.ok(consecutiveVillageRoadStages(placement, road, identity));
const { stage: paving } = openVillagePlacementStage(road, identity);
assert.deepEqual(paving.before, stage.staged);
if (!smallOriginal) assert.equal(JSON.parse(road).version, 12);
else assert.ok(!Object.hasOwn(paving.staged, 'constructionFence'));
const auditDisk = draftVillagePlacementStorage(seed, paving.before);
assert.equal(writeReviewedVillageSave(auditDisk, paving, { hasWriteAuthority: () => true }), true);
assert.deepEqual(readVillagePlacementSave(auditDisk, seed, options), paving.staged);
const paved = await open(paving.staged, () => true);
assert.deepEqual(verifyPavedVillageConnections(paved.world, [route]), { ok: true });
const roadCells = new Set(paving.road.map(({ at }) => at.join(',')));
const outdoor = route.toReversed().map(([x, y, z]) => roadCells.has([x, y - 1, z].join(','))
  ? pavedRoadPosition(paved.world, x, y, z) : { x, feet: y, z });
const approach = approaches[0].slice(0, -1).toReversed().map(([x, feet, z]) => ({ x, feet, z }));
const look = accepted.navigation.poses;
const walk = [...outdoor, ...approach, ...look];
const forward = traverseRetainedDescent(paved.world, walk), reverse = traverseRetainedDescent(paved.world, walk.toReversed());
assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));

const expected = [placementSha256, hash(road)];
const native = { forward, reverse, roadStops: outdoor.length, originalObservationStops: look.length,
  pavingCells: paving.road.length, failedRoadCandidates: failures };
const positions = walk.map(({ x, feet, z }) => [x + .5, feet, z + .5]);
if (smallOriginal) {
  assert.equal(paved.layer.manual14.layer.size(), 1192);
  await writeFile(output, gzipSync(JSON.stringify({ identity, tower, placement, paving: road, expected, walk: positions,
    native, qualification: 'Original north-facing lookout and consecutive road in the exact ordinary legacy construction scope',
    installedQualified: false, productionQualified: false })), { flag: 'wx' });
  console.log(JSON.stringify({ identity, expected, native, elapsedMs: Math.round(performance.now() - started) }));
  process.exit(0);
}
let edit;
const selectedRow = { asset: 'pack1:002', numericId: 10, orientation: 0, variant: 'lower' };
const eyeHeight = 1.55;
function targetFrom(from, aim) {
  const eye = [from.x + .5, from.feet + eyeHeight, from.z + .5];
  return raycast(paved.world, eye, aim.map((value, axis) => value - eye[axis]), 6);
}
for (const stance of outdoor) {
  if (edit) break;
  for (const support of paving.road.map(({ at }) => at)) {
    const [sx, sy, sz] = support;
    const cell = [sx, sy + 1, sz];
    const aim = [sx + .5, sy + .99, sz + .5], removeAim = [sx + .5, sy + 1.55, sz + .5];
    if (Math.hypot(stance.x - sx, stance.z - sz) < 1.5 || paved.world.get(...cell) !== BLOCK.AIR) continue;
    const target = targetFrom(stance, aim);
    if (target?.hit.join(',') !== support.join(',') || target.adjacent?.join(',') !== cell.join(',')) continue;
    const result = paved.layer.manual14.placeMany([{ ...selectedRow, at: cell }]);
    if (!result.ok) continue;
    const removal = targetFrom(stance, removeAim);
    assert.equal(removal?.hit.join(','), cell.join(','));
    const add = paved.construction.currentImages();
    assert.equal(add.previousGood, paving.staged.manual14[0]);
    assert.ok(paved.layer.manual14.remove(cell).ok);
    const remove = paved.construction.currentImages();
    assert.equal(remove.previousGood, add.primary);
    edit = { stance: [stance.x + .5, stance.feet, stance.z + .5], support, cell, aim, removeAim,
      row: { ...selectedRow, at: cell }, hashes: [hash(add.primary), hash(remove.primary)] };
    break;
  }
}
assert.ok(edit, 'The stock road needs a valid exact Place and Mine ray');
await writeFile(output, gzipSync(JSON.stringify({ identity, tower, placement, paving: road, expected,
  walk: positions, edit, native })), { flag: 'wx' });
console.log(JSON.stringify({ identity, expected, native, edit, elapsedMs: Math.round(performance.now() - started) }));
