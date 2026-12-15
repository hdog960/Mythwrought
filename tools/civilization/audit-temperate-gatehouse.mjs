import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManual14Layer, MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { fingerprintManual14Rows, manual14ExpandedKeys, openManual14ExpandedStore, prepareManual14Expansion }
  from '../../src/builder-assets/manual14-expanded-store.mjs';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { createPack3RuntimeStage, PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, collides, VoxelWorld } from '../../src/voxel.mjs';
import { validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { mountSettlementConstruction, originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, mode, output, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length && (!mode || ['--expanded', '--prepare-expanded'].includes(mode) && output),
  'Pass the pinned Builder checkout, optionally --expanded FRESH_REPORT.json or --prepare-expanded FRESH_REPORT.json');
const id = 'r3:gatehouse:temperate:small:1';
const version = '012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1';
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const { blueprint, foundations, entrances, fixture } = await inherited.inspectPlacementSource(id, version);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(digest(blueprint), version);
assert.equal(fixture, null);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version }), null);

const source = blueprint.modules.flatMap(group => group.cells);
assert.equal(new Set(source.map(([x, y, z]) => [x, y, z].join(','))).size, source.length);
const assets = new Map([...new Set(source.map(cell => cell[3]))].filter(asset => asset !== 'builtin:stone')
  .map(asset => [asset, resolveManualFivePackAsset(asset)]));
const ownerCounts = { base: 0, manual14: 0, pack2: 0, pack3: 0 };
function owner(asset) {
  if (asset === 'builtin:stone') return 'base';
  const { sourcePack } = assets.get(asset);
  if (sourcePack === 1 || sourcePack === 4) return 'manual14';
  assert.ok(sourcePack === 2 || sourcePack === 3);
  return sourcePack === 2 ? 'pack2' : 'pack3';
}
for (const [, , , asset] of source) ownerCounts[owner(asset)]++;
assert.equal(ownerCounts.base, foundations.length);
assert.ok(ownerCounts.manual14 > MANUAL14_MAX_CELLS && ownerCounts.pack3 < PACK3_RUNTIME_LIMIT);

// The original opening x coordinate is its first column, and its width
// extends toward positive x. Verify that source interval directly.
const south = entrances.find(entry => entry.facing === 'south');
const north = entrances.find(entry => entry.facing === 'north');
assert.ok(south && north && south.width === north.width && south.at[0] === north.at[0] && south.at[1] === north.at[1]);
const lanes = Array.from({ length: north.width }, (_, i) => north.at[0] + i);
const origin = mode ? [12, 17, 12] : [256, 80, 256];
const point = ([x, y, z]) => [origin[0] + x, origin[1] + y, origin[2] + z];
const manualRow = ([x, y, z, asset]) => {
  const shape = assets.get(asset);
  return { at: point([x, y, z]), asset, numericId: shape.numericId, sourcePack: shape.sourcePack,
    orientation: shape.orientation, ...(shape.sourcePack === 1 ? { variant: shape.variant } : {}), shape };
};
if (mode) {
  await auditExpanded(mode === '--prepare-expanded');
  process.exit(process.exitCode ?? 0);
}
const fullCrossSection = source.filter(([x, , , asset]) =>
  x >= lanes[0] - 1 && x <= lanes.at(-1) + 1 && owner(asset) === 'manual14').map(manualRow);
let sectionRefusal;
assert.throws(() => validateManual14ChunkBudgets(fullCrossSection), error => {
  sectionRefusal = error.message;
  return /Manual 1\/4 pre-save GPU chunk vertex budget exceeded/.test(sectionRefusal);
});
const stage = world => {
  const pack3 = createPack3RuntimeStage(world, { worldId: id });
  world.pack3Runtime = pack3;
  const manual = createManual14Layer(world);
  world.manual14Layer = manual;
  world.manual14Collision = manual.collision;
  return { world, pack3, manual };
};
const snapshot = model => ({ base: model.world.save(), pack2: model.world.pack2Snapshot(),
  manual14: model.manual.snapshot(), pack3: model.pack3.serialize() });
