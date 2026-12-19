import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { BLOCK, chunkCoord, chunkWindow, collides, raycast } from '../../src/voxel.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, ...options] = process.argv.slice(2);
const supplement = options.includes('--supplement'), rearOnly = options.includes('--rear'), entranceOnly = options.includes('--entrance');
const nextPair = options.includes('--duneshift-dunewave');
const nextEntrances = options.includes('--duneshift-dunewave-entrances');
const saffronacre = options.includes('--saffronacre-duneshift');
const sungateInitial = options.includes('--sungate-oasiscourt');
const sungateSupplement = options.includes('--sungate-oasiscourt-supplement');
const qasrThreshold = options.includes('--sungate-qasr-threshold');
const siroccoGrade = options.includes('--ochrekeep-sirocco-grade');
const sirocco = options.includes('--ochrekeep-sirocco') || siroccoGrade;
const sungateQasr = options.includes('--sungate-qasr') || qasrThreshold;
const sungate = sungateInitial || sungateSupplement || sungateQasr;
const scopedOptions = ['--supplement', '--rear', '--entrance', '--duneshift-dunewave',
  '--duneshift-dunewave-entrances', '--saffronacre-duneshift', '--sungate-oasiscourt', '--sungate-oasiscourt-supplement',
  '--sungate-qasr', '--sungate-qasr-threshold', '--ochrekeep-sirocco', '--ochrekeep-sirocco-grade'];
const scopes = options.filter(value => scopedOptions.includes(value)).length;
const transfers = options.filter(value => !scopedOptions.includes(value));
const [transfer] = transfers;
assert.ok(builder && output && scopes <= 1 && transfers.length <= 1 && options.length === transfers.length + scopes,
  'Pass BUILDER OUTPUT and optionally one visual scope plus a verified geometry transfer directory');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const fixturePath = new URL(sirocco ? 'original-large-desert-hearth-1775983142-city.r1-bathhouse-desert-large-002.stage-pair.json.gz' :
  sungate ? 'original-large-desert-hearth-1467945716-joint-city-native-stage.json.gz' :
  saffronacre ? 'original-duneshift-dunewave-saffronacre-joint-native-stage.json.gz' :
  nextPair || nextEntrances ? 'original-duneshift-dunewave-copperfold-joint-native-stage.json.gz' :
    'original-sunbreak-sunharp-copperfold-joint-native-stage.json.gz', evidence);
