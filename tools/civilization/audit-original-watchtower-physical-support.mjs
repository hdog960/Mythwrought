import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { verifyManual14ExpandedDocument } from '../../src/builder-assets/manual14-expanded-documents.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { resolveAuthoredPack3Asset } from '../../src/builder-assets/pack3.mjs';
import { originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { pack2ShapeOf } from '../../src/pack2-integration.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';

const [transfer, output, ...extra] = process.argv.slice(2);
assert.ok(transfer && output && !extra.length, 'Pass the authenticated Small :1 raw JSON or gzip transfer and a new report path');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const repo = new URL('../../', import.meta.url);
const evidence = 'docs/developer-checkpoints/evidence/2026-12-14/';
const prefix = 'original-temperate-small1-watchtower-v1272-';
const implementation = 'e71b95566203e4e15c3aa57237a3d7c74379762a';
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const smallVersion = '5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10';
const mediumVersion = 'ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d';
const production = 'assets/civilization/ordinary-desert-production/';
const mediumPath = production + 'services/' + mediumVersion + '.json.gz';
const raw = bytes => bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;

async function source(path, version) {
  const bytes = raw(await readFile(path));
  assert.equal(hash(bytes), version);
  return JSON.parse(bytes);
}

async function proof(file) {
  const bytes = await readFile(new URL(file, repo));
  return { file, sha256: hash(bytes), rawSha256: hash(raw(bytes)), body: JSON.parse(raw(bytes)) };
}

function reference({ body, ...identity }) {
  return identity;
}

const [small, medium, smallFixture, mediumFixture, initial, detail, detailPlan, mediumPlan, mediumReview, manifest, approvals] = await Promise.all([
  source(transfer, smallVersion), source(new URL(mediumPath, repo), mediumVersion),
  proof(evidence + prefix + 'town-road-fixture.json.gz'),
  proof(evidence + 'original-temperate-medium-watchtower-native-v12-fixture.json.gz'),
  proof(evidence + prefix + 'stock-cold-and-first-optics.json.gz'),
  proof(evidence + prefix + 'footing-optics-installed.json.gz'),
  proof(evidence + prefix + 'footing-optics-native.json.gz'),
  proof(evidence + 'temperate-medium-watchtower-v1272-optics/optics-detail-plan.json.gz'),
  proof(evidence + 'temperate-medium-watchtower-v1272-optics/canonical-review.json'),
  proof('nonblock-stage-assets.json'), proof(production + 'production-approvals.json.gz'),
]);

assert.equal(manifest.body.version, '20261214-v1276');
assert.deepEqual([smallFixture.sha256, mediumFixture.sha256, initial.sha256, detail.sha256, detailPlan.sha256], [
  '1422e9ce8ddd14ca045bc2c88f0d9d1fc0dae9fd67da25674ee0b54438e81a6a',
  '1f180c161a2752cd33f632e5e90bffe40dc7c8ac09bd85d55a7c302a64fec1e8',
  'f6c42e343324c35b92428616b5f63a6def3bcc599fec9e664c85ce27a34b38d9',
  'a1d5c2671f66ef2a65e5cb4579ba35010edc05490f56cfed4702d94cd4df214d',
  '867f2553328406b40431551b88a3ae6c564475436633952e84fc9e0cc19e84dc',
]);

async function frames(rows, folder) {
  return await Promise.all(rows.map(async ({ id, filename, file, sha256 }) => {
    const path = evidence + folder + '/' + (filename ?? file);
    assert.equal(hash(await readFile(new URL(path, repo))), sha256);
    return { id, file: path, sha256 };
  }));
}

assert.deepEqual([initial.body.fixtureSha256, detail.body.fixtureSha256, detailPlan.body.fixtureSha256,
  detail.body.priorInstalledStockAndOpticsSha256, detail.body.nativeOpticalPlanSha256,
  mediumPlan.body.fixtureSha256, mediumReview.body.reviewed], [
  smallFixture.sha256, smallFixture.sha256, smallFixture.sha256, initial.sha256, detailPlan.sha256, mediumFixture.sha256, true,
]);
assert.deepEqual([initial.body.receipts, detail.body.receipts, detailPlan.body.expected], Array(3).fill(smallFixture.body.expected));
assert.deepEqual([initial.body.errors, detail.body.errors], [[], []]);
const firstViews = await frames(initial.body.optics.frames, 'temperate-small1-watchtower-v1272-stock-optics');
const detailViews = await frames(detail.body.optics.frames, 'temperate-small1-watchtower-v1272-footing-optics');
assert.deepEqual([firstViews.length, detailViews.map(view => view.id)], [5, [
  'threshold-sill', 'south-lowest-footing', 'north-lowest-footing',
]]);
const mediumClose = await frames(mediumReview.body.views.filter(view =>
  ['entrance-frame-and-footing', 'rear-foundation'].includes(view.id)), 'temperate-medium-watchtower-v1272-optics');
assert.equal(mediumClose.length, 2);

// Read a face-contact path through original physical boxes. Zero-area edge
// and point contacts do not carry this geometric evidence.
function originalContacts(blueprint, version, origin, readRow, pack2) {
  const byCell = new Map();
  const roles = new Map(blueprint.modules.flatMap(module => module.cells.map(cell => [cell.slice(0, 3).join(','), module.role])));
  const structuralAssets = new Set(['builtin:stone', 'pack1:002', 'pack1:007', 'pack1:008', 'pack1:010']);
  const key = at => at.join(',');
  const sameCell = [0, 0, 0];
  const neighbors = [sameCell, [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const cell of originalModuleStaticPlacements(blueprint, version)) {
    const world = cell.at.map((coordinate, axis) => coordinate + origin[axis]);
    const source = readRow(world);
    const pack2State = pack2.get(key(world));
    let shapes;
    if (cell.asset === 'builtin:stone') shapes = [[0, 0, 0, 1, 1, 1]];
    else if (source) shapes = resolveManualFivePackAsset(source.asset, source).collisionBoxes;
    else if (pack2State) shapes = pack2ShapeOf(pack2State[3], pack2State[4]).boxes;
    else {
      assert.match(cell.asset, /^pack3:/, 'Every original occupancy must have its existing physical authority');
      shapes = resolveAuthoredPack3Asset(cell.asset, cell.orientation).shape.boxes;
    }
    assert.ok(shapes.length && shapes.flat().every(n => n >= 0 && n <= 1));
    byCell.set(key(cell.at), shapes.map(shape => ({
      at: cell.at, asset: cell.asset, role: roles.get(key(cell.at)),
      box: shape.map((n, axis) => n + cell.at[axis % 3]),
    })));
  }

  const contact = (a, b) => {
    const spans = [0, 1, 2].map(i => Math.min(a[i + 3], b[i + 3]) - Math.max(a[i], b[i]));
    const positive = spans.filter(length => length > 1e-8);
    if (spans.some(length => length < -1e-8) || positive.length < 2) return null;
    const faceAxis = spans.findIndex(length => length <= 1e-8);
    return faceAxis < 0 ? { kind: 'overlap', volume: positive.reduce((total, side) => total * side, 1) } :
      { kind: 'face', axis: ['x', 'y', 'z'][faceAxis], area: positive.reduce((total, side) => total * side, 1) };
  };
  const queue = [...byCell.values()].flat().filter(node => node.at[1] === 0 && node.asset === 'builtin:stone');
  const visited = new Map(queue.map(node => [node, null]));
  for (let i = 0; i < queue.length; i++) {
    const present = queue[i];
    if (!structuralAssets.has(present.asset)) continue;
    for (const step of neighbors) {
      const there = present.at.map((value, axis) => value + step[axis]);
      for (const node of byCell.get(key(there)) ?? []) {
        if (visited.has(node) || !structuralAssets.has(node.asset) &&
            (node.asset !== 'pack2:015' || node.role !== 'entry-frame')) continue;
        const face = contact(present.box, node.box);
        if (!face) continue;
        visited.set(node, { previous: present, contact: face });
        queue.push(node);
      }
    }
  }
  function pathToBase(at) {
    let node = byCell.get(key(at))?.find(row => visited.has(row));
    const path = [];
    while (node) {
      const link = visited.get(node);
      path.push({ at: node.at, asset: node.asset, role: node.role,
        ...(link && { towardFoundation: link.contact }) });
      node = link?.previous;
    }
    return path;
  }
  function unionArea(rectangles) {
    const xs = [...new Set(rectangles.flatMap(rect => [rect[0], rect[2]]))].sort((a, b) => a - b);
    const zs = [...new Set(rectangles.flatMap(rect => [rect[1], rect[3]]))].sort((a, b) => a - b);
    let area = 0;
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const x = (xs[i] + xs[i - 1]) / 2, z = (zs[j] + zs[j - 1]) / 2;
      if (rectangles.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1))
        area += (xs[i] - xs[i - 1]) * (zs[j] - zs[j - 1]);
    }
    return area;
  }

  function observePlane(y) {
    const contacts = [];
    const isolatedLowerSlabs = [];
    for (let z = 0; z < blueprint.envelope.depth; z++) for (let x = 0; x < blueprint.envelope.width; x++) {
      const parts = [...byCell.get(key([x, Math.ceil(y) - 1, z])) ?? [],
        ...(Number.isInteger(y) ? byCell.get(key([x, y, z])) ?? [] : [])];
      const below = parts.filter(({ box }) => box[1] < y && box[4] >= y);
      const above = parts.filter(({ box }) => box[1] <= y && box[4] > y);
      const rectangles = [];
      for (const { box: a } of below) for (const { box: b } of above) {
        const bounds = [Math.max(a[0], b[0]), Math.max(a[2], b[2]), Math.min(a[3], b[3]), Math.min(a[5], b[5])];
        if (bounds[2] > bounds[0] && bounds[3] > bounds[1]) rectangles.push(bounds);
      }
      const area = unionArea(rectangles);
      if (area > 0) contacts.push({ at: [x, z], area, below: [...new Set(below.map(node => node.role))],
        above: [...new Set(above.map(node => node.role))] });
      else if (below.some(({ asset, box }) => asset === 'pack1:007' && box[4] === y)) isolatedLowerSlabs.push([x, z]);
    }
    return { localY: y, worldY: y + origin[1], contactColumns: contacts.length,
      area: contacts.reduce((total, contact) => total + contact.area, 0),
      isolatedLowerSlabColumns: isolatedLowerSlabs.length, isolatedLowerSlabAreaAcrossPlane: 0, contacts };
  }
  return { pathToBase, planes: [observePlane(1.5), observePlane(2)] };
}

