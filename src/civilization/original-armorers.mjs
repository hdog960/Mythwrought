import {practicalForgePin} from './practical-forge-bearing-pins.mjs';
import{approvedArmorerRoofSuccessors}from'./armorer-roof-successors.mjs';
import { PAIRED_STONE_SLAB } from '../block-packs/pack-1/stone-shapes.mjs';
import { saveFingerprint } from '../persistence.mjs';

// Original Town armorer workshops. Standing places are adjacent to the passive
// stock fixture and north-facing anvil. No forge, heat or equipment effect.
const originals = [
  {
    canonicalId: 'r3:armorer:desert:medium:4', producerId: 'r3a:armorer:desert:medium:4',
    sourceVersion: '1f65a98b273a124c365b4cc554eefa02c0642dcd67463107531f355269ec0c3d',
    placementContractSha256: '5a39ee97f58b9c2692ead733bdef65c7150b54b086cd36f8e0415dbcf97a229b',
    dimensions: [34, 27, 35], gate: [16, 2, 34],
    anvil: [29, 2, 29], stock: [5, 2, 24], publicCell: [27, 2, 29],
    corners: [[6, 24], [7, 24], [7, 25], [28, 25], [28, 29]],
  },
  {
    canonicalId: 'r3:armorer:enchanted-forest:large:5', producerId: 'r3a:armorer:enchanted-forest:large:5',
    sourceVersion: '96302fa32ec9024706799002ada310a05df7a4b416bad8fe603b638582a3e1c5',
    placementContractSha256: '2d25072b3f56a885fad62a0a7a1543a0ded8ce4ba75884c37a6ca0aa2ab1abd9',
    dimensions: [45, 29, 47], gate: [21, 2, 46],
    anvil: [40, 2, 42], stock: [6, 2, 41], publicCell: [38, 2, 42],
    corners: [[7, 41], [39, 41], [39, 42]],
  },
  {
    canonicalId: 'r3:armorer:enchanted-forest:medium:2', producerId: 'r3a:armorer:enchanted-forest:medium:2',
    sourceVersion: 'b337f04345c62e7c088b9ba95f0229eabdd994ec771008e1509f15f5b5d6a113',
    placementContractSha256: '2be85d6064bbe8386ad2c6831ab59591627226ffd57c762eddffdb9b3a711c47',
    dimensions: [34, 27, 31], gate: [16, 2, 30],
    anvil: [8, 2, 24], stock: [25, 2, 5], publicCell: [8, 2, 22],
    corners: [[25, 4], [16, 4], [16, 23], [8, 23]],
  },
  {
    canonicalId: 'r3:armorer:mountain:large:4', producerId: 'r3a:armorer:mountain:large:4',
    sourceVersion: 'a83a27b290321dccec0bab8231769ee94f2cef37ec8e97bbf478129dd03ed5d3',
    placementContractSha256: '010bf609ce0ea548e57a5ba73353cd8064c1acccbb023c1b71d0d73407e1cdc3',
    dimensions: [44, 27, 44], gate: [21, 2, 43],
    anvil: [39, 2, 26], stock: [5, 2, 33], publicCell: [37, 2, 26],
    corners: [[6, 33], [35, 33], [35, 30], [36, 30], [36, 29], [38, 29], [38, 26]],
  },
  {
    canonicalId: 'r3:armorer:snow:large:2', producerId: 'r3a:armorer:snow:large:2',
    sourceVersion: '606e10e440b626f7f0aaa39172d51a912664f73ab73b3122e9621406afd5d34c',
    placementContractSha256: 'a19ab3d9d4d8ba0e0fbc2caa0846b844923debbdfa65e51655f0a2b057569cc8',
    dimensions: [40, 27, 39], gate: [19, 2, 38],
    anvil: [8, 2, 32], stock: [31, 2, 5], publicCell: [8, 2, 30],
    corners: [[31, 4], [19, 4], [19, 31], [8, 31]],
  },
  {
    canonicalId: 'r3:armorer:snow:small:4', producerId: 'r3a:armorer:snow:small:4',
    sourceVersion: '8242865af5754f89984327ba90e89248134bedd49714caa83273194eb090277d',
    placementContractSha256: 'cfb6af668a1114a4802a72d13d616e9055d9e6c5794bd4c6cfa1c2250361dd68',
    dimensions: [28, 27, 29], gate: [13, 2, 28],
    anvil: [23, 2, 23], stock: [5, 2, 20], publicCell: [21, 2, 23],
    corners: [[6, 20], [7, 20], [7, 21], [22, 21], [22, 23]],
  },
  {
    canonicalId: 'r3:armorer:temperate:medium:5', producerId: 'r3a:armorer:temperate:medium:5',
    sourceVersion: '6f2a8e89cae16e17d197e52ac55c49817032daba87399449f014cc2d341be874',
    placementContractSha256: '141cb319c95f5deed23d826dd026ea733338282f09e180be11172486af8a675c',
    dimensions: [34, 29, 37], gate: [16, 2, 36],
    anvil: [29, 2, 32], stock: [6, 2, 30], publicCell: [27, 2, 32],
    corners: [[7, 30], [8, 30], [8, 31], [28, 31], [28, 32]],
  },
  {
    canonicalId: 'r3:armorer:temperate:small:2', producerId: 'r3a:armorer:temperate:small:2',
    sourceVersion: '7e9a9db1124a8c8a632e2172f658154b047ed20637a6a1389aa6f46b33b1e5c6',
    placementContractSha256: 'd917053cd598f9a376026bb15de91f61d6c9d544cc32e73f9d49a00f654f39ef',
    dimensions: [22, 27, 23], gate: [10, 2, 22],
    anvil: [8, 2, 16], stock: [13, 2, 5], publicCell: [10, 2, 16],
    corners: [[13, 4], [10, 4], [10, 15], [9, 15], [9, 16]],
  },
  {
    canonicalId: 'r3a:armorer:desert:large:2',
    sourceVersion: '771cab45e667d277328350639e9cbd0bd05c60e691e4c3c4713d91717f3e4b38',
    placementContractSha256: '557066020c7d846dd254c44620af12b3b4976440ff9e95c336bf04666ec2910c',
    dimensions: [39, 27, 37], gate: [18, 2, 36],
    anvil: [8, 2, 30], stock: [33, 2, 5], publicCell: [8, 2, 28],
    corners: [[33, 4], [18, 4], [18, 29], [8, 29]],
  },
  {
    canonicalId: 'r3a:armorer:desert:small:2',
    sourceVersion: 'd6fe271caca25056df84ab188d6a798286b831071bb9e8144fb5498a1c7db90d',
    placementContractSha256: 'ae0757b3afca73940952e4bcdd18bd52926d66cfa87ed82e38f1ec1cb77baa7c',
    dimensions: [23, 27, 26], gate: [10, 2, 25],
    anvil: [8, 2, 19], stock: [17, 2, 5], publicCell: [10, 2, 19],
    corners: [[17, 4], [10, 4], [10, 18], [9, 18], [9, 19]],
  },
  {
    canonicalId: 'r3a:armorer:enchanted-forest:small:2',
    sourceVersion: '8313055f8cbbb578409fd72054361e6c470f74ac019988dc0b1baed03568cc05',
    placementContractSha256: '85f15384bc469979c5b44ae96399f7807421f438d85f0bb933a6c623090f2c38',
    dimensions: [26, 27, 25], gate: [12, 2, 24],
    anvil: [8, 2, 18], stock: [20, 2, 5], publicCell: [10, 2, 18],
    corners: [[20, 4], [12, 4], [12, 17], [9, 17], [9, 18]],
  },
  {
    canonicalId: 'r3a:armorer:mountain:medium:2',
    sourceVersion: '828e7595f3eb6e3bd38ae794a8e166e0601fda0e575cb1f82d9690f4af91675d',
    placementContractSha256: 'd0360e1cf28fb78f89d982fac358ffb3e98da4288f7a32598835d888ec504666',
    dimensions: [35, 27, 33], gate: [16, 2, 32],
    anvil: [8, 2, 26], stock: [29, 2, 5], publicCell: [8, 2, 24],
    corners: [[29, 4], [16, 4], [16, 25], [8, 25]],
  },
  {
    canonicalId: 'r3a:armorer:mountain:small:2',
    sourceVersion: '6abfc61ad634eeeda956eb812e061bb3395039ec79a643112f7134604a363217',
    placementContractSha256: 'b894021c663a59b4db3edae020de142dbd103a714699a159a40cc675e70c5d29',
    dimensions: [27, 27, 28], gate: [12, 2, 27],
    anvil: [8, 2, 21], stock: [18, 2, 5], publicCell: [7, 2, 20],
    corners: [[18, 4], [12, 4], [12, 20], [8, 20]],
  },
  {
    canonicalId: 'r3a:armorer:snow:medium:2',
    sourceVersion: '02cd6a2b0744c5163caec75708db21b2d86f28663bd106d78c343358683dd9a3',
    placementContractSha256: 'aca928730ec6a53cfcad40fc32d7f6a34c17d9b4b1cf3983119c0231067dee80',
    dimensions: [30, 27, 32], gate: [14, 2, 31],
    anvil: [8, 2, 25], stock: [24, 2, 5], publicCell: [8, 2, 23],
    corners: [[24, 4], [14, 4], [14, 24], [8, 24]],
  },
  {
    canonicalId: 'r3a:armorer:temperate:large:2',
    sourceVersion: '6847ed2b9d4fa93c4f756eff7e587f711c37509845d91f555a572d36b65d74da',
    placementContractSha256: '07e83ab8d1b3b461da5cb0ea2020c2c4d7ea2aa27be7f277d5879ed9047a8f78',
    dimensions: [38, 27, 35], gate: [18, 2, 34],
    anvil: [8, 2, 28], stock: [29, 2, 5], publicCell: [8, 2, 26],
    corners: [[29, 4], [18, 4], [18, 27], [8, 27]],
  },
];

