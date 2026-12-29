import { PAIRED_STONE_SLAB } from '../block-packs/pack-1/stone-shapes.mjs';
import { masonCanonicalId } from './stonemason-identities.mjs';

// Exact Town workshops. The NPC works beside the original fixtures. They stay static.
const originals = [
  {
    canonicalId: 'r3a:stonemason:desert:large:1',
    sourceVersion: '8e9d3c9d3d5e82b4b289fa56b85f54ad1a52fae4ec58933ab8eb4d09ca940d0b',
    placementContractSha256: '77b004fa10830e2c1f24e4d5b2f8e32b97bf7e9133d31ac6025457cc6fa54bba',
    extents: { x: 35, z: 30 }, gate: [16, 2, 29],
    bench: [6, 2, 5], finish: [28, 2, 24], finishId: 18,
  },
  {
    canonicalId: 'r3a:stonemason:desert:medium:1',
    sourceVersion: 'cefb2edecd0e277a0600878092add0a6249bbf19555e54deb96856302d47d098',
    placementContractSha256: 'eadff0afc8f4a7280c624e73f0ded3ce81b2fea789db7ffa6c3461171ac2c9d7',
    extents: { x: 30, z: 28 }, gate: [14, 2, 27],
    bench: [6, 2, 5], finish: [21, 2, 22], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:desert:small:1',
    sourceVersion: '8cf9a0e50767b6592c731b861c9ee419b44320fd54c11418da2b8c6dd485b70a',
    placementContractSha256: 'f32e3c07728e9f754cc7282a1b6ae12c15c122ccdf3fa8facc1d60e3dcfeb0d4',
    extents: { x: 24, z: 28 }, gate: [11, 2, 27],
    bench: [6, 2, 7], finish: [15, 2, 21], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:enchanted-forest:small:1',
    sourceVersion: '2ef8ddeb067aa8d1cfe8c144933a85da0b3861e270163315d942873f7521bd1d',
    placementContractSha256: '0d00679e3592a9cbc02109885c419d1cca184f4d2db6f69a0d2a85225096e811',
    extents: { x: 23, z: 29 }, gate: [10, 2, 28],
    bench: [6, 2, 7], finish: [14, 2, 21], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:temperate:large:1',
    sourceVersion: '295e2129ebe12d317401cd7928b34d73435dd9bf69823b6336fd60e992e701f1',
    placementContractSha256: 'f49bbb614fb25ece750cf25c54e2ea8fe85d7c67764b25e392b227ee32c534e3',
    extents: { x: 35, z: 38 }, gate: [16, 2, 37],
    bench: [6, 2, 6], finish: [26, 2, 31], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:temperate:medium:1',
    sourceVersion: 'f1673bd983d99caca44a2470df363cd1898c4553ff68c540a3f2f26f5e38479f',
    placementContractSha256: 'fb045ceb854076a78634e8c7e6a1183457f4bf6dae497198b5aeaa6b681d26f6',
    extents: { x: 28, z: 27 }, gate: [13, 2, 26],
    bench: [6, 2, 5], finish: [19, 2, 21], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:temperate:small:1',
    sourceVersion: 'af887d573420dae09944e5043553db1303f4c772699e5b7360c88c5ebdd0f671',
    placementContractSha256: 'fab32e1c7705e29916ab4cfd18f1f71b645274c46b42b5ccf5857d5804d08fef',
    extents: { x: 22, z: 24 }, gate: [10, 2, 23],
    bench: [3, 2, 7], finish: [17, 2, 12], finishId: 18,
  },
  {
    canonicalId: 'r3a:stonemason:enchanted-forest:medium:1',
    sourceVersion: 'cbc0331a4e3349cde9a06fdc33818ed03d0ec49b6958d24b045f1f43c829a52f',
    placementContractSha256: 'cd3a4d847788816e52e608d706f417195483b7f89781cf167e4775bb00c9a98f',
    extents: { x: 31, z: 27 }, gate: [14, 2, 26],
    bench: [6, 2, 5], finish: [22, 2, 21], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:mountain:small:1',
    sourceVersion: 'c9c0d1471e670e16a2750c669f09e617398f08324731d308c44e30eb75e6b47c',
    placementContractSha256: '9925136b8561566fb3208c66776a437b17a347afc2cb66a37ba16e7f33833397',
    extents: { x: 26, z: 25 }, gate: [12, 2, 24],
    bench: [6, 2, 6], finish: [17, 2, 18], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:snow:small:1',
    sourceVersion: '86cab3de4becfb1fedab41d0fcb37c8603ddfe82ad19f8df205f664135420fe6',
    placementContractSha256: '395cc5f603e50b0218eebd83045071c27af2f142e7eb33d111b8fe4c697966f2',
    extents: { x: 25, z: 27 }, gate: [11, 2, 26],
    bench: [6, 2, 6], finish: [16, 2, 20], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:enchanted-forest:large:1',
    sourceVersion: '20061e84e3c18af9efc736b35029e0efb138e073166a50058d167c18e51ae924',
    placementContractSha256: '212d6e0a42fe066ef0e9196725e3e97232793190444d35f865c7ec46cf8096b5',
    extents: { x: 38, z: 39 }, gate: [18, 2, 38],
    bench: [6, 2, 6], finish: [29, 2, 32], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:mountain:large:1',
    sourceVersion: 'e153a85d5b273eee7d1ab773d0feade4f5ab1f751a0afb28374270041ad0d3f8',
    placementContractSha256: '30bff8589c76bb4fe19d3ef9b6b5b0c09a36294f9d6e638696214b53275b3924',
    extents: { x: 39, z: 36 }, gate: [18, 2, 35],
    bench: [6, 2, 6], finish: [30, 2, 30], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:mountain:medium:1',
    sourceVersion: 'f2794ae50a1b88b3d7dc915aef56e7c197d276d4211f4ec93f9f82d24da5d397',
    placementContractSha256: '91e4ec537f1aaf71986f3cffc429c0b3fe71125790ed5966067d8005b1609612',
    extents: { x: 29, z: 24 }, gate: [13, 2, 23],
    bench: [6, 2, 5], finish: [22, 2, 18], finishId: 18,
  },
  {
    canonicalId: 'r3a:stonemason:snow:large:1',
    sourceVersion: '1c25e42177f5633d0371af11e08c23c98bde054dba04c509a650f5c70bbe97cf',
    placementContractSha256: '83a07a3ace5a2604cbced79e2c881082f7969efc18e5e7c43096f57cb642557d',
    extents: { x: 37, z: 35 }, gate: [17, 2, 34],
    bench: [6, 2, 5], finish: [28, 2, 29], finishId: 15,
  },
  {
    canonicalId: 'r3a:stonemason:snow:medium:1',
    sourceVersion: '3c31ad1fc4d2314712997f994a687b93de11cea0dfc1cdd5a82a1cf7ac0b4162',
    placementContractSha256: '30f8da41634c8d6e6ebb6c35272a74f553763f34e9d662d556eb21e83d8f5efe',
    extents: { x: 25, z: 26 }, gate: [11, 2, 25],
    bench: [6, 2, 5], finish: [18, 2, 20], finishId: 18,
  },
];