async function measure(blueprint, version, fixture, expanded) {
  const { identity, placement, paving } = fixture.body;
  const receipts = [hash(placement), hash(paving)];
  assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
  const { stage } = openVillagePlacementStage(paving, identity);
  const plot = stage.plots.find(row => row.canonicalId === blueprint.id);
  assert.deepEqual([plot.sourceVersion, plot.turns], [version, 0]);
  const [ox, oy, oz] = plot.origin;
  const state = JSON.parse(stage.staged.base[0]);
  const base = new Map(state.edits.map(([x, y, z, id]) => [[x, y, z].join(','), id]));
  const stored = stage.staged.manual14[0];
  const pack2 = new Map(JSON.parse(stage.staged.pack2[0]).cells.map(row => [row.slice(0, 3).join(','), row]));
  const readRow = expanded
    ? (await verifyManual14ExpandedDocument(stored, identity)).readRow
    : (() => {
      const rows = new Map(JSON.parse(stored).entries.map(row => [row.at.join(','), row]));
      return at => rows.get(at.join(',')) ?? null;
    })();
  const sourceRows = new Map(blueprint.modules.flatMap(module => module.cells).map(cell => [cell.slice(0, 3).join(','), cell]));
  const { width, depth } = blueprint.envelope;
  const opening = blueprint.openings.find(row => row.id === 'main-entrance');
  const profiles = { ring: {}, interior: {} };
  const { pathToBase, planes } = originalContacts(blueprint, version, plot.origin, readRow, pack2);
  const contract = originalModulePlacement(blueprint, version, 'temperate');
  const approval = approvals.body.admissions.find(row => row.canonicalId === blueprint.id);
  if (expanded) assert.deepEqual(approval.placement, contract);
  else assert.equal(approval, undefined);
  assert.deepEqual(contract.orientations, [plot.turns]);
  const foundationContacts = contract.foundations.filter(([x, z]) => base.get([ox + x, oy, oz + z].join(',')) === BLOCK.STONE);
  assert.equal(foundationContacts.length, contract.foundations.length);
  const upperRing = [], lowerRows = [], interiorContacts = [], sill = [];
  let ringTerrainInSeam = 0;
  let monolithicUnderfloor = 0;
  let originalHalfSlabFootprint = 0;
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
    const perimeter = x === 0 || x === width - 1 || z === 0 || z === depth - 1;
    const bands = [0, 1, 2].map(y => sourceRows.get([x, y, z].join(','))?.[3] ?? null);
    const world = [0, 1, 2].map(y => [ox + x, oy + y, oz + z]);
    const [below, slab, next] = world;
    const [baseId, lowerBaseId, upperBaseId] = world.map(at => base.get(at.join(',')) ?? null);
    const lower = readRow(slab), upper = readRow(next);
    const lowerBox = lower && resolveManualFivePackAsset(lower.asset, lower).collisionBoxes;
    const upperBox = upper && resolveManualFivePackAsset(upper.asset, upper).collisionBoxes;
    const signature = bands.join('/');
    const counted = profiles[perimeter ? 'ring' : 'interior'];
    counted[signature] = (counted[signature] ?? 0) + 1;
    if (bands[0] === 'builtin:stone' && baseId === BLOCK.STONE) monolithicUnderfloor++;
    if (bands[1] === 'pack1:007') {
      assert.deepEqual([lower.asset, lower.variant, lowerBox, lowerBaseId], [
        'pack1:007', 'lower', [[0, 0, 0, 1, 0.5, 1]], null,
      ]);
      originalHalfSlabFootprint++;
    }
    if (perimeter && bands[2]) {
      const frame = pack2.get(next.join(','));
      assert.equal(upper?.asset ?? (frame?.[3] === 61 ? 'pack2:015' : null), bands[2]);
      const physicalUpper = upperBox ?? pack2ShapeOf(frame[3], frame[4]).boxes;
      const upperBottom = Math.min(...physicalUpper.map(box => box[1]));
      const lowerTop = Math.max(...lowerBox.map(box => box[4]));
      assert.equal(upperBaseId, null);
      if (lowerBaseId !== null) ringTerrainInSeam++;
      const path = pathToBase([x, 2, z]);
      upperRing.push({ column: [x, z], cell: next, originalAsset: bands[2],
        gap: 1 + upperBottom - lowerTop, stoneBelowAuthoredSlab: baseId === BLOCK.STONE,
        alternateOriginalContactPath: path.length || null });
      lowerRows.push(lower);
    }
    if (z === opening.z && x >= opening.x && x < opening.x + opening.width) {
      assert.deepEqual([bands[2], upper, upperBaseId], [null, null, null]);
      sill.push({ below, at: slab, source: lower.asset, variant: lower.variant, topY: oy + 1.5, openingCell: next });
    }
    if (!perimeter && upper) {
      interiorContacts.push({ column: [x, z], originalAsset: upper.asset, lowerAsset: lower?.asset ?? null,
        directContactAtSlabCourse: lowerBox?.some(box => box[4] === 1) &&
          upperBox.some(box => box[1] === 0) || false,
        alternateOriginalContactPath: pathToBase([x, 2, z]).length || null });
    }
  }
  const firstConnected = upperRing.find(row => row.alternateOriginalContactPath);
  return { plot, identity, receipts, sourceCells: sourceRows.size, openings: blueprint.openings,
    footprint: width * depth, monolithicUnderfloor, originalHalfSlabFootprint, profiles, sill, upperRing, planes,
    footingContract: { sha256: hash(JSON.stringify(contract)), sourceFoundationContacts: foundationContacts.length,
      classesFromExistingApproval: approval?.settlements ?? [], orientations: contract.orientations,
      foundationDepthCap: contract.maxFoundationDepth, foundationCellCap: contract.maxFoundationCells,
      entrances: contract.entrances, explicitContinuousAboveFoundationWallRequirement: false },
    interiorContacts, ringTerrainInSeam, firstRingAlternatePath: firstConnected
      ? pathToBase([firstConnected.column[0], 2, firstConnected.column[1]]) : null, lowerRows, readRow };
}

