import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { buildDuneclaspFreightCircuit, buildAlderrootGreenwall } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { buildDuneclaspPanelGateWall, buildAlderrootPanelGateWall } from '../../src/building-pool/unified/large-city-wall-panel-gates.mjs';
import { planWallGateTransition } from '../../src/building-pool/unified/wall-gate-transition.mjs';
import { Pack2LiveWorld, validatePack2Snapshot } from '../../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, collides } from '../../src/voxel.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const groupPlan = process.argv.includes('--group-plan');
const profiles = groupPlan ? [buildDuneclaspPanelGateWall, buildAlderrootPanelGateWall] :
  [buildDuneclaspFreightCircuit, buildAlderrootGreenwall];
const rows = [];

function stageTransition(world, plan, restore) {
  const snapshot = world.pack2Snapshot();
  const indexed = new Map(snapshot.cells.map(row => [row.slice(0, 3).join(','), row]));
  for (const { at, before } of plan.changes) {
    assert.deepEqual(indexed.get(at.join(','))?.[4], before, 'The saved panel changed after the plan was prepared');
  }
  for (const { at, after } of plan.changes) indexed.get(at.join(','))[4] = after;
  return restore(snapshot);
}

function checkGroupedPlan(blueprint, gateX, turns, rotate, open, restore, positions) {
  const gate = blueprint.openings.find(row => row.x === gateX);
  const { width, depth } = blueprint.envelope;
  const offsets = [[0, 0], [depth - 1, 0], [width - 1, depth - 1], [0, width - 1]];
  const zero = rotate([0, 0, 0], 1);
  const origin = [zero[0] - offsets[turns][0], zero[1], zero[2] - offsets[turns][1]];
  const snapshot = open.pack2Snapshot();
  const read = (...at) => open.getPack2State(...at);
  const last = positions.at(-1).join(',');
  const request = { origin, turns, open: false };
  const denyMissing = planWallGateTransition(blueprint, gate.id, request, (...at) =>
    at.join(',') === last ? null : read(...at));
  const denyMixed = planWallGateTransition(blueprint, gate.id, request, (...at) =>
    at.join(',') === last ? { ...read(...at), open: false } : read(...at));
  const denyWrongRotation = planWallGateTransition(blueprint, gate.id, request, (...at) =>
    at.join(',') === last ? { ...read(...at), rotation: (turns + 1) % 4 } : read(...at));
  const [x, feet, z] = rotate([gateX + .6, 1, 6.5]);
  const denyOccupied = planWallGateTransition(blueprint, gate.id, { ...request, occupants: [{ x, feet, z }] }, read);
  const refusals = [denyMissing, denyMixed, denyWrongRotation, denyOccupied];
  assert.ok(refusals.every(result => result.ok === false && !result.changes));
  assert.deepEqual(refusals.map(result => result.reason), ['missing-panel', 'mixed-panel-state', 'unexpected-panel', 'occupied']);
  assert.deepEqual(planWallGateTransition(blueprint, gate.id, { ...request, open: true }, read).changes, []);
  assert.deepEqual(open.pack2Snapshot(), snapshot);

  const close = planWallGateTransition(blueprint, gate.id, request, read);
  assert.equal(close.ok, true);
  assert.deepEqual(close.changes.map(change => change.at), positions);
  const stale = restore(snapshot);
  const [first] = close.changes;
  assert.ok(stale.updatePack2State(...first.at, first.after));
  const staleSnapshot = stale.pack2Snapshot();
  assert.throws(() => stageTransition(stale, close, restore), /changed after the plan/);
  assert.deepEqual(stale.pack2Snapshot(), staleSnapshot);

  const closed = stageTransition(open, close, restore);
  assert.deepEqual(open.pack2Snapshot(), snapshot);
  const closedSnapshot = closed.pack2Snapshot();
  assert.ok(collides(closed, x, feet, z));
  const reopen = planWallGateTransition(blueprint, gate.id, { ...request, open: true },
    (...at) => closed.getPack2State(...at));
  assert.equal(reopen.ok, true);
  assert.equal(reopen.changes.length, 6);
  const reopened = stageTransition(closed, reopen, restore);
  assert.deepEqual(closed.pack2Snapshot(), closedSnapshot);
  assert.deepEqual(reopened.pack2Snapshot(), snapshot);
  assert.equal(collides(reopened, x, feet, z), false);
  return { closed, grouped: { openingId: gate.id, stagedClosePanels: 6, stagedOpenPanels: 6,
    refusalReasons: refusals.map(result => result.reason), staleCandidateRefused: true } };
}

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

  const staged = groupPlan ? checkGroupedPlan(blueprint, gateX, turns, rotate, open, restore, positions) : null;
  if (!staged) for (const at of positions) {
    assert.ok(open.updatePack2State(...at, { ...open.getPack2State(...at), open: false }));
  }
  const closedSnapshot = (staged?.closed ?? open).pack2Snapshot();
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
    ...(staged ? { grouped: staged.grouped } : {}),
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
const filename = groupPlan ? 'large-city-wall-gate-group-plan' : 'large-city-wall-native-gate-alternative';
const output = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
const contents = JSON.stringify({
  scope: groupPlan ? 'Read-only six-panel plans on exact active wall gates. Isolated native snapshot staging verifies open, closed, refusal and stale-state behavior in all four rotations.'
    : 'Isolated native Pack2 candidate over an exact authored gate sector at a synthetic elevation. Six door panels per opening. Tests open and closed snapshots in all four rotations.',
  remaining: groupPlan ? ['Live grouped input and publication', 'Device acceptance'] :
    ['Runtime grouped transition', 'Full wall terrain and streaming replay', 'Heavy Pack5 portcullis qualification'],
  rows,
}, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
else await writeFile(output, contents);
console.log(`Verified six native panels across ${rows.length} gate and rotation fixtures.`);