function reopenLane(cells) {
  const assembled = stage(new Pack2LiveWorld(new VoxelWorld(2026)));
  const manualRows = [], pack3Rows = [];
  for (const cell of cells) {
    const [x, y, z, asset] = cell;
    const at = point([x, y, z]), shape = assets.get(asset);
    assert.equal(assembled.world.get(...at), BLOCK.AIR);
    switch (owner(asset)) {
      case 'base':
        assert.ok(assembled.world.set(...at, BLOCK.STONE));
        break;
      case 'pack2':
        assert.ok(assembled.world.placePack2(...at, shape.numericId, { rotation: shape.orientation }));
        break;
      case 'manual14':
        manualRows.push(manualRow(cell));
        break;
      case 'pack3':
        pack3Rows.push({ at, asset, orientation: shape.orientation });
        break;
    }
  }
  assert.equal(assembled.manual.placeMany(manualRows), manualRows.length);
  if (pack3Rows.length) assembled.pack3.placeMany(pack3Rows);
  const first = snapshot(assembled);
  const restored = stage(validatePack2Snapshot(first.pack2, VoxelWorld.restore(first.base)));
  restored.manual.restore(first.manual14);
  restored.pack3.restore(first.pack3);
  assert.deepEqual(snapshot(restored), first);
  return { restored, first };
}
const floor = assets.get('pack1:007').collisionBoxes[0][4];
const routes = [];
for (const x of lanes) {
  // A centered native player stays within this source column. Include
  // the foundation, floor and every original cell in the aperture height.
  const cells = source.filter(([cx, y]) => cx === x && y < north.at[1] + north.height);
  const { restored, first } = reopenLane(cells);
  const route = Array.from({ length: south.at[2] - north.at[2] + 1 }, (_, step) => ({
    x: origin[0] + x, z: origin[2] + north.at[2] + step, feet: origin[1] + north.at[1] - 1 + floor,
  }));
  const northToSouth = traverseRetainedDescent(restored.world, route);
  const southToNorth = traverseRetainedDescent(restored.world, route.toReversed());
  assert.ok(northToSouth.ok && southToNorth.ok, JSON.stringify({ x, northToSouth, southToNorth }));
  assert.deepEqual(snapshot(restored), first);
  routes.push({ localX: x, positions: route.length, sourceCells: cells.length, northToSouth, southToNorth,
    exactReopen: true, snapshotSha256: digest(first) });
}
const baseNode = blueprint.navigation.nodes.find(node => node.id === 'base');
const landing = blueprint.navigation.nodes.find(node => node.id === 'landing');
const stairNodes = blueprint.navigation.nodes.filter(node => node.id.startsWith('step-'));
assert.ok(baseNode && landing && stairNodes.length && landing.x === baseNode.x && stairNodes.every((node, index) =>
  node.x === baseNode.x && node.z === baseNode.z + 1 + index && node.y === baseNode.y + index));
const stairCells = source.filter(([x, , z]) => x === baseNode.x && z >= baseNode.z && z <= landing.z);
let stairRefusal;
assert.throws(() => reopenLane(stairCells), error => {
  stairRefusal = error.message;
  return /Manual 1\/4 pre-save GPU chunk vertex budget exceeded/.test(stairRefusal);
});
const originalAlternatives = [];
for (const entry of inherited.query({ biome: 'temperate', category: 'gatehouse', size: 'small' })) {
  if (entry.canonicalId === id) continue;
  const original = await inherited.inspectPlacementSource(entry.canonicalId, entry.sourceVersion);
  assert.equal(digest(original.blueprint), entry.sourceVersion);
  const manual14 = original.blueprint.modules.flatMap(group => group.cells)
    .filter(cell => /^pack[14]:/.test(cell[3])).length;
  originalAlternatives.push({ id: entry.canonicalId, version: entry.sourceVersion, manual14,
    fitsManual14: manual14 <= MANUAL14_MAX_CELLS, qualifiedCity: entry.settlements.includes('city') });
}
assert.equal(originalAlternatives.length, 3);
console.log(JSON.stringify({ builderHead, id, version, foundations: foundations.length, ownerCounts,
  currentManual14Limit: MANUAL14_MAX_CELLS, authoredApertures: [north, south],
  nativePassageRoutes: routes, staircase: { sourceCells: stairCells.length, refusal: stairRefusal },
  sectionRefusal, originalAlternatives, fullPlacement: 'manual14-owner-capacity' }, null, 2));

