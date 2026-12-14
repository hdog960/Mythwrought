import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass BUILDER OUTPUT and optionally an authenticated geometry transfer directory');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const fixturePath = new URL('original-sunbreak-sunharp-copperfold-joint-native-stage.json.gz', evidence);
const intrinsicPath = new URL('mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz', evidence);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [fixture, intrinsic, { builderHead, builderTree, inherited, sources }] = await Promise.all([
  readFile(fixturePath), readFile(intrinsicPath), openPinnedBuilderSources(builder),
]);
const { qualification, placement, paving } = JSON.parse(gunzipSync(fixture));
const { scope } = qualification;
assert.deepEqual([qualification.builderHead, qualification.builderTree, sha(placement), sha(paving), sha(intrinsic)],
  [builderHead, builderTree, qualification.placementSha256, qualification.pavingSha256, qualification.intrinsicSha256]);
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots, qualification.plots);
const { results } = JSON.parse(gunzipSync(intrinsic));

const cameras = {
  'r1:farm-barn:desert:medium:002': {
    front: { stance: [1319.5, 9, 4225.5], aim: [1348, 18.5, 4236], width: .75 },
    rear: { stance: [1321.5, 11, 4303.5], aim: [1348, 18.5, 4270], width: .75 },
    interiors: [
      ['empty-crop-ledger', [1333.5, 13, 4236.5]],
      ['inert-dune-scale', [1355.5, 13, 4243.5]],
      ['dusty-storage-index', [1334.5, 13, 4244.5]],
      ['no-crop-manifest', [1351.5, 13, 4252.5]],
      ['shipping-arch-sign', [1342.5, 13, 4257.5]],
      ['dry-barley-register', [1334.5, 13, 4263.5]],
    ],
  },
  'r1:bathhouse:desert:small:002': {
    front: { stance: [1204.5, 8, 4244.5], aim: [1214, 16.5, 4260], width: .75 },
    rear: { stance: [1210.5, 8, 4307.5], aim: [1214, 16.5, 4290], width: .75 },
    interiors: [
      ['dry-bath-admission', [1210.5, 11, 4260.5]],
      ['unpowered-desert-heat-well', [1200.5, 11, 4267.5]],
      ['quartz-cloak-seal', [1219.5, 11, 4276.5]],
      ['sunset-bath-route', [1211.5, 11, 4281.5]],
      ['reed-towel-ledger', [1212.5, 11, 4287.5]],
    ],
  },
};
const originals = await Promise.all(stage.plots.map(async plot => {
  const { canonicalId, sourceVersion, turns } = plot;
  const contract = originalDesertHearthWorkplaces.find(row => row.canonicalId === canonicalId);
  const prior = results.find(row => row.canonicalId === canonicalId);
  const source = sources.get(canonicalId);
  assert.deepEqual([source.version, contract.sourceVersion, prior.sourceVersion, contract.turns, prior.turns],
    [sourceVersion, sourceVersion, sourceVersion, turns, turns]);
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
  assert.deepEqual([blueprint.id, sha(JSON.stringify(blueprint)), blueprint.footprint.width, blueprint.footprint.depth],
    [canonicalId, sourceVersion, contract.extents.x, contract.extents.z]);
  return { plot, contract, source, blueprint, archiveRead, camera: cameras[canonicalId], overrides: new Map(prior.fixtureOverrides) };
}));