// Only the two originally occupied fixture columns in each stone-floor workshop.
const stoneOriginals = [
  {
    canonicalId: 'r3:armorer:mountain:medium:1', producerId: 'r3a:armorer:mountain:medium:1',
    sourceVersion: 'b5c5000becbc0ea9e6db5019eaa068ab1e709bc438e61175dc3b1705a49f30b8', fingerprint: '60c68222',
    placementContractSha256: '165f76c8575b055e5dad3558a8dfa91505e717b8991402c9d440bfd0a8e557c4',
    dimensions: [25, 22, 28], gate: [11, 2, 27], stockAsset: 'pack1:010',
    anvil: [6, 2, 5], stock: [18, 2, 22], publicCell: [5, 1.5, 6],
    corners: [[17, 22], [11, 22], [11, 12], [6, 12], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:desert:large:1',
    sourceVersion: '76b3d4ce727c10d12e357b914b4e31e0872791a7f298a5382a30c65ba0790196', fingerprint: 'b3aa24d1',
    placementContractSha256: '48efae4cd503e5f55bc5ea0032e582a6897903028653aacb73a7d495a311cc57',
    dimensions: [36, 25, 33], gate: [17, 2, 32], stockAsset: 'pack1:007',
    anvil: [6, 2, 5], stock: [27, 2, 27], publicCell: [7, 1.5, 6],
    corners: [[27, 26], [17, 26], [17, 7], [6, 7], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:desert:medium:1',
    sourceVersion: 'a01ba7dd9d3e5ff4fc375125cfb34edc7c9d78c322b650903b4d543b50cd0460', fingerprint: '9618315d',
    placementContractSha256: 'ef24868d58be3789c8f016cdf2c0cf376f71847b3211e89246bd19231f5cfa2c',
    dimensions: [24, 22, 25], gate: [11, 2, 24], stockAsset: 'pack1:010',
    anvil: [6, 2, 5], stock: [17, 2, 19], publicCell: [5, 1.5, 6],
    corners: [[16, 19], [11, 19], [11, 11], [6, 11], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:desert:small:1',
    sourceVersion: '137302e62ce6ffce79d5ceb8ee89815ecec44851553fd2d355e3a93ff60a23f6', fingerprint: 'bfd7c5c9',
    placementContractSha256: 'c5dcac231721f38c7e8d8442133b3d6a858c5a1de6dbe9cc841a8b2e1e17c470',
    dimensions: [23, 25, 25], gate: [10, 2, 24], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [14, 2, 18], publicCell: [8, 1.5, 6],
    corners: [[13, 18], [10, 18], [10, 11], [7, 11], [7, 6]],
  },
  {
    canonicalId: 'r3a:armorer:enchanted-forest:large:1',
    sourceVersion: '8163d75d607fe4954cbf1142f8f04a52e5004c3e8a8498f0e5228d0d998c06ae', fingerprint: 'c8b7040a',
    placementContractSha256: 'd93fa5abfaaae7a197206bf434a2aa269e0d640d6d457fedddea1c6248ad7430',
    dimensions: [35, 25, 37], gate: [16, 2, 36], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [26, 2, 30], publicCell: [7, 1.5, 7],
    corners: [[26, 29], [16, 29], [16, 8], [6, 8], [6, 7]],
  },
  {
    canonicalId: 'r3a:armorer:enchanted-forest:medium:1',
    sourceVersion: '6e301a92090193b186bde0ed2aa14cbeb4996e2f7d8f1ffa31f186fe8d280ca9', fingerprint: 'ce903bae',
    placementContractSha256: 'dc59be3151510c17ad023edcba643ef7e0f714b0a1336d7feadcd62b5ac98f3e',
    dimensions: [29, 25, 26], gate: [13, 2, 25], stockAsset: 'pack1:007',
    anvil: [6, 2, 5], stock: [20, 2, 20], publicCell: [5, 1.5, 6],
    corners: [[19, 20], [13, 20], [13, 7], [6, 7], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:enchanted-forest:small:1',
    sourceVersion: 'a5607f1d8c0243cbd081fc818c90bb961632152d8cd06a8b8530f85fb93e6365', fingerprint: 'aa809384',
    placementContractSha256: '312efafa58365548a599c03575ddf18869d3f8e9f392063b8fae3e6f5ab595b7',
    dimensions: [22, 25, 27], gate: [10, 2, 26], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [13, 2, 20], publicCell: [8, 1.5, 6],
    corners: [[12, 20], [10, 20], [10, 12], [7, 12], [7, 6]],
  },
  {
    canonicalId: 'r3a:armorer:mountain:large:1',
    sourceVersion: '42b9aee72a96471532ad9f204f747236056c683bf669f2bb93833d706582e00f', fingerprint: '99f78cac',
    placementContractSha256: '4cae2e7ae2977052c6c0e7ceda857de3cf6bf39762f9315f94c926c6c7353470',
    dimensions: [37, 25, 36], gate: [17, 2, 35], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [28, 2, 30], publicCell: [7, 1.5, 7],
    corners: [[28, 29], [17, 29], [17, 8], [6, 8], [6, 7]],
  },
  {
    canonicalId: 'r3a:armorer:mountain:small:1',
    sourceVersion: 'f7da15e85610a2d3775555b1b68c084d22fcfc31154f35e4d276c85f2967d1e5', fingerprint: 'b56fed7e',
    placementContractSha256: 'cdec11e43d3ec1801fef3320887258a6c33d6ffd89f57a333291c5d47a9dc09e',
    dimensions: [26, 25, 24], gate: [12, 2, 23], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [17, 2, 18], publicCell: [5, 1.5, 7],
    corners: [[16, 18], [12, 18], [12, 11], [6, 11], [6, 7]],
  },
  {
    canonicalId: 'r3a:armorer:snow:large:1',
    sourceVersion: 'ec0ec2a86c6fed47c661c4e949d0c367fa2a2ba994d3719b286e72530a76172f', fingerprint: '11b4bb6b',
    placementContractSha256: '7d86c4930ec3ed5f3eb3384ebe4efdf3a418f5de9f0166242bba485203095db7',
    dimensions: [31, 22, 29], gate: [14, 2, 28], stockAsset: 'pack1:010',
    anvil: [6, 2, 5], stock: [24, 2, 23], publicCell: [7, 1.5, 6],
    corners: [[23, 23], [14, 23], [14, 13], [6, 13], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:snow:medium:1',
    sourceVersion: '5ef13e7e204d463e6013bb6652dec5d497f66c6bc7348d9d971d6ce2fca50cc4', fingerprint: '04d2eabe',
    placementContractSha256: '2792f914774dc1766e2243da1b4195641caee750c023d844eb6830c855c8b10f',
    dimensions: [28, 25, 29], gate: [13, 2, 28], stockAsset: 'pack1:007',
    anvil: [6, 2, 5], stock: [19, 2, 23], publicCell: [7, 1.5, 6],
    corners: [[19, 22], [13, 22], [13, 8], [6, 8], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:snow:small:1',
    sourceVersion: 'ea6f0ac90a544d2440b37944f79d29529fd4a6c8b40f7e089cea283fde9ef73d', fingerprint: 'b9fc159d',
    placementContractSha256: '0d2edef807b7cafef15eb17cb12f41ac341df9a18bfff5aabcd74fa97df953d2',
    dimensions: [24, 25, 26], gate: [11, 2, 25], stockAsset: 'pack1:007',
    anvil: [6, 2, 6], stock: [15, 2, 19], publicCell: [8, 1.5, 6],
    corners: [[14, 19], [11, 19], [11, 12], [7, 12], [7, 6]],
  },
  {
    canonicalId: 'r3a:armorer:temperate:large:1',
    sourceVersion: 'e64065f9e2c3553cfb9f89ef831926a5f54de53294a834a284252ce28427e073', fingerprint: 'b8ff8ae2',
    placementContractSha256: '86aa608eb458c08331ea56565e81e44ef31de32de9adcc1b02728b79d46c4205',
    dimensions: [32, 25, 34], gate: [15, 2, 33], stockAsset: 'pack1:007',
    anvil: [6, 2, 5], stock: [23, 2, 28], publicCell: [7, 1.5, 6],
    corners: [[23, 27], [15, 27], [15, 7], [6, 7], [6, 6]],
  },
  {
    canonicalId: 'r3a:armorer:temperate:medium:1',
    sourceVersion: 'c4cec806513fececba977a1d57296f38844df90a651c5440b30841ebacedab6a', fingerprint: '7f5c7146',
    placementContractSha256: 'e2d9fc17c84cd85461930aa9f0313fb1afd2b4605ccf3f89740a421c9166cabd',
    dimensions: [25, 25, 28], gate: [11, 2, 27], stockAsset: 'pack1:007',
    anvil: [6, 2, 5], stock: [16, 2, 22], publicCell: [7, 1.5, 6],
    corners: [[15, 22], [11, 22], [11, 8], [6, 8], [6, 6]],
  },
];

// Expand each straight segment into the exact one-cell legs the live route reader tests.
function course(corners, feet) {
  const route = [];
  for (const [x, z] of corners) {
    if (route.length) {
      const [u, , v] = route.at(-1);
      if (x !== u && z !== v) throw Error('Armorer course must stay on its axis');
      for (let i = 1; i < Math.abs(u - x) + Math.abs(v - z); i++)
        route.push([u + i * Math.sign(x - u), feet, v + i * Math.sign(z - v)]);
    }
    route.push([x, feet, z]);
  }
  return route;
}
const jobs = {
  1: ['stone-grit', 'prepare-abrasive-for-plate-shaping', 'collect-harness-stock'],
  2: ['stone-grit', 'prepare-abrasive-for-plate-shaping', 'collect-harness-stock'],
  4: ['flint-flake', 'prepare-cutting-flakes', 'collect-repair-materials'],
  5: ['fiber-mat', 'prepare-harness-padding', 'collect-equipment-materials'],
};

function bind(row) {
  const { canonicalId, dimensions: [x, , z], anvil, stock, corners } = row;
  const [, occupation, biome, size, variant] = canonicalId.split(':');
  const key = canonicalId.replaceAll(':', '-');
  const [product, work, collect] = jobs[variant];
  const stone = variant === '1';
  const bases = stone ? [anvil, stock].flatMap(([x, , z]) => [
    { at: [x, 0, z], asset: 'pack1:002', numericId: 10, orientation: 0, variant: 'lower' },
    { at: [x, 1, z], asset: 'pack1:007', numericId: 15, orientation: 0, variant: PAIRED_STONE_SLAB },
  ]) : [];
  const marker = stone ?
    { at: stock, asset: row.stockAsset, numericId: row.stockAsset === 'pack1:007' ? 15 : 18, orientation: 0, variant: 'lower' } :
    { at: stock, asset: 'pack4:057', numericId: 170, orientation: 0, variant: null };
  return Object.freeze({ ...row, biome, size, key, occupation, classification: 'town', turns: 0,
    extents: { x, z }, building: 'Armorer', displayName: 'Armorer',
    floor: stone ? { asset: 'pack1:007', variant: 'lower' } : 59,
    registryGeneration: 'civ-' + key + '-worker-v1',
    itemId: 'artifice:material:' + product, recipeId: 'artifice:recipe:' + product,
    stockPolicyRevision: 'adventure:ad6:' + key + '-workday-v1',
    fixtures: [
      ...bases,
      { at: anvil, asset: 'pack5:088', variant: 'blackiron-horn', orientation: 0 },
      marker,
    ],
    route: course(corners, stone ? 1.5 : 2), publicShift: 0,
    intents: { travel: ['carry-material-to-anvil', 'return-to-harness-stock'], rest: [work, collect] },
  });
}

const frozenArmorers=[...originals,...stoneOriginals];
const successorArmorers=approvedArmorerRoofSuccessors.map(s=>{const base=frozenArmorers.find(r=>r.canonicalId===s.canonicalId&&r.sourceVersion===s.predecessor&&r.placementContractSha256===s.predecessorContractSha256&&(r.producerId??r.canonicalId)===s.producerId);if(!base||Boolean(base.fingerprint)!==Boolean(s.fingerprint))throw Error('Unverified exact armorer successor registry lineage');return {...base,sourceVersion:s.sourceVersion,placementContractSha256:s.placementContractSha256,...(base.fingerprint&&{fingerprint:s.fingerprint})};});
const fittedArmorers=frozenArmorers.flatMap(row=>{const p=practicalForgePin(row.canonicalId);if(!p)return [];if(row.canonicalId!=='r3:armorer:snow:large:2'||row.sourceVersion!==p.previous||row.placementContractSha256!==p.oldContract||(row.producerId??row.canonicalId)!==p.producerId||p.biome!=='snow'||p.classification!=='town'||p.newRole.priorRoleCredit!==false||p.newRole.priorPlacementCredit!==false)throw Error('Wrong exact fitted armorer predecessor');const prior=bind(row);if(JSON.stringify({...prior,sourceVersion:p.sourceVersion,placementContractSha256:p.placementContractSha256,fingerprint:p.sourceFingerprint,priorRoleCredit:false,priorPlacementCredit:false})!==JSON.stringify(p.newRole))throw Error('Wrong exact fitted armorer role');return [{...row,sourceVersion:p.sourceVersion,placementContractSha256:p.placementContractSha256,fingerprint:p.sourceFingerprint,priorRoleCredit:false,priorPlacementCredit:false}];});
export const armorerReceivers=Object.freeze([...frozenArmorers,...successorArmorers,...fittedArmorers].map(bind));
export const armorers=Object.freeze(frozenArmorers.map(r=>armorerReceivers.find(q=>q.canonicalId===r.canonicalId&&q.sourceVersion===(practicalForgePin(r.canonicalId)?.sourceVersion??approvedArmorerRoofSuccessors.find(s=>s.canonicalId===r.canonicalId)?.sourceVersion??r.sourceVersion))));
export const armorerForPlot = plot => plot?.turns === 0 ? armorerReceivers.find(r =>
  r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion) : undefined;

// Bind only the original slab immediately below each authenticated fixture.
// Keep the lower walking surface at every other coordinate, including the gate.
export function bindArmorerBearings(blueprint, sourceVersion, placements) {
  const stone=[...stoneOriginals,...successorArmorers.filter(r=>r.fingerprint)];
  const family=stone.filter(r=>r.canonicalId===blueprint.id||r.producerId===blueprint.id||r.sourceVersion===sourceVersion);
  if(!family.length)return placements;
  const row=family.find(r=>r.sourceVersion===sourceVersion);if(!row)throw Error('Unverified armorer bearing source version');
  if (blueprint.id !== (row.producerId ?? row.canonicalId) || row.sourceVersion !== sourceVersion ||
      blueprint.type !== 'armorer' || blueprint.variant !== 1 || blueprint.features?.length !== 2 ||
      saveFingerprint(JSON.stringify(blueprint)) !== row.fingerprint)
    throw Error('Unverified armorer bearing source');

  const cells = new Map(placements.map(p => [p.at.join(), p]));
  if (cells.size !== placements.length) throw Error('Repeated armorer placement');
  const bearings = new Map();
  for (const [i, at] of [row.anvil, row.stock].entries()) {
    const [x, y, z] = at, feature = blueprint.features[i], fixture = cells.get(at.join());
    const asset = i ? row.stockAsset : 'pack5:088', backing = [x, 0, z];
    const slab = cells.get([x, 1, z].join()), brick = cells.get(backing.join());
    if (y !== 2 || feature.active !== false || feature.position.join() !== at.join() || feature.assetRef !== asset ||
        (i && !feature.name.endsWith(' stock marker')) || fixture?.asset !== asset || fixture.orientation !== 'north' ||
        fixture.variant !== (i ? undefined : 'blackiron-horn') || brick?.asset !== 'pack1:002' || slab?.asset !== 'pack1:007' ||
        [brick, slab].some(p => p.orientation !== undefined || p.variant !== undefined || p.supportAt !== undefined))
      throw Error('Changed armorer fixture or bearing');
    bearings.set(slab, backing);
  }
  if (bearings.size !== 2) throw Error('Expected two distinct armorer bearings');
  if(blueprint.id==="r3a:armorer:enchanted-forest:medium:1"&&sourceVersion==="89fc266912c965adf07fed8e9e2be92a903160a20925f379ef73b201436bd0c3"){
    const seal=[[0,1,0],[0,1,1],[0,1,2],[0,1,3],[0,1,4],[0,1,5],[0,1,6],[0,1,7],[0,1,8],[0,1,9],[0,1,10],[0,1,11],[0,1,12],[0,1,13],[0,1,14],[0,1,15],[0,1,16],[0,1,17],[0,1,18],[0,1,19],[0,1,20],[0,1,21],[0,1,22],[0,1,23],[0,1,24],[0,1,25],[1,1,0],[1,1,25],[2,1,0],[2,1,25],[3,1,0],[3,1,25],[4,1,0],[4,1,25],[5,1,0],[5,1,25],[6,1,0],[6,1,25],[7,1,0],[7,1,25],[8,1,0],[8,1,25],[9,1,0],[9,1,25],[10,1,0],[10,1,25],[11,1,0],[11,1,25],[12,1,0],[13,1,0],[14,1,0],[15,1,0],[16,1,0],[16,1,25],[17,1,0],[17,1,25],[18,1,0],[18,1,25],[19,1,0],[19,1,25],[20,1,0],[20,1,25],[21,1,0],[21,1,25],[22,1,0],[22,1,25],[23,1,0],[23,1,8],[23,1,9],[23,1,10],[23,1,11],[23,1,12],[23,1,13],[23,1,14],[23,1,15],[23,1,16],[23,1,25],[24,1,0],[24,1,7],[24,1,17],[24,1,25],[25,1,0],[25,1,7],[25,1,17],[25,1,25],[26,1,0],[26,1,7],[26,1,17],[26,1,25],[27,1,0],[27,1,7],[27,1,17],[27,1,25],[28,1,0],[28,1,1],[28,1,2],[28,1,3],[28,1,4],[28,1,5],[28,1,6],[28,1,7],[28,1,20],[28,1,21],[28,1,22],[28,1,23],[28,1,24],[28,1,25]];
    const actual=placements.filter(p=>p.variant===PAIRED_STONE_SLAB);
    if(JSON.stringify(actual.map(p=>p.at))!==JSON.stringify(seal))throw Error('Changed exact authored armorer wall seal rows');
    for(const at of seal){const p=cells.get(at.join()),base=[at[0],at[1]-1,at[2]],top=[at[0],at[1]+1,at[2]],foundation=cells.get(base.join()),wall=cells.get(top.join());if(p?.asset!=='pack1:007'||p.orientation!=='north'||p.variant!==PAIRED_STONE_SLAB||p.supportAt!==undefined||foundation?.asset!=='pack1:002'||foundation.variant!==undefined||wall?.asset!=='pack1:002'||wall.variant!==undefined||bearings.has(p))throw Error('Changed exact armorer wall seal material or bearing');bearings.set(p,base);}
  }
  return placements.map(p => bearings.has(p) ? { ...p, variant: PAIRED_STONE_SLAB, supportAt: bearings.get(p) } : p);
}