const smallMeasure = await measure(small, smallVersion, smallFixture, false);
const mediumMeasure = await measure(medium, mediumVersion, mediumFixture, true);
assert.equal(smallMeasure.sourceCells, 1564);
assert.equal(mediumMeasure.sourceCells, 2381);
assert.deepEqual([smallMeasure.receipts, mediumMeasure.receipts], [smallFixture.body.expected, mediumPlan.body.receipts]);
assert.deepEqual(mediumMeasure.plot, mediumReview.body.tower);
assert.deepEqual(smallMeasure.upperRing.filter(row => row.originalAsset === 'pack1:002').length, 62);
assert.deepEqual([smallMeasure.upperRing.length, mediumMeasure.upperRing.length,
  smallMeasure.ringTerrainInSeam, mediumMeasure.ringTerrainInSeam], [64, 80, 0, 0]);
for (const measure of [smallMeasure, mediumMeasure]) {
  assert.ok(measure.upperRing.every(row => row.stoneBelowAuthoredSlab && row.alternateOriginalContactPath &&
    (row.originalAsset === 'pack1:002' ? row.gap === 0.5 : row.gap === 0.7)));
}
assert.deepEqual(smallMeasure.sill.map(row => row.at), [[-2696, 11, -1071], [-2695, 11, -1071]]);

