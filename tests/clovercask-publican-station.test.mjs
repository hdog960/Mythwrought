import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AUTHORED, CLOVERCASK, LEDGER_ROTATION, authoredServiceStation, coursePoints, judgeLedgers, roomAt,
  staffCourse, walkableCells,
} from '../src/civilization/clovercask-publican-station.mjs';

// Exact City record facts (scope civ:surface-v1:-88:3:1, placement 9e719c21...).
const CITY = {
  canonicalId: 'r1:tavern:temperate:large:002',
  sourceVersion: '1ce92aa74b25166298a5900aae3703dc86c8e6c7aee237a714e5e084d1128eec',
  dimensions: [43, 12, 36], entrance: [16, 1, 1], orientations: [0],
  notches: [[0, 0, 9, 8], [29, 0, 42, 9], [0, 24, 12, 35]],
};

test('identity matches the exact City candidate', () => {
  assert.equal(CLOVERCASK.canonicalId, CITY.canonicalId);
  assert.equal(CLOVERCASK.sourceVersion, CITY.sourceVersion);
  assert.deepEqual(CLOVERCASK.dimensions, CITY.dimensions);
  assert.deepEqual([AUTHORED.entry[0], AUTHORED.floorY, AUTHORED.entry[1]], CITY.entrance);
  assert.equal(LEDGER_ROTATION, 0);
});

test('two ledger-service fixtures exist, one in the lobby and one in the taproom', () => {
  const rows = judgeLedgers();
  assert.deepEqual(rows.map(r => [r.roomId, r.at]), [['lobby', [16, 5]], ['taproom', [14, 17]]]);
});

test('lobby ledger is not staffed: ingress room, staff side on the public route', () => {
  const lobby = judgeLedgers().find(r => r.roomId === 'lobby');
  assert.equal(lobby.purpose, 'ingress');
  assert.equal(lobby.onPublicRoute, true);
  assert.equal(lobby.staffed, false);
});

test('exactly one staffed station: the taproom ledger', () => {
  const s = authoredServiceStation();
  assert.ok(s);
  assert.equal(s.roomId, 'taproom');
  assert.deepEqual([s.at, s.staff, s.public], [[14, 17], [14, 16], [14, 18]]);
  assert.equal(judgeLedgers().filter(r => r.staffed).length, 1);
});

test('station refuses rather than guessing when the taproom ledger is missing', () => {
  const authored = { ...AUTHORED, fixtures: AUTHORED.fixtures.filter(f => !(f.roomId === 'taproom' && f.variant === 'ledger-service')) };
  assert.equal(authoredServiceStation(authored), null);
  assert.equal(staffCourse(authored), null);
});

test('station refuses when a fixture blocks the staff side', () => {
  const authored = { ...AUTHORED, fixtures: [...AUTHORED.fixtures, { at: [14, 16], roomId: 'taproom', kind: 'table', variant: null }] };
  assert.equal(authoredServiceStation(authored), null);
});

test('staff course: entrance to staff cell, unit steps, walkable, avoids the public front', () => {
  const cells = staffCourse();
  const open = walkableCells();
  assert.deepEqual(cells[0], [16, 1]);
  assert.deepEqual(cells.at(-1), [14, 16]);
  assert.equal(cells.length, 20);
  for (const [i, c] of cells.entries()) {
    assert.ok(open.has(c.join(',')), 'walkable ' + c);
    assert.ok(!(c[0] === 14 && c[1] === 18), 'never on the public front');
    for (const [x0, z0, x1, z1] of CITY.notches) assert.ok(!(c[0] >= x0 && c[0] <= x1 && c[1] >= z0 && c[1] <= z1), 'inside footprint ' + c);
    if (i) assert.equal(Math.abs(c[0] - cells[i - 1][0]) + Math.abs(c[1] - cells[i - 1][1]), 1, 'unit step at ' + i);
  }
  assert.deepEqual(cells.find(c => roomAt(AUTHORED, c) === 'taproom'), [17, 12]);
  assert.ok(cells.some(c => c[0] === 17 && c[1] === 11), 'enters through the lobby-taproom door');
});

test('course points are cell centers on the authored floor', () => {
  const points = coursePoints(staffCourse());
  assert.deepEqual(points[0], [16.5, 1, 1.5]);
  assert.deepEqual(points.at(-1), [14.5, 1, 16.5]);
});