/** Keep the complete original static building together through the current saved owners. */
async function auditExpanded(prepareOnly) {
  const started = performance.now(), scope = { seed: 2026, generator: 'mythwrought-world-ascension-v120' };
  const placements = originalModuleStaticPlacements(blueprint, version);
  const manual = placements.filter(row => /^pack[14]:/.test(row.asset));
  const roof = placements.filter(row => row.asset.startsWith('pack3:'));
  const plan = { origin, turns: 0 };
  validateHearthManual14Budget(manual, plan, point, true);
  validateHearthRoofBudget({ staticPlacements: roof }, plan, point);
  assert.deepEqual([placements.length, manual.length, roof.length], [5508, 3839, 330]);
  const unresolved = blueprint.features.find(row => row.name === 'future movable gate');
  assert.equal(unresolved.assetRef, null);
  const cache = blueprint.features.find(row => row.name === 'supply cache');
  assert.equal(cache.assetRef, 'pack4:057');
  assert.ok(placements.some(row => row.asset === cache.assetRef && row.at.join(',') === cache.position.join(',')));
  const report = { builderHead, id, version, origin, cells: placements.length, ownerCounts,
    originalStaticCache: cache, unresolved, scope: 'Complete original source and exact physical phase in a detached air-world fixture' };
  if (prepareOnly) {
    await writeFile(output, JSON.stringify({ ...report, scope: 'Exact source, intrinsic section budgets and authored feature metadata only',
      elapsedMs: Math.round(performance.now() - started) }, null, 2) + '\n', { flag: 'wx' });
    return;
  }

  const data = new Map(), storage = { getItem: key => data.get(key) ?? null,
    setItem: (key, raw) => data.set(key, raw), removeItem: key => data.delete(key) };
  const keys = manual14ExpandedKeys(scope.seed);
  const expansion = await prepareManual14Expansion(storage, scope);
  for (const name of ['fence', 'previousGood', 'primary']) storage.setItem(keys[name], expansion.staged[name]);
  const world = new Pack2LiveWorld(new VoxelWorld(scope.seed)), baseBefore = world.save();
  const bridge = createPack3LiveBridge(world, storage);
  const manualRows = [];
  for (const cell of source) {
    const [x, y, z, asset] = cell, at = point([x, y, z]), material = assets.get(asset);
    assert.equal(world.get(...at), BLOCK.AIR);
    switch (owner(asset)) {
      case 'base':
        assert.ok(world.set(...at, BLOCK.STONE));
        break;
      case 'pack2':
        assert.ok(world.placePack2(...at, material.numericId, { rotation: material.orientation }));
        break;
      case 'manual14': {
        const { sourcePack, shape, ...row } = manualRow(cell);
        manualRows.push(row);
        break;
      }
    }
  }
  const roofs = roof.map(({ at, asset }) => ({ at: point(at), asset, orientation: assets.get(asset).orientation }));
  assert.deepEqual(bridge.placeMany(roofs), { ok: true, added: roof.length });
  assert.equal(world.save().schema, baseBefore.schema);
  const remembered = storage.getItem(keys.primary);
  const recipeBytes = Buffer.from(JSON.stringify(blueprint));
  const reference = { canonicalId: id, sourceVersion: version, origin, turns: 0, count: manualRows.length,
    recipeSha256: version, rowsSha256: await fingerprintManual14Rows(manualRows) };
  const open = () => openManual14ExpandedStore(storage, { ...scope, hasWriteAuthority: () => true, resolveSource(request) {
    assert.deepEqual(request, reference);
    return { recipeBytes, rows: manualRows };
  } });
  const writer = await open();
  const proposed = await writer.prepare({ sources: [reference], pages: [] });
  assert.deepEqual(writer.publish(proposed), { ok: true, revision: 1, count: manualRows.length });
  assert.equal(storage.getItem(keys.previousGood), remembered);
  const base = world.save(), pack2 = world.pack2Snapshot(), owners = [...data];
  const cold = validatePack2Snapshot(pack2, VoxelWorld.restore(base));
  const expanded = await open();
  assert.equal(expanded.state, 'current');
  const mounted = mountSettlementConstruction(cold, storage, { includePack3: true, allowCompactPack1: true, expandedManual14Store: expanded });
  const sections = mounted.validateUpperFurnishings();
  assert.deepEqual(cold.save(), base);
  assert.deepEqual(cold.pack2Snapshot(), pack2);
  assert.deepEqual([...data], owners);
  for (const { at, asset } of placements) {
    const location = point(at);
    if (asset === 'builtin:stone') assert.equal(cold.get(...location), BLOCK.STONE);
    else if (owner(asset) === 'pack2') assert.equal(cold.get(...location), assets.get(asset).numericId);
    else if (owner(asset) === 'pack3') assert.equal(cold.pack3Runtime.get(location).asset, asset);
    else assert.equal(cold.manual14Layer.get(location).asset, asset);
  }

  const courses = [], path = blueprint.navigation.nodes;
  for (const edge of blueprint.navigation.edges) {
    const a = path.find(row => row.id === edge.from), b = path.find(row => row.id === edge.to);
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, distance = Math.abs(dx) + Math.abs(dz);
    assert.ok(distance && !(dx && dz) && (edge.kind === 'level' ? dy === 0 : edge.kind === 'stair' && Math.abs(dy) === distance));
    const route = Array.from({ length: distance + 1 }, (_, index) => {
      const [x, y, z] = point([a.x + Math.sign(dx) * index, a.y + dy * index / distance, a.z + Math.sign(dz) * index]);
      const feet = [y, y - .5, y + .5, y + 1].find(stand =>
        !collides(cold, x + .5, stand, z + .5) && collides(cold, x + .5, stand - .002, z + .5));
      return { x, z, feet };
    });
    const missing = route.find(row => row.feet === undefined);
    const refusal = missing && 'original course lacks an exact grounded body position';
    const both = missing ? null : [traverseRetainedDescent(cold, route), traverseRetainedDescent(cold, route.toReversed())];
    courses.push({ ...edge, positions: route.length, ...(missing ? { refusal, missing } : { both }) });
  }
  assert.equal(cold.manual14Layer.get(point(cache.position))?.asset, cache.assetRef);
  const result = { ...report, cold: { exactOwners: true, revision: expanded.view.revision, sections,
    primaryBytes: storage.getItem(keys.primary).length, previousGoodBytes: storage.getItem(keys.previousGood).length },
    courses, coursesPassed: courses.filter(row => row.both?.every(direction => direction.ok)).length,
    elapsedMs: Math.round(performance.now() - started) };
  await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  if (result.coursesPassed !== courses.length) process.exitCode = 1;
}
