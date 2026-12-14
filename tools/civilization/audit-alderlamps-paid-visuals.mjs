import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass BUILDER OUTPUT and optionally an authenticated geometry transfer directory');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const inn = originalRegionalInns.find(({ key }) => key === 'alderlamps');
const { canonicalId, sourceVersion, turns } = inn;
const producer = sources.get(canonicalId);
assert.equal(producer.version, sourceVersion);
const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, producer, transfer);
assert.deepEqual([blueprint.id, sha(JSON.stringify(blueprint)), blueprint.footprint.width, blueprint.footprint.depth],
  [canonicalId, sourceVersion, inn.extents.x, inn.extents.z]);
const fixture = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-alderlamps-fernhook-paid-service-native-stage.json.gz', import.meta.url);
const fixtureBytes = await readFile(fixture);
const { placement, paving, qualification } = JSON.parse(gunzipSync(fixtureBytes));
const scope = qualification.identity;
assert.deepEqual([sha(placement), sha(paving)], [qualification.placementSha256, qualification.pavingSha256]);
const { stage } = openVillagePlacementStage(paving, scope);
const plot = stage.plots.find(row => row.canonicalId === canonicalId);
assert.deepEqual([plot.sourceVersion, plot.turns], [sourceVersion, turns]);
const at = tradePlacementTransform(inn, plot);
const center = ([x, y, z]) => [x + .5, y, z + .5];
const roof = blueprint.placements.filter(cell => cell.role === 'roof');
assert.equal(roof.length, 753);
assert.ok(roof.every(cell => cell.asset === 'live:wood'));
assert.equal(stage.staged.pack3?.[0] ?? null, null);
const roofCells = roof.map(cell => at(cell.at));
const roofKeys = new Set(roofCells.map(cell => cell.join(',')));
assert.equal(roofKeys.size, roof.length);
const manual = blueprint.placements.filter(cell => cell.asset.startsWith('pack4:')).map(cell => {
  const { numericId, orientation } = resolveHearthCell(cell);
  return { at: at(cell.at), asset: cell.asset, numericId, orientation: (orientation + turns) % 4 };
});
assert.equal(manual.length, 23);
const table = at(inn.fixture.at), lantern = at([17, 1, 13]);
assert.ok(manual.some(row => row.at.join(',') === table.join(',') && row.asset === inn.fixture.asset &&
  row.numericId === inn.fixture.numericId && row.orientation === (inn.fixture.orientation + turns) % 4));
assert.ok(manual.some(row => row.at.join(',') === lantern.join(',') && row.asset === 'pack4:035' && row.orientation === turns));
const guests = qualification.guests.map(({ id, bed, stance, variant, rotation }) => ({ id, bed, stance, variant, rotation }));
assert.deepEqual(guests, inn.rooms.map(({ id, bed, stance, variant, rotation }) =>
  ({ id, bed: at(bed), stance: at(stance, 0), variant, rotation: (rotation + turns) % 4 })));

const views = await inspectSavedVillageStage(paving, world => {
  assert.ok(roofCells.every(cell => world.get(...cell) === BLOCK.WOOD));
  for (const fixture of manual) {
    const visible = world.manual14Layer.get(fixture.at);
    assert.deepEqual([visible?.asset, visible?.numericId, visible?.orientation],
      [fixture.asset, fixture.numericId, fixture.orientation]);
  }
  for (const { bed, variant, rotation } of guests) {
    const cell = world.pack5Layer.cell(bed);
    assert.deepEqual([cell?.anchor, cell?.symbolicId, cell?.variant, cell?.rotation], [bed, 'pack5:082', variant, rotation]);
  }
  function view(id, stance, aim, firstHit, grounded = stance) {
    const [x, feet, z] = grounded;
    assert.ok(!collides(world, x, feet, z) && collides(world, x, feet - .002, z), id + ': original body stance');
    const eye = [x, feet + 1.55, z];
    const ray = aim.map((coordinate, axis) => coordinate - eye[axis]);
    const hit = raycast(world, eye, ray, Math.hypot(...ray) + .03);
    assert.deepEqual(hit?.hit ?? null, firstHit, id + ': foreground is obstructed');
    return { id, stance, aim, grounded, firstHit };
  }
  function fromRoad(id, point, target) {
    const [x, y, z] = point;
    const pavement = stage.road.find(({ at }) => at.join(',') === [x, y - 1, z].join(','));
    assert.equal(pavement?.state.id, VILLAGE_ROAD_PAVING_ID);
    assert.deepEqual(world.getPack2State(x, y - 1, z), pavement.state);
    assert.ok(roofKeys.has(target.join(',')));
    const { feet } = pavedRoadPosition(world, ...point);
    return { ...view(id, center(point), target.map(value => value + .5), target, [x + .5, feet, z + .5]),
      pavement: pavement.at };
  }
  return [
    fromRoad('exterior-roof', [-990, 10, -2780], [-964, 17, -2776]),
    fromRoad('exterior-wings', [-998, 9, -2802], [-968, 18, -2768]),
    view('reception', center(at(inn.publicCell)), at([11.5, 1.45, 5.5], 0), table),
    view('lantern-gallery', at([17.5, 1, 11.5], 0), at([17.5, 1.5, 13.5], 0), lantern),
    ...guests.map(({ id, stance, bed }) => view(id, stance, [bed[0] + .5, bed[1] + .35, bed[2] + .5], null)),
  ];
}, { allowCompactPack1: true });
const manifest = {
  status: 'native capture locations verified', pendingCanonicalReview: true, productionQualified: false,
  canonicalId, sourceVersion, turns, builderHead, builderTree, producerBlob: producer.sourceBlob, scope,
  fixtureSha256: sha(fixtureBytes), placementSha256: sha(placement), pavedStageSha256: sha(paving),
  roof: { asset: 'live:wood', numericId: BLOCK.WOOD, cells: roofCells }, manual, table, lantern, guests, views,
};
const bytes = Buffer.from(JSON.stringify(manifest) + '\n');
await writeFile(output, output.endsWith('.gz') ? gzipSync(bytes) : bytes, { flag: 'wx' });
console.log(JSON.stringify({ ...manifest, roof: { asset: manifest.roof.asset, cells: roofCells.length }, manual: manual.length,
  archiveReads: Number(archiveRead), transferReads: Number(!archiveRead) }));
