import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { inspectPuzzleClue, puzzleCatalog } from '../../src/forgotten-depths/puzzles.mjs';
import { secretCatalog } from '../../src/forgotten-depths/secrets.mjs';
import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { raycast } from '../../src/voxel.mjs';
import { expandDungeonCourse, verifyDungeonCourse } from '../../tools/world-ascension/dungeon-course.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

/** Reuse the qualified original seed, owner receipts and mounted collision. */
export async function prepareRotatedSwitchCourse() {
  const [landingBytes, proofBytes] = await Promise.all([
    readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-13/v923-business-seed-181-native.json', import.meta.url)),
    readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/seed-181-v120-original-switch-e26-native.json', import.meta.url)),
  ]);
  assert.equal(sha(proofBytes), 'ace4f0a8be0b31456cb19862d0f1474799aafc1ef862c16ca8372a46ab638fb4');
  const proof = JSON.parse(proofBytes), approach = JSON.parse(landingBytes);
  const { seed, generator, dungeon } = proof;
  assert.equal(sha(landingBytes), proof.fixtureSha256);
  assert.deepEqual([seed, generator, approach.dungeon], [181, 'mythwrought-world-ascension-v120', dungeon]);
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const terrain = new Pack2LiveWorld(base);
  const world = mountClosedV41Entrance(terrain, { getItem: () => null });
  assert.deepEqual([world.forgottenDepthsSource, base.generatedDungeonSite], [dungeon, approach.site]);
  assert.equal(sha([...base.generatedUnderworldCutKeys()].sort().join(';')), approach.cutDigest);
  assert.equal(sha(JSON.stringify(terrain.save())), proof.terrainSha256);
  const layout = world.forgottenDepthsLayout;
  const { graph, geometry, furnishing } = layout;
  const spec = puzzleCatalog(geometry, furnishing).find(spec => spec.id === proof.puzzle.id);
  const secret = secretCatalog(graph, geometry, furnishing).find(spec => spec.id === proof.secret.id);
  assert.deepEqual([spec, secret], [proof.puzzle, proof.secret]);
  const centre = id => {
    const room = geometry.rooms.find(room => room.id === id);
    return [room.x, room.y + 1, room.z];
  };
  function course(from, to, doors = []) {
    const plan = physicalRoute(graph, geometry, furnishing, from, to, doors);
    assert.ok(plan);
    return plan.legs.map(leg => ({ from: leg.from, to: leg.to, edge: leg.id,
      ...verifyDungeonCourse(world, expandDungeonCourse(world, centre(leg.from), leg.points)) }));
  }
  const legs = course('r0.1', spec.roomId);
  assert.deepEqual(legs.map(leg => leg.edge), proof.edges.slice(1, 3));
  const centreCell = centre(spec.roomId);
  const local = ([x, , z]) => verifyDungeonCourse(world, expandDungeonCourse(world, centreCell, [['x', x], ['z', z]]));
  const visits = spec.stations.map(station => {
    const body = station.cell.map((value, index) => value + (index === 1 ? 0 : .5));
    const clue = inspectPuzzleClue(spec, furnishing.theme, { station: station.id, body }, (...cell) => world.get(...cell));
    assert.equal(clue?.station, station.id);
    return { station, clue, ...local(station.cell) };
  });
  const cells = secret.gate.cells;
  const readGate = () => cells.map(cell => world.get(...cell));
  const closed = readGate();
  assert.ok(cells.length === 12 && closed.every(id => id === 3 || id === 8));
  const doorApproach = local(secret.anchor);
  const aims = cells.filter(cell => cell[0] === secret.anchor[0] && cell[1] === secret.anchor[1] + 1);
  assert.equal(aims.length, 1);
  const [anchorX, anchorY, anchorZ] = secret.anchor;
  const eye = [anchorX + .5, anchorY + 1.55, anchorZ + .5];
  const direction = aims[0].map((coordinate, axis) => coordinate + .5 - eye[axis]);
  assert.deepEqual(raycast(world, eye, direction, 3)?.hit, aims[0]);
  assert.equal(layout.gateAt(aims[0])?.id, secret.id);
  const socket = approach.route.findIndex(cell => cell.join(',') === dungeon.socket.join(','));
  assert.ok(socket > 0);
  verifyDungeonCourse(world, approach.route.slice(socket - 1));
  let passage, opened;
  try {
    layout.projectOpenDoors([secret.id]);
    [passage] = course(secret.from, secret.to, [secret.id]);
    assert.equal(passage.edge, secret.id);
    assert.ok(passage.route.some(cell => cell.join(',') === secret.anchor.join(',')));
    opened = readGate();
    assert.ok(opened.every(id => id === 0));
    assert.equal(layout.gateAt(aims[0]), null);
  } finally {
    layout.projectOpenDoors([]);
  }
  assert.equal(sha(JSON.stringify(terrain.save())), proof.terrainSha256);
  const receipts = proof.receipts.filter(row => row.request.source === 'dungeon:puzzle:interact');
  const reveal = proof.receipts.find(row => row.request.source === 'dungeon:concealed-door:reveal');
  const sequence = receipts.map(row => spec.stations.findIndex(station => station.id === JSON.parse(row.outcome).station));
  assert.deepEqual(sequence, [0, 3]);
  const concealed = { id: secret.id, to: secret.to, anchor: secret.anchor, approach: doorApproach,
    cells, closed, opened, passage, receipt: JSON.parse(reveal.outcome).receipt };
  return { seed, generator, dungeon, approach, proofSha256: sha(proofBytes), partialDigest: proof.partialDigest,
    finalDigest: proof.finalDigest, terrainSha256: proof.terrainSha256,
    stations: [{ spec, course: legs, visits, sequence, receipts, progress: proof.progression.puzzleProgress, concealed }] };
}
