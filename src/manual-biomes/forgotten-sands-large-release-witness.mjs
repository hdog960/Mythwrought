// Mount the already surveyed 63-block pyramid over pinned released terrain.
import { prepareP0Seed179LargeSite, P0_SEED179_LARGE_SITE } from './forgotten-sands-seed179-large.mjs';

const key = (x, y, z) => `${x},${y},${z}`;

export function mountP0LargeRelease(cells, { P, H, generator }) {
  const { seed } = P0_SEED179_LARGE_SITE;
  const baseProfile = P.fourRegionProfile(seed, generator);
  const ids = new Map(), upper = new Set();
  for (const [x, y, z, id] of cells) {
    ids.set(key(x, y, z), id);
    if (y >= 20) upper.add(H.physicalRegionAt(x, y, z).key);
  }
  class PyramidWitness extends P.FourRegionWorld {
    naturalAndLandmarkBlock(x, y, z) {
      return ids.get(key(x, y, z)) ?? super.naturalAndLandmarkBlock(x, y, z);
    }
    upperNaturalOccupied(owner) { return upper.has(owner) || super.upperNaturalOccupied(owner); }
    set() { throw Error('Large pyramid witness is read-only'); }
    save() { throw Error('Large pyramid witness is read-only'); }
  }
  return new PyramidWitness(seed, baseProfile);
}

export function qualifyP0LargeRelease({ P, V, F, H, generator }) {
  const { world: source, selected, walkCertified } = prepareP0Seed179LargeSite();
  if (!walkCertified || selected.approach?.turn !== 3) throw Error('Original western pyramid route changed');
  const { view, site, floor, maxY, approach } = selected;
  const baseProfile = P.fourRegionProfile(site.seed, generator), released = new P.FourRegionWorld(site.seed, baseProfile);
  const baseline = JSON.stringify(released.save()), radius = (site.size - 1) / 2 + 8;
  const cells = [];
  let sourceCells = 0;
  for (let x = site.x - radius; x <= site.x + radius; x++) for (let z = site.z - radius; z <= site.z + radius; z++) {
    for (let y = -3; y <= maxY; y++) {
      const prior = source.get(x, y, z), actual = released.get(x, y, z), proposed = view.get(x, y, z);
      if (y <= 19) {
        sourceCells++;
        if (prior !== actual || source.environmentCaves.get(x, y, z) !== released.environmentCaves.get(x, y, z))
          throw Error('Released pyramid source mismatch at ' + key(x, y, z));
      }
      if (prior === proposed) continue;
      if (prior !== V.BLOCK.AIR || actual !== V.BLOCK.AIR || released.environmentCaves.get(x, y, z) !== undefined)
        throw Error('Pyramid occupies protected source at ' + key(x, y, z));
      cells.push([x, y, z, proposed]);
    }
  }
  const world = mountP0LargeRelease(cells, { P, H, generator });
  const from = approach.start, to = { x: site.x + .5, z: site.z + .5, feet: floor + 1 };
  function walk(start, end) {
    const actor = { ...start, yaw: Math.PI / 2, vX: 0, vZ: 0, vY: 0, onGround: true, coyote: .09, jumpBuffer: 0 };
    const direction = Math.sign(end.x - start.x);
    let frames = 0;
    while ((end.x - actor.x) * direction > .14 && frames++ < 900) {
      F.stepPlayer(world, actor, { forward: direction }, 1 / 60);
      if (V.collides(world, actor.x, actor.feet, actor.z)) throw Error('Released pyramid walk collided');
    }
    for (let frame = 0; frame < 25; frame++) F.stepPlayer(world, actor, {}, 1 / 60);
    if (!actor.onGround || Math.abs(actor.x - end.x) >= .5 || Math.abs(actor.feet - end.feet) >= .12)
      throw Error('Released pyramid walk missed the supported endpoint');
    return frames;
  }
  const movement = { forward: walk(from, to), reverse: walk(to, from) };
  if (JSON.stringify(released.save()) !== baseline) throw Error('Released pyramid audit changed the source save');
  return { world, site, floor, maxY, cells, approachStart: from, sourceCells, movement, baseProfile };
}