const intrinsicPath = new URL('mythwrought-v1198-original-hearth-runtime-binding-final-native.json.gz', evidence);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [fixture, intrinsic, { builderHead, builderTree, inherited, sources }] = await Promise.all([
  readFile(fixturePath), readFile(intrinsicPath), openPinnedBuilderSources(builder),
]);
const { qualification, placement, paving } = JSON.parse(gunzipSync(fixture));
const cityWitness = sirocco && JSON.parse(await readFile(new URL('original-sirocco-city-native-workplace-binding.json', evidence)));
const city = cityWitness && cityWitness.sites.find(site => site.scope.seed === 1775983142);
const scope = sirocco ? city.scope : qualification.scope;
if (sirocco) {
  assert.deepEqual([cityWitness.source.builderHead, cityWitness.source.builderTree, city.pairSha256, city.placementSha256,
    city.pavingSha256, cityWitness.historicalSourceEvidence.sha256], [builderHead, builderTree, sha(fixture),
    sha(placement), sha(paving), sha(intrinsic)]);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
} else assert.deepEqual([qualification.builderHead, qualification.builderTree, sha(placement), sha(paving), sha(intrinsic)],
  [builderHead, builderTree, qualification.placementSha256, qualification.pavingSha256, qualification.intrinsicSha256]);
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots, sirocco ? [city.plot] : qualification.plots);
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
const supplementalCameras = {
  'r1:farm-barn:desert:medium:002': {
    front: { stance: [1347.5, 9, 4208.5], aim: [1347.5, 20.5, 4248], width: .85, opening: true },
    rear: { stance: [1368.5, 9, 4308.5], aim: [1348, 18.7, 4255], width: .82 },
    interiors: [
      ['inert-dune-scale', [1361.5, 13, 4243.5]],
      ['shipping-arch-sign', [1348.5, 13, 4257.5]],
    ],
  },
  'r1:bathhouse:desert:small:002': {
    entrance: { pavement: [1217, 7, 4252], aim: [1213.5, 11.8, 4259.5] },
    interiors: [
      ['quartz-cloak-seal', [1221.5, 11, 4272.5]],
      ['sunset-bath-route', [1217.5, 11, 4281.5]],
    ],
  },
};
const rearCamera = {
  'r1:farm-barn:desert:medium:002': {
    rear: { stance: [1341.5, 11, 4287.5], aim: [1348, 18.7, 4267], width: .82 },
    interiors: [],
  },
};
const nextPairCameras = {
  'r1:farm-barn:desert:small:002': {
    front: { stance: [1344.5, 8, 4217.5], aim: [1347, 20.7, 4247], width: .8 },
    rear: { stance: [1348.5, 12, 4288.5], aim: [1347, 20.7, 4257.45], width: .8 },
    interiors: [
      ['dry-sand-feed-ledger', [1338.5, 13, 4238.5]],
      ['empty-desert-grain-counter', [1349.5, 13, 4238.5]],
      ['unpowered-trailer-scale', [1335.5, 13, 4249.5]],
      ['cactus-hay-label', [1351.5, 13, 4256.5]],
      ['silent-transport-sign', [1349.5, 13, 4260.5]],
      ['storage-route-map', [1353.5, 13, 4259.5]],
      ['old-silo-ticket', [1341.5, 13, 4264.5]],
    ],
  },
  'r1:bathhouse:desert:small:003': {
    front: { stance: [1219.5, 8, 4246.5], aim: [1218.5, 18.7, 4278], width: .8 },
    rear: { stance: [1219.5, 6, 4323.5], aim: [1218.5, 18.7, 4290.35], width: .8 },
    interiors: [
      ['dry-courtyard-inventory', [1203.5, 11, 4268.5]],
      ['silent-pool-bath', [1225.5, 11, 4268.5]],
      ['sunshade-wayfinding', [1214.5, 11, 4276.5]],
      ['towel-loom-station', [1203.5, 11, 4289.5]],
      ['unlit-solar-well', [1225.5, 11, 4288.5]],
      ['cloak-ledger', [1217.5, 11, 4294.5]],
    ],
  },
};
const nextEntranceCameras = {
  'r1:farm-barn:desert:small:002': {
    entrance: { stance: [1357.5, 10, 4218.5], opening: [1346, 13, 4237] }, interiors: [],
  },
  'r1:bathhouse:desert:small:003': {
    entrance: { stance: [1206.5, 7, 4248.5], opening: [1208, 11, 4267] }, interiors: [],
  },
};
const entrancePath = new URL('sunharp-v1242-native-entrance-visibility.json', evidence);
const entranceBytes = entranceOnly && await readFile(entrancePath);
const entranceProof = entranceBytes && JSON.parse(entranceBytes);
if (entranceProof) {
  assert.equal(sha(entranceBytes), '8c9ebeb0b9d4d80ad41698b14211585f698d2cec719dfca4cdecc2e979ed34ed');
  assert.equal(entranceProof.pavedStageSha256, sha(paving));
  assert.deepEqual(entranceProof.source, stage.plots.find(row => row.canonicalId === entranceProof.source.canonicalId));
}
const entranceCamera = entranceProof && {
  [entranceProof.source.canonicalId]: { entrance: entranceProof.candidate, interiors: [] },
};
const duneshiftId = 'r1:farm-barn:desert:small:002';
const saffronacreCameras = {
  [duneshiftId]: {
    front: { stance: [-1151.5, 13, 1046.5], aim: [-1153, 18.7, 1080], width: .8 },
    rear: { stance: [-1151.5, 10, 1121.5], aim: [-1153, 18.7, 1090.45], width: .8 },
    entrance: { stance: [-1151.5, 13, 1046.5], opening: [-1154, 11, 1070], aim: [-1153.5, 10.28, 1066] },
    interiors: nextPairCameras[duneshiftId].interiors.map(([purpose, [x, y, z]]) =>
      [purpose, [x - 2500, y - 2, z - 3167]]),
  },
};
const sungateCameras = {
  'r1:farm-barn:desert:large:001': {
    front: { stance: [2691.5, 11, -320.5], aim: [2691.5, 17.7, -287], width: .8 },
    rear: { stance: [2691.5, 11, -245.5], aim: [2691.5, 17.7, -280], width: .8 },
    entrance: { stance: [2693.5, 10, -306.5], opening: [2691, 11, -298], aim: [2695, 10.55, -303] },
    interiors: [
      ['barley-stack-west', [2679.5, 11, -291.5], [4, 1, 4]],
      ['barley-stack-east', [2685.5, 11, -296.5], [5, 1, 4]],
      ['date-grain-crate', [2697.5, 11, -296.5], [23, 1, 4]],
      ['empty-palm-seed-bin-west', [2679.5, 11, -288.5], [5, 1, 12]],
      ['empty-palm-seed-bin-east', [2697.5, 11, -288.5], [23, 1, 12]],
      ['wagon-tools', [2679.5, 11, -270.5], [4, 1, 25]],
      ['shade-cloth-rack', [2703.5, 11, -270.5], [24, 1, 25]],
      ['threshing-plinth-no-crops', [2686.5, 11, -284.5], [12, 1, 12]],
    ],
  },
};
const sungateSupplementCameras = {
  'r1:farm-barn:desert:large:001': {
    rear: { stance: [2691.5, 12, -253.5], aim: [2691.5, 16, -279.5], width: .8 },
    entrance: { stance: [2691.5, 10, -306.5], opening: [2691, 11, -298], aim: [2694.25, 11.1, -302] },
    interiors: [['threshing-plinth-no-crops', [2687.5, 11, -289.5], [12, 1, 12]]],
  },
};
const qasrCameras = {
  'r1:bathhouse:desert:large:001': {
    front: { stance: [2749.5, 10, -353], aim: [2749.5, 16.6, -321], width: .8 },
    rear: { stance: [2739.5, 6, -278], aim: [2749.5, 16.6, -311], width: .8 },
    entrance: { stance: [2739.5, 10, -343.5], opening: [2749, 11, -332], aim: [2749.5, 11.35, -332] },
    interiors: [
      ['dry-towel-shelf', [2744.5, 11, -329.5]],
      ['sunshade-register', [2754.5, 11, -329.5]],
      ['sun-open-stone-concourse', [2751.5, 11, -319.5]],
      ['stone-linen-cupboard', [2743.5, 11, -307.5]],
      ['dry-laundry-tray', [2755.5, 11, -307.5]],
    ],
    basins: [
      ['waterless-west-basin', [2741.5, 11, -322.5], [2738.5, 11, -311.5]],
      ['waterless-east-basin', [2757.5, 11, -322.5], [2760.5, 11, -311.5]],
    ],
  },
};
const qasrThresholdCameras = {
  'r1:bathhouse:desert:large:001': { interiors: [], thresholds: [
    { id: 'entrance-sill', stance: [2749.5, 10, -335.5], aim: [2747.75, 10.78, -333.15], paving: 6, levels: 1 },
    { id: 'paved-grade', stance: [2749.5, 10, -338.5], aim: [2746.5, 10.32, -333.55], paving: 12, levels: 3 },
    { id: 'front-base', stance: [2741, 11, -347.5], aim: [2745, 10.15, -333.95], paving: 11, levels: 2 },
  ] },
};
const siroccoCameras = {
  'r1:bathhouse:desert:large:002': {
    front: { stance: [1151.5, 8, 1858], aim: [1151, 22.08, 1895.1], width: .8 },
    rear: { stance: [1151.5, 10, 1946], aim: [1151, 22.08, 1911.08], width: .78 },
    entrance: { stance: [1149.5, 9, 1866.5], opening: [1149, 13, 1882], aim: [1149.5, 13.26, 1882] },
    nearEntrance: { stance: [1148.5, 11, 1878.5], aim: [1149.5, 12.72, 1881] },
    interiors: [
      ['inert-sun-basin', [1143.5, 13, 1890.5]],
      ['desert-thermal-record', [1151.5, 13, 1884.5]],
      ['dry-water-well', [1131.5, 13, 1899.5]],
      ['unheated-relief-bench', [1160.5, 13, 1897.5]],
      ['archived-sauna-chart', [1153.5, 13, 1908.5]],
      ['stone-cloak-locker', [1146.5, 13, 1922.5]],
      ['sunstone-facade-sample', [1149.5, 13, 1886.5]],
    ],
  },
};
const siroccoGradeCameras = {
  'r1:bathhouse:desert:large:002': {
    entrance: { stance: [1145.5, 10, 1868.5], opening: [1149, 13, 1882], aim: [1150.5, 13.4, 1884] },
    lowerFront: { stance: [1163.5, 10, 1873.5], aim: [1151, 14, 1882] },
    interiors: [],
  },
};
const selectedCameras = entranceCamera || (siroccoGrade ? siroccoGradeCameras : sirocco ? siroccoCameras : qasrThreshold ? qasrThresholdCameras : sungateQasr ? qasrCameras :
  sungateSupplement ? sungateSupplementCameras :
  sungate ? sungateCameras : saffronacre ? saffronacreCameras :
  nextEntrances ? nextEntranceCameras : nextPair ? nextPairCameras : rearOnly ? rearCamera : supplement ? supplementalCameras : cameras);
