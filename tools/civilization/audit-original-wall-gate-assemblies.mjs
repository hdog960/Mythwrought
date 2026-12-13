import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { deriveOriginalWallGateAssemblies } from '../../src/civilization/original-wall-gate-assemblies.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, collides } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a new report path');
const { inherited, sources, git, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const entries = inherited.query({ category: 'city-wall' });
assert.equal(entries.length, 45);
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
    assert.equal(deriveOriginalWallGateAssemblies(blueprint), null);
    results.push({ canonicalId, sourceVersion, state: 'existing-authored-assembly', assemblies: blueprint.gateAssemblies.length });
    continue;
  }
  const assemblies = deriveOriginalWallGateAssemblies(blueprint);
  if (!assemblies) {
    results.push({ canonicalId, sourceVersion, state: 'unsupported-original-clearance-or-backing' });
    continue;
  }
  assert.equal(digest(JSON.stringify(blueprint)), before);
  const checks = [0, 1, 2, 3].map(turns => verifyRotatedPassage(blueprint, assemblies, turns));
  results.push({ canonicalId, sourceVersion, state: 'native-gate-geometry', assemblies, checks });
  console.error(canonicalId + ' authenticated in four native rotations');
}
const native = results.filter(row => row.state === 'native-gate-geometry');
await writeFile(output, JSON.stringify({ builderHead, builderTree, originals: results.length,
  matched: native.length, receivingAssemblies: native.length * 2, results }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ originals: results.length, matched: native.length,
  receivingAssemblies: native.length * 2, authored: results.filter(row => row.state === 'existing-authored-assembly').length }));

function verifyRotatedPassage(blueprint, assemblies, turns) {
  const origin = [0, 10, 0];
  const { width, depth } = blueprint.envelope;
  const { x, y } = blueprint.openings.find(opening => opening.id === 'outer-gate');
  const point = tradePlacementTransform({ extents: { x: width, z: depth } }, { origin, turns });
  const at = ([px, py, pz]) => point([px + .5, py, pz + .5], 0).map(Math.floor);
  const freshPad = () => {
    const world = new VoxelWorld(179);
    world.legacyBlockAt = (_x, py, _z) => py < origin[1] + y ? BLOCK.STONE : BLOCK.AIR;
    return world;
  };
  const world = new Pack2LiveWorld(freshPad());
  const doorId = 67;
  for (const assembly of assemblies) for (const local of assembly.cells) {
    assert.ok(world.placePack2(...at(local), doorId, { rotation: (assembly.orientation + turns) % 4, open: true }));
  }
  const opened = world.pack2Snapshot();
  const moving = new Pack2LiveWorld(freshPad(), opened.cells);
  assert.deepEqual(moving.pack2Snapshot(), opened);
  const crossings = [];
  for (let lane = 0; lane < 3; lane++) {
    const route = [[.64, -.5], [.64, .5], [.58, 1.5], [.51, 2.5], [.44, 3.5], [.36, 4.5], [.36, 5.5], [.36, 6.5]]
      .map(([dx, z]) => point([x + lane + dx, y, z], 0))
      .map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = traverseRetainedDescent(moving, route), reverse = traverseRetainedDescent(moving, route.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ id: blueprint.id, turns, lane, forward, reverse }));
    crossings.push([forward.frames, reverse.frames]);
  }
  for (const assembly of assemblies) for (const local of assembly.cells) {
    assert.ok(moving.updatePack2State(...at(local), { rotation: (assembly.orientation + turns) % 4, open: false }));
  }
  const closed = moving.pack2Snapshot();
  const cold = new Pack2LiveWorld(freshPad(), closed.cells);
  assert.deepEqual(cold.pack2Snapshot(), closed);
  for (const assembly of assemblies) for (const [px, py, pz] of assembly.cells.filter(cell => cell[1] === y)) {
    assert.ok(collides(cold, ...point([px + .5, py, pz + .5], 0)));
  }
  return { turns, crossings, openPanels: opened.cells.length, coldClosedPanels: closed.cells.length };
}
