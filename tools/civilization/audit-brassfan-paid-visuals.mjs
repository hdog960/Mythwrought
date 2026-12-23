import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { orientedParts } from '../../src/block-packs/pack-5/fixture.mjs';
import { brassfanWorkplace } from '../../src/civilization/brassfan-reception.mjs';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { consecutiveVillageRoadStages } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { calculateGripWidth } from '../../src/layout.mjs';
import { resolvePack5BuilderAsset } from '../../src/pack5-integration/catalog.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [output, option, ...extra] = process.argv.slice(2);
const supplemental = option === '--supplemental';
assert.ok(output && (!option || supplemental) && !extra.length, 'Pass a fresh Brassfan plan path and optionally --supplemental.');
const sha = value => createHash('sha256').update(value).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const read = async url => {
  const bytes = await readFile(url);
  const raw = url.pathname.endsWith('.gz') ? gunzipSync(bytes) : bytes;
  return { bytes, raw, data: JSON.parse(raw) };
};
const original = brassfanWorkplace;
const [fixture, stock, cold, priorViews, priorApproach, geometry] = await Promise.all([
  '2026-12-14/original-brassfan-saltwind-v120-copperfold-native.json.gz',
  '2026-12-14/original-brassfan-v1260-copperfold-stock-booked.json.gz',
  '2026-12-14/original-brassfan-v1260-copperfold-cold-rest.json.gz',
  '2026-12-12/v855-brassfan/30231/report.json',
  '2026-12-12/v855-native-brassfan-approaches.json',
].map(path => read(new URL(path, evidence))).concat(read(new URL(
  '../../assets/civilization/seed30231-v55-brassfan/' + original.sourceVersion + '.json.gz', import.meta.url))));
const { placement, paving, qualification } = fixture.data;
const { scope, placementSha256, pavingSha256, rooms } = qualification;
const stockReport = stock.data, coldReport = cold.data;
const release = '20261214-return-mark-and-ochrehollow-rc1';
assert.equal(sha(geometry.raw), original.sourceVersion);
assert.deepEqual([geometry.data.id, geometry.data.footprint.width, geometry.data.footprint.depth],
  [original.canonicalId, original.extents.x, original.extents.z]);
