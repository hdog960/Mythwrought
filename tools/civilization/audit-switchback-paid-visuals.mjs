import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { originalRegionalGrainBarns } from '../../src/civilization/original-grain-barns.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, transfer, ...extra] = process.argv.slice(2);
const supplemental = extra[0] === '--supplemental';
assert.ok(builder && output && (!extra.length || supplemental && extra.length === 1),
  'Pass BUILDER OUTPUT [authenticated geometry transfer directory] [--supplemental]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const barn = originalRegionalGrainBarns.find(({ key }) => key === 'switchback-quarry-granary');
const { canonicalId, sourceVersion, turns } = barn;
const source = sources.get(canonicalId);
assert.equal(source.version, sourceVersion);
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
assert.deepEqual([sha(JSON.stringify(blueprint)), blueprint.id, blueprint.footprint.width, blueprint.footprint.depth],
  [sourceVersion, canonicalId, barn.extents.x, barn.extents.z]);
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [fixtureBytes, preflightBytes] = await Promise.all([
  readFile(new URL('original-switchback-quarry-granitestead-paid-native-stage.json.gz', evidence)),
  readFile(new URL('original-switchback-quarry-granitestead-stock-preflight.json', evidence)),
]);
const { placement, paving } = JSON.parse(gunzipSync(fixtureBytes));
const proof = JSON.parse(preflightBytes);
const scope = villagePlacementStageScope(placement);
assert.deepEqual([scope, sha(placement), sha(paving)], [proof.scope, proof.placementSha256, proof.pavingSha256]);
const { stage } = openVillagePlacementStage(paving, scope);
const [plot] = stage.plots;
assert.deepEqual([stage.plots.length, plot.canonicalId, plot.sourceVersion, plot.turns], [1, canonicalId, sourceVersion, turns]);
const at = tradePlacementTransform(barn, plot);
assert.deepEqual(at(barn.publicCell), proof.worker.publicCell);
const materials = new Map([['live:stone', BLOCK.STONE], ['live:wood', BLOCK.WOOD]]);
const cellMaterial = ({ at: cell, asset }) => ({ at: at(cell), asset, numericId: materials.get(asset) });
const roof = blueprint.placements.filter(cell => cell.role === 'roof').map(cellMaterial);
assert.deepEqual([roof.length, roof.filter(cell => cell.numericId === BLOCK.STONE).length,
  roof.filter(cell => cell.numericId === BLOCK.WOOD).length], [483, 168, 315]);
const furnishings = blueprint.placements.filter(cell => cell.role === 'furnishing').map(cellMaterial);
assert.equal(furnishings.length, 7);
assert.ok(furnishings.every(cell => cell.numericId === BLOCK.WOOD));
const windows = blueprint.placements.filter(cell => cell.role === 'window').map(cell => {
  const { numericId, orientation } = resolveHearthCell(cell);
  return { at: at(cell.at), asset: cell.asset, numericId, orientation: (orientation + turns) % 4 };
});
assert.equal(windows.length, 6);
const center = cell => cell.map(value => value + .5);

const views = await inspectSavedVillageStage(paving, world => {
  for (const { at, numericId } of [...roof, ...furnishings]) assert.equal(world.get(...at), numericId);
  for (const { at, asset, numericId, orientation } of windows) {
    const cell = world.manual14Layer.get(at);
    assert.deepEqual([cell?.asset, cell?.numericId, cell?.orientation], [asset, numericId, orientation]);
  }
  function trace(from, target) {
    const eye = [from[0], from[1] + 1.55, from[2]];
    const direction = target.map((coordinate, axis) => coordinate - eye[axis]);
    return raycast(world, eye, direction, Math.hypot(...direction) + .05)?.hit ?? null;
  }
  function frame(id, stance, target, grounded = stance) {
    const [x, feet, z] = grounded;
    assert.ok(!collides(world, x, feet, z) && collides(world, x, feet - .002, z), id + ': original body stance');
    const aim = center(target);
    assert.deepEqual(trace(grounded, aim), target, id + ': foreground intersects the intended original piece');
    return { id, stance, grounded, aim, firstHit: target };
  }
  function supplement(id, stance, target, witnesses, outdoors) {
    if (outdoors) {
      const bearing = readSettlementPlotBearing(world, Math.floor(stance[0]), Math.floor(stance[2]), 'mountain');
      assert.ok(bearing && !bearing.water && stance[1] === bearing.topY + 1, id + ': natural Mountain ground');
    }
    const result = frame(id, stance, at(target));
    const visibleCells = witnesses.map(local => {
      const original = blueprint.placements.find(cell => cell.at.every((value, axis) => value === local[axis]));
      assert.ok(original, id + ': landmark is part of the original');
      const cell = at(local);
      assert.deepEqual(trace(stance, center(cell)), cell, id + ': landmark is clear in the mounted world');
      return { cell, role: original.role };
    });
    return { ...result, visibleCells };
  }
  if (supplemental) return [
    supplement('front-complete', [-285.5, 18, 370.5], [12, 4, 1], [
      [2, 2, 1], [23, 2, 1], [5, 8, 1], [16, 8, 1],
    ], true),
    supplement('opposite-facade-roof', [-295.5, 14, 425.5], [9, 4, 21], [
      [2, 2, 21], [23, 2, 21], [1, 7, 21], [12, 9, 21], [23, 7, 21],
    ], true),
    supplement('drying-corner', [-295.5, 18, 398.5], [5, 1, 12], [
      [4, 1, 12], [5, 1, 12],
    ], false),
  ];
  const pavement = stage.road.find(({ at }) => at.join(',') === '-290,16,374');
  assert.equal(pavement?.state.id, VILLAGE_ROAD_PAVING_ID);
  assert.deepEqual(world.getPack2State(...pavement.at), pavement.state);
  const [x, floor, z] = pavement.at;
  const pavedFeet = pavedRoadPosition(world, x, floor + 1, z).feet;
  const forefront = [-276.5, 18, 361.5];
  const bearing = readSettlementPlotBearing(world, Math.floor(forefront[0]), Math.floor(forefront[2]), 'mountain');
  assert.ok(bearing && !bearing.water && forefront[1] === bearing.topY + 1);
  const frontWindows = windows.filter(window => window.at[2] === plot.origin[2] + 1);
  assert.equal(frontWindows.length, 2);
  for (const { at } of frontWindows) assert.deepEqual(trace(forefront, center(at)), at);
  return [
    { ...frame('exterior-road', [x + .5, floor + 1, z + .5], at([9, 9, 1]), [x + .5, pavedFeet, z + .5]), pavement: pavement.at },
    frame('exterior-front', forefront, at([12, 9, 1])),
    frame('west-cart-depot', at([6.5, 1, 4.5], 0), at([4, 1, 3])),
    frame('east-cart-depot', at([18.5, 1, 6.5], 0), at([21, 1, 3])),
    frame('grain-drying', at([6.5, 1, 14.5], 0), at([5, 1, 12])),
    frame('repair-and-packing', at([18.5, 1, 16.5], 0), at([20, 1, 13])),
  ];
}, { allowCompactPack1: true });
const plan = {
  status: 'native original capture locations verified', pendingCanonicalReview: true, productionQualified: false,
  original: { canonicalId, sourceVersion, turns }, scope, builderHead, builderTree, producerBlob: source.sourceBlob,
  fixtureSha256: sha(fixtureBytes), stageSha256: sha(placement), pavingSha256: sha(paving), stockPreflightSha256: sha(preflightBytes),
  roof, windows, furnishings, views,
  ...(supplemental && { supplemental: true }),
};
const bytes = Buffer.from(JSON.stringify(plan) + '\n');
const outputBytes = output.endsWith('.gz') ? gzipSync(bytes) : bytes;
await writeFile(output, outputBytes, { flag: 'wx' });
console.log(JSON.stringify({ scope, original: plan.original, planSha256: sha(outputBytes), archiveReads: Number(archiveRead),
  transferReads: Number(!archiveRead), roofCells: roof.length, windows: windows.length, furnishings: furnishings.length, views }));
