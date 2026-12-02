import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManual14Layer } from '../../src/builder-assets/manual14-layer.mjs';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { buildAlderrootGreenwall, buildDuneclaspFreightCircuit } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { buildAlderrootPanelGateWall, buildDuneclaspPanelGateWall } from '../../src/building-pool/unified/large-city-wall-panel-gates.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { BLOCK, CHUNK_SIZE, VoxelWorld, chunkWindow, collides, meshChunk } from '../../src/voxel.mjs';
import { physicalBodyRegions, runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { admitUpperGpuBatch, UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { FourRegionWorld, M7_ENVIRONMENT_GENERATOR, fourRegionProfile, restoreFourRegionWorld }
  from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { biome130Block, isBiome130BlockId } from '../../src/biome130-registry.mjs';
import { environmentGround } from '../../src/environment-ground.mjs';
import { WORLD_MAX_Y, sectionChunkRadius, sectionWindow, surfaceOpeningNearby } from '../../src/depth.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const baseMaterials = new Map([['builtin:stone', BLOCK.STONE], ['builtin:wood', BLOCK.WOOD]]);
const testOrigin = [1024, 80, 1024];
const mount = world => {
  world.manual14Layer = createManual14Layer(world);
  world.manual14Collision = box => world.manual14Layer.collision(box);
  return world;
};

function checkRoute(world, waypoints) {
  for (const [segment, end] of waypoints.slice(1).entries()) {
    const begin = waypoints[segment];
    for (let sample = 0; sample <= 10; sample++) {
      const point = begin.map((value, axis) => value + (end[axis] - value) * sample / 10);
      assert.equal(collides(world, ...point), false, `Blocked route at ${point}`);
    }
  }
  return 11 * (waypoints.length - 1);
}

function audit(blueprint, turns, auditMeshes, site = null) {
  const { width, depth } = blueprint.envelope;
  const { navigation, fortification } = blueprint;
  const origin = site?.origin ?? testOrigin;
  const [ox, oy, oz] = origin;
  function orient([x, y, z], cell = 0) {
    switch (turns) {
      case 1: return [ox + depth - cell - z, oy + y, oz + x];
      case 2: return [ox + width - cell - x, oy + y, oz + depth - cell - z];
      case 3: return [ox + z, oy + y, oz + width - cell - x];
      default: return [ox + x, oy + y, oz + z];
    }
  }
  const terrain = site ? stageNaturalWallSite(blueprint, orient, site) : null;
  const world = mount(new Pack2LiveWorld(terrain?.staged ?? new VoxelWorld(179)));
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
  const fillCells = (terrain?.foundationFill ?? 0) + (terrain?.approachFill ?? 0);
  assert.equal(snapshot.base.edits.length + stairCells.length + lanterns.length, placements.length + fillCells);
  assert.equal(snapshot.sidecar.cells.length, stairCells.length + gatePanels.length);
  const base = structuredClone(snapshot.base);
  const restoredBase = site ? restoreFourRegionWorld(base, site.profile) : VoxelWorld.restore(base);
  const restored = mount(validatePack2Snapshot(structuredClone(snapshot.sidecar), restoredBase));
  restored.manual14Layer.restore(structuredClone(snapshot.manual14));
  assert.deepEqual(restored.save(), snapshot.base);
  assert.deepEqual(restored.pack2Snapshot(), snapshot.sidecar);
  assert.deepEqual(restored.manual14Layer.snapshot(), snapshot.manual14);
  let approachBodySamples = 0;
  for (const { threshold, lane } of terrain?.approaches ?? []) {
    for (const [x, feet, z] of lane) {
      assert.equal(collides(restored, x + .5, feet, z + .5), false);
      assert.equal(collides(restored, x + .5, feet - .1, z + .5), true);
    }
    const path = [threshold, ...lane].map(([x, feet, z]) => [x + .5, feet, z + .5]);
    for (const [index, end] of path.slice(1).entries()) {
      const begin = path[index];
      const top = Math.max(begin[1], end[1]);
      const steps = [begin, [begin[0], top, begin[2]], [end[0], top, end[2]], end];
      approachBodySamples += checkRoute(restored, steps);
    }
  }

  const nodes = new Map(navigation.nodes.map(row => [row.id, row]));
  if (auditMeshes) {
    const columns = placements.map(([x, y, z]) => orient([x, y, z], 1));
    const viewPositions = navigation.nodes.map(({ x, y, z }) => orient([x + .6, y, z + .5]));
    for (const { lane } of terrain?.approaches ?? []) {
      for (const [x, y, z] of lane) {
        columns.push([x, y - 1, z]);
        viewPositions.push([x + .5, y, z + .5]);
      }
    }
    const gatePositions = assemblies.map(({ openingId, cells }) => {
      const { x, y, z } = nodes.get(openingId);
      return { openingId, viewer: orient([x + .6, y, z + .5]), panels: cells.map(cell => orient(cell, 1)) };
    });
    return checkMeshAndStreaming(blueprint, world, restored, columns, viewPositions, gatePositions, snapshot.sidecar, site);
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
        stairBodySamples += checkRoute(restored, waypoints.map(at => orient(at)));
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
    ...(terrain ? {
      terrain: {
        profile: site.profile, contactColumns: terrain.contactColumns, foundationFill: terrain.foundationFill,
        maximumFillDepth: terrain.maximumFillDepth, approachFill: terrain.approachFill, approaches: terrain.approaches,
        approachBodySamples,
      },
    } : {}),
  };
}

function stageNaturalWallSite(blueprint, orient, site) {
  const natural = new FourRegionWorld(site.profile.seed, site.profile);
  const baseline = natural.save();
  assert.equal(baseline.edits.length, 0);
  const staged = restoreFourRegionWorld(baseline, site.profile);
  function bearingTop(x, z) {
    assert.equal(v6BiomeAt(x, z, natural.seed)?.name, blueprint.biome);
    for (let y = WORLD_MAX_Y; y >= -4; y--) {
      const id = natural.get(x, y, z);
      if (id === BLOCK.AIR) continue;
      const bearing = isBiome130BlockId(id) ? biome130Block(id).solid
        : environmentGround(id) || [BLOCK.STONE, BLOCK.DIRT, BLOCK.GRASS].includes(id);
      assert.ok(bearing && collides(natural, x + .5, y + .9, z + .5), `Unsupported wall contact at ${x},${y},${z}`);
      return y;
    }
    throw new Error(`Missing bearing terrain at ${x},${z}`);
  }
  function fill(x, z, bottom, top) {
    assert.ok(top >= bottom);
    for (let y = bottom; y < top; y++) {
      assert.equal(staged.get(x, y, z), BLOCK.AIR);
      assert.ok(staged.set(x, y, z, BLOCK.STONE));
    }
    return top - bottom;
  }
  let foundationFill = 0;
  let maximumFillDepth = 0;
  const contacts = blueprint.modules.find(group => group.role === 'foundation').cells;
  for (const [x, y, z] of contacts) {
    const [wx, baseY, wz] = orient([x, y, z], 1);
    const depth = fill(wx, wz, bearingTop(wx, wz) + 1, baseY);
    foundationFill += depth;
    maximumFillDepth = Math.max(maximumFillDepth, depth);
  }
  const approaches = [];
  let approachFill = 0;
  for (const gate of blueprint.openings) {
    for (let x = gate.x; x < gate.x + gate.width; x++) {
      const lane = [];
      const entryY = site.origin[1] + gate.y;
      const threshold = orient([x, gate.y, gate.z], 1);
      let lastFeet = entryY;
      for (let offset = 1; offset <= 10; offset++) {
        const [wx, , wz] = orient([x, 0, gate.z - offset], 1);
        const naturalFeet = bearingTop(wx, wz) + 1;
        const feet = Math.max(naturalFeet, entryY - offset);
        approachFill += fill(wx, wz, naturalFeet, feet);
        assert.ok(Math.abs(feet - lastFeet) <= 1);
        lane.push([wx, feet, wz]);
        lastFeet = feet;
      }
      approaches.push({ openingId: gate.id, threshold, lane });
    }
  }
  assert.deepEqual(natural.save(), baseline);
  assert.equal(staged.save().edits.length, foundationFill + approachFill);
  assert.equal(foundationFill, site.foundationFill);
  assert.equal(approachFill, site.approachFill);
  return { staged, foundationFill, maximumFillDepth, approachFill, approaches, contactColumns: contacts.length };
}

function checkMeshAndStreaming(blueprint, world, restored, columns, positions, gates, snapshot, site) {
  const owner = ([x, y, z]) => [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)];
  const owners = new Map(columns.map(at => {
    const item = owner(at);
    return [runtimeMeshKey(...item), item];
  }));
  const empty = new Float32Array();
  function append(base, extra) {
    if (!extra.length) return base;
    const combined = new Float32Array(base.length + extra.length);
    combined.set(base);
    combined.set(extra, base.length);
    return combined;
  }
  function sectionMesh(host, item) {
    const solid = meshChunk(host, ...item);
    if (!site) return { vertices: solid, water: empty };
    const manual = meshManual14Chunk(host.manual14Layer, ...item);
    return {
      vertices: append(solid, manual.opaque),
      water: append(pack2WaterSectionVertices(host, ...item), manual.transparent),
    };
  }
  const bytes = new Map();
  const waterBytes = new Map();
  const meshHash = createHash('sha256');
  for (const [key, item] of owners) {
    const before = sectionMesh(world, item);
    const after = sectionMesh(restored, item);
    assert.deepEqual(after, before);
    const { vertices, water } = after;
    bytes.set(key, item[2] > 0 ? validateUpperSectionGeometry(vertices, water) : vertices.byteLength + water.byteLength);
    waterBytes.set(key, water.byteLength);
    meshHash.update(key);
    for (const mesh of [vertices, water]) meshHash.update(Buffer.from(mesh.buffer, mesh.byteOffset, mesh.byteLength));
  }

  let maxPlannedOwners = 0;
  let maxNonemptyOwners = 0;
  let maxResidentBytes = 0;
  function viewPlan([x, feet, z]) {
    const viewer = { x, feet, z };
    const sections = site ? sectionWindow(feet, surfaceOpeningNearby(restored, x, z)) : [];
    const legacy = sections.flatMap(section =>
      chunkWindow(x, z, sectionChunkRadius(section, sections[0])).map(chunk => ({ ...chunk, section })));
    const plan = planHeightStream(restored, viewer, legacy);
    const keys = new Set(plan.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
    for (const region of physicalBodyRegions(viewer)) assert.ok(keys.has(region.key));
    return plan;
  }
  for (const position of positions) {
    const plan = viewPlan(position);
    const upper = plan.filter(entry => entry.section > 0);
    const nonempty = upper.filter(entry => entry.occupied).length;
    const residentBytes = upper.reduce((total, { cx, cz, section }) =>
      total + (bytes.get(runtimeMeshKey(cx, cz, section)) ?? 0), 0);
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
      if (!affectedOwners.has(key)) affectedOwners.set(key, { item, open: sectionMesh(restored, item) });
    }
    const resident = new Map();
    for (const { cx, cz, section } of viewPlan(viewer)) {
      const key = runtimeMeshKey(cx, cz, section);
      const transparent = waterBytes.get(key) ?? 0;
      resident.set(key, { section, count: ((bytes.get(key) ?? 0) - transparent) / 36, waterCount: transparent / 36 });
    }
    for (const at of panels) assert.ok(restored.updatePack2State(...at, { ...restored.getPack2State(...at), open: false }));
    const batch = [];
    for (const [key, { item, open }] of affectedOwners) {
      assert.ok(resident.has(key), 'The viewed gate mesh must already be resident');
      const { vertices, water } = sectionMesh(restored, item);
      assert.notDeepEqual(vertices, open.vertices);
      assert.deepEqual(water, open.water);
      batch.push({ key, section: item[2], vertices, water });
    }
    const budget = admitUpperGpuBatch(resident, batch);
    for (const at of panels) assert.ok(restored.updatePack2State(...at, { ...restored.getPack2State(...at), open: true }));
    for (const { item, open } of affectedOwners.values()) assert.deepEqual(sectionMesh(restored, item), open);
    gateReplacements.push({
      openingId, replacedOwners: affectedOwners.size, budget,
      ...(site ? { replacementSectionBytes: batch.map(({ key, vertices, water }) => [key, vertices.byteLength + water.byteLength]) } : {}),
    });
  }
  assert.deepEqual(restored.pack2Snapshot(), snapshot);
  return {
    canonicalId: blueprint.id, version: digest(blueprint),
    checkedMeshOwners: owners.size, maximumSectionBytes: Math.max(...bytes.values()), meshSha256: meshHash.digest('hex'),
    sampledStreamPositions: positions.length, maxPlannedOwners, maxNonemptyOwners, maxResidentBytes,
    gateReplacements,
    ...(site ? {
      profile: site.profile, origin: site.origin,
      legacyMeshOwners: [...owners.values()].filter(([, , section]) => section <= 0).length,
      maximumUpperMeshBytes: Math.max(...[...owners].filter(([, [, , section]]) => section > 0).map(([key]) => bytes.get(key))),
    } : {}),
  };
}

const panelAssemblies = process.argv.includes('--panel-assemblies');
const auditMeshes = process.argv.includes('--mesh');
const naturalSite = process.argv.includes('--natural');
if (auditMeshes && !panelAssemblies) throw new Error('--mesh requires --panel-assemblies');
if (naturalSite && !panelAssemblies) throw new Error('--natural requires --panel-assemblies');
const rows = naturalSite ? [audit(buildDuneclaspPanelGateWall(), 2, auditMeshes, {
  origin: [-674, 15, -1190], profile: fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR),
  foundationFill: 68_834, approachFill: 99,
})] : panelAssemblies
  ? [audit(buildDuneclaspPanelGateWall(), 0, auditMeshes), audit(buildAlderrootPanelGateWall(), 1, auditMeshes)]
  : [audit(buildDuneclaspFreightCircuit(), 0), audit(buildAlderrootGreenwall(), 1)];
