// Source-local bearing masks from the frozen north-facing module. Keep the
// ordinary sandstone floor rule for every independent tile. No saved flags.
const source = '4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3';
export const snowTower = plan => plan.canonicalId === 'r3:watchtower:snow:large:2' &&
  plan.sourceVersion === source && plan.turns === 0;
const floor = [[3,21,0,0],[3,32,1,2],[0,32,3,4],[0,3,5,23],[6,45,5,11],[6,21,12,23],
  [32,45,12,13],[29,44,21,30],[0,21,24,26],[3,21,27,30],[3,44,31,35],[3,21,36,41],
  [29,44,36,54],[0,21,42,57]];
const deck = [[3,21,0,4],[3,3,5,23],[6,21,5,23],[3,21,24,57]];
// Excludes the four discontinuous columns over openings.
const piers = [[3,14,0,0],[17,21,0,0],[3,3,1,2],[21,21,12,30],[3,3,27,41],
  [21,21,36,56],[3,14,57,57],[17,21,57,57]];
const backing = 'moonwoven-glaze-sandstone-backed';
const tile = r => r?.[3] === 'pack5:081' && r[5] === backing;
const reject = () => { throw Error('Incomplete or unsupported Moonwoven tower'); };
const certified = new WeakMap();

// One translated, complete assembly fits the sidecar. A second would exceed
// its 4096 rows. The seed, coordinates and neighboring ordinary tiles can vary.
export function towerStructure(rows, independent, expectedOrigin) {
  if (rows.length < 3070 && !expectedOrigin) return null;
  const group = rows.filter(r => tile(r) && !independent([r[0],r[1]-1,r[2]]));
  if (!group.length && !expectedOrigin) return null;
  if (group.length !== 3070 || group.some(r => r.length !== 6 || r[4] !== 0 ||
      !r.slice(0,3).every(Number.isSafeInteger))) reject();
  const min = i => Math.min(...group.map(r => r[i]));
  const origin = [min(0), min(1)-1, min(2)];
  if (expectedOrigin && origin.join() !== expectedOrigin.join()) reject();
  const at = (x,y,z) => [origin[0]+x, origin[1]+y, origin[2]+z];
  const members = new Map(group.map(r => [r.slice(0,3).join(), r]));
  const row = p => members.get(p.join()) ?? reject();
  function cells(rects, y) {
    const result = [];
    for (const [x0,x1,z0,z1] of rects)
      for (let z=z0; z<=z1; z++) for (let x=x0; x<=x1; x++) result.push(at(x,y,z));
    return result;
  }
  const floors = cells(floor,1), tops = cells(deck,19), roots = cells(piers,19);
  const insets = [2,3,4].map(y => at(3,y,16));
  const seats = new Set(floors.map(p => p.join())), walls = new Set();
  const upper = new Set(tops.map(p => p.join()));
  for (const p of [...floors,...tops,...insets]) row(p);
  const inset = new Set(insets.map(p => p.join()));
  return {origin, members, seats, walls, inset, upper, floors: floors.map(row),
    finish(fixture, world, place) {
      // Manual14 must already be physically mounted on the supported floor.
      const ordered = roots.slice(), seen = new Set(), joints = new Map();
      for (const [x,y,z] of roots) {
        if (!seats.has([x,y-18,z].join()) || !fixture.cell([x,y-18,z])) reject();
        for (let h=y-1; h>y-18; h--) {
          const p = [x,h,z], m = world.manual14Layer?.get(p);
          if (m?.asset !== 'pack1:002' || m.sourcePack !== 1 || m.orientation !== 0 ||
              m.variant !== 'lower' || !m.shape.collisionBoxes.some(b => b.join() === '0,0,0,1,1,1') ||
              world.ownsForgottenDepthsConstructionCell?.(...p)) reject();
          walls.add(p.join());
        }
        seen.add([x,y,z].join());
      }
      // All edges are full-face joints. Issue each joint only after its
      // parent was placed, starting from all 91 independent vertical seats.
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