// Follow the clear central aisle between the bench and the finishing bay.
// The stock workplace checks both directions of every step against the live world.
function makeWorkplace(source) {
  const { canonicalId, gate, bench, finish, finishId } = source;
  const [, , biome, size, variant] = canonicalId.split(':');
  const key = [biome, 'stonemason', size, variant].join('-');
  const route = [];
  for (let x = bench[0] + 1; x < gate[0]; x++) route.push([x, 2, bench[2]]);
  for (let z = bench[2]; z <= finish[2]; z++) route.push([gate[0], 2, z]);
  for (let x = gate[0] + 1; x < finish[0]; x++) route.push([x, 2, finish[2]]);
  const fixture = (at, numericId) => ({ at, numericId, orientation: 0, variant: 'lower' });
  return Object.freeze({
    ...source, key, biome, classification: 'town', turns: 0, floor: 59,
    fixtures: [fixture(bench, 15), fixture(finish, finishId)],
    route, publicCell: [finish[0] - 1, 2, finish[2] + 1], publicShift: 0,
    occupation: 'stonemason', displayName: 'Stonemason', building: 'Stonemason',
    intents: {
      travel: ['carry-grit-to-finishing-bay', 'return-to-carving-bench'],
      rest: ['attend-finishing-bay', 'prepare-stone-grit'],
    },
    registryGeneration: 'civ-' + key + '-worker-v1',
    stockPolicyRevision: 'adventure:ad6:' + key + '-workday-v1',
  });
}

