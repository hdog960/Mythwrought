import { villageLumberyardStockPolicy } from '../age-of-discovery/commerce-settlement.mjs';
import { BLOCK } from '../voxel.mjs';

// Lower half slabs put the feet at 1.5; the other authored yard floors are whole blocks.
const slab = Object.freeze({ asset: 'pack1:007', variant: 'lower' });
const timber = at => ({ at, block: BLOCK.WOOD });
const crate = at => ({ at, numericId: 170, orientation: 0 });
const planks = at => ({ at, pack2: true, numericId: 59, orientation: 0 });
const line = (from, to) => Array.from({ length: Math.max(...from.map((value, axis) => Math.abs(to[axis] - value))) + 1 },
  (_, step) => from.map((value, axis) => value + step * Math.sign(to[axis] - value)));
/** Straight authored-floor legs through these corners, one cell at a time. */
const course = (...corners) => corners.slice(1).reduce((cells, corner) => cells.concat(line(cells.at(-1), corner).slice(1)), [corners[0]]);

// Exact small and medium Village originals, and a large one that belongs to Towns, each with its own cut timber on the west and its own freight stock on the east. The worker
// carries between the two, as in the approved Desert and Forest yards. The original's idle machinery stays idle.
const originals = [
  {
    // From the frozen log racks, over the hall boards and the stone court, to the winter freight crates.
    key: 'snow-lumberyard-1', canonicalId: 'r3:lumberyard:snow:small:1', biome: 'snow', building: 'Snow Lumberyard',
    sourceVersion: 'dfb1fcb76b6d3c18da8d3b4466b11064db46e3e75be13df2f5e35c7a874dd42f',
    placementContractSha256: 'aeb6f3b5664c4d5099dd1aa126c14e3e7bcae750adb31ab076df254013f193d0',
    extents: { x: 27, z: 26 }, gate: [12, 2, 25], floor: [59, BLOCK.STONE],
    route: course([9, 2, 5], [17, 2, 5]), publicCell: [17, 2, 6], fixtures: [timber([8, 2, 5]), crate([18, 2, 5])],
  },
  {
    // From the rough rock lumber, across the freight spine, to the granite-ridge crates.
    key: 'mountain-lumberyard-1', canonicalId: 'r3:lumberyard:mountain:small:1', biome: 'mountain', building: 'Mountain Lumberyard',
    sourceVersion: 'f9b3ff6b141135280cfcd170e6607f4a35a44b29b6e527ce03c449e30a0af06c',
    placementContractSha256: '28cdbdc4dfbcc904a5359ee557e74fdf15009dc2b366fdc1e1ade23833d325ef',
    extents: { x: 29, z: 30 }, gate: [13, 2, 29], floor: slab,
    route: course([8, 1.5, 8], [22, 1.5, 8]), publicCell: [22, 1.5, 9], fixtures: [timber([7, 2, 8]), crate([23, 2, 8])],
  },
  {
    // From the rock-timber beam pile, round the open court, to the cliff-wrapped logs.
    key: 'mountain-lumberyard-2', canonicalId: 'r3:lumberyard:mountain:small:2', biome: 'mountain', building: 'Mountain Lumberyard',
    sourceVersion: '8ce3fd5c8b2ae31ef9d8e7564a63c5b993d86fec7c57e2295045163f27610c46',
    placementContractSha256: '02374f25202bb50d61d12111ab9aa0ce290509f61f239a28e8c01dec68744a7f',
    extents: { x: 29, z: 32 }, gate: [13, 2, 31], floor: slab,
    route: course([8, 1.5, 10], [20, 1.5, 10], [20, 1.5, 8]), publicCell: [19, 1.5, 8], fixtures: [timber([7, 2, 10]), crate([21, 2, 8])],
  },
  {
    // From the staggered raft logs, through the open cart court, to the dovetail planks.
    key: 'temperate-lumberyard-2', canonicalId: 'r3:lumberyard:temperate:small:2', biome: 'temperate', building: 'Temperate Lumberyard',
    sourceVersion: '80f99e9e9a5aa98499b3276c2dcff827328e3d14b27b6f53b62a0e02b65ab1d0',
    placementContractSha256: 'c3e98562988b601e8de9f934cda95032e9085eb7622198550f763a6906fbf6ff',
    extents: { x: 29, z: 28 }, gate: [14, 2, 27], floor: 59,
    route: course([9, 2, 7], [14, 2, 7], [14, 2, 12], [21, 2, 12], [21, 2, 13]), publicCell: [20, 2, 13], fixtures: [timber([8, 2, 7]), planks([21, 2, 14])],
  },
  {
    // From the frostproof stacked wood, across the freight spine, to the sled-cover bundles.
    key: 'snow-lumberyard-medium-1', canonicalId: 'r3:lumberyard:snow:medium:1', biome: 'snow', building: 'Snow Lumberyard',
    sourceVersion: '24911fd692f66cd8a887b99a1e349277dc240f484c4d3a7bc4ee4efad240a31e',
    placementContractSha256: 'cfd8d527b219f964c567e7b366a518e867b97adcc5c0789205e9982110ec229a',
    extents: { x: 36, z: 35 }, gate: [17, 2, 34], floor: slab,
    route: course([12, 1.5, 10], [12, 1.5, 11], [27, 1.5, 11]), publicCell: [27, 1.5, 12], fixtures: [timber([11, 2, 10]), crate([28, 2, 11])],
  },
  {"key":"temperate-lumberyard-1","canonicalId":"r3:lumberyard:temperate:small:1","biome":"temperate","building":"Temperate Lumberyard","sourceVersion":"07aaec83cf51726a04843e8712fc7bce6b9ddc815d1b047be8693603ef80ae85","placementContractSha256":"b12159d7f9460a0e9618185ed91660eb8ab1568efa707315b464f9a952acd2ae","extents":{"x":24,"z":21},"gate":[11,2,20],"floor":[59,2],"route":[[7,2,4],[8,2,4],[9,2,4],[10,2,4],[11,2,4],[12,2,4],[13,2,4],[14,2,4],[15,2,4],[16,2,4],[16,2,5],[16,2,6],[16,2,7],[16,2,8],[17,2,8],[18,2,8],[18,2,9],[18,2,10],[18,2,11],[18,2,12]],"publicCell":[19,2,12],"fixtures":[{"at":[6,2,4],"block":4},{"at":[18,2,13],"numericId":170,"orientation":0}]},
  {"key":"enchanted-forest-lumberyard-medium-1","canonicalId":"r3:lumberyard:enchanted-forest:medium:1","biome":"enchanted-forest","building":"Enchanted Forest Lumberyard","sourceVersion":"737799050909f73bb2a21cf969a2349328dfa2e7b97dbf3ab68445199d1e4ce6","placementContractSha256":"e8b10c965ceb09ad125c2dc982476bad8950d3384039d695cef96ec09d1548cc","extents":{"x":35,"z":32},"gate":[16,2,31],"floor":[59,2],"route":[[9,2,5],[10,2,5],[10,2,4],[10,2,3],[10,2,2],[11,2,2],[12,2,2],[13,2,2],[14,2,2],[15,2,2],[16,2,2],[17,2,2],[18,2,2],[19,2,2],[20,2,2],[21,2,2],[22,2,2],[23,2,2],[24,2,2],[25,2,2],[25,2,3],[25,2,4],[25,2,5]],"publicCell":[24,2,5],"fixtures":[{"at":[8,2,5],"block":4},{"at":[26,2,5],"numericId":170,"orientation":0}]},
  {"key":"enchanted-forest-lumberyard-medium-3","canonicalId":"r3:lumberyard:enchanted-forest:medium:3","biome":"enchanted-forest","building":"Enchanted Forest Lumberyard","sourceVersion":"2d4040939054ae8487c94addb4ab0b4a91c879f8375e80c0ca967098104c3975","placementContractSha256":"2a7297f5db64722b2fcfda3ca6cdfeef8d58f9dd7beac098f55123a5836f0b3c","extents":{"x":47,"z":44},"gate":[21,2,43],"floor":[59],"route":[[12,2,15],[13,2,15],[14,2,15],[15,2,15],[16,2,15],[17,2,15],[18,2,15],[19,2,15],[20,2,15],[21,2,15],[22,2,15],[23,2,15],[24,2,15],[25,2,15],[26,2,15],[26,2,14],[26,2,13],[26,2,12],[27,2,12],[28,2,12],[29,2,12],[30,2,12],[31,2,12],[32,2,12],[33,2,12],[33,2,11],[33,2,10]],"publicCell":[32,2,10],"fixtures":[{"at":[11,2,15],"block":4},{"at":[34,2,10],"numericId":170,"orientation":0}]},
  {
    // From the keel-lumber racks, down the open boat hall, to the crates waiting by the loading pier.
    key: 'temperate-lumberyard-medium-2', canonicalId: 'r3:lumberyard:temperate:medium:2', biome: 'temperate', building: 'Temperate Lumberyard',
    sourceVersion: 'df9b894f19baefb6bbb57af979ef08c11fb94f800eb975519af2a3166523ebb1',
    placementContractSha256: 'b7ff2a311412fcc8822d388445de732e630515f8ddfe6e5857bb2974a56abd28',
    extents: { x: 37, z: 35 }, gate: [17, 2, 34], floor: 59,
    route: course([6, 2, 12], [6, 2, 24]), publicCell: [7, 2, 24], fixtures: [timber([6, 2, 11]), crate([6, 2, 25])],
  },

  {
    // From the greenwood rounds, straight across the open haul yard, to the dry-beam customs crates.
    key: 'temperate-lumberyard-large-1', canonicalId: 'r3:lumberyard:temperate:large:1', biome: 'temperate', building: 'Temperate Lumberyard', classification: 'town',
    sourceVersion: '1e507be6393b5fb82f5fc1c0873b715c76e36e5f7eb2b8c70d225c1b5ba24f4f',
    placementContractSha256: '7818060db4f8451c0c11f07e3cb1be7a28a3f7ff9b89b5efc11b42e3455265eb',
    extents: { x: 50, z: 45 }, gate: [24, 2, 44], floor: 59,
    route: course([14, 2, 10], [32, 2, 10]), publicCell: [32, 2, 11], fixtures: [timber([13, 2, 10]), crate([33, 2, 10])],
  },
  {
    // From the riverwood beam racks, down the split-dock court, to the crated timbers in the export warehouse.
    key: 'temperate-lumberyard-large-2', canonicalId: 'r3:lumberyard:temperate:large:2', biome: 'temperate', building: 'Temperate Lumberyard', classification: 'town',
    sourceVersion: 'cf7ed65d8f9f8178fc45f3f30cf333842f8028877777b412d8290060f5d3d9db',
    placementContractSha256: '2c91b711336d169489bffd6516f31c35d7774792ce2fbc3589028349da5533c4',
    extents: { x: 52, z: 48 }, gate: [25, 2, 47], floor: 59,
    route: course([14, 2, 16], [23, 2, 16], [23, 2, 34], [38, 2, 34]), publicCell: [39, 2, 34], fixtures: [timber([14, 2, 15]), crate([38, 2, 35])],
  },

  {
    // From the outdoor timber in the sort-and-stack court to the plank bays in the covered timber hall.
    key: 'temperate-lumberyard-medium-1', canonicalId: 'r3:lumberyard:temperate:medium:1', biome: 'temperate', building: 'Temperate Lumberyard',
    sourceVersion: '989c6c4004570dc72dcddf2a60ddca415489472136d5242648737b2e7c3a0cba',
    placementContractSha256: '7902b2ae247e3cd5a47e592f1a5437150b5e77a3eead18ca4d21de11f727aecb',
    extents: { x: 32, z: 29 }, gate: [15, 2, 28], floor: [59, BLOCK.DIRT],
    route: course([23, 2, 10], [11, 2, 10], [11, 2, 9]), publicCell: [12, 2, 9], fixtures: [timber([23, 2, 9]), planks([11, 2, 8])],
  },
  {
    // From the raw timber in the cliffside gallery, straight across the transit court, to the haul crates.
    key: 'mountain-lumberyard-large-1', canonicalId: 'r3:lumberyard:mountain:large:1', biome: 'mountain', building: 'Mountain Lumberyard', classification: 'town',
    sourceVersion: '56013943f476a3f26e10dc2c0edd9d8c12e90e7b9a1c6657e105eeba08ffbce2',
    placementContractSha256: '4b992270cfa14eebdbf6bca180bd178f2a3a5dfd83654c1caaec8bb64b3715be',
    extents: { x: 44, z: 40 }, gate: [20, 2, 39], floor: [59, BLOCK.STONE],
    route: course([12, 2, 9], [30, 2, 9]), publicCell: [30, 2, 10], fixtures: [timber([11, 2, 9]), crate([31, 2, 9])],
  },
  {
    // From the deep log racks, straight across the open sled lane, to the sled-station crates.
    key: 'snow-lumberyard-large-1', canonicalId: 'r3:lumberyard:snow:large:1', biome: 'snow', building: 'Snow Lumberyard', classification: 'town',
    sourceVersion: 'c42b52c1f3853bec0f3bc06b824f00f138fc54a90eb085d7b0a4ac1a139514ce',
    placementContractSha256: '53227c3c709250a2afcf07dd6e56112421dde1894c11e924fc228bc5ea593c51',
    extents: { x: 44, z: 39 }, gate: [21, 2, 38], floor: 59,
    route: course([15, 2, 10], [31, 2, 10]), publicCell: [31, 2, 11], fixtures: [timber([14, 2, 10]), crate([32, 2, 10])],
  },
  {
    // From the livingwood logs, straight across the trunk-drying garden, to the freight pallets in the cart depot.
    key: 'enchanted-forest-lumberyard-large-1', canonicalId: 'r3:lumberyard:enchanted-forest:large:1', biome: 'enchanted-forest', building: 'Enchanted Forest Lumberyard', classification: 'town',
    sourceVersion: 'b1e6f5f71dd4338eeff74b94d0acd4fdef36f1b3f8cf1ab43e83161bbdb623bd',
    placementContractSha256: '0ca90d3bcc5d2320b3ee8530cff1cfb3052f02eec61ed9c07cc8706ff016b6dd',
    extents: { x: 51, z: 46 }, gate: [25, 2, 45], floor: 59,
    route: course([15, 2, 9], [39, 2, 9]), publicCell: [39, 2, 10], fixtures: [timber([14, 2, 9]), crate([40, 2, 9])],
  },
  {
    key: 'desert-lumberyard-large-4', canonicalId: 'r3:lumberyard:desert:large:4', biome: 'desert', building: 'Desert Lumberyard', classification: 'town',
    sourceVersion: '63584def5a15c7cf37bbfe5636cf88083514299107a5ff0f588dfba04178f7b1', fingerprint: "248f41d7",
    placementContractSha256: '8bec2d0859401663420b13e469f589cb6958f6374fa651a36234ca55fde2cc7f',
    extents: { x: 57, z: 52 }, gate: [36, 2, 51], floor: slab,
    route: course([14, 1.5, 14], [34, 1.5, 14], [34, 1.5, 33], [19, 1.5, 33]),
    publicCell: [19, 1.5, 34], fixtures: [timber([14, 2, 13]), crate([18, 2, 33])],
    surfaces: {"wall": ["pack5:080", 3784], "interior-adobe heat baffle": ["pack5:080", 30]},
  },
  {
    key: 'desert-lumberyard-medium-3', canonicalId: 'r3:lumberyard:desert:medium:3', biome: 'desert', building: 'Desert Lumberyard',
    sourceVersion: 'c0e5d98e016db345b428c3d19e0f1cc927ec76d1b2c23ba2b3015cc9442f5967', fingerprint: "5ff3a564",
    placementContractSha256: '1d7d3b9412176c2109fb7fbed3614ebff2669533f436b13be8a63348b88376f8',
    extents: { x: 41, z: 38 }, gate: [18, 2, 37], floor: slab,
    route: course([8, 1.5, 12], [22, 1.5, 12], [22, 1.5, 11], [31, 1.5, 11], [31, 1.5, 9]),
    publicCell: [30, 1.5, 9], fixtures: [timber([8, 2, 13]), crate([32, 2, 9])],
    surfaces: {"interior-plastered oasis wind-stopper": ["pack5:079", 5]},
  },
  {
    key: 'enchanted-forest-lumberyard-small-4', canonicalId: 'r3:lumberyard:enchanted-forest:small:4', biome: 'enchanted-forest', building: 'Enchanted Forest Lumberyard',
    sourceVersion: 'f67ce3e9ec42c6b624cee9dc3f5deac045db4054f764d5479b5e0875086bdf11', fingerprint: "a8cb2446",
    placementContractSha256: '97f447659bc24caa4da0b62fc3bcbff6ce5e8fff36a2febaf9594124a5b3c24e',
    extents: { x: 33, z: 34 }, gate: [17, 2, 33], floor: 59,
    route: course([7, 2, 11], [22, 2, 11], [22, 2, 13], [23, 2, 13], [23, 2, 23], [24, 2, 23], [24, 2, 24]),
    publicCell: [23, 2, 24], fixtures: [timber([7, 2, 10]), crate([25, 2, 24])],
    surfaces: {"interior-mushroom plaster retainer": ["pack5:079", 17]},
  },
  {
    key: 'mountain-lumberyard-large-4', canonicalId: 'r3:lumberyard:mountain:large:4', biome: 'mountain', building: 'Mountain Lumberyard', classification: 'town',
    sourceVersion: 'c1933b06809796efecb87f5670805fda81885e2d03dceb22a6d9a90a80f5918c', fingerprint: "47026163",
    placementContractSha256: 'e6cb381ee01d093cb4d0cffbd0e133567d0567afe62be55085c8aa336dd03797',
    extents: { x: 60, z: 57 }, gate: [43, 2, 56], floor: slab,
    route: course([16, 1.5, 29], [22, 1.5, 29], [22, 1.5, 21], [21, 1.5, 21], [21, 1.5, 20], [17, 1.5, 20], [17, 1.5, 16]),
    publicCell: [18, 1.5, 16], fixtures: [timber([16, 2, 30]), crate([17, 2, 15])],
    surfaces: {"interior-south kiln brick belt": ["pack5:080", 24]},
  },
  {
    key: 'mountain-lumberyard-medium-3', canonicalId: 'r3:lumberyard:mountain:medium:3', biome: 'mountain', building: 'Mountain Lumberyard',
    sourceVersion: 'c4236d61fe7780792a5404beb287ec7c994ed9241242421c192051d34758cfb5', fingerprint: "fbd37c4e",
    placementContractSha256: 'c5d9d4227aa72a9bc84750f4555f7d2bc361caab4f1b7c4a85ae4e7cbfe135e2',
    extents: { x: 45, z: 42 }, gate: [20, 2, 41], floor: slab,
    route: course([10, 1.5, 14], [25, 1.5, 14], [25, 1.5, 15], [31, 1.5, 15], [31, 1.5, 29], [33, 1.5, 29]),
    publicCell: [33, 1.5, 30], fixtures: [timber([10, 2, 13]), crate([33, 2, 28])],
    surfaces: {"fired brick timber-kiln breastwork": ["pack5:080", 12]},
  },
  {
    key: 'snow-lumberyard-medium-4', canonicalId: 'r3:lumberyard:snow:medium:4', biome: 'snow', building: 'Snow Lumberyard',
    sourceVersion: '11631afe4f870dda94a5840f0b8c26ae22bad78db28f64c28db4298501b2f5e0', fingerprint: "0fd96e12",
    placementContractSha256: '5af62e4b30ea742b707ab48cf6f9a9385d7e2015a98137f0be5c62956dc58092',
    extents: { x: 45, z: 42 }, gate: [30, 2, 41], floor: slab,
    route: course([14, 1.5, 18], [36, 1.5, 18], [36, 1.5, 9]),
    publicCell: [35, 1.5, 9], fixtures: [timber([14, 2, 19]), crate([37, 2, 9])],
    surfaces: {"interior-glazed timber-service strip": ["pack5:081", 12]},
  },
  {
    key: 'snow-lumberyard-small-3', canonicalId: 'r3:lumberyard:snow:small:3', biome: 'snow', building: 'Snow Lumberyard',
    sourceVersion: '514fada794af06442357b331e93f393ee57eee6f52295e6a229cba77a53d7616', fingerprint: "0fc41313",
    placementContractSha256: 'e033f4cb6dd334f187a53c4374700d4942ef9262afbbfb047b3f9c6003416cdc',
    extents: { x: 31, z: 34 }, gate: [13, 2, 33], floor: slab,
    route: course([6, 1.5, 17], [17, 1.5, 17], [17, 1.5, 10], [23, 1.5, 10], [23, 1.5, 8]),
    publicCell: [22, 1.5, 8], fixtures: [timber([6, 2, 18]), crate([24, 2, 8])],
    surfaces: {"fireglaze cold-protection drying strip": ["pack5:081", 5]},
  },
];
export const villageLumberyards = Object.freeze(originals.map(yard => Object.freeze({ classification: 'village', ...yard, turns: 0, publicShift: 0,
  displayName: 'Lumberyard Worker', occupation: 'lumber-worker', registryGeneration: 'civ-' + yard.key + '-worker-v1',
  intents: { travel: ['carry-timber-to-freight', 'return-to-log-racks'], rest: ['load-freight-stock', 'sort-log-racks'] },
  stockPolicyRevision: villageLumberyardStockPolicy(yard.canonicalId) })));
export const villageLumberyardForPlot = plot => plot?.turns === 0 ? villageLumberyards.find(({ canonicalId, sourceVersion }) =>
  canonicalId === plot.canonicalId && sourceVersion === plot.sourceVersion) : undefined;
