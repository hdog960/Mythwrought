export function entranceOpeningNearby(openings, x, z) {
  const bx = Math.floor(x), bz = Math.floor(z);
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      if (openings.has([bx + dx, bz + dz].join(','))) return true;
    }
  }
  return false;
}
