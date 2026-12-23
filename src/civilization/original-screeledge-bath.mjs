import { BLOCK } from '../voxel.mjs';

export const originalScreeledgeBath = {
  key: 'screeledge-switchback-stone-baths', canonicalId: 'r1:bathhouse:mountain:small:001',
  sourceVersion: '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954',
  turns: 0, extents: { x: 19, z: 23 }, building: 'Screeledge Switchback Stone Baths',
  displayName: 'Screeledge Bath Attendant', occupation: 'bath-attendant', appearance: 'aw:seed-trader',
  publicService: 'bathhouse', publicShift: 0, publicCell: [13, 1, 14], floor: BLOCK.STONE,
  fixture: { at: [5, 1, 4], block: BLOCK.WOOD },
  routeOffset: [
    [9.5, 1, 4.5], [10.5, 1, 4.5], [11.5, 1, 4.5], [12.5, 1, 4.5], [12.5, 1, 5.5],
    [13.5, 1, 5.5], [13.5, 1, 6.5], [13.5, 1, 7.5], [13.5, 1, 8.5], [13.5, 1, 9.5],
    [13.5, 1, 10.5], [13.5, 1, 11.5], [13.5, 1, 12.5], [13.5, 1, 13.5], [14.5, 1, 13.5], [14.5, 1, 14.5],
  ],
  intents: { travel: ['walk-to-bathing-court', 'return-to-changing-room'],
    rest: ['attend-bathing-court', 'attend-changing-room'] },
};