// One isolated cell-column reproduction uses the stock Manual14 collision
// reader and keeps the original precise signed slab and solid wall rows.
const slab = smallMeasure.lowerRows[0];
const [x, y, z] = slab.at;
const wall = smallMeasure.readRow([x, y + 1, z]);
const addedShape = { ...wall, at: slab.at };
const footing = [x, y - 1, z].join(',');
const world = {
  seed: smallMeasure.identity.seed,
  get: (...at) => at.join(',') === footing ? BLOCK.STONE : BLOCK.AIR,
};
const layer = createManual14Layer(world);
layer.placeMany([slab, wall]);
const stable = JSON.stringify(layer.snapshot());
const originalVoidBody = [x + .25, y + .6, z + .25, x + .75, y + .9, z + .75];
assert.equal(layer.collision(originalVoidBody), false);
assert.throws(() => layer.placeMany([addedShape]), /Overlapping manually authored construction/);
assert.throws(() => createManual14Layer({ ...world,
  get: (...at) => at.join(',') === slab.at.join(',') ? BLOCK.STONE : world.get(...at),
}).placeMany([slab, wall]), /Blocked by an existing saved\/foreign physical cell/);
assert.equal(JSON.stringify(layer.snapshot()), stable);
const upper = resolveManualFivePackAsset(slab.asset, { ...slab, variant: 'upper' }).collisionBoxes;
const paired = resolveManualFivePackAsset(slab.asset, { ...slab, variant: 'paired-stone-slab' }).collisionBoxes;
assert.deepEqual([upper, paired], [[[0, .5, 0, 1, 1, 1]], [[0, 0, 0, 1, 1, 1]]]);