const originals = await Promise.all(stage.plots.filter(plot => selectedCameras[plot.canonicalId]).map(async plot => {
  const { canonicalId, sourceVersion, turns } = plot;
  const contract = originalDesertHearthWorkplaces.find(row => row.canonicalId === canonicalId);
  const prior = results.find(row => row.canonicalId === canonicalId);
  const source = sources.get(canonicalId);
  assert.deepEqual([source.version, contract.sourceVersion, prior.sourceVersion, contract.turns, prior.turns],
    [sourceVersion, sourceVersion, sourceVersion, turns, turns]);
  const { blueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, source, transfer);
  assert.deepEqual([blueprint.id, sha(JSON.stringify(blueprint)), blueprint.footprint.width, blueprint.footprint.depth],
    [canonicalId, sourceVersion, contract.extents.x, contract.extents.z]);
  return { plot, contract, source, blueprint, archiveRead, camera: selectedCameras[canonicalId], overrides: new Map(prior.fixtureOverrides) };
}));

const center = cell => cell.map(value => value + .5);
const liveMaterials = { 'live:wood': BLOCK.WOOD, 'live:stone': BLOCK.STONE };
function withinCameraFrame(stance, aim, points, margin = .92) {
  const eye = [stance[0], stance[1] + 1.55, stance[2]], vector = aim.map((value, i) => value - eye[i]);
  const length = Math.hypot(...vector), [fx, fy, fz] = vector.map(value => value / length), level = Math.hypot(fx, fz);
  const right = [fz / level, 0, -fx / level], up = [-fx * fy / level, level, -fz * fy / level];
  const tan = Math.tan(Math.PI / 5);
  const horizontalTan = tan * 594 / 370;
  const dot = ([x, y, z], [a, b, c]) => x * a + y * b + z * c;
  return points.every(point => {
    const offset = point.map((value, i) => value - eye[i]), depth = dot(offset, [fx, fy, fz]);
    return depth > 0 && Math.abs(dot(offset, right)) <= depth * horizontalTan * margin &&
      Math.abs(dot(offset, up)) <= depth * tan * margin;
  });
}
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
    const { width, depth } = blueprint.footprint;
    const z = sirocco ? front ? 1 : depth - 1 : front ? 2 : depth - 3;
    const authored = blueprint.placements.filter(cell => ['roof', 'wall', 'window'].includes(cell.role) &&
      (front ? cell.at[2] < depth / 2 : cell.at[2] > depth / 2));
    const columns = sirocco ? [.04, .12, .2, .34, .45, .58, .7, .82, .9, .96] : [.04, .13, .29, .43, .53, .67, .82, .95];
    const heights = sirocco ? [1, 3, 6, 10, 14, 18, 21] : [2, 5, 8, 12];
    return columns.flatMap(x => heights.map(y => {
      const distance = ({ at: [a, b, c] }) => Math.abs(a - x * width) * 3 + Math.abs(b - y) * 1.8 + Math.abs(c - z) * .72;
      const target = authored.reduce((closest, cell) => distance(cell) < distance(closest) ? cell : closest);
      return center(at(target.at));
    }));
  }
  const owner = ([x, y, z]) => runtimeMeshKey(chunkCoord(x), chunkCoord(z), runtimeSectionForY(y));
  const exterior = ['front', 'rear'].filter(id => camera[id]).map(id => {
    const { stance: requested, aim, width, opening } = camera[id];
    const [x, requestedY, z] = requested;
    const bearing = readSettlementPlotBearing(world, Math.floor(x), Math.floor(z), 'desert');
    const y = saffronacre ? bearing?.topY + 1 : requestedY;
    const stance = [x, y, z];
    grounded(stance);
    assert.ok(bearing && !bearing.water && y === bearing.topY + 1);
    let sightlines = facadeTargets(id === 'front').map(target => ({ aim: target, firstHit: hit(stance, target) }))
      .filter(({ firstHit }) => firstHit && originalCells.has(firstHit.join(',')));
    let residentOwners;
    if (nextPair || saffronacre || sungate || sirocco) {
      const stock = new Set(planHeightStream(world, { x, feet: y, z }, chunkWindow(x, z).map(row => ({ ...row, section: 0 })))
        .map(row => runtimeMeshKey(row.cx, row.cz, row.section)));
      sightlines = sightlines.filter(({ firstHit }) => stock.has(owner(firstHit)));
      assert.ok(sightlines.some(({ firstHit }) => originalCells.get(firstHit.join(',')).role === 'roof'),
        'The stock owner window must include original visible roof geometry');
      residentOwners = [...new Set(sightlines.map(({ firstHit }) => owner(firstHit)))].sort();
    }
    const xs = sightlines.map(({ firstHit }) => firstHit[0]);
    const span = (Math.max(...xs) - Math.min(...xs)) / (blueprint.footprint.width - 1);
    assert.ok(sightlines.length >= 3 && span >= width, plot.canonicalId + ' ' + id + ' original facade coverage was ' + span);
    if (supplement || rearOnly || nextPair || saffronacre || sungate || sirocco) assert.ok(withinCameraFrame(stance, aim, blueprint.placements.map(cell => center(at(cell.at)))),
      'The full authored structure needs margin inside the actual game frame');
    let doorway;
    if (opening) {
      const portal = blueprint.portals.find(row => row.from === 'outside' && row.passable);
      doorway = at([portal.at[0] + .5, portal.at[1] + .8, portal.at[2] + .5], 0);
      assert.equal(hit(stance, doorway), null, 'The original front portal must be unobstructed');
    }
    let lowerWall;
    if (sungateQasr || sirocco) {
      lowerWall = sightlines.map(({ firstHit }) => firstHit).filter(point => point[1] <= plot.origin[1] + 3);
      assert.ok(new Set(lowerWall.map(([column]) => column)).size >= 7,
        'The original City workplace wall must read across its lower facade');
      if (sirocco && id === 'front') assert.ok(sightlines.filter(({ firstHit }) =>
        originalCells.get(firstHit.join(',')).asset.startsWith('pack3:')).length >= 12, 'The original clipped roof surface must be visible');
    }
    if (sungateSupplement && id === 'rear') {
      const authored = blueprint.placements.filter(cell => cell.role === 'wall' && cell.at[2] >= 29);
      lowerWall = [.035, .15, .28, .41, .55, .69, .82, .965].flatMap(fraction => [1, 2, 3].map(level => {
        const distance = ({ at: [a, b, c] }) => Math.abs(29 * fraction - a) * 4 + Math.abs(level - b) * 5 + Math.abs(30 - c);
        const cell = authored.reduce((previous, row) => distance(row) < distance(previous) ? row : previous);
        const target = at(cell.at);
        assert.deepEqual(hit(stance, center(target)), target, 'The original lower rear wall must be readable across its full width');
        return target;
      }));
    }
    return { id, stance, aim, sightlines, span, ...(doorway && { doorway }), ...(residentOwners && { residentOwners }),
      ...(lowerWall && { lowerWall }) };
  });
  if (entranceOnly) {
    const { stance, aim, road, lower, clear, thresholdEdge, readablePaving } = camera.entrance;
    const [x, y, z] = stance;
    const bearing = readSettlementPlotBearing(world, Math.floor(x), Math.floor(z), 'desert');
    assert.ok(bearing && !bearing.water && y === bearing.topY + 1);
    grounded(stance);
    for (const pavement of road) {
      const cell = stage.road.find(row => row.at.join(',') === pavement.join(','));
      assert.equal(cell?.state.id, VILLAGE_ROAD_PAVING_ID);
      assert.deepEqual(world.getPack2State(...pavement), cell.state);
    }
    assert.deepEqual([lower, clear, thresholdEdge, readablePaving, road.length], [3, 15, true, 8, 8]);
    const { opening, solidSourceSupport } = entranceProof.threshold;
    assert.equal(world.get(...opening), BLOCK.AIR);
    assert.equal(world.get(...solidSourceSupport), BLOCK.STONE);
    exterior.push({ id: 'entrance', stance, aim, visiblePaving: road, threshold: opening });
  } else if (!qasrThreshold && (nextEntrances || saffronacre || sungate || sirocco)) {
    const { stance, opening, aim: requestedAim } = camera.entrance;
    const [x, y, z] = opening, [cameraX, cameraY, cameraZ] = stance;
    const bearing = readSettlementPlotBearing(world, Math.floor(cameraX), Math.floor(cameraZ), 'desert');
    assert.ok(bearing && !bearing.water && cameraY === bearing.topY + 1);
    grounded(stance);
    assert.ok(blueprint.portals.some(portal => portal.from === 'outside' && portal.passable &&
      at(portal.at).every((value, axis) => value === opening[axis])), 'The doorway must be a passable original portal');
    const supportZ = sungate ? z - 1 : z;
    const support = [x, y - 1, supportZ], supportFace = [x + .5, y - .015, supportZ - .015];
    assert.ok(originalCells.has(support.join(',')), 'The threshold support must belong to the original source');
    assert.deepEqual([world.get(...opening), world.get(...support)], [BLOCK.AIR, BLOCK.STONE]);
    const openingAim = [x + .5, y + .46, z + .15];
    const aim = requestedAim ?? openingAim;
    const eye = [cameraX, cameraY + 1.55, cameraZ];
    function visible(point) {
      const ray = point.map((value, axis) => value - eye[axis]);
      return withinCameraFrame(stance, aim, [point], .84) && !raycast(world, eye, ray, Math.hypot(...ray) - .015);
    }
    assert.ok(visible(openingAim) && visible(supportFace), 'The actual opening and support face must be clear');
    const across = sungate && !sungateQasr ? [-.54, -.24, .19, .5, .81, 1.24, 1.54] : [.22, .5, .78];
    const levels = sirocco ? [.08, .26, .5, .7, 1.1] : sungateQasr ? [.08, .28, .5, .75, 1.15] : [.08, .25, .55, .76];
    const aperture = across.flatMap(a => levels.map(b => [x + a, y + b, z + .5])).filter(visible);
    const lower = aperture.filter(point => point[1] === y + .08);
    assert.ok(aperture.length >= (sungateQasr || sirocco ? 15 : sungate ? 12 : 8) && lower.length >= (sungate || sirocco ? 3 : 1),
      'The lower part of the original doorway must be visibly clear');
    if (sungate) assert.deepEqual([...new Set(lower.map(point => Math.floor(point[0])))].sort(), sungateQasr ? [x] : [x - 1, x, x + 1]);
    const stock = new Set(planHeightStream(world, { x: cameraX, feet: cameraY, z: cameraZ },
      chunkWindow(cameraX, cameraZ).map(row => ({ ...row, section: 0 }))).map(row => runtimeMeshKey(row.cx, row.cz, row.section)));
    assert.ok(stock.has(owner(opening)) && stock.has(owner(support)), 'The actual threshold must reside in the stock render plan');
    const visibleRoad = stage.road.filter(({ at: point, state }) => {
      const [rx, ry, rz] = point;
      if (state.id !== VILLAGE_ROAD_PAVING_ID || Math.abs(rx - x) > (sungate ? 25 : saffronacre ? 16 : 12) || rz >= z || rz < z - 27 ||
          !stock.has(owner(point))) return false;
      assert.deepEqual(world.getPack2State(...point), state);
      return visible([rx + .5, pavedRoadPosition(world, rx, ry + 1, rz).feet + .015, rz + .5]);
    }).map(row => row.at);
    if (sirocco) {
      const lip = [.2, .5, .8].flatMap(a => [.04, .15, .25].map(b => [x + a, y - b, z - .015])).filter(visible);
      assert.deepEqual([lip.length, visibleRoad.length], [9, stage.road.length], 'The whole original Ochrekeep sill and paved approach must read');
      const pavingSurfaceRays = visibleRoad.map(([x, y, z]) => {
        const { feet } = pavedRoadPosition(world, x, y + 1, z);
        return [.22, .5, .78].flatMap(a => [.22, .5, .78].map(b => [x + a, feet + .014, z + b])).filter(visible).length;
      });
      if (siroccoGrade) assert.deepEqual(pavingSurfaceRays, [9, 9, 9, 9, 9]);
      exterior.push({ id: siroccoGrade ? 'paved-grade' : 'entrance', stance, aim, threshold: opening, originalSupport: support,
        aperture, lip, visiblePaving: visibleRoad, ...(siroccoGrade && { pavingSurfaceRays }) });
      if (camera.nearEntrance) {
        const { stance: close, aim: closeAim } = camera.nearEntrance;
        const closeBearing = readSettlementPlotBearing(world, Math.floor(close[0]), Math.floor(close[2]), 'desert');
        assert.ok(closeBearing && !closeBearing.water && close[1] === closeBearing.topY + 1);
        grounded(close);
        const closeEye = [close[0], close[1] + 1.55, close[2]];
        const closeOwners = new Set(planHeightStream(world, { x: close[0], feet: close[1], z: close[2] },
          chunkWindow(close[0], close[2]).map(row => ({ ...row, section: 0 }))).map(row => runtimeMeshKey(row.cx, row.cz, row.section)));
        assert.ok(closeOwners.has(owner(opening)) && closeOwners.has(owner(support)));
        assert.ok([...aperture, ...lip].every(point => {
          const ray = point.map((value, axis) => value - closeEye[axis]);
          return withinCameraFrame(close, closeAim, [point], .84) && !raycast(world, closeEye, ray, Math.hypot(...ray) - .015);
        }), 'The near stock-grounded view must resolve the original sill and true opening');
        exterior.push({ id: 'entrance-sill', stance: close, aim: closeAim, threshold: opening, originalSupport: support, aperture, lip });
      }
    } else {
      assert.ok(visibleRoad.length >= 8, 'At least eight actual connected paved cells must be visible');
      exterior.push({ id: 'entrance', stance, aim, threshold: opening, originalSupport: support, aperture,
        visiblePaving: visibleRoad.slice(0, 8), totalVisiblePaving: visibleRoad.length });
    }
  } else if (camera.entrance) {
    const { pavement, aim } = camera.entrance, [x, y, z] = pavement;
    const cell = stage.road.find(row => row.at.join(',') === pavement.join(','));
    assert.equal(cell?.state.id, VILLAGE_ROAD_PAVING_ID);
    assert.deepEqual(world.getPack2State(...pavement), cell.state);
    const stance = [x + .5, y + 1, z + .5], { feet } = pavedRoadPosition(world, x, y + 1, z);
    const pose = [x + .5, feet, z + .5];
    grounded(pose);
    const portal = blueprint.portals.find(row => row.from === 'outside' && row.passable);
    assert.deepEqual(aim, at([portal.at[0] + .5, portal.at[1] + .8, portal.at[2] + .5], 0));
    assert.equal(hit(pose, aim), null, 'The original front portal must be unobstructed');
    exterior.push({ id: 'entrance', stance, aim, grounded: pose, pavement });
  }
  if (camera.lowerFront) {
    const { stance, aim } = camera.lowerFront;
    const [x, y, z] = stance;
    const bearing = readSettlementPlotBearing(world, Math.floor(x), Math.floor(z), 'desert');
    assert.ok(bearing && !bearing.water && y === bearing.topY + 1);
    grounded(stance);
    const stock = new Set(planHeightStream(world, { x, feet: y, z }, chunkWindow(x, z).map(row => ({ ...row, section: 0 })))
      .map(row => runtimeMeshKey(row.cx, row.cz, row.section)));
    const front = blueprint.placements.filter(cell => ['foundation', 'wall'].includes(cell.role) && cell.at[1] <= 3 && cell.at[2] < 6);
    const lowerWall = [.05, .14, .23, .34, .44, .55, .67, .78, .88, .95].flatMap(fraction => [0, 1, 2, 3].map(level => {
      const distance = ({ at: [a, b, c] }) => Math.abs(a - fraction * blueprint.footprint.width) * 5 + Math.abs(b - level) * 4 + Math.abs(c - 1);
      const authored = front.reduce((closest, cell) => distance(cell) < distance(closest) ? cell : closest);
      const point = hit(stance, center(at(authored.at)));
      assert.ok(point && originalCells.has(point.join(',')) && point[1] <= plot.origin[1] + 3 && point[2] < plot.origin[2] + 6 &&
        stock.has(owner(point)) && withinCameraFrame(stance, aim, [center(point)], .85));
      return point;
    }));
    const columns = lowerWall.map(point => point[0] - plot.origin[0]);
    assert.equal(lowerWall.length, 40);
    assert.ok(Math.min(...columns) <= 10 && Math.max(...columns) >= 32 && new Set(columns).size >= 9);
    exterior.push({ id: 'front-base', stance, aim, lowerWall, projectingFrontColumns: [9, 32],
      visibleFrontColumns: [Math.min(...columns), Math.max(...columns)] });
  }
  const thresholds = (camera.thresholds ?? []).map(({ id, stance, aim, paving, levels }) => {
    grounded(stance);
    const [px, py, pz] = stance;
    const bearing = readSettlementPlotBearing(world, Math.floor(px), Math.floor(pz), 'desert');
    assert.ok(bearing && !bearing.water && py === bearing.topY + 1);
    const portal = blueprint.portals.find(row => row.from === 'outside' && row.passable);
    const [x, y, z] = at(portal.at), originalSupport = [x, y - 1, z - 1];
    assert.deepEqual([world.get(x, y, z), world.get(...originalSupport), originalCells.get(originalSupport.join(','))?.role],
      [BLOCK.AIR, BLOCK.STONE, 'foundation']);
    const stock = new Set(planHeightStream(world, { x: px, feet: py, z: pz },
      chunkWindow(px, pz).map(row => ({ ...row, section: 0 }))).map(row => runtimeMeshKey(row.cx, row.cz, row.section)));
    assert.ok(stock.has(owner([x, y, z])) && stock.has(owner(originalSupport)));
    const eye = [px, py + 1.55, pz];
    const clear = point => {
      const ray = point.map((value, axis) => value - eye[axis]);
      return withinCameraFrame(stance, aim, [point], .84) && !raycast(world, eye, ray, Math.hypot(...ray) - .015);
    };
    const lip = [.2, .5, .8].flatMap(a => [.04, .13, .25].map(b => [x + a, y - b, z - 1.015])).filter(clear);
    const aperture = [.18, .5, .82].flatMap(a => [.08, .25, .5, .75, 1.15].map(b => [x + a, y + b, z + .5])).filter(clear);
    assert.deepEqual([lip.length, aperture.length], [9, 15]);
    const visiblePaving = stage.road.filter(({ at: point, state }) => {
      const [rx, ry, rz] = point;
      if (Math.abs(rx - x) > 18 || rz > z - 1 || rz < z - 18 || state.id !== VILLAGE_ROAD_PAVING_ID || !stock.has(owner(point))) return false;
      assert.deepEqual(world.getPack2State(...point), state);
      const cell = pavedRoadPosition(world, rx, ry + 1, rz);
      return cell && clear([rx + .5, cell.feet + .014, rz + .5]);
    }).map(row => row.at);
    assert.deepEqual([visiblePaving.length, new Set(visiblePaving.map(([, y]) => y)).size], [paving, levels]);
    let lowerWall;
    if (id === 'front-base') {
      const original = blueprint.placements.filter(cell => ['foundation', 'wall'].includes(cell.role) && cell.at[2] <= 1 && cell.at[1] <= 2);
      lowerWall = [.04, .14, .27, .39, .5, .63, .76, .89, .96].flatMap(fraction => [0, 1, 2].map(level => {
        const distance = ({ at: [a, b, c] }) => Math.abs(a - fraction * blueprint.footprint.width) * 3 + Math.abs(b - level) * 4 + c;
        const authored = original.reduce((closest, cell) => distance(cell) < distance(closest) ? cell : closest);
        const ground = hit(stance, center(at(authored.at)));
        assert.ok(ground && originalCells.has(ground.join(',')) && stock.has(owner(ground)) && ground[1] <= plot.origin[1] + 2);
        assert.ok(withinCameraFrame(stance, aim, [center(ground)], .84));
        return ground;
      }));
      const columns = lowerWall.map(([x]) => x);
      assert.ok((Math.max(...columns) - Math.min(...columns)) / (blueprint.footprint.width - 1) >= .9);
    }
    return { id, stance, aim, threshold: [x, y, z], originalSupport, lip, aperture, visiblePaving, levels,
      ...(lowerWall && { lowerWall }) };
  });
  const interiors = camera.interiors.map(([id, stance, localCell]) => {
    grounded(stance);
    const target = localCell && at(localCell).join(',');
    const fixture = visibleSources.find(cell => target ? cell.role === 'furnishing' && cell.at.join(',') === target : cell.purpose === id);
    const pack5 = sirocco && fixture?.asset === 'pack5:080';
    assert.equal(fixture?.asset, pack5 ? city.mountedFixture.symbolicId : 'live:wood');
    if (localCell) assert.ok(id === fixture.purpose || id.startsWith(fixture.purpose + '-'));
    const aim = center(fixture.at);
    const firstHit = point => {
      if (!pack5) return hit(stance, point);
      const eye = [stance[0], stance[1] + 1.55, stance[2]], direction = point.map((value, index) => value - eye[index]);
      const target = world.pack5Layer.raycast(eye, direction, Math.hypot(...direction) + .05);
      return target?.symbolicId === fixture.asset ? target.anchor : null;
    };
    assert.deepEqual(firstHit(aim), fixture.at);
    let clearCorners;
    if (supplement || nextPair || saffronacre || sungate || sirocco) {
      const [x, y, z] = fixture.at;
      const points = [.2, .8].flatMap(a => [.15, .85].flatMap(b => [.2, .8].map(c => [x + a, y + b, z + c])));
      for (const point of points) assert.deepEqual(firstHit(point), fixture.at, id + ': original fixture is obscured');
      clearCorners = points.length;
    }
    let court;
    if (sungateSupplement) {
      const eye = [stance[0], stance[1] + 1.55, stance[2]];
      court = [[10, 11], [16, 11], [10, 14], [16, 14], [10, 18], [16, 18], [14, 20]].map(([x, z]) =>
        at([x + .5, 1.02, z + .5], 0)).filter(point => {
        const ray = point.map((value, axis) => value - eye[axis]);
        return withinCameraFrame(stance, aim, [point], .85) && !raycast(world, eye, ray, Math.hypot(...ray) - .025);
      });
      assert.ok(court.length >= 6, 'The authored threshing court must be readable around the original plinth');
    }
    return { id, stance, aim, firstHit: fixture.at, ...(clearCorners && { clearCorners }), ...(court && { court }) };
  });
  const basins = (camera.basins ?? []).flatMap(([purpose, ...stances]) => {
    const rim = visibleSources.filter(cell => cell.purpose === purpose && cell.asset === 'live:stone');
    assert.equal(rim.length, 17);
    const aim = [0, 2].map(axis => rim.reduce((sum, { at }) => sum + at[axis] + .5, 0) / rim.length);
    aim.splice(1, 0, plot.origin[1] + 1.68);
    const ground = rim[0].at[1] + .02;
    const dryFloor = [-.3, .38].flatMap(x => [-.05, .88].map(z => [aim[0] + x, ground, aim[2] + z]));
    const views = stances.map((stance, index) => {
      grounded(stance);
      const eye = [stance[0], stance[1] + 1.55, stance[2]];
      const shown = rim.map(cell => cell.at).filter(([x, y, z]) => {
        const top = [x + .5, y + .975, z + .5];
        return withinCameraFrame(stance, aim, [top], .86) && hit(stance, top)?.join(',') === [x, y, z].join(',');
      });
      const hollow = dryFloor.filter(point => {
        const ray = point.map((value, axis) => value - eye[axis]);
        return withinCameraFrame(stance, aim, [point], .8) && !raycast(world, eye, ray, Math.hypot(...ray) - .02);
      });
      assert.ok(shown.length >= 14 && (index !== 0 || hollow.length === 4));
      return { id: purpose + (index === 0 ? '' : '-reverse'), stance, aim, shown, dryFloor: hollow };
    });
    assert.equal(new Set(views.flatMap(view => view.shown.map(point => point.join(',')))).size, rim.length,
      'Both grounded angles must cover every original dry basin rim cell');
    return views;
  });
  const publicCell = at(contract.publicCell);
  grounded([publicCell[0] + .5, publicCell[1], publicCell[2] + .5]);
  return { plot, producerBlob: source.sourceBlob, publicCell, visibleSources, views: [...exterior, ...thresholds, ...interiors, ...basins] };
}), { allowCompactPack1: true });

