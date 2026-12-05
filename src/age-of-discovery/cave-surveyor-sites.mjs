import { BLOCK, baseBlock } from '../voxel.mjs';

// Native v41 surveys found these anchors in three closed, disjoint legacy
// cave volumes. Each has a supported approach through the original terrain.
export const caveSurveyorSites = Object.freeze([
  [64, -1, 114], [-230, 3, 130], [64, -1, -165],
  [-226, 0, -158], [-300, 4, 483], [504, 2, -37],
]
  .map(cell => Object.freeze({ cell: Object.freeze(cell), id: 'cave:legacy:v41:180:' + cell.join(':') })));

export function caveSurveyorLocation(position) {
  if (position?.onGround !== true) return null;
  return caveSurveyorSites.find(({ cell: [x, y, z] }) =>
    Math.floor(position.x) === x && Math.abs(position.feet - y) <= .025 && Math.floor(position.z) === z) ?? null;
}

export function originalSurveyCave(world, cell) {
  const [x, y, z] = cell;
  return baseBlock(x, y, z, world.seed) === BLOCK.AIR && baseBlock(x, y + 1, z, world.seed) === BLOCK.AIR &&
    [-1, 0, 1, 2].every(offset => !world.edits.has([x, y + offset, z].join(',')));
}
