import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { deriveOriginalWallGateContract } from '../../src/civilization/original-wall-gate-assemblies.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openWallGateActuator } from '../../src/civilization/wall-gate-actuator.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, collides } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, mode] = process.argv.slice(2);
const grouped = mode === '--grouped-controls' || mode === '--grouped-all';
assert.ok(builder && output && (mode === undefined || mode === '--small-controls' || grouped),
  'Pass a pinned Builder checkout and a new report path. Use --small-controls or --grouped-controls for one wall per biome, or --grouped-all for all original assemblies.');
const started = performance.now();
const { inherited, sources, git, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const small = mode === '--small-controls' || mode === '--grouped-controls';
const originals = inherited.query({ category: 'city-wall' });
const entries = small ? originals.filter(entry => entry.canonicalId.endsWith(':small:1')) : originals;
assert.equal(entries.length, small ? 5 : 45);
const digest = value => createHash('sha256').update(value).digest('hex');
const results = [];
for (const { canonicalId, sourceVersion } of entries) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  const source = sources.get(canonicalId);
  assert.equal(source?.version, sourceVersion);
  assert.equal(source.sourceBlob, git('rev-parse', builderHead + ':' + source.sourcePath));
  const before = digest(JSON.stringify(blueprint));
  assert.equal(before, sourceVersion);
  if (blueprint.gateAssemblies) {
    assert.equal(deriveOriginalWallGateContract(blueprint), null);
    results.push({ canonicalId, sourceVersion, state: 'existing-authored-assembly', assemblies: blueprint.gateAssemblies.length });
    continue;
  }
  const contract = deriveOriginalWallGateContract(blueprint);
  if (!contract) {
    results.push({ canonicalId, sourceVersion, state: 'unsupported-original-clearance-or-backing' });
    continue;
  }
  assert.equal(digest(JSON.stringify(blueprint)), before);
  const checks = [0, 1, 2, 3].map(turns => verifyRotatedPassage(blueprint, contract, turns));
  results.push({ canonicalId, sourceVersion, state: 'native-gate-geometry', ...contract, checks });
  console.error(canonicalId + ' authenticated in four native rotations');
}
const native = results.filter(row => row.state === 'native-gate-geometry');
const operationChecks = native.flatMap(row => row.checks).flatMap(check => check.actuatorChecks ?? []);
const measurements = { geometryReads: results.length, groupedTraversals: operationChecks.length,
  elapsedMs: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify({ builderHead, builderTree, originals: results.length,
  matched: native.length, receivingAssemblies: native.length * 2, measurements, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ originals: results.length, matched: native.length,
  receivingAssemblies: native.length * 2, authored: results.filter(row => row.state === 'existing-authored-assembly').length,
  ...measurements }));