const report = {
  status: 'native capture locations verified', pendingCanonicalReview: true, productionQualified: false, scope, builderHead, builderTree,
  ...(supplement && { supplemental: true }), ...(rearOnly && { rearOnly: true }),
  ...(nextEntrances && { nextPairEntrances: true }), ...(saffronacre && { saffronacreDuneshift: true }),
  ...(sungate && !sungateQasr && { sungateOasiscourt: true }), ...(sungateQasr && { sungateQasr: true }),
  ...(qasrThreshold && { qasrThreshold: true, supplemental: true }), ...(sirocco && { ochrekeepSirocco: true }), ...(siroccoGrade && { ochrekeepSiroccoGrade: true, supplemental: true }),
  ...(sungateSupplement && { sungateOasiscourtSupplement: true, supplemental: true }),
  ...(entranceOnly && { entranceOnly: true, entranceEvidenceSha256: sha(entranceBytes) }),
  fixtureSha256: sha(fixture), placementSha256: sha(placement), pavingSha256: sha(paving),
  archiveReads: originals.filter(row => row.archiveRead).length, selections,
};
const bytes = Buffer.from(JSON.stringify(report) + '\n');
const stored = output.endsWith('.gz') ? gzipSync(bytes) : bytes;
await writeFile(output, stored, { flag: 'wx' });
console.log(JSON.stringify({ scope, sha256: sha(stored), archiveReads: report.archiveReads,
  selections: selections.map(({ plot, visibleSources, views }) => [plot.canonicalId, visibleSources.length, views.map(view => view.id)]) }));
