// Exact paired-door originals. The worker begins at the oven, then serves at the
// sales counter. The service cell is on the public side of the same counter.
const bakerDuties = Object.freeze({
  travel: Object.freeze(['walk-to-bakery-counter', 'return-to-oven']),
  rest: Object.freeze(['attend-bakery-counter', 'bake-bread']),
});
// Expand the straight legs on the original oak floor one cell at a time.
const course = (...corners) => corners.slice(1).reduce((points, [x, y, z]) => {
  const [u, , v] = points.at(-1);
  const dx = Math.sign(x - u), dz = Math.sign(z - v);
  for (let i = 1; i <= Math.abs(x - u) + Math.abs(z - v); i++) points.push([u + i * dx, y, v + i * dz]);
  return points;
}, [corners[0]]);

const originals = [
  {
    key: 'dunemillet', canonicalId: 'r2:bakery:desert:small:02',
    sourceVersion: '97a31b81ad8e3035c32a2eaa9ccf9f055001c342e00eda3caeb4edc4a2e9ef39',
    placementContractSha256: '692dcd94609c128ed6354d4a2322130ee26bff2fdf72597f762b316131660f6d',
    building: 'Dunemillet Bent-Court Bakehouse', extents: {x: 52, y: 10, z: 44},
    contractDimensions: [52, 10, 44], floor: 59, publicCell: [9, 2, 11],
    route: course([25, 2, 30], [24, 2, 30], [24, 2, 25], [18, 2, 25], [18, 2, 12], [7, 2, 12], [7, 2, 11]),
    paired: {
      entrances: [
        {at: [10, 2, 4], facing: 'north', road: true},
        {at: [11, 2, 4], facing: 'north', road: true},
      ],
      corridors: [
        {entry: [10, 2, 4], facing: 'north', clearSourceColumns: [[10, 3], [10, 2], [10, 1], [10, 0]], boundaryExit: [10, -1]},
        {entry: [11, 2, 4], facing: 'north', clearSourceColumns: [[11, 3], [11, 2], [11, 1], [11, 0]], boundaryExit: [11, -1]},
      ],
      publicCourses: [
        {entry: [10, 2, 4], facing: 'north', route: course([10, 2, 4], [10, 2, 11], [9, 2, 11])},
        {entry: [11, 2, 4], facing: 'north', route: course([11, 2, 4], [11, 2, 11], [9, 2, 11])},
      ],
      doors: [
        {at: [10, 2, 4], facing: 'north', external: true},
        {at: [11, 2, 4], facing: 'north', external: true},
      ],
    },
    fixtures: [
      {asset: 'pack5:087', at: [17, 2, 9], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:087', at: [43, 2, 9], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:086', at: [8, 2, 11], orientation: 3, variant: 'ledger-service'},
      {asset: 'pack5:090', at: [25, 2, 29], orientation: 0, variant: 'ashstone-bake-oven'},
      {at: [40, 2, 12], numericId: 170, orientation: 0},
      {at: [14, 2, 31], numericId: 172, orientation: 0},
      {at: [25, 2, 34], numericId: 172, orientation: 0},
    ],
  },
  {
    key: 'honeybrook', canonicalId: 'r2:bakery:temperate:small:01',
    sourceVersion: 'a861d3d8298863f4ec5d67c445b04f8b138b7d98d3e1e2d518387bedb16fb8da',
    placementContractSha256: '4acbb79e55b92ad70ea722ecb881e3afc4f440cdd5c2e62c705295f6e2e93703',
    building: 'Honeybrook Lanterncourt Bakery', extents: {x: 39, y: 10, z: 35},
    contractDimensions: [39, 10, 35], floor: 59, publicCell: [8, 2, 16],
    route: course([27, 2, 24], [26, 2, 24], [26, 2, 22], [14, 2, 22], [14, 2, 17], [6, 2, 17], [6, 2, 16]),
    paired: {
      entrances: [
        {at: [3, 2, 14], facing: 'west', road: true},
        {at: [3, 2, 15], facing: 'west', road: true},
      ],
      corridors: [
        {entry: [3, 2, 14], facing: 'west', clearSourceColumns: [[2, 14], [1, 14], [0, 14]], boundaryExit: [-1, 14]},
        {entry: [3, 2, 15], facing: 'west', clearSourceColumns: [[2, 15], [1, 15], [0, 15]], boundaryExit: [-1, 15]},
      ],
      publicCourses: [
        {entry: [3, 2, 14], facing: 'west', route: course([3, 2, 14], [8, 2, 14], [8, 2, 16])},
        {entry: [3, 2, 15], facing: 'west', route: course([3, 2, 15], [8, 2, 15], [8, 2, 16])},
      ],
      doors: [
        {at: [3, 2, 14], facing: 'west', external: true},
        {at: [3, 2, 15], facing: 'west', external: true},
      ],
    },
    fixtures: [
      {asset: 'pack5:086', at: [7, 2, 16], orientation: 3, variant: 'ledger-service'},
      {asset: 'pack5:087', at: [11, 2, 18], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:090', at: [27, 2, 23], orientation: 0, variant: 'ashstone-bake-oven'},
      {at: [27, 2, 9], numericId: 170, orientation: 0},
      {at: [31, 2, 26], numericId: 172, orientation: 0},
    ],
  },
  {
    key: 'rimegrain', canonicalId: 'r2:bakery:snow:small:01',
    sourceVersion: '3d1b6429fec3cc0257f264dd9ec17c4e4769067db3ea9c6960fe5b865c1893fe',
    placementContractSha256: 'c8c98b101105a8d284f9bbf84515d9dcecfe21413ed1591703c08d55efc3522b',
    building: 'Rimegrain Cross-Spine Bakery', extents: {x: 53, y: 10, z: 44},
    contractDimensions: [53, 10, 44], floor: 59, publicCell: [10, 2, 16],
    route: course([39, 2, 14], [31, 2, 14], [31, 2, 18], [20, 2, 18], [20, 2, 14], [10, 2, 14]),
    paired: {
      entrances: [
        {at: [5, 2, 11], facing: 'west', road: true},
        {at: [5, 2, 12], facing: 'west', road: true},
      ],
      corridors: [
        {entry: [5, 2, 11], facing: 'west', clearSourceColumns: [[4, 11], [3, 11], [2, 11], [1, 11], [0, 11]], boundaryExit: [-1, 11]},
        {entry: [5, 2, 12], facing: 'west', clearSourceColumns: [[4, 12], [3, 12], [2, 12], [1, 12], [0, 12]], boundaryExit: [-1, 12]},
      ],
      publicCourses: [
        {entry: [5, 2, 11], facing: 'west', route: course([5, 2, 11], [9, 2, 11], [9, 2, 16], [10, 2, 16])},
        {entry: [5, 2, 12], facing: 'west', route: course([5, 2, 12], [9, 2, 12], [9, 2, 16], [10, 2, 16])},
      ],
      doors: [
        {at: [5, 2, 11], facing: 'west', external: true},
        {at: [5, 2, 12], facing: 'west', external: true},
      ],
    },
    fixtures: [
      {asset: 'pack5:086', at: [10, 2, 15], orientation: 0, variant: 'ledger-service'},
      {asset: 'pack5:087', at: [17, 2, 20], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:087', at: [17, 2, 34], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:090', at: [39, 2, 13], orientation: 0, variant: 'ashstone-bake-oven'},
      {at: [35, 2, 20], numericId: 172, orientation: 0},
      {at: [42, 2, 22], numericId: 172, orientation: 0},
      {at: [11, 2, 24], numericId: 172, orientation: 0},
      {at: [13, 2, 34], numericId: 170, orientation: 0},
    ],
  },
  {
    key: 'frostloaf', canonicalId: 'r2:bakery:snow:medium:02',
    sourceVersion: 'f44471ac5d2094f189c85713af993d55587302f2b9484e639f35ce560057eb86',
    placementContractSha256: 'e73e672920b02f17fe720961c1b27b23faee52129944a7cd07480e99b1e10cfa',
    building: 'Frostloaf Lantern Hearth', extents: {x: 60, y: 10, z: 52},
    contractDimensions: [60, 10, 52], floor: 59, publicCell: [12, 2, 13],
    route: course([39, 2, 21], [38, 2, 21], [38, 2, 14], [10, 2, 14], [10, 2, 13]),
    paired: {
      entrances: [
        {at: [13, 2, 5], facing: 'north', road: true},
        {at: [14, 2, 5], facing: 'north', road: true},
      ],
      corridors: [
        {entry: [13, 2, 5], facing: 'north', clearSourceColumns: [[13, 4], [13, 3], [13, 2], [13, 1], [13, 0]], boundaryExit: [13, -1]},
        {entry: [14, 2, 5], facing: 'north', clearSourceColumns: [[14, 4], [14, 3], [14, 2], [14, 1], [14, 0]], boundaryExit: [14, -1]},
      ],
      publicCourses: [
        {entry: [13, 2, 5], facing: 'north', route: course([13, 2, 5], [13, 2, 13], [12, 2, 13])},
        {entry: [14, 2, 5], facing: 'north', route: course([14, 2, 5], [14, 2, 13], [12, 2, 13])},
      ],
      doors: [
        {at: [13, 2, 5], facing: 'north', external: true},
        {at: [14, 2, 5], facing: 'north', external: true},
      ],
    },
    fixtures: [
      {asset: 'pack5:087', at: [18, 2, 10], orientation: 0, variant: 'stepped-market-tray'},
      {asset: 'pack5:086', at: [11, 2, 13], orientation: 3, variant: 'ledger-service'},
      {asset: 'pack5:090', at: [39, 2, 20], orientation: 0, variant: 'ashstone-bake-oven'},
      {at: [48, 2, 24], numericId: 172, orientation: 0},
      {at: [48, 2, 40], numericId: 170, orientation: 0},
      {at: [10, 2, 41], numericId: 172, orientation: 0},
      {at: [34, 2, 43], numericId: 170, orientation: 0},
    ],
  },
  {
    key: 'saffronflint', canonicalId: 'r2:bakery:desert:small:03',
    sourceVersion: '681a8d5f2495d9c84a956cf582fc5598c72dba445c89689df12485c74f86a8ba',
    placementContractSha256: '242449d23b57df468f2e69187ce5536ee22b9f0cf2282d8b0c37cdf90ccddfd9',
    building: 'Saffronflint Sun-Court Bakehouse', extents: {x: 49, y: 10, z: 45},
    contractDimensions: [49, 10, 45], floor: 59, publicCell: [14, 2, 7],
    route: course([17, 2, 28], [16, 2, 28], [16, 2, 8], [12, 2, 8], [12, 2, 7]),
    paired: {
      entrances: [
        {at: [19, 2, 5], facing: 'north', road: true},
        {at: [20, 2, 5], facing: 'north', road: true},
      ],
      corridors: [
        {entry: [19, 2, 5], facing: 'north', clearSourceColumns: [[19, 4], [19, 3], [19, 2], [19, 1], [19, 0]], boundaryExit: [19, -1]},
        {entry: [20, 2, 5], facing: 'north', clearSourceColumns: [[20, 4], [20, 3], [20, 2], [20, 1], [20, 0]], boundaryExit: [20, -1]},
      ],
      publicCourses: [
        {entry: [19, 2, 5], facing: 'north', route: course([19, 2, 5], [19, 2, 7], [14, 2, 7])},
        {entry: [20, 2, 5], facing: 'north', route: course([20, 2, 5], [20, 2, 7], [14, 2, 7])},
      ],
      doors: [
        {at: [19, 2, 5], facing: 'north', external: true},
        {at: [20, 2, 5], facing: 'north', external: true},
      ],
    },
    fixtures: [
      {asset: 'pack5:086', at: [13, 2, 7], orientation: 3, variant: 'ledger-service'},
      {asset: 'pack5:087', at: [28, 2, 7], orientation: 1, variant: 'stepped-market-tray'},
      {asset: 'pack5:090', at: [17, 2, 27], orientation: 0, variant: 'ashstone-bake-oven'},
      // Original preparation desks are passive furnishings in the oven and cooling rooms.
      {asset: 'pack5:091', at: [7, 2, 18], orientation: 0, variant: 'cartographers-oak-desk'},
      {asset: 'pack5:091', at: [26, 2, 18], orientation: 0, variant: 'cartographers-oak-desk'},
      {at: [37, 2, 25], numericId: 170, orientation: 0},
      {at: [27, 2, 37], numericId: 170, orientation: 0},
    ],
  },
  {
    key: 'slatecrust', canonicalId: 'r2:bakery:mountain:small:02',
    sourceVersion: '56629bf286acbbc8a9ae3c4301d5a12dc3bffe31b8abc8dac95b35cd2e77e0b2',
    placementContractSha256: 'c37e617e46bb9e5d62991a413a75b642b6a59f995d6b34b8c0b02f828ad0b865',
    building: 'Slatecrust Cross-Ridge Bakery',
    route: course([40, 2, 28], [38, 2, 28], [38, 2, 23], [17, 2, 23], [17, 2, 20], [13, 2, 20], [13, 2, 15], [9, 2, 15]),
    extents: {x: 49, y: 8, z: 47},
    contractDimensions: [49, 8, 47], floor: 59, publicCell: [9, 2, 17],
    paired: {
      entrances: [
        {at: [21, 2, 4], facing: 'north', road: true},
        {at: [22, 2, 4], facing: 'north', road: true},
      ],
      corridors: [
        {entry: [21, 2, 4], facing: 'north', clearSourceColumns: [[21, 3], [21, 2], [21, 1], [21, 0]], boundaryExit: [21, -1]},
        {entry: [22, 2, 4], facing: 'north', clearSourceColumns: [[22, 3], [22, 2], [22, 1], [22, 0]], boundaryExit: [22, -1]},
      ],
      publicCourses: [
        {entry: [21, 2, 4], facing: 'north',
          route: course([21, 2, 4], [21, 2, 8], [18, 2, 8], [18, 2, 12], [11, 2, 12], [11, 2, 17], [9, 2, 17])},
        {entry: [22, 2, 4], facing: 'north',
          route: course([22, 2, 4], [22, 2, 8], [18, 2, 8], [18, 2, 12], [11, 2, 12], [11, 2, 17], [9, 2, 17])},
      ],
      doors: [
        {at: [21, 2, 4], facing: 'north', external: true},
        {at: [22, 2, 4], facing: 'north', external: true},
        {at: [15, 2, 12], facing: 'west', external: false},
        {at: [15, 2, 13], facing: 'west', external: false},
        {at: [22, 2, 17], facing: 'south', external: false},
        {at: [23, 2, 17], facing: 'south', external: false},
        {at: [15, 2, 20], facing: 'east', external: false},
        {at: [15, 2, 21], facing: 'east', external: false},
        {at: [30, 2, 23], facing: 'east', external: false},
        {at: [30, 2, 24], facing: 'east', external: false},
        {at: [25, 2, 30], facing: 'south', external: false},
        {at: [26, 2, 30], facing: 'south', external: false},
        {at: [33, 2, 30], facing: 'south', external: false},
        {at: [34, 2, 30], facing: 'south', external: false},
      ],
    },
    // The original Hearthstone insert is the oven. The preparation bench has no separate service.
    hearth: [40, 2, 29],
    fixtures: [
      {asset: 'pack5:087', at: [22, 2, 10], orientation: 0, variant: 'stepped-market-tray'},
      {at: [26, 2, 10], numericId: 165, orientation: 0},
      {asset: 'pack5:086', at: [9, 2, 16], orientation: 0, variant: 'ledger-service'},
      {at: [22, 2, 24], numericId: 171, orientation: 0},
      {at: [40, 2, 29], numericId: 177, orientation: 0},
      {at: [29, 2, 35], numericId: 170, orientation: 0},
    ],
  },
];
export const villageBakeries = Object.freeze(originals.map(row => Object.freeze({
  ...row, publicCourse: row.paired.publicCourses[0].route,
  biome: row.canonicalId.split(':')[2], turns: 0, displayName: 'Baker', occupation: 'baker',
  appearance: 'aw:seed-trader', intents: bakerDuties, publicShift: 0,
  registryGeneration: 'civ-' + row.key + '-baker-v1',
  stockPolicyRevision: 'adventure:ad6:' + row.key + '-bread-workday-v1',
})));
export const villageBakeryForPlot = plot => villageBakeries.find(row =>
  row.canonicalId === plot?.canonicalId && row.sourceVersion === plot.sourceVersion && plot.turns === row.turns);
