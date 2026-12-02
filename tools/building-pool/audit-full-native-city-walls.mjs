import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { buildAlderrootGreenwall, buildDuneclaspFreightCircuit } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { buildAlderrootPanelGateWall, buildDuneclaspPanelGateWall } from '../../src/building-pool/unified/large-city-wall-panel-gates.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, CHUNK_SIZE, VoxelWorld, collides, meshChunk } from '../../src/voxel.mjs';
import { physicalBodyRegions, runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { admitUpperGpuBatch, UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const baseMaterials = new Map([['builtin:stone', BLOCK.STONE], ['builtin:wood', BLOCK.WOOD]]);
const origin = [1024, 80, 1024];
const mount = world => {
  world.manual14Layer = createManual14Layer(world);
  world.manual14Collision = box => world.manual14Layer.collision(box);
  return world;
};

function audit(blueprint, turns, auditMeshes) {
  const { depth } = blueprint.envelope;
  const { navigation, fortification } = blueprint;
  const [ox, oy, oz] = origin;
  function orient([x, y, z], cell = 0) {
    return turns === 1 ? [ox + depth - cell - z, oy + y, oz + x] : [ox + x, oy + y, oz + z];
  }
  const world = mount(new Pack2LiveWorld(new VoxelWorld(179)));
  const stairs = resolveManualFivePackAsset('pack2:017', { orientation: turns });
  const lantern = resolveManualFivePackAsset('pack4:035', { orientation: turns });
  const placements = blueprint.modules.flatMap(group => group.cells);
  const stairCells = [];
  const lanterns = [];
  for (const [x, y, z, asset] of placements) {
    const at = orient([x, y, z], 1);
    assert.equal(world.get(...at), BLOCK.AIR, `Source overlaps at ${x},${y},${z}`);
    if (baseMaterials.has(asset)) {
      assert.ok(world.set(...at, baseMaterials.get(asset)));
    } else if (asset === 'pack2:017') {
      stairCells.push(at);
    } else {
      assert.equal(asset, 'pack4:035');
      lanterns.push({ at, asset, numericId: lantern.numericId, orientation: turns });
    }
  }
  for (const at of stairCells) assert.ok(world.placePack2(...at, stairs.numericId, { rotation: turns }));
  assert.equal(world.manual14Layer.placeMany(lanterns), lanterns.length);

  const assemblies = blueprint.gateAssemblies ?? fortification.gateIndices.map(gateX => ({
    asset: 'pack2:020', orientation: 0, defaultState: { open: true },
    cells: [gateX, gateX + 1].flatMap(x => [1, 2, 3].map(y => [x, y, 6])),
  }));
  assert.equal(assemblies.length, blueprint.openings.length);
  const gatePanels = [];
  for (const { asset, orientation, defaultState, cells } of assemblies) {
    const rotation = (orientation + turns) % 4;
    const door = resolveManualFivePackAsset(asset, { orientation: rotation, state: defaultState });
    assert.equal(cells.length, 6);
    for (const cell of cells) {
      const at = orient(cell, 1);
      assert.ok(world.placePack2(...at, door.numericId, { rotation, ...defaultState }));
      gatePanels.push(at);
    }
  }

  const snapshot = { base: world.save(), sidecar: world.pack2Snapshot(), manual14: world.manual14Layer.snapshot() };
  assert.equal(snapshot.base.edits.length + stairCells.length + lanterns.length, placements.length);
  assert.equal(snapshot.sidecar.cells.length, stairCells.length + gatePanels.length);
  const restored = mount(validatePack2Snapshot(structuredClone(snapshot.sidecar), VoxelWorld.restore(structuredClone(snapshot.base))));
  restored.manual14Layer.restore(structuredClone(snapshot.manual14));
  assert.deepEqual(restored.save(), snapshot.base);
  assert.deepEqual(restored.pack2Snapshot(), snapshot.sidecar);
  assert.deepEqual(restored.manual14Layer.snapshot(), snapshot.manual14);

  const nodes = new Map(navigation.nodes.map(row => [row.id, row]));
  if (auditMeshes) {
    const columns = placements.map(([x, y, z]) => orient([x, y, z], 1));
    const viewPositions = navigation.nodes.map(({ x, y, z }) => orient([x + .6, y, z + .5]));
    const gatePositions = assemblies.map(({ openingId, cells }) => {
      const { x, y, z } = nodes.get(openingId);
      return { openingId, viewer: orient([x + .6, y, z + .5]), panels: cells.map(cell => orient(cell, 1)) };
    });
    return checkMeshAndStreaming(blueprint, world, restored, columns, viewPositions, gatePositions, snapshot.sidecar);
  }
  let levelBodySamples = 0;
  const levelRoutes = navigation.edges.filter(row => row.kind === 'level');
  for (const { from, to } of levelRoutes) {
    const a = nodes.get(from);
    const b = nodes.get(to);
    const samples = 4 * (Math.abs(a.x - b.x) + Math.abs(a.z - b.z));
    for (const lane of [0, 1]) {
      for (let i = 0; i <= samples; i++) {
        const fraction = samples ? i / samples : 0;
        const at = [a.x + lane + .6 + (b.x - a.x) * fraction, a.y, a.z + .5 + (b.z - a.z) * fraction];
        assert.equal(collides(restored, ...orient(at)), false, `${from} to ${to} blocked at ${at}`);
        levelBodySamples++;
      }
    }
  }
  let stairBodySamples = 0;
  for (const run of fortification.stairRuns) {
    for (let i = 0; i < run.rise; i++) {
      const z = run.firstZ + i;
      const y = 1 + i;
      for (let x = run.x; x < run.x + run.width; x++) {
        const waypoints = [
          [x + .5, y, z - .31], [x + .5, y + .5, z - .31], [x + .5, y + .5, z + .19],
          [x + .5, y + 1, z + .19], [x + .5, y + 1, z + .69],
        ];
        if (i === run.rise - 1) waypoints.push([x + .5, y + 1, z + 1.5]);
        for (const [segment, end] of waypoints.slice(1).entries()) {
          const start = waypoints[segment];
          for (let t = 0; t <= 10; t++) {
            const at = start.map((value, axis) => value + (end[axis] - value) * t / 10);
            assert.equal(collides(restored, ...orient(at)), false, `Native stair blocked at ${at}`);
            stairBodySamples++;
          }
        }
      }
    }
  }

  for (const at of gatePanels) assert.ok(restored.updatePack2State(...at, { ...restored.getPack2State(...at), open: false }));
  const closedSnapshot = restored.pack2Snapshot();
  const closed = mount(validatePack2Snapshot(structuredClone(closedSnapshot), restored.base));
  closed.manual14Layer.restore(structuredClone(snapshot.manual14));
  let sealedGateSamples = 0;
  for (const gateX of fortification.gateIndices) {
    for (let height = 0; height <= 1.25; height += .25) {
      for (let x = gateX + .29; x <= gateX + 1.72; x += .04) {
        assert.equal(collides(closed, ...orient([x, 1 + height, 6.5])), true);
        sealedGateSamples++;
      }
    }
  }
  for (const at of gatePanels) assert.ok(closed.updatePack2State(...at, { ...closed.getPack2State(...at), open: true }));
  assert.deepEqual(closed.pack2Snapshot(), snapshot.sidecar);
  assert.deepEqual(closed.manual14Layer.snapshot(), snapshot.manual14);

  return {
    canonicalId: blueprint.id, version: digest(blueprint), origin, turns,
    authoredCells: placements.length, baseEdits: snapshot.base.edits.length, pack2Stairs: stairCells.length,
    pack4Fixtures: lanterns.length, nativeGatePanels: gatePanels.length,
    levelRoutes: levelRoutes.length, levelBodySamples, stairRuns: fortification.stairRuns.length,
    stairBodySamples, sealedGateSamples,
    openSnapshotSha256: digest(snapshot), closedPack2Sha256: digest(closedSnapshot),
  };
}

function checkMeshAndStreaming(blueprint, world, restored, columns, positions, gates, snapshot) {
  const owner = ([x, y, z]) => [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)];
  const owners = new Map(columns.map(at => {
    const item = owner(at);
    return [runtimeMeshKey(...item), item];
  }));
  const water = new Float32Array();
  const bytes = new Map();
  const meshHash = createHash('sha256');
  for (const [key, item] of owners) {
    const before = meshChunk(world, ...item);
    const after = meshChunk(restored, ...item);
    assert.deepEqual(after, before);
    bytes.set(key, validateUpperSectionGeometry(after, water));
    meshHash.update(key).update(Buffer.from(after.buffer, after.byteOffset, after.byteLength));
  }

  let maxPlannedOwners = 0;
  let maxNonemptyOwners = 0;
  let maxResidentBytes = 0;
  function viewPlan([x, feet, z]) {
    const viewer = { x, feet, z };
    const plan = planHeightStream(restored, viewer, []);
    const keys = new Set(plan.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
    for (const region of physicalBodyRegions(viewer)) assert.ok(keys.has(region.key));
    return { plan, keys };
  }
  for (const position of positions) {
    const { plan, keys } = viewPlan(position);
    const nonempty = plan.filter(entry => entry.occupied).length;
    const residentBytes = Array.from(keys).reduce((total, key) => total + (bytes.get(key) ?? 0), 0);
    assert.ok(plan.length <= 25 && nonempty <= UPPER_GPU_OWNERS && residentBytes <= UPPER_RESIDENT_BYTES);
    maxPlannedOwners = Math.max(maxPlannedOwners, plan.length);
    maxNonemptyOwners = Math.max(maxNonemptyOwners, nonempty);
    maxResidentBytes = Math.max(maxResidentBytes, residentBytes);
  }

  const gateReplacements = [];
  for (const { openingId, viewer, panels } of gates) {
    const affectedOwners = new Map();
    for (const at of panels) {
      const item = owner(at);
      const key = runtimeMeshKey(...item);
      if (!affectedOwners.has(key)) affectedOwners.set(key, { item, open: meshChunk(restored, ...item) });
    }
    const resident = new Map();
    for (const { cx, cz, section } of viewPlan(viewer).plan) {
      const key = runtimeMeshKey(cx, cz, section);
      resident.set(key, { section, count: (bytes.get(key) ?? 0) / 36, waterCount: 0 });
    }
    for (const at of panels) assert.ok(restored.updatePack2State(...at, { ...restored.getPack2State(...at), open: false }));
    const batch = [];
    for (const [key, { item, open }] of affectedOwners) {
      assert.ok(resident.has(key), 'The viewed gate mesh must already be resident');
      const vertices = meshChunk(restored, ...item);
      assert.notDeepEqual(vertices, open);
      batch.push({ key, section: item[2], vertices, water });
    }
    const budget = admitUpperGpuBatch(resident, batch);
    for (const at of panels) assert.ok(restored.updatePack2State(...at, { ...restored.getPack2State(...at), open: true }));
    for (const { item, open } of affectedOwners.values()) assert.deepEqual(meshChunk(restored, ...item), open);
    gateReplacements.push({ openingId, replacedOwners: affectedOwners.size, budget });
  }
  assert.deepEqual(restored.pack2Snapshot(), snapshot);
  return {
    canonicalId: blueprint.id, version: digest(blueprint),
    checkedMeshOwners: owners.size, maximumSectionBytes: Math.max(...bytes.values()), meshSha256: meshHash.digest('hex'),
    sampledStreamPositions: positions.length, maxPlannedOwners, maxNonemptyOwners, maxResidentBytes,
    gateReplacements,
  };
}

const panelAssemblies = process.argv.includes('--panel-assemblies');
const auditMeshes = process.argv.includes('--mesh');
if (auditMeshes && !panelAssemblies) throw new Error('--mesh requires --panel-assemblies');
const rows = panelAssemblies
  ? [audit(buildDuneclaspPanelGateWall(), 0, auditMeshes), audit(buildAlderrootPanelGateWall(), 1, auditMeshes)]
  : [audit(buildDuneclaspFreightCircuit(), 0), audit(buildAlderrootGreenwall(), 1)];
const output = auditMeshes ? {
  scope: 'Native wall and Pack2 section meshes before and after synthetic-elevation save replay, actual stream planning, and the budgeted replacement of affected gate meshes. Manual14 fixtures use separate renderer ownership.',
  rows,
} : {
  scope: panelAssemblies
    ? 'Full authored panel-assembly versions in isolated native worlds at a synthetic elevation. Every Pack2 panel and both gate states survive save replay.'
    : 'Full authored geometry in two isolated native worlds at a synthetic elevation. Temporary six-panel Pack2 gates use preserved threshold coordinates. Open and closed state survives replay.',
  remaining: ['Natural siting and bearing', 'Live streaming', 'Grouped gate interaction', 'Final visual and device acceptance'],
  rows: panelAssemblies ? rows.map(replay => ({ canonicalId: replay.canonicalId, version: replay.version, replay })) : rows,
};
const filename = auditMeshes ? 'large-city-wall-mesh-stream' : panelAssemblies ? 'large-city-wall-panel-native' : 'large-city-wall-full-native';
const target = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
const text = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(text, await readFile(target, 'utf8'));
else await writeFile(target, text);
for (const row of rows) {
  console.log(auditMeshes ? `${row.canonicalId}: verified ${row.checkedMeshOwners} native mesh owners`
    : `${row.canonicalId}: restored all ${row.authoredCells} cells and verified native stair, level and gate collision`);
}
