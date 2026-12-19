import { BLOCK } from '../voxel.mjs';

// Exact west-to-east lane through the Builder's woodland rack grove,
// open cart ring, and sapling depot. The shared owner transforms the local
// route and checks the original mounted floor and fixtures at each placement.
export const forestLumberyardWorkday = Object.freeze({
  canonicalId: 'r3:lumberyard:enchanted-forest:small:1',
  sourceVersion: '0a329532fb4cb5a6b20934e7b9d390074a5a8cfbd2aa1a0374a7dda6bed95633',
  turns: 0, extents: { x: 26, z: 25 }, key: 'forest-lumberyard', building: 'Forest Lumberyard',
  displayName: 'Lumberyard Worker', occupation: 'lumber-worker', floor: 59,
  route: [[8, 2, 15], [9, 2, 15], [10, 2, 15], [11, 2, 15], [12, 2, 15],
    [12, 2, 14], [12, 2, 13], [12, 2, 12], [12, 2, 11], [12, 2, 10],
    [13, 2, 10], [13, 2, 11], [13, 2, 12], [13, 2, 13], [13, 2, 14],
    [13, 2, 15], [13, 2, 16], [13, 2, 17], [13, 2, 18], [14, 2, 18],
    [15, 2, 18], [16, 2, 18], [17, 2, 18], [18, 2, 18], [19, 2, 18]],
  fixtures: [
    { at: [19, 2, 5], block: BLOCK.WOOD },
    { at: [20, 2, 20], pack2: true, numericId: 59, orientation: 0 },
  ],
  intents: {
    travel: ['walk-to-sapling-depot', 'return-to-livingwood-rack-grove'],
    rest: ['attend-sapling-depot', 'attend-livingwood-rack-grove'],
  },
});
