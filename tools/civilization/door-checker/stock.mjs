import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import { BLOCK_NAMES, inspectBlockTarget, INTERACTION_REACH } from '../../../src/blocks.mjs';
import { forwardVector, MAX_PITCH } from '../../../src/camera.mjs';
import { pack2BodyIntersects, pack2CycleState, pack2IsHinged, pack2ShapeOf } from '../../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../../src/pack2-world.mjs';
import { GROUND_PROBE, sweptPlayerDisplacement } from '../../../src/physics.mjs';
import { BLOCK, collides, raycast, VoxelWorld } from '../../../src/voxel.mjs';
import { housePositions, placeHouse } from '../../../src/civilization/hearth-materializer.mjs';
import { mountSettlementConstruction, hearthUsesPack3 } from '../../../src/civilization/settlement-materializer.mjs';

// editOriginal is private to the browser host. Run its unchanged Pack 5 occlusion
// and hinged PLACE branch up to (but excluding) fallback block construction.
const main = readFileSync(new URL('../../../src/main.mjs', import.meta.url), 'utf8').replaceAll('\r', '');
const start = main.indexOf('    if(pack5Builder){\n      const target=inspectBlockTarget', main.indexOf('function editOriginal(mode)'));
const end = main.indexOf("    const inspection=mode==='place'?", start);
const branch = main.slice(start, end);
assert.equal(createHash('sha256').update(branch).digest('hex'),
  '259c67691795c46adaabd6f77e840ad3669f226388d0cb2f75447d5f3e898e48', 'Review changed main.mjs PLACE logic');
assert.ok(main.includes('const eye=()=>[player.x,player.feet+1.55,player.z];') &&
  main.includes('const facing=()=>forwardVector(player.yaw,player.pitch);'));
const dispatch = compileFunction(`"use strict";
  const {world, player, selected, developmentHost, message, refreshEditedMeshes} = input;
  const mode='place', pack5Builder={layer:world.pack5Layer}, villagePlayLease=null, ordinaryWallGates=[];
  const eye=()=>[player.x,player.feet+1.55,player.z];
  const facing=()=>forwardVector(player.yaw,player.pitch);
  const save=()=>false, clearCreativeHistory=()=>{};
  let changed=false;
  ${branch}`, ['input'], { contextExtensions: [{ forwardVector, inspectBlockTarget, raycast, pack2IsHinged,
    pack2CycleState, pack2BodyIntersects, BLOCK_NAMES }] });

// No generated site, synthetic paving, browser storage or rendered meshes.
class SourceWorld extends VoxelWorld {
  naturalAndLandmarkBlock() { return BLOCK.AIR; }
}

export function mount(overlay, { origin = [0, 0, 0], turns = 0, seed = 179 } = {}) {
  const world = new Pack2LiveWorld(new SourceWorld(seed));
  const memory = new Map();
  const layers = mountSettlementConstruction(world, {
    getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value),
    removeItem: key => memory.delete(key),
  }, { includePack3: hearthUsesPack3({ overlay }) });
  const plan = { origin, turns, foundation: [], foundationCells: 0,
    entrances: [{ facing: ['north', 'east', 'south', 'west'][turns] }] };
  const transform = housePositions(overlay, plan);
  placeHouse(world, layers, overlay, plan, transform.at, [], { writePack5: false });
  return { world, ...transform };
}

export const grounded = (world, [x, y, z]) => !collides(world, x, y, z) && collides(world, x, y - GROUND_PROBE, z);
export function crosses(world, [x, feet, z], to) {
  const end = sweptPlayerDisplacement(world, { x, feet, z, onGround: true }, to, 3);
  return end?.every((n, i) => Math.abs(n - to[i]) < 1e-6) === true;
}

