import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { buildDuneclaspFreightCircuit, buildAlderrootGreenwall } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, collides } from '../../src/voxel.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const profiles = [buildDuneclaspFreightCircuit, buildAlderrootGreenwall];
const rows = [];

function auditGate(blueprint, gateX, sector, turns) {
  const base = new VoxelWorld(179);
  function rotate([x, y, z], cell = 0) {
    const u = x - gateX + 2;
    const v = z - 3;
    const altitude = 28 + y;
    switch (turns) {
      case 1: return [108 - cell - v, altitude, 100 + u];
      case 2: return [106 - cell - u, altitude, 108 - cell - v];
      case 3: return [100 + v, altitude, 106 - cell - u];
      default: return [100 + u, altitude, 100 + v];
    }
  }

  for (const [x, y, z, material] of sector) {
    assert.equal(material, 'builtin:stone');
    assert.equal(base.set(...rotate([x, y, z], 1), BLOCK.STONE), true);
  }
  const active = new Pack2LiveWorld(base);
  const panel = resolveManualFivePackAsset('pack2:020', { orientation: turns, state: { open: true } });
  const positions = [gateX, gateX + 1].flatMap(x => [1, 2, 3].map(y => rotate([x, y, 6], 1)));
  for (const at of positions) {
    assert.ok(active.placePack2(...at, panel.numericId, { rotation: turns, open: true }));
  }
  const initial = active.save();
  const openSnapshot = active.pack2Snapshot();
  const restore = sidecar => validatePack2Snapshot(structuredClone(sidecar), VoxelWorld.restore(structuredClone(initial)));
  const open = restore(openSnapshot);
  let openPositionChecks = 0;
  for (const x of [gateX, gateX + 1]) {
    for (let sample = 0; sample <= 60; sample++) {
      assert.equal(collides(open, ...rotate([x + .6, 1, 3.5 + sample / 10])), false);
      openPositionChecks++;
    }
  }

  for (const at of positions) {
    assert.ok(open.updatePack2State(...at, { ...open.getPack2State(...at), open: false }));
  }
  const closedSnapshot = open.pack2Snapshot();
  const closed = restore(closedSnapshot);
  let closedPositionChecks = 0;
  for (let height = 0; height <= 1; height += .25) {
    for (let sample = 0; sample <= 36; sample++) {
      assert.equal(collides(closed, ...rotate([gateX + .29 + sample * .039, 1 + height, 6.5])), true);
      closedPositionChecks++;
    }
  }
  for (const at of positions) {
    assert.ok(closed.updatePack2State(...at, { ...closed.getPack2State(...at), open: true }));
  }
  assert.deepEqual(closed.pack2Snapshot(), openSnapshot);
  assert.deepEqual(closed.save(), initial);
  return {
    canonicalId: blueprint.id, version: digest(blueprint), opening: [gateX, 1, 6], turns,
    sourceSectorVoxels: sector.length, panelCells: positions.length, openPositionChecks, closedPositionChecks,
    openSnapshot: digest(openSnapshot), closedSnapshot: digest(closedSnapshot),
  };
}
for (const build of profiles) {
  const blueprint = build();
  const cells = blueprint.modules.flatMap(group => group.cells);
  for (const gateX of blueprint.fortification.gateIndices) {
    const sector = cells.filter(([x, y, z]) => x >= gateX - 2 && x < gateX + 4 && y <= 6 && z >= 3 && z <= 10);
    for (let turns = 0; turns < 4; turns++) rows.push(auditGate(blueprint, gateX, sector, turns));
  }
}
const output = new URL('../../docs/building-pool/unified/qualification/large-city-wall-native-gate-alternative.json', import.meta.url);
const contents = JSON.stringify({
  scope: 'Isolated native Pack2 candidate over an exact authored gate sector at a synthetic elevation. Six door panels per opening. Tests open and closed snapshots in all four rotations.',
  remaining: ['Runtime grouped transition', 'Full wall terrain and streaming replay', 'Heavy Pack5 portcullis qualification'],
  rows,
}, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
else await writeFile(output, contents);
console.log(`Verified six native panels across ${rows.length} gate and rotation fixtures.`);
