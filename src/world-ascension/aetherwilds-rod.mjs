import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { BLOCK, BODY_HEIGHT, BODY_RADIUS, collides, raycast } from '../voxel.mjs';

const boxes = [[.22, 0, .22, .78, .12, .78], [.44, .12, .44, .56, 1.25, .56],
  [.29, 1.03, .45, .71, 1.15, .55], [.39, 1.25, .39, .61, 1.39, .61]];
const shape = prototypeSurfaceMesh({ prototypeOnly: true, boxes });
const asCell = point => [point.x, point.y, point.z];

export function aetherwildsRodPair(site, arrival) {
  return Object.freeze({
    id: 'aw:pair:' + site.id.split(':').slice(3).join(':'),
    a: Object.freeze({ dimension: 'main', x: site.origin.x + 1, y: site.origin.y + 1, z: site.origin.z - 1 }),
    b: arrival.rod,
  });
}

export function aetherwildsRodFootprint(pair) {
  const [x, y, z] = asCell(pair.a);
  return [[x, y - 1, z], [x, y, z], [x, y + 1, z]];
}

export function observeAetherwildsRodAnchor(world, pair, player, eye, facing, resident, readRevision) {
  if (!player?.onGround || ![player.x, player.feet, player.z].every(Number.isFinite) ||
      !collides(world, player.x, player.feet - .05, player.z)) return null;
  const [floor, base, head] = aetherwildsRodFootprint(pair);
  if (![floor, base, head].every(cell => resident(...cell)) ||
      world.base.aetherwildsGatewayMaterial(world.get(...floor))?.symbol !== 'aw:ancient-rune-masonry' ||
      world.get(...base) !== BLOCK.AIR || world.get(...head) !== BLOCK.AIR ||
      world.edits.has(base.join(',')) || world.edits.has(head.join(','))) return null;
  const [x, y, z] = base;
  const orderedDisplacement = [x + .5 - eye[0], y + .72 - eye[1], z + .5 - eye[2]];
  const reach = Math.hypot(...orderedDisplacement);
  if (reach > 2.7 || reach <= .01 ||
      orderedDisplacement.reduce((dot, delta, axis) => dot + delta * facing[axis], 0) < reach * .97 ||
      raycast(world, eye, orderedDisplacement, reach, { includeNaturalPack2Water: true })) return null;
  if (boxes.some(([x0, y0, z0, x1, y1, z1]) => x + x0 < player.x + BODY_RADIUS && x + x1 > player.x - BODY_RADIUS &&
      y + y0 < player.feet + BODY_HEIGHT && y + y1 > player.feet &&
      z + z0 < player.z + BODY_RADIUS && z + z1 > player.z - BODY_RADIUS)) return null;
  return { pair, revision: readRevision() };
}

export function aetherwildsRodVertices(anchor) {
  const data = new Float32Array(shape.indices.length * 9);
  for (let i = 0; i < shape.indices.length; i++) {
    const position = shape.indices[i] * 3;
    const [x, y, z] = shape.positions.subarray(position, position + 3);
    const normalY = shape.normals[position + 1];
    const [r, g, b] = y > 1.24 ? [.70, .87, .93] : [.42, .56, .63];
    const shade = normalY > 0 ? 1 : normalY < 0 ? .56 : .83;
    data.set([anchor.x + x, anchor.y + y, anchor.z + z, r * shade, g * shade, b * shade, x, y, 0], i * 9);
  }
  return data;
}