const center = cell => cell.map(value => value + .5);
const liveMaterials = { 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE };
const selections = await inspectSavedVillageStage(paving, world => originals.map(({ plot, contract, source, blueprint, camera, overrides }) => {
  const at = tradePlacementTransform(contract, plot);
  const originalCells = new Map(blueprint.placements.map(cell => [at(cell.at).join(','), cell]));
  const visibleSources = blueprint.placements.map((cell, index) => ({ ...cell, ...overrides.get(index) }))
    .filter(cell => ['roof', 'window', 'furnishing'].includes(cell.role)).map(cell => {
      const point = at(cell.at), block = liveMaterials[cell.asset];
      let mounted;
      if (block !== undefined) {
        assert.equal(world.get(...point), block);
        mounted = { owner: 'live', numericId: block };
      } else {
        const { numericId, orientation, variant } = resolveHearthCell(cell), yaw = (orientation + plot.turns) % 4;
        if (cell.asset.startsWith('pack3:')) {
          const surface = world.pack3Runtime.get(point);
          assert.deepEqual([surface?.asset, surface?.yaw], [cell.asset, yaw]);
          mounted = { owner: 'pack3', orientation: yaw };
        } else if (cell.asset.startsWith('pack4:')) {
          const fitting = world.manual14Layer.get(point);
          assert.deepEqual([fitting?.asset, fitting?.numericId, fitting?.orientation], [cell.asset, numericId, yaw]);
          mounted = { owner: 'manual14', numericId, orientation: yaw };
        } else {
          const fitting = world.pack5Layer.cell(point);
          assert.deepEqual([fitting?.anchor, fitting?.symbolicId, fitting?.variant, fitting?.rotation], [point, cell.asset, variant, yaw]);
          mounted = { owner: 'pack5', variant, orientation: yaw };
        }
      }
      return { at: point, asset: cell.asset, role: cell.role, ...mounted, ...(cell.purpose && { purpose: cell.purpose }) };
    });
  function grounded(stance) {
    const [x, y, z] = stance;
    assert.ok(!collides(world, x, y, z) && collides(world, x, y - .002, z), 'Original camera stance must be grounded and clear');
  }
  function hit(stance, aim) {
    const eye = [stance[0], stance[1] + 1.55, stance[2]], ray = aim.map((value, axis) => value - eye[axis]);
    return raycast(world, eye, ray, Math.hypot(...ray) + .05)?.hit ?? null;
  }
  function facadeTargets(front) {
    const { width, depth } = blueprint.footprint, z = front ? 2 : depth - 3;
    const authored = blueprint.placements.filter(cell => ['roof', 'wall', 'window'].includes(cell.role) &&
      (front ? cell.at[2] < depth / 2 : cell.at[2] > depth / 2));
    return [.04, .13, .29, .43, .53, .67, .82, .95].flatMap(x => [2, 5, 8, 12].map(y => {
      const distance = ({ at: [a, b, c] }) => Math.abs(a - x * width) * 3 + Math.abs(b - y) * 1.8 + Math.abs(c - z) * .72;
      const target = authored.reduce((closest, cell) => distance(cell) < distance(closest) ? cell : closest);
      return center(at(target.at));
    }));
  }
  const exterior = ['front', 'rear'].map(id => {
    const { stance, aim, width } = camera[id];
    grounded(stance);
    const [x, y, z] = stance;
    const bearing = readSettlementPlotBearing(world, Math.floor(x), Math.floor(z), 'desert');
    assert.ok(bearing && !bearing.water && y === bearing.topY + 1);
    const sightlines = facadeTargets(id === 'front').map(target => ({ aim: target, firstHit: hit(stance, target) }))
      .filter(({ firstHit }) => firstHit && originalCells.has(firstHit.join(',')));
    const xs = sightlines.map(({ firstHit }) => firstHit[0]);
    const span = (Math.max(...xs) - Math.min(...xs)) / (blueprint.footprint.width - 1);
    assert.ok(sightlines.length >= 3 && span >= width, plot.canonicalId + ' ' + id + ' original facade coverage was ' + span);
    return { id, stance, aim, sightlines, span };
  });
  const interiors = camera.interiors.map(([id, stance]) => {
    grounded(stance);
    const fixture = visibleSources.find(cell => cell.purpose === id);
    assert.equal(fixture?.asset, 'live:wood');
    const aim = center(fixture.at);
    assert.deepEqual(hit(stance, aim), fixture.at);
    return { id, stance, aim, firstHit: fixture.at };
  });
  const publicCell = at(contract.publicCell);
  grounded([publicCell[0] + .5, publicCell[1], publicCell[2] + .5]);
  return { plot, producerBlob: source.sourceBlob, publicCell, visibleSources, views: [...exterior, ...interiors] };
}), { allowCompactPack1: true });

const report = {
  status: 'native capture locations verified', pendingCanonicalReview: true, productionQualified: false, scope, builderHead, builderTree,
  fixtureSha256: sha(fixture), placementSha256: sha(placement), pavingSha256: sha(paving),
  archiveReads: originals.filter(row => row.archiveRead).length, selections,
};
const bytes = Buffer.from(JSON.stringify(report) + '\n');
const stored = output.endsWith('.gz') ? gzipSync(bytes) : bytes;
await writeFile(output, stored, { flag: 'wx' });
console.log(JSON.stringify({ scope, sha256: sha(stored), archiveReads: report.archiveReads,
  selections: selections.map(({ plot, visibleSources, views }) => [plot.canonicalId, visibleSources.length, views.map(view => view.id)]) }));