const output = naturalSite && auditMeshes ? {
  scope: 'Exact wall, Pack2 and Manual14 meshes before and after isolated V7 desert fixture reload, including native terrain and water, stream selection and both gate replacements.',
  rows,
} : naturalSite ? {
  scope: 'Isolated full Duneclasp wall on generated V7 desert terrain using bearing fill and no cuts. Native save replay covers occupied cells, both gate states and the slope-adjusted approaches.',
  rows,
} : auditMeshes ? {
  scope: 'Native wall and Pack2 section meshes before and after synthetic-elevation save replay, actual stream planning, and the budgeted replacement of affected gate meshes. Manual14 fixtures use separate renderer ownership.',
  rows,
} : {
  scope: panelAssemblies
    ? 'Full authored panel-assembly versions in isolated native worlds at a synthetic elevation. Every Pack2 panel and both gate states survive save replay.'
    : 'Full authored geometry in two isolated native worlds at a synthetic elevation. Temporary six-panel Pack2 gates use preserved threshold coordinates. Open and closed state survives replay.',
  remaining: ['Natural siting and bearing', 'Live streaming', 'Grouped gate interaction', 'Final visual and device acceptance'],
  rows: panelAssemblies ? rows.map(replay => ({ canonicalId: replay.canonicalId, version: replay.version, replay })) : rows,
};
const filename = naturalSite ? (auditMeshes ? 'duneclasp-natural-wall-mesh-stream' : 'duneclasp-natural-wall-site') :
  auditMeshes ? 'large-city-wall-mesh-stream' : panelAssemblies ? 'large-city-wall-panel-native' : 'large-city-wall-full-native';
const target = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
const text = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(text, await readFile(target, 'utf8'));
else await writeFile(target, text);
for (const row of rows) {
  console.log(auditMeshes ? `${row.canonicalId}: verified ${row.checkedMeshOwners} native mesh owners`
    : `${row.canonicalId}: restored all ${row.authoredCells} cells and verified native stair, level and gate collision`);
}