function verifyRotatedPassage(blueprint, { assemblies, supports, surfaceFeet }, turns) {
  const origin = [0, 10, 0];
  const { width, depth } = blueprint.envelope;
  const { x, y } = blueprint.openings.find(opening => opening.id === 'outer-gate');
  const point = tradePlacementTransform({ extents: { x: width, z: depth } }, { origin, turns });
  const at = ([px, py, pz]) => point([px + .5, py, pz + .5], 0).map(Math.floor);
  const freshPad = () => {
    const world = new VoxelWorld(179);
    world.legacyBlockAt = (_x, py, _z) => py < origin[1] + 1 ? BLOCK.STONE : BLOCK.AIR;
    return world;
  };
  const bytes = new Map();
  const storage = { getItem: key => bytes.get(key) ?? null,
    setItem: (key, value) => bytes.set(key, String(value)), removeItem: key => bytes.delete(key) };
  const world = new Pack2LiveWorld(freshPad());
  const options = { allowCompactPack1: true };
  const { manual14 } = mountSettlementConstruction(world, storage, options);
  const approach = [-1, 6].flatMap(z => supports.filter(({ at }) => at[2] === 0)
    .map(({ at: [x, y], asset }) => ({ at: [x, y, z], asset })));
  const manual = [];
  for (const support of [...supports, ...approach]) {
    const cell = at(support.at), { asset } = support;
    if (asset === 'builtin:stone' || asset === 'builtin:wood') assert.ok(world.set(...cell, asset === 'builtin:stone' ? BLOCK.STONE : BLOCK.WOOD));
    else {
      const shape = resolveManualFivePackAsset(asset, { orientation: asset === 'pack2:013' ? 0 : turns });
      if (shape.sourcePack === 2) assert.ok(world.placePack2(...cell, shape.numericId, { rotation: shape.orientation }));
      else manual.push({ at: cell, asset, numericId: shape.numericId, orientation: shape.orientation, variant: shape.variant });
    }
  }
  if (manual.length) {
    const placed = manual14.placeMany(manual);
    assert.ok(placed.ok, JSON.stringify({ id: blueprint.id, turns, ...placed }));
  }
  const doorId = 67;
  for (const assembly of assemblies) for (const local of assembly.cells) {
    assert.ok(world.placePack2(...at(local), doorId, { rotation: (assembly.orientation + turns) % 4, open: true }));
  }
  const opened = world.pack2Snapshot();
  const coldBase = () => {
    const base = freshPad();
    for (const [x, y, z, id] of world.save().edits) assert.ok(base.set(x, y, z, id));
    return base;
  };
  const moving = new Pack2LiveWorld(coldBase(), opened.cells);
  mountSettlementConstruction(moving, storage, options);
  assert.deepEqual(moving.pack2Snapshot(), opened);
  const crossings = [];
  for (let lane = 0; lane < 3; lane++) {
    const route = [[.64, -.5], [.64, .5], [.58, 1.5], [.51, 2.5], [.44, 3.5], [.36, 4.5], [.36, 5.5], [.36, 6.5]]
      .map(([dx, z]) => point([x + lane + dx, surfaceFeet, z], 0))
      .map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = traverseRetainedDescent(moving, route), reverse = traverseRetainedDescent(moving, route.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ id: blueprint.id, turns, lane, forward, reverse }));
    crossings.push([forward.frames, reverse.frames]);
  }
  const actuatorChecks = [];
  if (grouped) {
    assert.ok(savePack2LiveWorld(storage, moving).ok);
    const groups = assemblies.map(assembly => ({
      cells: assembly.cells.map(at), rotation: (assembly.orientation + turns) % 4,
    }));
    const owner = openWallGateActuator(groups, (live, saved) => live === moving && saved === storage);
    const rebuilt = [];
    for (const group of groups) {
      const selected = group.cells[0], [x, , z] = selected;
      const before = moving.pack2Snapshot();
      const port = { world: moving, storage, isCurrent: () => true, rebuild: cells => rebuilt.push(cells) };
      const occupant = { x: x + .5, feet: origin[1] + surfaceFeet, z: z + .5, radius: .28, height: 1.78 };
      const denied = owner.toggle(selected, { ...port, occupants: [occupant] });
      assert.match(denied.reason, /occupant/);
      assert.deepEqual(moving.pack2Snapshot(), before);
      assert.deepEqual(owner.toggle(selected, { ...port, occupants: [] }), { ok: true, open: false });
      assert.deepEqual(rebuilt.at(-1), group.cells);
      assert.deepEqual(loadPack2LiveWorld(storage, coldBase()).world.pack2Snapshot(), moving.pack2Snapshot());
      const closed = moving.pack2Snapshot();
      assert.deepEqual(owner.toggle(group.cells.at(-1), { ...port, occupants: [] }), { ok: true, open: true });
      assert.deepEqual(rebuilt.at(-1), group.cells);
      assert.deepEqual(moving.pack2Snapshot(), before);
      assert.deepEqual(loadPack2LiveWorld(storage, coldBase()).world.pack2Snapshot(), before);
      assert.deepEqual(owner.toggle(selected, { ...port, occupants: [] }), { ok: true, open: false });
      assert.deepEqual(moving.pack2Snapshot(), closed);
      actuatorChecks.push({ panels: group.cells.length, occupantRefused: true, reopenedFromOtherPanel: true, coldExact: true });
    }
  } else {
    for (const assembly of assemblies) for (const local of assembly.cells) {
      assert.ok(moving.updatePack2State(...at(local), { rotation: (assembly.orientation + turns) % 4, open: false }));
    }
  }
  const closed = moving.pack2Snapshot();
  const cold = new Pack2LiveWorld(coldBase(), closed.cells);
  mountSettlementConstruction(cold, storage, options);
  assert.deepEqual(cold.pack2Snapshot(), closed);
  for (const assembly of assemblies) for (const [px, , pz] of assembly.cells.filter(cell => cell[1] === y)) {
    assert.ok(collides(cold, ...point([px + .5, surfaceFeet, pz + .5], 0)));
  }
  return { turns, crossings, openPanels: opened.cells.filter(cell => cell[3] === doorId).length,
    coldClosedPanels: closed.cells.filter(cell => cell[3] === doorId).length,
    ...(grouped ? { actuatorChecks } : {}) };
}
