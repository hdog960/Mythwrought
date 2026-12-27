// Clovercask Fairground Tavern (r1:tavern:temperate:large:002) publican station.
// Pure, dependency-free: selects the one authored staffed ledger from the
// pinned authoring excerpt (inns-and-taverns.mjs lines 8-13, 184-218 at
// 566f736d) and derives the source-local staff course. No world access here;
// the runtime binding re-checks every point in the placed world.

export const CLOVERCASK = Object.freeze({
  canonicalId: 'r1:tavern:temperate:large:002',
  sourceVersion: '1ce92aa74b25166298a5900aae3703dc86c8e6c7aee237a714e5e084d1128eec',
  title: 'Clovercask Fairground Tavern',
  visitId: 'clovercask-temperate-city-neg88-3-1',
  dimensions: [43, 12, 36],
});

const room = (id, x0, z0, x1, z1) => ({ id, rect: [x0, z0, x1, z1] });
const door = (x, z, a, b) => ({ at: [x, z], rooms: [a, b] });
const fixture = (x, z, roomId, kind, variant = null) => ({ at: [x, z], roomId, kind, variant });
const counter = (x, z, roomId) => fixture(x, z, roomId, 'pack5:086', 'ledger-service');

// Copied from the authored excerpt. `interiorPiers` is the visible prefix only
// (the excerpt is cut after [8,22]); the runtime grounding check covers the rest.
export const AUTHORED = Object.freeze({
  plan: 'Two public approaches through the lobby serve a great taproom and open dining garden. Stores and three private rooms occupy the rear wings.',
  w: 43, d: 36,
  entry: [16, 1, 'lobby'],
  doors: [door(21, 6, 'lobby', 'side-parlor'), door(17, 11, 'lobby', 'taproom'),
    door(26, 11, 'side-parlor', 'taproom'), door(12, 17, 'taproom', 'stores'),
    door(29, 17, 'taproom', 'kitchen'), door(17, 24, 'taproom', 'west-private'),
    door(25, 24, 'taproom', 'supper-room'), door(36, 24, 'kitchen', 'east-private'),
    door(22, 29, 'west-private', 'supper-room'), door(32, 29, 'supper-room', 'east-private')],
  rooms: [
    room('lobby', 11, 2, 20, 10), room('side-parlor', 22, 2, 28, 10), room('taproom', 13, 12, 28, 23),
    room('stores', 2, 12, 11, 23), room('kitchen', 30, 12, 40, 23), room('west-private', 14, 25, 21, 33),
    room('supper-room', 23, 25, 31, 33), room('east-private', 33, 25, 40, 33),
  ],
  fixtures: [counter(16, 5, 'lobby'), fixture(25, 5, 'side-parlor', 'table'),
    counter(14, 17, 'taproom'), fixture(27, 16, 'taproom', 'table'), fixture(25, 18, 'taproom', 'table'),
    fixture(7, 17, 'stores', 'pack4:056'), fixture(35, 16, 'kitchen', 'table'), fixture(38, 19, 'kitchen', 'pack4:057'),
    fixture(17, 28, 'west-private', 'table'), fixture(25, 28, 'supper-room', 'table'), fixture(28, 30, 'supper-room', 'bench'),
    fixture(36, 28, 'east-private', 'table')],
  interiorPiers: [[12, 6], [16, 8], [19, 7], [24, 7], [26, 8], [5, 14], [8, 15], [5, 20], [8, 22]],
  floorY: 1,
});

// Rooms by authored purpose. The plan names the taproom as the served room;
// the lobby carries the two public approaches; stores and kitchen are service.
export const ROOM_PURPOSE = Object.freeze({
  lobby: 'ingress', 'side-parlor': 'public', taproom: 'served', 'supper-room': 'public',
  'west-private': 'guest', 'east-private': 'guest', stores: 'service', kitchen: 'service',
});

// pack5:086 ledger-service at rotation 0 (the authored helper passes no
// rotation): public side +z, staff side -z, as in the exact Saffroncup
// precedent (ledger [13,1,16], public [13,1,17], staff course ends [13.5,1,15.5]).
export const LEDGER_ROTATION = 0;
export const ledgerSides = ([x, z]) => ({ staff: [x, z - 1], public: [x, z + 1] });

