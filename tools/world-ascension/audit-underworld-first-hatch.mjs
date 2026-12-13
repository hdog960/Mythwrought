import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createForgottenDepthsPuzzleOwner } from '../../src/age-of-integration/forgotten-depths-puzzle-owner.mjs';
import { createForgottenDepthsSecretOwner } from '../../src/age-of-integration/forgotten-depths-secret-owner.mjs';
import { bossArena } from '../../src/forgotten-depths/bosses.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileKeyProgression } from '../../src/forgotten-depths/key-progression.mjs';
import { applyPuzzle, initialPuzzleState, inspectPuzzleClue, puzzleCatalog } from '../../src/forgotten-depths/puzzles.mjs';
import { compileRewardSites } from '../../src/forgotten-depths/rewards.mjs';
import { secretCatalog } from '../../src/forgotten-depths/secrets.mjs';
import { STATE_FIELDS } from '../../src/forgotten-depths/state.mjs';
import { advanceTrap, initialTrapState, trapCatalog } from '../../src/forgotten-depths/traps.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, BODY_HEIGHT, BODY_RADIUS, collides } from '../../src/voxel.mjs';

const [output, ...flags] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh Underworld first-hatch report path');
const source = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json', import.meta.url), 'utf8'));
const { seed, generator, dungeon } = source;
const live = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const pristine = JSON.stringify(live.save());
const deny = () => { throw Error('The original first-hatch terrain audit is read-only'); };
const world = mountClosedV41Entrance(live, { getItem: () => null, setItem: deny, removeItem: deny });
assert.deepEqual(world.forgottenDepthsSource, dungeon);
const layout = world.forgottenDepthsLayout, { graph, geometry, furnishing, binding } = layout;
const centers = new Map(geometry.rooms.map(({ id, x, y, z }) => [id, [x, y + 1, z]]));
const hub = 'r0.1', puzzle = 'r0.5', lower = 'r1.0';
const keys = compileKeyProgression(graph, geometry, furnishing, binding).rows;
const key = keys[0];
assert.deepEqual([centers.get(hub), key.keyId, key.roomId, key.upperRoom, key.gateId],
  [dungeon.hub, 'k0', 'r0.4', 'r0.15', 'e54']);
const routeFor = (from, to, opened = []) => physicalRoute(graph, geometry, furnishing, from, to, opened);
assert.equal(routeFor(key.upperRoom, lower), null);

function supported(x, feet, z) {
  return !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5);
}
function expand(from, points) {
  let [x, feet, z] = from;
  const route = [from];
  for (const [axis, coordinate] of points) {
    const end = Math.floor(coordinate);
    let along = axis === 'x' ? x : z;
    const step = Math.sign(end - along);
    while (along !== end) {
      along += step;
      if (axis === 'x') x = along;
      else z = along;
      const next = [feet, feet - 1, feet + 1].find(level => supported(x, level, z));
      assert.ok(Number.isInteger(next), JSON.stringify({ x, feet, z, axis, end }));
      feet = next;
      route.push([x, feet, z]);
    }
  }
  return route;
}
function checked(route) {
  const points = route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, points), reverse = traverseRetainedDescent(world, points.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { route, forward, reverse };
}
const prelude = [routeFor(hub, puzzle), routeFor(puzzle, key.roomId), routeFor(key.roomId, key.upperRoom)]
  .flatMap(route => route.legs)
  .map(({ from, to, id, feet, points }) => {
    const course = checked(expand(centers.get(from), points));
    assert.deepEqual(course.route.at(-1), centers.get(to));
    assert.equal(course.route.at(-1)[1], feet);
    return { from, to, edge: id, ...course };
  });
const hatch = routeFor(key.upperRoom, lower, [key.gateId]).legs[0];
assert.deepEqual(hatch.points.slice(0, 2), [['x', 909.5], ['z', 164.5]]);
const approach = checked(expand(centers.get(key.upperRoom), hatch.points.slice(0, 2)));
assert.deepEqual(approach.route.at(-1), key.hatchCell);
const closed = key.gateCells.map(cell => world.get(...cell));
layout.projectOpenDoors([key.gateId]);
assert.ok(key.gateCells.every((cell, index) => world.get(...cell) !== closed[index]));
const stair = checked(expand(key.hatchCell, hatch.points.slice(2)));
assert.deepEqual(stair.route.at(-1), centers.get(lower));
layout.projectOpenDoors([]);
assert.deepEqual(key.gateCells.map(cell => world.get(...cell)), closed);
assert.equal(routeFor(key.upperRoom, lower), null);
assert.equal(JSON.stringify(live.save()), pristine);
const report = { seed, generator, dungeon, key, prelude, approach, stair, closed,
  lower, closedNoRoute: true, temporaryNativeProjection: true, unchanged: true };