function aim(world, cell, [x, feet, z]) {
  const state = world.getPack2State(...cell);
  const [panel] = pack2ShapeOf(state.id, state).boxes;
  const eye = [x, feet + 1.55, z];
  // A side face may put the adjacent cell inside a Pack 5 jamb. Try the
  // center, exposed ends and upper lip, retaining the live occlusion guard.
  const mid = cell.map((n, i) => n + (panel[i] + panel[i + 3]) / 2);
  const targets = [mid];
  for (const i of [0, 2]) for (const edge of [panel[i] + .01, panel[i + 3] - .01]) {
    const tip = mid.with(i, cell[i] + edge);
    targets.push(tip, tip.with(1, cell[1] + panel[4] - .001));
  }
  for (const target of targets) {
    const [dx, dy, dz] = target.map((n, i) => n - eye[i]);
    const yaw = Math.atan2(dx, dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    if (Math.abs(pitch) > MAX_PITCH) continue;
    const player = { x, feet, z, yaw, pitch };
    const hit = cast(world, player, INTERACTION_REACH + 3);
    if (hit?.hit.join() === cell.join() && !world.pack5Layer.cell(hit.adjacent)) return player;
  }
  throw Error('No clear aim at ' + cell.join());
}

function cast(world, p, reach = INTERACTION_REACH) {
  return raycast(world, [p.x, p.feet + 1.55, p.z], forwardVector(p.yaw, p.pitch), reach);
}

export function checkHinges({ world, readDoorMate, cells, near, middle, far }) {
  const read = (...point) => world.getPack2State(...point);
  const states = cells.map(cell => read(...cell));
  assert.ok(states.every(s => s?.open === true && pack2IsHinged(s.id)), 'Expected open hinged cells');
  const mates = cells.map((cell, i) => readDoorMate?.(cell, states[i], read) ?? null);
  const linked = mates.some(Boolean);
  if (linked) {
    assert.equal(cells.length, 2);
    assert.deepEqual(mates, [cells[1], cells[0]], 'Non-reciprocal or foreign link');
    assert.deepEqual(states[0], states[1], 'Inconsistent linked states');
  }
  const initial = world.pack2Snapshot();
  function press(player, index = 0, changed = []) {
    const expected = world.pack2Snapshot();
    const writes = [];
    let note;
    if (changed.length) {
      assert.deepEqual(cast(world, player)?.hit, cells[index], 'Wrong ray target');
      for (const cell of changed) {
        const row = expected.cells.find(r => r.slice(0, 3).join() === cell.join());
        row[4] = pack2CycleState(row[3], row[4], 'toggle');
      }
    }
    dispatch({ world, player, selected: states[index].id, developmentHost: { readDoorMate },
      message: text => { note = text; }, refreshEditedMeshes: (_x, _z, _y, leaves) => writes.push(...leaves) });
    assert.deepEqual(writes, changed, note ?? 'Hinged action missed');
    assert.deepEqual(world.pack2Snapshot(), expected, 'Unexpected Pack 2 state delta');
    return note;
  }
  const look = aim(world, cells[0], near);
  press({ ...look, yaw: look.yaw + Math.PI });
  // A ray-only negative. Verify the extended ray sees the actual panel so an
  // unrelated wall cannot stand in for the six-unit reach limit.
  const distant = near.map((n, i) => n + (near[i] - middle[i]) * INTERACTION_REACH);
  const out = aim(world, cells[0], distant);
  assert.deepEqual(cast(world, out, INTERACTION_REACH + 3)?.hit, cells[0], 'Long ray occluded');
  assert.ok(cast(world, out) == null, 'Out-of-reach hit');
  press(out);
  const occupied = aim(world, cells[0], middle);
  assert.deepEqual(cast(world, occupied)?.hit, cells[0]);
  assert.match(press(occupied, 0), /Cannot close .* through the player/);
  for (const i of linked ? [0] : cells.keys()) {
    const j = linked ? 1 : i;
    press(aim(world, cells[i], near), i, linked ? [cells[i], cells[j]] : [cells[i]]);
    assert.ok(collides(world, ...middle) && !crosses(world, near, far) && !crosses(world, far, near),
      'Closed leaf did not block passage');
    press(aim(world, cells[j], near), j, linked ? [cells[j], cells[i]] : [cells[i]]);
    assert.deepEqual(world.pack2Snapshot(), initial, 'Reopen did not restore original state');
    assert.ok(crosses(world, near, far) && crosses(world, far, near), 'Reopened passage blocked');
  }
  return linked ? 'explicitly linked pair' : 'independent hinged leaves';
}
