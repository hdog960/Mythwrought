// Frozen north-facing watchtower 2 load paths. Rectangles are inclusive
// [minX,maxX,minZ,maxZ]. Piers omit all four interrupted columns per size.
const towers = [
  { id: 'r3:watchtower:snow:small:2', count: 947, height: 11, insetZ: 11,
    version: 'ac42186fb42798999500f02de09dc04f570316abdbdd8161a4a37c56f55beffa',
    floor: [[0,14,0,3],[18,24,2,3],[0,24,4,4],[0,3,5,5],[6,24,5,6],[3,3,6,6],
      [0,3,7,15],[6,14,7,13],[18,24,7,8],[16,24,12,13],[6,24,14,15],[0,24,16,16],
      [0,14,17,21],[16,24,17,27],[3,14,22,29]],
    deck: [[3,14,0,4],[3,3,5,15],[6,14,5,15],[3,14,16,29]],
    piers: [[3,9,0,0],[12,14,0,0],[14,14,1,3],[3,3,6,6],[14,14,7,13],
      [14,14,17,28],[3,3,22,28],[3,9,29,29],[12,14,29,29]] },
  { id: 'r3:watchtower:snow:medium:2', count: 1883, height: 16, insetZ: 14,
    version: '347124cf63a3fafcdbc884b8a8225708ddcf0f7f070c4ee3ce5683fb858df5b9',
    floor: [[3,17,0,1],[0,17,2,4],[0,3,5,20],[6,17,5,5],[22,29,5,5],[6,29,6,9],
      [6,17,10,20],[22,29,10,11],[19,34,19,22],[0,17,21,22],[0,34,23,24],
      [3,34,25,26],[3,17,27,33],[19,34,27,44],[0,17,34,44]],
    deck: [[3,17,0,4],[3,3,5,20],[6,17,5,20],[3,17,21,44]],
    piers: [[3,11,0,0],[14,17,0,0],[3,3,1,1],[17,17,1,5],[17,17,10,22],
      [3,3,25,33],[17,17,27,43],[3,11,44,44],[14,17,44,44]] },
  { id: 'r3:watchtower:snow:large:2', count: 3070, height: 19, insetZ: 16,
    version: '4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3',
    floor: [[3,21,0,0],[3,32,1,2],[0,32,3,4],[0,3,5,23],[6,45,5,11],[6,21,12,23],
      [32,45,12,13],[29,44,21,30],[0,21,24,26],[3,21,27,30],[3,44,31,35],[3,21,36,41],
      [29,44,36,54],[0,21,42,57]],
    deck: [[3,21,0,4],[3,3,5,23],[6,21,5,23],[3,21,24,57]],
    piers: [[3,14,0,0],[17,21,0,0],[3,3,1,2],[21,21,12,30],[3,3,27,41],
      [21,21,36,56],[3,14,57,57],[17,21,57,57]] }
];
const sourceFor = plan => towers.find(t => t.id === plan.canonicalId &&
  t.version === plan.sourceVersion && plan.turns === 0);
export const snowTower = plan => Boolean(sourceFor(plan));
const backing = 'moonwoven-glaze-sandstone-backed';
const tile = r => r?.[3] === 'pack5:081' && r[5] === backing;
const reject = () => { throw Error('Incomplete or unsupported Moonwoven tower'); };
const certified = new WeakMap();