assert.deepEqual([sha(placement), sha(paving)], [placementSha256, pavingSha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
for (const proof of [stockReport, coldReport]) {
  assert.deepEqual([proof.release, proof.scope, proof.fixtureSha256, proof.receipts, proof.errors, proof.render],
    [release, scope, sha(fixture.bytes), [placementSha256, pavingSha256], [], { glError: 0, contextLost: false, offline: true }]);
}
assert.equal(stockReport.stage, 'stock Brassfan check-in and wrong-room refusal verified');
assert.equal(coldReport.stage, 'cold Brassfan rest and detached offline receipt equality verified');
assert.equal(coldReport.stockReportSha256, sha(stock.raw));
assert.equal(coldReport.coldEntitlementSha256, sha(stockReport.lodging.ledgerAfterBooking));
assert.ok(coldReport.lodging.repeatRefused);
assert.deepEqual(stockReport.lodging.wrongRooms.map(({ id, refused }) => [id, refused]),
  [['middle-guest', true], ['east-guest', true]]);
const exact = qualification.plots.find(plot => plot.canonicalId === original.canonicalId);
const old = priorApproach.data.results.find(row => row.scope.seed === 30231);
assert.equal(priorViews.data.exactOriginalStage, true);
assert.deepEqual([old.plot.canonicalId, old.plot.sourceVersion, old.plot.turns, exact.sourceVersion, exact.turns],
  [original.canonicalId, original.sourceVersion, original.turns, original.sourceVersion, original.turns]);
const at = tradePlacementTransform(original, exact);
const translate = point => point.map((coordinate, axis) => coordinate + exact.origin[axis] - old.plot.origin[axis]);
const center = point => point.map(coordinate => coordinate + .5);
const material = geometry.data.placements;
const roof = material.filter(cell => cell.role === 'roof').map(cell => at(cell.at));
const manual = material.filter(cell => cell.asset.startsWith('pack4:')).map(cell => {
  const node = resolveHearthCell(cell);
  return { cell: at(cell.at), role: cell.role, asset: cell.asset, id: node.numericId, orientation: (node.orientation + original.turns) % 4 };
});
assert.deepEqual([roof.length, manual.filter(cell => cell.role === 'window').length, manual.filter(cell => cell.role === 'furnishing').length],
  [921, 12, 8]);
const table = at(original.fixtures[0].at);
const lantern = manual.find(cell => cell.asset === 'pack4:035').cell;
const station = qualification.deskRoute.route.at(-1);
const host = stockReport.lodging.keeper.actor.position;
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const difference = (a, b) => a.map((value, axis) => value - b[axis]);
const unit = vector => vector.map(value => value / Math.hypot(...vector));
const eyes = ([x, feet, z]) => [x, feet + 1.55, z];
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const canvas = { width: 932 - calculateGripWidth(932, 430, 'regular') * 2, height: 430 - 30 - 25 - 6 };
const tan = Math.tan(Math.PI / 5), aspect = supplemental ? canvas.width / canvas.height : 932 / 430;
function projection(stance, aim, sample) {
  const eye = eyes(stance), forward = unit(difference(aim, eye));
  const right = unit(cross([0, 1, 0], forward)), up = cross(forward, right);
  const ray = difference(sample, eye), depth = dot(ray, forward);
  return [dot(ray, right) / (tan * aspect * depth), dot(ray, up) / (tan * depth), depth];
}

const planned = await inspectSavedVillageStage(paving, world => {
  assert.ok(roof.every(cell => world.get(...cell) === BLOCK.WOOD));
  for (const source of manual) {
    const mounted = world.manual14Layer.get(source.cell);
    assert.deepEqual([mounted?.asset, mounted?.numericId, mounted?.orientation], [source.asset, source.id, source.orientation]);
  }
  const mounted = inspectVillageGuestRooms(world, exact);
  assert.deepEqual(rooms.map(({ id, bed, stance, variant, rotation }) => [id, bed, stance, variant, rotation]),
    mounted.rooms.map(({ id, bed, stance, variant, rotation }) => [id, bed, stance, variant, rotation]));
  const grounded = ([x, feet, z]) => !collides(world, x, feet, z) && collides(world, x, feet - .002, z);
  const voxel = (stance, aim) => {
    const eye = eyes(stance), ray = difference(aim, eye);
    return raycast(world, eye, ray, Math.hypot(...ray) + .05);
  };
  const inFrame = (stance, aim, point, maximum = .86) => {
    const [x, y, depth] = projection(stance, aim, point);
    return depth > 0 && Math.max(Math.abs(x), Math.abs(y)) < maximum;
  };
  const close = (stance, target) => voxel(stance, center(target))?.hit.join(',') === target.join(',');
  const corners = (min, max) => [min[0], max[0]].flatMap(x =>
    [min[1], max[1]].flatMap(y => [min[2], max[2]].map(z => [x,y,z])));
  const [ox, oy, oz] = exact.origin;
  const silhouette = corners([ox, oy, oz], [ox + original.extents.z, oy + 10, oz + original.extents.x]);
  const facade = (id, side, target) => {
    const aim = center(at(target));
    const samples = material.filter(({ at: [x, y, z], role }) => y >= 1 &&
      (z === side && ((role === 'wall' && y === 1 && [7, 8, 9, 11, 14, 19, 24, 29, 32, 34].includes(x)) || role === 'window') ||
        role === 'roof' && z === (side === 1 ? 0 : 31) && [7, 8, 9, 11, 17, 23, 29, 33, 34, 35].includes(x)))
      .map(cell => ({ cell: at(cell.at), role: cell.role }));
    const candidateShots = [], refusals = [];
    const baseX = aim[0];
    const distances = supplemental ? [21, 23, 25, 27, 29, 31, 33, 35] : [19, 23, 27, 31, 35];
    for (const distance of distances) for (const z of [4264, 4269, 4274, 4279, 4284]) {
      const x = Math.floor(baseX + (side === 1 ? -distance : distance));
      const bearing = readSettlementPlotBearing(world, x, z, 'desert');
      if (!bearing || bearing.water) continue;
      const stance = [x + .5, bearing.topY + 1, z + .5];
      if (!grounded(stance)) continue;
      if (supplemental && !silhouette.every(point => inFrame(stance, aim, point, .78))) continue;
      const visible = samples.filter(({ cell }) => close(stance, cell) && inFrame(stance, aim, center(cell)));
      const lowest = visible.filter(({ role }) => role === 'wall');
      const visibleRoof = visible.filter(({ role }) => role === 'roof');
      const span = cells => Math.max(...cells.map(({ cell }) => cell[2])) - Math.min(...cells.map(({ cell }) => cell[2]));
      if (lowest.length < 2 || span(lowest) < 25 || visibleRoof.length < 3 || span(visibleRoof) < 22) {
        refusals.push({ stance, wall: [lowest.length, span(lowest)], roof: [visibleRoof.length, span(visibleRoof)] });
        continue;
      }
      candidateShots.push({ id, stance, aim, witnesses: visible,
        span: [span(lowest), span(visibleRoof)], distance: Math.hypot(...difference(aim, eyes(stance))) });
    }
    candidateShots.sort((a,b) => b.witnesses.length - a.witnesses.length || a.distance - b.distance);
    const selected = candidateShots[0];
    assert.ok(selected, id + ': broad grounded facade and roof view unavailable ' + JSON.stringify(refusals));
    return selected;
  };
  const front = facade(supplemental ? 'front-west-complete' : 'front-west-facade', 1, [17,4,1]);
  const rear = facade(supplemental ? 'rear-east-day' : 'rear-east-facade-roof', 30, [18,4,30]);
  if (supplemental) {
    const guests = rooms.map(({ id, bed, stance: earlier, variant, rotation }) => {
      const { descriptor } = resolvePack5BuilderAsset('pack5:082', variant);
      const parts = orientedParts(descriptor, rotation).map(part => {
        const cell = part.cell.map((value, axis) => value + bed[axis]);
        const boxes = part.boxes.map(box => box.map((value, index) => value + cell[index % 3]));
        return { cell, boxes };
      });
      assert.equal(parts.length, 2);
      const all = parts.flatMap(part => part.boxes);
      const extent = [0, 1, 2].map(axis => [Math.min(...all.map(box => box[axis])), Math.max(...all.map(box => box[axis+3]))]);
      const aim = extent.map(([min, max]) => (min + max) / 2);
      const frame = all.flatMap(box => corners(box.slice(0, 3), box.slice(3)));
      const witness = (part, stance) => part.boxes.some(box => {
        if (box[4] < bed[1] + .48) return false;
        const target = [(box[0]+box[3])/2, box[4]-.005, (box[2]+box[5])/2];
        const eye = eyes(stance), ray = difference(target, eye);
        const hit = world.pack5Layer.raycast(eye, ray, Math.hypot(...ray) + .025);
        return hit?.anchor.join(',') === bed.join(',') && hit.cell.join(',') === part.cell.join(',');
      });
      const candidates = [];
      for (const dx of [-2,-1.5,-1,-.5,0,.5,1,1.5,2]) for (const dz of [-3,-2.5,-2,-1.5,-1,.5,1,1.5,2,2.5,3]) {
        const stance = [earlier[0]+dx, earlier[1], earlier[2]+dz];
        if (!grounded(stance) || !frame.every(point => inFrame(stance, aim, point, .78)) ||
            !parts.every(part => witness(part, stance))) continue;
        const framing = Math.max(...frame.flatMap(point => projection(stance, aim, point).slice(0, 2).map(Math.abs)));
        candidates.push({ id: id + '-complete', stance, aim, bed, variant, rotation,
          bedCells: parts.map(part => part.cell), framing });
      }
      candidates.sort((a,b) => Math.abs(a.framing - .5) - Math.abs(b.framing - .5));
      assert.ok(candidates[0], id + ': a grounded composition must frame and see both original bed cells');
      return candidates[0];
    });
    return { views: [{ ...front, daylight: .82 }, { ...rear, daylight: .82 }, ...guests] };
  }
  const hostAim = [host[0], host[1] + 1, host[2]];
  const tableAim = [table[0]+.5, table[1]+.52, table[2]+.5];
  const receptionAim = hostAim.map((value, axis) => (value + tableAim[axis]) / 2);
  const receptionStances = [station, ...[1, 2, 3].flatMap(dx => [-2, -1, 0, 1, 2].map(dz =>
    [station[0] + dx, station[1], station[2] + dz]))];
  const reception = receptionStances.find(stance => grounded(stance) &&
    voxel(stance, tableAim)?.hit.join(',') === table.join(',') && !voxel(stance, hostAim) &&
    [hostAim, tableAim].every(aim => inFrame(stance, receptionAim, aim)));
  assert.ok(reception, 'Exact host and table could not share a grounded frame');
  const lanternAim = center(lantern);
  const lanternStance = [1, 2, 3].flatMap(distance => [[lantern[0]+.5+distance, lantern[1], lantern[2]+.5],
    [lantern[0]+.5, lantern[1], lantern[2]+.5+distance], [lantern[0]+.5, lantern[1], lantern[2]+.5-distance]])
    .find(stance => grounded(stance) && close(stance, lantern));
  assert.ok(lanternStance);
  const guestViews = rooms.map(({ id, bed, stance, variant, rotation }) => {
    const prior = priorViews.data.captures.find(row => row.view.id === id);
    assert.deepEqual(translate(prior.view.stance), stance);
    const aim = translate(prior.view.aim);
    const eye = eyes(stance), ray = difference(aim, eye);
    const bedHit = world.pack5Layer.raycast(eye, ray, Math.hypot(...ray) + .06);
    assert.ok(grounded(stance) && !voxel(stance, aim));
    assert.deepEqual([bedHit?.anchor, bedHit?.symbolicId], [bed, 'pack5:082']);
    return { id, stance, aim, bed, variant, rotation, priorVisualSha256: prior.sha256 };
  });
  const previousExterior = priorViews.data.captures.find(row => row.view.id === 'approach');
  const shifted = translate(previousExterior.view.stance);
  return { views: [front, rear,
    { id: 'staffed-reception', stance: reception, aim: receptionAim, table, host, hostTolerance: .25 },
    { id: 'courtyard-lantern', stance: lanternStance, aim: lanternAim, lantern }, ...guestViews],
  priorExterior: { priorVisualSha256: previousExterior.sha256, translatedStance: shifted,
    remainsGrounded: grounded(shifted), translatedAim: translate(previousExterior.view.aim) } };
}, { allowCompactPack1: true });
let firstVisualSha256;
if (supplemental) {
  const initial = await read(new URL('2026-12-14/original-brassfan-v1260-copperfold-visual-attempt-01.json.gz', evidence));
  assert.deepEqual([initial.data.scope, initial.data.release, initial.data.fixtureSha256, initial.data.receipts],
    [scope, release, sha(fixture.bytes), [placementSha256, pavingSha256]]);
  assert.ok(initial.data.exactPaidLedgerAndRefusalsRetained && initial.data.visual.length === 7);
  firstVisualSha256 = sha(initial.bytes);
}
const report = { status: 'native optics verified; installed visual review pending', release, scope,
  original: { canonicalId: original.canonicalId, sourceVersion: original.sourceVersion, turns: exact.turns },
  fixtureSha256: sha(fixture.bytes), placementSha256, pavingSha256, stockSha256: sha(stock.bytes), coldSha256: sha(cold.bytes),
  exactPaidLedgerSha256: sha(coldReport.lodging.ledgerAfterRest), previousReviewedViewsSha256: sha(priorViews.bytes),
  viewport: { width: 932, height: 430 }, roof: { asset: 'live:wood', id: BLOCK.WOOD, cells: roof }, manual,
  ...(supplemental && { canvas, firstVisualSha256 }), ...planned };
const bytes = Buffer.from(JSON.stringify(report) + '\n');
await writeFile(output, output.endsWith('.gz') ? gzipSync(bytes, { level: 9 }) : bytes, { flag: 'wx' });
console.log(JSON.stringify({ scope, roofCells: roof.length, manual: manual.length, views: planned.views.map(view =>
  ({ id: view.id, stance: view.stance, aim: view.aim, witnesses: view.witnesses?.length })), priorExterior: planned.priorExterior }));