const alternates = [
  {
    canonicalId: 'r3:stonemason:temperate:small:2',
    sourceVersion: '7e8d082adc7da1107d64bea31d404300300e8303b68a3978db52cff5de7b3896',
    placementContractSha256: '730aa5de83b7a25cf44202a3f15ecac33446e2969bdc1c3c5d02bc20404e6dcb',
    extents: { x: 29, z: 31 }, gate: [13, 2, 30],
    crate: [24, 2, 26], carving: [5, 2, 24],
    aisle: [[23, 26], [23, 24], [6, 24]], customer: [6, 25],
  },
  {
    canonicalId: 'r3a:stonemason:desert:small:2',
    sourceVersion: '54ce63a6b0aeeccaacfe9acb491e1fede49bad5137adefdd79d7aeb94943f719',
    placementContractSha256: '8c120f03d007015404a95f1ad7adeba5473c9bd9422b4016ed0c6a61d8049ea0',
    extents: { x: 30, z: 32 }, gate: [14, 2, 31],
    crate: [25, 2, 27], carving: [5, 2, 25],
    aisle: [[25, 26], [5, 26]], customer: [5, 27],
  },
  {
    canonicalId: 'r3a:stonemason:enchanted-forest:small:2',
    sourceVersion: 'db62536cea56b6b6a2b760572c094e72fb5983e0c6927ccad54b8421b3679b5e',
    placementContractSha256: 'f4bdeb111ad23f29237eacab999fe4e857d94236230084d8d7e0fcea795c1b63',
    extents: { x: 32, z: 34 }, gate: [15, 2, 33],
    crate: [27, 2, 29], carving: [5, 2, 28],
    aisle: [[26, 29], [5, 29]], customer: [5, 30],
  },
  {
    canonicalId: 'r3:stonemason:mountain:small:2',
    sourceVersion: '489afb9c863e55ccb789d7658c5a498b6369b3f9e190585c3c92717fe99e5e68',
    placementContractSha256: '0c5966abf260a0e706da2b00c15011f2e08b29367386831549da0cdb7a3f832a',
    extents: { x: 33, z: 35 }, gate: [15, 2, 34],
    crate: [28, 2, 29], carving: [5, 2, 29],
    aisle: [[27, 29], [6, 29]], customer: [6, 30],
  },
  {
    canonicalId: 'r3a:stonemason:temperate:medium:2',
    sourceVersion: 'c8ac85957fb1c1c29e5f2d0e13403a92aa7b646f8105ae0e3f0f93575455240a',
    placementContractSha256: 'f5bae976a5e3ea983c16d4b2c3e182fe97bd407d663393167bdfe6a81bbb2aa0',
    extents: { x: 36, z: 39 }, gate: [17, 2, 38],
    crate: [31, 2, 34], carving: [5, 2, 32],
    aisle: [[31, 33], [5, 33]], customer: [5, 34],
  },
  {
    canonicalId: 'r3:stonemason:snow:small:4',
    sourceVersion: '91125dd4e62eb319f11cc92616f77c1205eb131b0db216098c8bf8a8617292e8',
    placementContractSha256: 'f169a289fb02f6af73c3ded9b7e22576468b3ebedcf323bdde43e2465e1492e7',
    extents: { x: 37, z: 40 }, gate: [17, 2, 37],
    crate: [5, 2, 15], carving: [31, 2, 14],
    aisle: [[6, 15], [6, 19], [26, 19], [26, 13], [31, 13]], customer: [32, 13],
  },
  {
    canonicalId: 'r3a:stonemason:snow:medium:2',
    sourceVersion: 'e4555bea6afbe8c1a6767179ea37ac2c36b5c01727750701cfe5bba5799ff655',
    placementContractSha256: '48ed60d5019fcbbe8044660deffa8bb01c6c9616f617353ca51185c6599fd235',
    extents: { x: 38, z: 41 }, gate: [18, 2, 40],
    crate: [33, 2, 36], carving: [5, 2, 34],
    aisle: [[32, 36], [32, 34], [6, 34]], customer: [6, 35],
  },
  {
    canonicalId: 'r3:stonemason:enchanted-forest:medium:2',
    sourceVersion: 'c346c37f2492890e6c2b744cc47e2169de47f33c7cb141c41253701a8ed94a18',
    placementContractSha256: 'dd534085363fb9d63ef87f9c95c809f4bcb6607d2975908e4f33bbe9853baef8',
    extents: { x: 39, z: 42 }, gate: [18, 2, 41],
    crate: [34, 2, 37], carving: [5, 2, 35],
    aisle: [[34, 36], [5, 36]], customer: [5, 37],
  },
  {
    canonicalId: 'r3a:stonemason:mountain:medium:2',
    sourceVersion: '48677be5b00f8dde098e490eb96c731103b33db16e1d6b35b511b3bfad3ae1ac',
    placementContractSha256: '4662078c595de0f28a88971906fa9f3802831d93df3cc9cb00893b4b1c51dbf8',
    extents: { x: 40, z: 43 }, gate: [19, 2, 42],
    crate: [35, 2, 38], carving: [5, 2, 36],
    aisle: [[35, 37], [5, 37]], customer: [5, 38],
  },
  {
    canonicalId: 'r3:stonemason:desert:medium:4',
    sourceVersion: 'b350ab5a8b578691875d1b2056299388c0f7285d04253ab55291550db618f82f',
    placementContractSha256: '9f607cdfe128db2b111f6d66796588fc33bc8b4d8bd3dc323b87a857ffc5d96a',
    extents: { x: 43, z: 46 }, gate: [20, 2, 43],
    crate: [4, 2, 15], carving: [36, 2, 15],
    aisle: [[3, 15], [3, 8], [35, 8], [35, 15]], customer: [35, 16],
  },
  {
    canonicalId: 'r3a:stonemason:desert:large:2',
    sourceVersion: '1d3f756090987573edcc034d94eadf4212b2d7f4f1b5f257ad508a72e6187635',
    placementContractSha256: '66abea2aa7e6386e90489bcde7d58253a4816070b698feebf58007c9bf4553b5',
    extents: { x: 46, z: 47 }, gate: [22, 2, 46],
    crate: [41, 2, 42], carving: [5, 2, 40],
    aisle: [[41, 41], [5, 41]], customer: [5, 42],
  },
  {
    canonicalId: 'r3:stonemason:snow:large:2',
    sourceVersion: '14026f119345b63e094a39c6c30c65574b395c534c8db42ff6469c2562275490',
    placementContractSha256: '1f5923d2a03fa1b7072d76f251a971941603456dd6ec64855f340edc1b680a8e',
    extents: { x: 47, z: 48 }, gate: [22, 2, 47],
    crate: [42, 2, 43], carving: [5, 2, 41],
    aisle: [[42, 42], [5, 42]], customer: [5, 43],
  },
  {
    canonicalId: 'r3a:stonemason:enchanted-forest:large:2',
    sourceVersion: '06f9ee44fe9ba2e52ae712df0f6d361d050868cdbf9e9fabee3a3c31bdab7d8d',
    placementContractSha256: '9c38fcdfc70433fd514c6193db7b0f55174e996f640a80271510999d6cb01e82',
    extents: { x: 48, z: 49 }, gate: [23, 2, 48],
    crate: [43, 2, 44], carving: [5, 2, 42],
    aisle: [[43, 43], [5, 43]], customer: [5, 44],
  },
  {
    canonicalId: 'r3:stonemason:temperate:large:4',
    sourceVersion: '0f390980aa762f814ad51765aac3075ada110fc371c7c7ae86f6c3f9a5e09c61',
    placementContractSha256: 'ccd5ca9c4eeda065d383ebac2d23337c851a2f9cd2aa2ea3397d92db7042d811',
    extents: { x: 50, z: 53 }, gate: [24, 2, 50],
    crate: [4, 2, 17], carving: [42, 2, 16],
    aisle: [[3, 17], [3, 10], [42, 10], [42, 15]], customer: [41, 15],
  },
  {
    canonicalId: 'r3:stonemason:mountain:large:4',
    sourceVersion: 'a2d226399d1ff67960e5e93b806eea38410ac457ee0c1af8514ab2eafcb5e093',
    placementContractSha256: 'd15e22cd9edff7ba5a81f70121b0b2b798e4eae231997bd4c2778902cf442b8c',
    extents: { x: 54, z: 57 }, gate: [26, 2, 54],
    crate: [4, 2, 17], carving: [45, 2, 16],
    aisle: [[4, 16], [4, 10], [45, 10], [45, 15]], customer: [44, 15],
  },
];