// A cold sidecar has no source label. Count narrows the search only. Verify
// the entire translated mask and its load paths, including after replacement.
export function towerStructure(rows, independent, expectedOrigin, previousVersion, plot) {
  if (rows.length < 947 && !expectedOrigin && !plot) return null;
  const group = rows.filter(r => tile(r) && !independent([r[0],r[1]-1,r[2]]));
  if (!group.length && !expectedOrigin && !plot) return null;
  const model = towers.find(t => t.count === group.length);
  if (!model || (previousVersion && previousVersion !== model.version) ||
      (plot && sourceFor(plot.plan) !== model) || group.some(r => r.length !== 6 || r[4] !== 0 ||
      !r.slice(0,3).every(Number.isSafeInteger))) reject();
  const {floor, deck, piers, height, insetZ, version} = model;
  const min = i => Math.min(...group.map(r => r[i]));
  const origin = [min(0), min(1)-1, min(2)];
  if (expectedOrigin && origin.join() !== expectedOrigin.join()) reject();
  if (plot && origin.join() !== plot.plan.origin.join()) reject();
  const at = (x,y,z) => [origin[0]+x, origin[1]+y, origin[2]+z];
  const members = new Map(group.map(r => [r.slice(0,3).join(), r]));
  const row = p => members.get(p.join()) ?? reject();
  function cells(rects, y) {
    const result = [];
    for (const [x0,x1,z0,z1] of rects)
      for (let z=z0; z<=z1; z++) for (let x=x0; x<=x1; x++) result.push(at(x,y,z));
    return result;
  }
  const floors = cells(floor,1), tops = cells(deck,height), roots = cells(piers,height);
  const insets = [2,3,4].map(y => at(3,y,insetZ));
  const seats = new Set(floors.map(p => p.join())), walls = new Set();
  const upper = new Set(tops.map(p => p.join()));
  for (const p of [...floors,...tops,...insets]) row(p);
  const inset = new Set(insets.map(p => p.join()));
  // No borrowing a missing member from another plot in the same draft.
  if (plot) {
    const local = new Map(plot.overlay.staticPlacements.map(r => [r.at.join(), r]));
    const own = (x,y,z) => local.get([x-origin[0], y-origin[1], z-origin[2]].join());
    for (const [x,y,z] of [...floors,...tops,...insets]) {
      const r = own(x,y,z);
      const role = y === origin[1]+1 ? 'floor' : y === origin[1]+height ? 'roof' : 'regional-inset';
      if (r?.asset !== 'pack5:081' || r.role !== role || r.orientation !== 'north' ||
          r.variant !== backing || (role === 'floor' && own(x,y-1,z)?.asset !== 'builtin:stone')) reject();
    }
    for (const [x,y,z] of roots) for (let h=y-1; h>origin[1]+1; h--)
      if (own(x,h,z)?.asset !== 'pack1:002') reject();
  }
  return {origin, version, members, seats, walls, inset, upper, floors: floors.map(row),
    finish(fixture, world, place) {
      // Manual14 must already be physically mounted on the supported floor.
      const ordered = roots.slice(), seen = new Set(), joints = new Map();
      for (const [x,y,z] of roots) {
        if (!seats.has([x,origin[1]+1,z].join()) || !fixture.cell([x,origin[1]+1,z])) reject();
        for (let h=y-1; h>origin[1]+1; h--) {
          const p = [x,h,z], m = world.manual14Layer?.get(p);
          if (m?.asset !== 'pack1:002' || m.sourcePack !== 1 || m.orientation !== 0 ||
              m.variant !== 'lower' || !m.shape.collisionBoxes.some(b => b.join() === '0,0,0,1,1,1') ||
              world.ownsForgottenDepthsConstructionCell?.(...p)) reject();
          walls.add(p.join());
        }
        seen.add([x,y,z].join());
      }
      // All edges are full-face joints. Issue each joint only after its
      // parent was placed, starting from every continuous wall seat.
      certified.set(fixture, joints);
      for (const p of ordered) {
        place(row(p));
        const [x,y,z] = p;
        for (const q of [[x-1,y,z],[x+1,y,z],[x,y,z-1],[x,y,z+1]]) {
          const k = q.join();
          if (upper.has(k) && !seen.has(k)) {
            seen.add(k);
            joints.set(k,p);
            ordered.push(q);
          }
        }
      }
      if (seen.size !== tops.length) reject();
      for (const p of insets) place(row(p));
    }};
}

// Bound to a private fixture, never a caller-supplied 'supported' flag.
export function moonwovenJoint(fixture, id, anchor, rotation, variant) {
  if (id !== 'pack5:081' || variant !== backing || rotation !== 0) return false;
  const parent = certified.get(fixture)?.get(anchor.join());
  if (!parent) return false;
  const neighbor = fixture.cell(parent);
  return neighbor?.symbolicId === id && neighbor.rotation === rotation && neighbor.variant === variant;
}