const fingerprints = [
  'src/civilization/settlement-materializer.mjs',
  'src/civilization/hearth-materializer.mjs',
  'src/civilization/village-plot.mjs',
  'src/civilization/settlement-footing-fills.mjs',
  'src/civilization/settlement-footprint-cuts.mjs',
  'src/civilization/terrain-preparation-protection.mjs',
  'src/civilization/placement-stage.mjs',
  'src/builder-assets/manual14-layer.mjs',
  'src/builder-assets/manual14-expanded-documents.mjs',
  'src/builder-assets/manual-five-pack.mjs',
  'src/builder-assets/pack3.mjs',
  'src/pack2-integration.mjs',
  'src/block-packs/pack-1/stone-shapes.mjs',
  'src/voxel-shape-fit.mjs',
];
const files = await Promise.all(fingerprints.map(async file => {
  const sha256 = hash(await readFile(new URL(file, repo)));
  assert.equal(sha256, manifest.body.assets['./' + file], file + ' differs from the v1276 asset pin');
  return [file, sha256];
}));
const concise = ({ lowerRows, readRow, upperRing, ...result }) => {
  const rimSummary = {};
  for (const { originalAsset, gap } of upperRing) {
    const key = originalAsset + '/' + gap;
    rimSummary[key] = (rimSummary[key] ?? 0) + 1;
  }
  return { ...result, rimSummary, upperRing,
    ringWithAlternateOriginalContactPath: upperRing.filter(row => row.alternateOriginalContactPath).length,
    interiorWithDirectContactAtSlabCourse: result.interiorContacts.filter(row => row.directContactAtSlabCourse).length,
  };
};
const threshold = detailPlan.body.views.find(view => view.id === 'threshold-sill');
const sillCells = smallMeasure.sill.map(row => row.at);
assert.deepEqual([threshold.originalSill, threshold.clearAperture, threshold.frameMarkers], [sillCells, 16, 6]);
const traversals = [initial.body.forward, initial.body.reverse].map(direction => direction.positions.filter(({ reached }) =>
  reached?.onGround && !reached.creative && sillCells.some(([x, , z]) =>
    Math.floor(reached.x) === x && Math.floor(reached.z) === z) && Math.abs(reached.feet - 11.5) < 0.005));