if (flags.includes('--puzzle')) {
  const spec = puzzleCatalog(geometry, furnishing).find(row => row.roomId === puzzle);
  assert.equal(spec.kind, 'weighted-pedestals');
  const center = centers.get(puzzle);
  const body = ([x, feet, z]) => [x + .5, feet, z + .5];
  const read = (...cell) => world.get(...cell);
  const visits = spec.stations.map((station, index) => {
    const axis = station.cell[0] === center[0] ? 'z' : 'x';
    const axisIndex = axis === 'x' ? 0 : 2;
    const nearer = station.cell[axisIndex] - Math.sign(station.cell[axisIndex] - center[axisIndex]);
    const clue = inspectPuzzleClue(spec, furnishing.theme, { station: station.id, body: body(station.cell) }, read);
    assert.ok(clue);
    return { station, offering: spec.target.slice(0, 2).includes(index), clue,
      readClue: checked(expand(center, [[axis, station.cell[axisIndex] + .5]])),
      placeWeight: checked(expand(center, [[axis, nearer + .5]])) };
  });
  const initial = initialPuzzleState(spec), event = { type: 'inspect-weights', body: body(center), expectedRevision: 0 };
  const empty = applyPuzzle(spec, initial, event, read);
  assert.equal(empty.reason, 'weights-mismatch');
  assert.equal(empty.state, initial);
  const projectWeights = new Set(visits.filter(row => row.offering).map(({ station }) => station.cell.join(',')));
  const projected = applyPuzzle(spec, initial, event, (...cell) => projectWeights.has(cell.join(',')) ? BLOCK.STONE : read(...cell));
  assert.equal(projected.solvedNow, true);
  assert.ok(visits.every(({ station }) => read(...station.cell) === BLOCK.AIR));
  report.puzzle = { spec, center, visits, emptyRefused: true, nativeProjectedWeights: projected.state };
}
if (flags.includes('--stations')) {
  const puzzles = puzzleCatalog(geometry, furnishing);
  const cases = [
    { room: 'r0.9', kind: 'paired-switches', edges: ['e6', 'e9'], sequence: [0, 1] },
    { room: 'r0.14', kind: 'dial-alignment', edges: ['e1', 'e4', 'e7', 'e14'], sequence: [0, 0, 1, 3, 3, 3] },
  ];
  report.stations = cases.map(({ room, kind, edges, sequence }) => {
    const spec = puzzles.find(row => row.roomId === room);
    assert.equal(spec.kind, kind);
    const center = centers.get(room);
    const course = routeFor(hub, room).legs.map(({ from, to, id, points }) => {
      const segment = checked(expand(centers.get(from), points));
      assert.deepEqual(segment.route.at(-1), centers.get(to));
      return { from, to, edge: id, ...segment };
    });
    assert.deepEqual(course.map(leg => leg.edge), edges);
    const visits = spec.stations.map(station => {
      const axis = station.cell[0] === center[0] ? 'z' : 'x';
      const index = axis === 'x' ? 0 : 2;
      return { station, ...checked(expand(center, [[axis, station.cell[index] + .5]])) };
    });
    let player;
    const stand = ([x, feet, z]) => { player = { x: x + .5, feet, z: z + .5, onGround: true }; };
    const owner = createForgottenDepthsPuzzleOwner({ world, binding, readPlayer: () => player, resident: () => true });
    let dungeonState = { schema: 1, ...binding.identity,
      ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
      discovered: [...new Set([graph.entrance, hub, ...course.map(leg => leg.to)])] };
    const undiscovered = { ...dungeonState, discovered: [graph.entrance, hub] };
    stand(visits[0].station.cell);
    assert.equal(owner.interaction(undiscovered, []), null);
    for (const visit of visits) {
      stand(visit.station.cell);
      visit.clue = owner.clueAt(dungeonState);
      assert.equal(visit.clue.station, visit.station.id);
    }
    const secret = flags.includes('--secret-e24') && room === 'r0.14'
      ? secretCatalog(graph, geometry, furnishing).find(row => row.requiredPuzzle === spec.id) : null;
    let door;
    if (secret) {
      assert.deepEqual([secret.id,secret.to,secret.anchor], ['e24','r0.19',[903,-146,112]]);
      const gate = createForgottenDepthsSecretOwner({ world, binding, readPlayer: () => player,
        readGate: () => secret.gate, resident: () => true });
      const approach = checked(expand(center,[['z',secret.anchor[2]+.5]]));
      assert.deepEqual(approach.route.at(-1),secret.anchor);
      const closed = secret.gate.cells.map(cell => world.get(...cell));
      stand(secret.anchor);
      assert.deepEqual(gate.interaction(dungeonState),{ id: secret.id, locked: true });
      const request = { source: gate.source, attemptId: secret.id, expectedRevision: sequence.length };
      assert.equal(gate.settle(request,dungeonState),null);
      assert.equal(routeFor(room,secret.to),null);
      door = { gate, approach, closed, request };
    }
    stand(center);
    assert.equal(owner.interaction(dungeonState, []), null);
    let progress = [];
    const receipts = sequence.map((index, step) => {
      stand(visits[index].station.cell);
      const action = owner.interaction(dungeonState, progress);
      assert.equal(action.event.station, visits[index].station.id);
      assert.equal(owner.settle({ attemptId: action.id + ':stale' }, dungeonState, progress), null);
      const request = { source: owner.source, attemptId: action.id, expectedRevision: step };
      const result = owner.settle(request, dungeonState, progress);
      ({ dungeon: dungeonState, progress } = result);
      assert.ok(owner.validate(dungeonState, progress));
      return { revision: step + 1, request, outcome: JSON.stringify(result.outcome) };
    });
    assert.deepEqual(dungeonState.solvedPuzzles, [spec.id]);
    assert.deepEqual(progress[0].dials, spec.target);
    assert.equal(owner.interaction(dungeonState, progress), null);
    assert.equal(owner.verifiedSnapshot(dungeonState, progress, { receipts }), true);
    assert.equal(owner.verifiedSnapshot(dungeonState, progress, { receipts: receipts.slice(0, -1) }), false);
    let concealed;
    if (door) {
      stand(secret.anchor);
      assert.deepEqual(door.gate.interaction(dungeonState),{ id: secret.id, locked: false });
      const revealed = door.gate.settle(door.request,dungeonState);
      assert.deepEqual(revealed.dungeon.openDoors,[secret.id]);
      assert.ok(door.gate.validate(revealed.dungeon,[revealed.receipt]));
      assert.equal(door.gate.verifiedSnapshot(revealed.dungeon,[revealed.receipt],{ receipts: [{
        request: door.request, revision: sequence.length+1, outcome: JSON.stringify({ receipt: revealed.receipt }),
      }] }),true);
      const [leg] = routeFor(room,secret.to,[secret.id]).legs;
      assert.equal(leg.id,secret.id);
      layout.projectOpenDoors([secret.id]);
      const opened = secret.gate.cells.map(cell => world.get(...cell));
      assert.ok(opened.every((block,index) => block !== door.closed[index]));
      const passage = checked(expand(center,leg.points));
      assert.deepEqual(passage.route.at(-1),centers.get(secret.to));
      layout.projectOpenDoors([]);
      assert.deepEqual(secret.gate.cells.map(cell => world.get(...cell)),door.closed);
      concealed = { id: secret.id, to: secret.to, anchor: secret.anchor, cells: secret.gate.cells,
        approach: door.approach, passage, closed: door.closed, opened, receipt: revealed.receipt };
    }
    assert.equal(JSON.stringify(live.save()), pristine);
    return { spec, center, course, visits, sequence, progress, receipts, unchanged: true, ...(concealed?{ concealed }:{}) };
  });
}
const crushingCeiling = flags.includes('--crushing-ceiling');
const lowestArena = flags.includes('--lowest-arena');
const remainingHatches = flags.includes('--remaining-hatches') || lowestArena;
const thirdHatch = flags.includes('--third-hatch') || remainingHatches;
function auditHatch(next, landing, visits) {
  assert.equal(routeFor(next.upperRoom, landing, next.prior), null);
  const course = visits.slice(1).map((to, index) => {
    const from = visits[index];
    const [leg, ...other] = routeFor(from, to, next.prior).legs;
    assert.deepEqual(other, []);
    const path = checked(expand(centers.get(from), leg.points));
    assert.deepEqual(path.route.at(-1), centers.get(to));
    return { from, to, edge: leg.id, ...path };
  });
  const opened = [...next.prior, next.gateId];
  const [descent] = routeFor(next.upperRoom, landing, opened).legs;
  const before = checked(expand(centers.get(next.upperRoom), descent.points.slice(0, 2)));
  assert.deepEqual(before.route.at(-1), next.hatchCell);
  layout.projectOpenDoors(next.prior);
  const closedBlocks = next.gateCells.map(cell => world.get(...cell));
  layout.projectOpenDoors(opened);
  assert.ok(next.gateCells.every((cell, index) => world.get(...cell) !== closedBlocks[index]));
  const stairs = checked(expand(next.hatchCell, descent.points.slice(2)));
  assert.deepEqual(stairs.route.at(-1), centers.get(landing));
  layout.projectOpenDoors([]);
  assert.deepEqual(next.gateCells.map(cell => world.get(...cell)), closedBlocks);
  assert.deepEqual(key.gateCells.map(cell => world.get(...cell)), closed);
  assert.equal(JSON.stringify(live.save()), pristine);
  return { key: next, lower: landing, course, approach: before, stair: stairs, closed: closedBlocks };
}
if (flags.includes('--second-hatch') || crushingCeiling || thirdHatch) {
  const second = keys[1], secondLower = 'r2.0';
  assert.deepEqual([second.keyId, second.roomId, second.gateId, second.upperRoom, ...second.prior],
    ['k1', 'r1.2', 'e80', 'r1.10', 'e54']);
  const visits = [lower, 'r1.1', second.roomId, 'r1.1', lower, second.upperRoom];
  report.secondHatch = { ...auditHatch(second, secondLower, visits),
    firstHatchRequired: key.gateId, firstHatchAloneRefused: true };
  assert.deepEqual(report.secondHatch.course.map(leg => leg.edge), ['e28', 'e29', 'e29', 'e28', 'e48']);

  if (thirdHatch) {
    const third = keys[2];
    assert.deepEqual([third.keyId, third.roomId, third.gateId, third.upperRoom, ...third.prior],
      ['k2', 'r2.10', 'e106', 'r2.5', 'e54', 'e80']);
    report.thirdHatch = { ...auditHatch(third, 'r3.0', [secondLower, 'r2.1', 'r2.6', third.roomId, 'r2.6', third.upperRoom]),
      priorHatchesAloneRefused: true };
    assert.deepEqual(report.thirdHatch.course.map(leg => leg.edge), ['e55', 'e75', 'e65', 'e65', 'e61']);
    assert.deepEqual(second.gateCells.map(cell => world.get(...cell)), report.secondHatch.closed);
  }

  if (remainingHatches) {
    const gates = keys.flatMap(row => row.gateCells).map(cell => ({ cell, block: world.get(...cell) }));
    const courses = [
      { from: 'r3.0', to: 'r4.0', keyId: 'k3', gateId: 'e133',
        edges: ['e81', 'e87', 'e87', 'e81', 'e84', 'e85', 'e86', 'e89', 'e100'] },
      { from: 'r4.0', to: 'r5.0', keyId: 'k4', gateId: 'e159',
        edges: ['e107', 'e108', 'e111', 'e124', 'e126', 'e123', 'e123'] },
    ];
    report.remainingHatches = courses.map(({ from, to, keyId, gateId, edges }, index) => {
      const next = keys[index + 3];
      assert.deepEqual([next.keyId, next.gateId, ...next.prior],
        [keyId, gateId, ...keys.slice(0, index + 3).map(row => row.gateId)]);
      const toKey = routeFor(from, next.roomId, next.prior);
      const toUpper = routeFor(next.roomId, next.upperRoom, next.prior);
      const visits = [from, ...[...toKey.legs, ...toUpper.legs].map(leg => leg.to)];
      const result = auditHatch(next, to, visits);
      assert.deepEqual(result.course.map(leg => leg.edge), edges);
      assert.ok(gates.every(({ cell, block }) => world.get(...cell) === block));
      return { ...result, priorHatchesAloneRefused: true, originalGatesPreserved: true };
    });
  }

  if (lowestArena) {
    const arena = bossArena(graph, geometry, furnishing, binding);
    const { plan } = arena;
    const gates = keys.map(row => row.gateId);
    const [passage] = routeFor('r5.0', plan.roomId, gates).legs;
    assert.deepEqual([plan.roomId, passage.id], ['r5.6', 'e140']);
    const ready = [903, -206, 137];
    const approach = checked(expand(centers.get('r5.0'), [['z', ready[2] + .5]]));
    assert.deepEqual(approach.route.at(-1), ready);
    const id = binding.identity;
    const state = { schema: 1, ...id, ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
      discovered: ['r5.0', plan.roomId], openDoors: gates };
    const revision = () => graph.digest;
    const read = (...cell) => world.get(...cell);
    const midpoint = ([x,y,z]) => [x + .5,y,z + .5];
    const observation = { ...id, revision: revision(), player: midpoint(ready), live: 0, awake: 0, existingIds: [], occupied: [] };
    assert.equal(arena.admission({ ...state, openDoors: gates.slice(0, -1) }, observation, read, revision).reason, 'unreachable');
    const admitted = arena.admission(state, observation, read, revision);
    assert.equal(admitted.reason, 'owner-review');
    assert.deepEqual([admitted.request.id, admitted.request.archetype], [plan.actorId, plan.type.id]);
    assert.equal(arena.admission(state, { ...observation, player: plan.center }, read, revision).reason, 'obstructed');
    const rewards = compileRewardSites(graph, geometry, furnishing, binding);
    const loot = rewards.rows.find(row => row.roomId === plan.roomId);
    const reward = { ...id, revision: revision(), rewardId: loot.id, player: midpoint(loot.cell) };
    assert.equal(rewards.proposal(state, reward, read, revision).reason, 'progression-locked');
    const eligible = rewards.proposal({ ...state, defeatedBosses: [plan.id] }, reward, read, revision);
    assert.equal(eligible.reason, 'owner-review');
    assert.equal(eligible.request.claimId, loot.claimId);
    assert.equal(JSON.stringify(live.save()), pristine);
    report.lowestArena = { approach, passage: passage.id, plan, admitted, reward: eligible.request,
      gateRequired: gates.at(-1), beforeDefeatRefused: true, overlapRefused: true, nativeProposalsOnly: true };
  }

  if (crushingCeiling) {
    const spec = trapCatalog(geometry, furnishing).find(row => row.roomId === 'r1.8');
    assert.deepEqual([spec.id, spec.family, spec.axis], ['trap:r1.8', 'crushing-ceiling', 'z']);
    const [passage] = routeFor(second.upperRoom, spec.roomId, [key.gateId, second.gateId]).legs;
    assert.deepEqual([passage.from, passage.to, passage.id], [second.upperRoom, spec.roomId, 'e38']);
    const center = centers.get(spec.roomId);
    const ready = [center[0], center[1], Math.max(...spec.trigger.map(cell => cell[2])) + 3];
    const side = [Math.max(...spec.trigger.map(cell => cell[0])) + 1, center[1], center[2]];
    const route = expand(centers.get(passage.from), passage.points);
    const readyIndex = route.findIndex(cell => cell.every((value, axis) => value === ready[axis]));
    assert.ok(readyIndex > 0 && readyIndex < route.length - 1);
    assert.deepEqual(route.at(-1), center);
    const approach = checked(route.slice(0, readyIndex + 1));
    const trigger = checked(route.slice(readyIndex));
    const sidestep = checked(expand(center, [['x', side[0] + .5]]));
    assert.ok([...spec.trigger, ...spec.path].every(cell => world.get(...cell) === BLOCK.AIR));

    const observe = (state, tick, [x, y, z]) => advanceTrap(spec, state, {
      tick, body: [x + .5 - BODY_RADIUS, y, z + .5 - BODY_RADIUS,
        x + .5 + BODY_RADIUS, y + BODY_HEIGHT, z + .5 + BODY_RADIUS],
      readCell: (...cell) => world.get(...cell),
    });
    const quiet = observe(initialTrapState(), 0, ready);
    assert.equal(quiet.state.phase, 'ready');
    const warning = observe(quiet.state, 1, center);
    assert.deepEqual(warning.cues, ['warning']);
    assert.deepEqual(warning.exposure, []);
    const active = observe(warning.state, warning.state.until, center);
    assert.deepEqual(active.cues, ['activate']);
    assert.deepEqual(active.exposure, []);
    const floorTick = active.state.until - 1;
    const hit = observe(active.state, floorTick, center);
    assert.deepEqual(hit.exposure, [center]);
    assert.deepEqual(observe(active.state, floorTick, side).exposure, []);
    const cooldown = observe(hit.state, hit.state.until, ready);
    assert.equal(cooldown.state.phase, 'cooldown');
    assert.equal(JSON.stringify(live.save()), pristine);
    report.crushingCeiling = { spec, passage, ready, center, side, approach, trigger, sidestep,
      phases: { quiet, warning, active, hit, cooldown }, sideOutsideStrike: true };
  }
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, hub, rooms: [...new Set(prelude.map(row => row.to))], key: key.keyId, hatch: key.gateId,
  stairPositions: stair.route.length, unchanged: true }));