const key = ([x, z]) => x + ',' + z;
const inRect = ([x, z], [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
export const roomAt = (authored, at) => authored.rooms.find(r => inRect(at, r.rect))?.id ?? null;
const cardinal = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function walkableCells(authored = AUTHORED) {
  const open = new Set();
  for (const { rect: [x0, z0, x1, z1] } of authored.rooms)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) open.add(key([x, z]));
  for (const { at } of authored.doors) open.add(key(at));
  open.add(key(authored.entry));
  for (const { at } of authored.fixtures) open.delete(key(at));
  for (const at of authored.interiorPiers) open.delete(key(at));
  return open;
}

function bfs(open, from, blocked = new Set()) {
  const dist = new Map([[key(from), 0]]), queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i];
    for (const [dx, dz] of cardinal) {
      const next = [x + dx, z + dz], id = key(next);
      if (!open.has(id) || blocked.has(id) || dist.has(id)) continue;
      dist.set(id, dist.get(key(queue[i])) + 1);
      queue.push(next);
    }
  }
  return dist;
}

// Cells that lie on at least one shortest walk from `from` to `to`.
function shortestCorridor(open, from, to) {
  const a = bfs(open, from), b = bfs(open, to), total = a.get(key(to));
  if (total === undefined) return new Set();
  return new Set([...open].filter(id => a.has(id) && b.has(id) && a.get(id) + b.get(id) === total));
}

// Every ledger-service fixture, judged by room purpose and actual approach.
export function judgeLedgers(authored = AUTHORED) {
  const open = walkableCells(authored);
  const entry = authored.entry.slice(0, 2);
  const publicDoors = authored.doors.filter(d => d.rooms.every(r => !['service'].includes(ROOM_PURPOSE[r])));
  return authored.fixtures.filter(f => f.kind === 'pack5:086' && f.variant === 'ledger-service').map(f => {
    const { staff, public: front } = ledgerSides(f.at);
    const purpose = ROOM_PURPOSE[f.roomId];
    const sidesInRoom = roomAt(authored, staff) === f.roomId && roomAt(authored, front) === f.roomId;
    const sidesOpen = open.has(key(staff)) && open.has(key(front));
    const fromEntry = bfs(open, entry);
    const staffReachable = fromEntry.has(key(staff));
    // The public must reach the front without stepping on the staff cell.
    const publicReachable = bfs(open, entry, new Set([key(staff)])).has(key(front));
    // The staff cell must not sit on a shortest public walk from the entrance
    // to any public door, or patrons would queue where the publican stands.
    const onPublicRoute = publicDoors.some(d => shortestCorridor(open, entry, d.at).has(key(staff)));
    const staffed = purpose === 'served' && sidesInRoom && sidesOpen && staffReachable && publicReachable && !onPublicRoute;
    return { at: f.at, roomId: f.roomId, purpose, staff, public: front, sidesInRoom, sidesOpen,
      staffReachable, publicReachable, onPublicRoute, staffed };
  });
}

// Exactly one staffed station, or null. Never both ledgers.
export function authoredServiceStation(authored = AUTHORED) {
  const staffed = judgeLedgers(authored).filter(row => row.staffed);
  return staffed.length === 1 ? staffed[0] : null;
}

// Deterministic source-local course from the entrance cell to the staff cell,
// avoiding the public front cell: unit steps, x-first neighbor order.
export function staffCourse(authored = AUTHORED, station = authoredServiceStation(authored)) {
  if (!station) return null;
  const open = walkableCells(authored);
  const blocked = new Set([key(station.public)]);
  const entry = authored.entry.slice(0, 2);
  const toStaff = bfs(open, station.staff, blocked);
  if (!toStaff.has(key(entry))) return null;
  const cells = [entry];
  let current = entry;
  while (key(current) !== key(station.staff)) {
    const [x, z] = current;
    const d = toStaff.get(key(current));
    const next = cardinal.map(([dx, dz]) => [x + dx, z + dz])
      .filter(c => toStaff.get(key(c)) === d - 1)
      .sort((p, q) => Math.abs(p[0] - entry[0]) - Math.abs(q[0] - entry[0]) || p[0] - q[0] || p[1] - q[1])[0];
    cells.push(next);
    current = next;
  }
  return cells;
}

// Source-local feet positions (cell centers on the authored floor).
export const coursePoints = (cells, y = AUTHORED.floorY) => cells.map(([x, z]) => [x + .5, y, z + .5]);
export const toLocal = ([x, z], y = AUTHORED.floorY) => [x, y, z];