// Only the two original bearing columns receive the existing paired stone profile.
// Their supporting stone bricks must survive the independent Manual14 physical check.
export function bindMasonBearings(blueprint, version, placements) {
  const id = masonCanonicalId(blueprint, version);
  const row = alternates.find(s => s.canonicalId === id && s.sourceVersion === version);
  if (!row || blueprint.features?.length !== 2) throw Error('Unregistered stone workshop');
  const names = blueprint.variant === 4 ? ['nonoperative rough stone crate', 'unpowered measured-ashlar table'] :
    ['rough-cut stone storage crate', 'cold stone carving block'];
  const columns = [row.crate, row.carving].map(([x, y, z], i) => {
    const at = [x, y, z], asset = i ? 'pack1:007' : 'pack4:057', feature = blueprint.features[i];
    const column = blueprint.modules.flatMap(({ role, cells }) =>
      cells.filter(([cx, cy, cz]) => cx === x && cz === z && cy <= y).map(cell => [role, ...cell.slice(1, 2), ...cell.slice(3)]));
    const exact = (role, h, material, oriented) => column.some(([kind, level, symbol, state]) =>
      kind === role && level === h && symbol === material &&
      (oriented ? state?.orientation === 'north' && state.variant === undefined : state === undefined));
    if (y !== 2 || feature.name !== names[i] || feature.active !== false || feature.assetRef !== asset ||
        feature.position.join() !== at.join() || column.length !== 3 || !exact('foundation', 0, 'pack1:002') ||
        !exact('floor', 1, 'pack1:007') || !exact('fixture', 2, asset, true)) throw Error('Changed stone workshop fixture');
    return [x, 1, z].join();
  });
  return placements.map(p => columns.includes(p.at.join()) ?
    { ...p, variant: PAIRED_STONE_SLAB, supportAt: [p.at[0], 0, p.at[2]] } : p);
}

