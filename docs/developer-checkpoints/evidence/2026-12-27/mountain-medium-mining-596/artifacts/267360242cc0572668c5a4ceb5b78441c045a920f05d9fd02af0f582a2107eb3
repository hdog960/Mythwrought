import { villageButcherWares } from './original-shop-wares.mjs';

const wares = new Map(villageButcherWares.map(ware => [ware.canonicalId, ware]));
const counter = (at, orientation) => ({ asset: 'pack5:086', at, orientation, variant: 'ledger-service' });
const crate = at => ({ at, numericId: 170, orientation: 0 });
const table = at => ({ at, numericId: 172, orientation: 0 });

// Two authored staff rooms: a dry or cold store of salted goods, or the cutting room.
const fromStore = { travel: ['walk-to-provisioning-counter', 'return-to-salted-store'],
  rest: ['staff-provisioning-counter', 'pack-salted-provisions'] };
const fromCuttingRoom = { travel: ['walk-to-provisioning-counter', 'return-to-preparation-hall'],
  rest: ['staff-provisioning-counter', 'prepare-provision-cuts'] };
const line = (from, to) => Array.from({ length: Math.max(...from.map((value, axis) => Math.abs(to[axis] - value))) + 1 },
  (_, step) => from.map((value, axis) => value + step * Math.sign(to[axis] - value)));
/** Straight authored-floor legs through these corners, one cell at a time. */
const course = (...corners) => corners.slice(1).reduce((cells, corner) => cells.concat(line(cells.at(-1), corner).slice(1)), [corners[0]]);

// Exact small originals with one north door. Counters and trays keep the stock butcher fixture choice, and each course
// joins the original's own store or cutting room to the staff side of its counter on one unbroken authored floor.
const originals = [
  {
    // The west salted-food coldstore and its salt larder supply the counter authored as caravan-salt-meats.
    key: 'khasim', canonicalId: 'r2:butcher:desert:small:02',
    sourceVersion: '3124acd2086aab791731c5d5688a6f8effe132609c029492cdc211dd40c4e3c3',
    placementContractSha256: '449f8ff9f5fdcad6933223c659e8e30aff7feec0a8529edb3f8ff718e5145d49',
    building: 'Khasim Cooling-Tower Meat Exchange', extents: { x: 31, y: 15, z: 32 },
    route: course([4, 2, 18], [7, 2, 18], [7, 2, 14], [10, 2, 14], [10, 2, 5]), publicCell: [12, 2, 5],
    publicCourse: course([15, 2, 0], [15, 2, 5], [12, 2, 5]), intents: fromStore,
    fixtures: [counter([11, 2, 5], 3), counter([19, 2, 6], 1),
      { asset: 'pack5:087', at: [15, 2, 10], orientation: 2, variant: 'stepped-market-tray' }, crate([4, 2, 15])],
  },
  {
    key: 'greenbark', canonicalId: 'r2:butcher:enchanted-forest:small:01',
    sourceVersion: 'b0707d7096da5f4f9bdaa488ec7dbab735dfc29ce8582719bd178b8b8839a90f',
    placementContractSha256: '71ecda77c670b54a451e4af5e1b4daa3f10c1e8a40310ca36b376960fb3276a5',
    building: 'Greenbark Herb Butchery', extents: { x: 25, y: 14, z: 23 },
    route: course([19, 2, 15], [19, 2, 4]), publicCell: [17, 2, 4],
    publicCourse: course([12, 2, 0], [12, 2, 4], [17, 2, 4]), intents: fromCuttingRoom,
    fixtures: [counter([4, 2, 4], 3), counter([6, 2, 4], 3), counter([18, 2, 4], 1), counter([20, 2, 4], 1), table([20, 2, 15])],
  },
  {
    key: 'stonefield', canonicalId: 'r2:butcher:temperate:small:01',
    sourceVersion: 'b48ce634df9d13ff4124c9760803636050058b8fa4a277cf8a77df69aa0c40a0',
    placementContractSha256: 'b2a49d04fc2d4c1dc1b3dcdfa3d0ca441f68380390d1f7655d8d60dc1bd2f79a',
    building: 'Stonefield Covered Butcher Hall', extents: { x: 21, y: 12, z: 19 },
    route: course([15, 2, 12], [15, 2, 4]), publicCell: [13, 2, 4],
    publicCourse: course([10, 2, 0], [10, 2, 4], [13, 2, 4]), intents: fromCuttingRoom,
    fixtures: [counter([4, 2, 4], 3), counter([6, 2, 4], 3), counter([14, 2, 4], 1), counter([16, 2, 4], 1), table([16, 2, 12])],
  },
  {
    // The insulated west rock-salt pantry supplies its own side of the public counter.
    key: 'stonechill', canonicalId: 'r2:butcher:mountain:small:01',
    sourceVersion: 'cc0046f29ae967ada73acf71329d65242c080671a6c35ecbbe1fc54c199bb93b',
    placementContractSha256: '073d7c0d52b881c1233000707edf43ddb79e7439225b03e5ed546120e6373f16',
    building: 'Stonechill Salt & Cutters', extents: { x: 25, y: 14, z: 25 },
    route: course([5, 2, 16], [5, 2, 7]), publicCell: [7, 2, 7],
    publicCourse: course([12, 2, 0], [12, 2, 7], [7, 2, 7]), intents: fromStore,
    fixtures: [counter([4, 2, 5], 3), counter([18, 2, 5], 1), counter([6, 2, 7], 3), counter([20, 2, 7], 1), crate([3, 2, 15])],
  },
  {
    key: 'whiteiron', canonicalId: 'r2:butcher:snow:small:01',
    sourceVersion: 'a6d7e9373144bf6dcb0c8f49275ebf2dfbdb8406c6bc3d0cc9b752020af0f4e5',
    placementContractSha256: 'f3105365319193fe0f3b01c065129e7d45a2683e755bf506293093bcae9106be',
    building: 'Whiteiron Double-Lock Butchery', extents: { x: 23, y: 13, z: 21 },
    route: course([17, 2, 13], [17, 2, 6]), publicCell: [15, 2, 6],
    publicCourse: course([11, 2, 0], [11, 2, 6], [15, 2, 6]), intents: fromCuttingRoom,
    fixtures: [counter([4, 2, 6], 3), counter([6, 2, 6], 3), counter([16, 2, 6], 1), counter([18, 2, 6], 1), table([18, 2, 14])],
  },
];
export const villageButchers = Object.freeze(originals.map(row => Object.freeze({ ...row,
  biome: row.canonicalId.split(':')[2], turns: 0, displayName: 'Butcher', occupation: 'butcher', appearance: 'aw:seed-trader',
  // Every cell of these courses stands on the original oak floor, pack2:013.
  floor: 59, publicShift: 0, registryGeneration: 'civ-' + row.key + '-butcher-v1',
  stockPolicyRevision: wares.get(row.canonicalId).policy })));
export const villageButcherForPlot = plot => villageButchers.find(row =>
  row.canonicalId === plot?.canonicalId && row.sourceVersion === plot.sourceVersion && plot.turns === row.turns);