assert.ok(traversals.every(rows => rows.length >= 1));
const report = {
  builderHead, builderTree, implementation, productVersion: manifest.body.version, manifestSha256: manifest.sha256,
  scope: 'One exact original Small Temperate Watchtower :1 physical support and threshold review with one Medium comparison',
  dependencies: { files, digest: hash(JSON.stringify(files)) },
  originalEvidence: { stage: reference(smallFixture), stock: reference(initial), nativeDetails: reference(detailPlan),
    installedDetails: reference(detail), views: [...firstViews, ...detailViews] },
  small: concise(smallMeasure),
  entranceClearance: { sillCells, clearApertureSamples: threshold.clearAperture, originalFrameMarkers: threshold.frameMarkers,
    originalSourceSillTopY: 11.5, firstStockForwardSill: traversals[0], firstStockReverseSill: traversals[1] },
  occupancy: { originalReadbackRetained: true, gapBody: originalVoidBody, gapCollision: false,
    overlappingManualRefused: true, wholeCellFootingRefused: true, originalSillSurface: y + .5,
    upperSillSurfaceWouldBe: y + 1, pairedSillSurfaceWouldBe: y + 1,
    authority: [
      'The bounded footing owner certifies original AIR strictly below the source base and leaves a bearing cell for the normal foundation.',
      'One physical Manual 1/4 placement owns each integral coordinate. A second part in the same cell or a whole base-world voxel there is refused.',
      'The source y0 stone base and y1 lower slab are present. Foundation changes below source y0 leave the internal half cell between original y1 and y2 unchanged.',
      'An upper slab relocation opens the lower half instead, while a paired slab changes original volume and collision. Either variant changes the walkable sill if applied there.',
    ] },
  mediumDiagnostic: { state: 'potential-admission-support-regression', source: mediumPath,
    version: mediumVersion, stage: reference(mediumFixture), detailSightlines: reference(mediumPlan),
    priorCanonicalVisual: reference(mediumReview), approvedCatalog: reference(approvals), closeViews: mediumClose, ...concise(mediumMeasure),
    opticalObservation: 'Both original v1272 close frames show daylight across portions of the seam between the full Stone base and the exterior shell.' },
  sourceProducer: { path: 'src/building-pool/roadmap-3b/legacy-watchtowers.mjs', blob: '2d4e1c7161072717009023cda132208bc9ea2234' },
  directSupport: 'Both exterior courses remain separated from their original lower slab courses. All measured exterior wall and jamb cells have an alternate original positive-area collision contact path through the landing and internal stair structure to foundation stone.',
  interpretation: 'The geometry graph certifies connected source contact and recoverable witness paths. It does not simulate real-world structural loads or establish the visual acceptance policy for this authored profile.',
  browserExecuted: false, productionAdmissionChanged: false, pendingCanonicalReview: true,
};
const result = JSON.stringify(report, null, 2) + '\n';
await writeFile(output, output.endsWith('.gz') ? gzipSync(result) : result, { flag: 'wx' });
const scopeTotals = value => ({ rim: value.rimSummary,
  rimWithAlternateContact: value.ringWithAlternateOriginalContactPath, ringTerrainInSeam: value.ringTerrainInSeam,
  insideDirect: value.interiorWithDirectContactAtSlabCourse,
  planes: value.planes.map(({localY, area, contactColumns, isolatedLowerSlabColumns}) =>
    ({localY, area, contactColumns, isolatedLowerSlabColumns})),
});
console.log(JSON.stringify({ small: scopeTotals(report.small), medium: scopeTotals(report.mediumDiagnostic),
  dependencies: report.dependencies.digest }));