function carvingWorkplace(source) {
  const { canonicalId, crate, carving, aisle, customer } = source;
  const [, , biome, size, variant] = canonicalId.split(':');
  const key = [biome, 'stonemason', size, variant].join('-');
  const feet = ([x, z]) => [x, 1.5, z];
  const route = [feet(aisle[0])];
  for (const [x, z] of aisle.slice(1)) {
    const [a, , b] = route.at(-1);
    if ((x === a) === (z === b)) throw Error('Expected one clear aisle');
    for (let i = 1; i <= Math.abs(x - a) + Math.abs(z - b); i++)
      route.push([a + i * Math.sign(x - a), 1.5, b + i * Math.sign(z - b)]);
  }
  const fixture = (at, numericId, variant = 'lower') => ({ at, numericId, orientation: 0, variant });
  const bearings = [crate, carving].flatMap(([x, , z]) =>
    [fixture([x, 0, z], 10), fixture([x, 1, z], 15, PAIRED_STONE_SLAB)]);
  return Object.freeze({
    ...source, key, biome, classification: 'town', turns: 0, floor: { asset: 'pack1:007', variant: 'lower' },
    fixtures: [...bearings, fixture(crate, 170, null), fixture(carving, 15)],
    route, publicCell: feet(customer), publicShift: 0,
    occupation: 'stonemason', displayName: 'Stonemason', building: 'Stonemason',
    intents: {
      travel: ['carry-stone-to-carving-block', 'return-to-stone-crate'],
      rest: ['attend-carving-block', 'prepare-stone-grit'],
    },
    registryGeneration: 'civ-' + key + '-worker-v1',
    stockPolicyRevision: 'adventure:ad6:' + key + '-workday-v1',
  });
}

export const stonemasons = Object.freeze([...originals.map(makeWorkplace), ...alternates.map(carvingWorkplace)]);

export const stonemasonForPlot = plot => plot?.turns === 0 && stonemasons.find(row =>
  row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion);
