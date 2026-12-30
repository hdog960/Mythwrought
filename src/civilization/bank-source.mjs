import {practicalForgePin} from './practical-forge-bearing-pins.mjs';
import { bankLanternSupport } from './bank-lantern-support.mjs';
import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

// Preserve both exterior door leaves, their original approach depth and all interior closures.
const source = (biome, variant, sourceVersion, placementSha256, dimensions, firstX, depth = 5, size = 'small', audit) => Object.freeze({
  canonicalId: 'r2:bank:' + biome + ':' + size + ':' + variant, size, sourceVersion, placementSha256, biome,
  contractDimensions: Object.freeze(dimensions), ...(audit && { audit }),
  entrances: Object.freeze([firstX, firstX + 1].map(x => Object.freeze({
    at: Object.freeze([x, 2, depth]), facing: 'north', road: true,
  }))),
});
function freeze(value) {
  if (value && typeof value === 'object') Object.values(value).forEach(freeze);
  return Object.freeze(value);
}
// These originals have a ground-level portico. Some have one leaf next
// to an open lane. An open lane has no door and must also reach the street.
const courtyard = (biome, variant, size, sha, placement, dimensions, x, lanes, manualCells, paths) => {
  const row = source(biome, variant, sha, placement, dimensions, x, 0, size);
  return freeze({ ...row, entrances: row.entrances.slice(0, lanes), manualCells, paths });
};
// Builder C session6-exterior-doors derives +Z from the two paired floor
// edges. Its opposing hinge sweep chooses rotations 0 and 2 in source order.
const eldercoin = Object.freeze({
  canonicalId: 'r2:bank:enchanted-forest:large:02', biome: 'enchanted-forest', size: 'large', audit: 'C40',
  sourceVersion: '9a72413639728b5491b1a42e30f0bf1b9ecc668907da4b0cf74b59c4b4ed6d65',
  originalPlacementSha256: '6b864c8c9b451d4616827eb2656583437120329a9cc6cd7720c5cf806718ed2d',
  placementSha256: '3ee9058d30276dc32ce3c68ab53cc933ea075fc381bb2fd53f7ac464ed2302ed',
  contractDimensions: Object.freeze([80, 10, 72]),
  entrances: Object.freeze([24, 25].map(x => Object.freeze({
    at: Object.freeze([x, 2, 65]), facing: 'south', road: true,
  }))),
});
// Fablegrove has two real leaves followed by sixteen open arcade lanes.
// Preserve the original opening order for hill, exterior and interior checks.
const fable = freeze({
  canonicalId: 'r2:bank:enchanted-forest:small:02', biome: 'enchanted-forest', size: 'small',
  sourceVersion: '00c25f3b7bceb27af94662a73163a24725ecd3680166710a73f638998cd3b884',
  originalPlacementSha256: '5525e21af19a425c7d990b9c549c216c5f8dedab62e71a23af9b6d5ca92beb61',
  placementSha256: 'a31bc1f574f2ed61d52243e07cb8772e697aac91b2fabe76aaeacad942751331',
  contractDimensions: [44, 23, 46], manualCells: 1689,
  entrances: [
    ...[21, 22, 15, 16, 17, 25, 26, 27].map(x => ({ at: [x, 2, 0], facing: 'north', road: true })),
    ...[20, 21, 27, 28].map(z => ({ at: [0, 2, z], facing: 'west', road: true })),
    ...[20, 21, 27, 28].map(z => ({ at: [43, 2, z], facing: 'east', road: true })),
    ...[30, 31].map(x => ({ at: [x, 2, 45], facing: 'south', road: true })),
  ],
  paths: {
    teller: [26, 7], desk: [7, 25],
    tellerAccess: { role: 'first-counter', route: [[21,8],[26,8]] },
    deskAccess: { role: 'bonds', route: [[7,28],[7,26]] },
    worker: [[26,6],[25,6],[25,16],[17,16],[17,17],[16,17],[16,24],[7,24]],
    customer: [[26,8],[26,16],[17,16],[17,17],[16,17],[16,26],[7,26]],
    approaches: [
      [[21,0],[21,4],[22,4],[22,8],[26,8]],
      [[22,0],[22,8],[26,8]],
      [[15,0],[15,2],[16,2],[16,8],[26,8]],
      [[16,0],[16,8],[26,8]],
      [[17,0],[17,8],[26,8]],
      [[25,0],[25,8],[26,8]],
      [[26,0],[26,6],[25,6],[25,8],[26,8]],
      [[27,0],[27,2],[26,2],[26,6],[25,6],[25,8],[26,8]],
      [[0,20],[3,20],[3,19],[16,19],[16,17],[17,17],[17,16],[26,16],[26,8]],
      [[0,21],[16,21],[16,17],[17,17],[17,16],[26,16],[26,8]],
      [[0,27],[16,27],[16,17],[17,17],[17,16],[26,16],[26,8]],
      [[0,28],[3,28],[3,27],[16,27],[16,17],[17,17],[17,16],[26,16],[26,8]],
      [[43,20],[37,20],[37,19],[35,19],[35,18],[31,18],[31,17],[30,17],[30,16],[26,16],[26,8]],
      [[43,21],[31,21],[31,17],[30,17],[30,16],[26,16],[26,8]],
      [[43,27],[42,27],[42,23],[31,23],[31,17],[30,17],[30,16],[26,16],[26,8]],
      [[43,28],[42,28],[42,23],[31,23],[31,17],[30,17],[30,16],[26,16],[26,8]],
      [[30,45],[31,45],[31,17],[30,17],[30,16],[26,16],[26,8]],
      [[31,45],[31,17],[30,17],[30,16],[26,16],[26,8]],
    ],
  },
});
const fittedFablePin=practicalForgePin(fable.canonicalId);
const fittedFable=fittedFablePin&&fittedFablePin.previous===fable.sourceVersion&&fittedFablePin.oldContract===fable.placementSha256?freeze({...fable,sourceVersion:fittedFablePin.sourceVersion,placementSha256:fittedFablePin.placementContractSha256,originalPlacementSha256:fittedFablePin.stockRawNextContract,priorRoleCredit:false,priorPlacementCredit:false}):null;
const isFable=row=>row===fable||Boolean(fittedFable&&row===fittedFable);
export const bankClerkSources = Object.freeze([
  fable,...(fittedFable?[fittedFable]:[]),
  courtyard('mountain', '01', 'small',
    '47baba4d5d7cbd5440a260c81f69508ec6122adddc29225c7e5c065f1d747483', '24791ff3bac3c56fb9346a0dc11016677a5c31cd954ec9ebb182151adeb251c5',
    [18, 13, 18], 9, 2, 702,
    {"teller":[12,4],"desk":[3,7],
      "worker":[[12,3],[6,3],[6,7],[4,7],[4,6],[3,6]],
      "customer":[[12,5],[6,5],[6,7],[4,7],[4,8],[3,8]],
      "approaches":[[[9,0],[9,2],[9,5],[12,5]],[[10,0],[10,2],[10,5],[12,5]]]}),
  courtyard('snow', '01', 'medium',
    '53820e0a9a6042283b2e88513e1532b7da57e4dc600c226a5c03ad3c91ea4275', 'fea1efb6f76abbc011cf34573f7a6af96668cde05632f1496d44313442896ecf',
    [21, 14, 20], 10, 2, 962,
    {"teller":[16,6],"desk":[3,9],
      "worker":[[16,5],[7,5],[7,8],[3,8]],
      "customer":[[16,7],[7,7],[7,8],[4,8],[4,10],[3,10]],
      "approaches":[[[10,0],[10,2],[10,7],[16,7]],[[11,0],[11,2],[11,7],[16,7]]]}),
  courtyard('temperate', '01', 'medium',
    '80843803105abe9efd53d7576ec4ee56f742fe7591ab5e8d6b9db34567c165b4', '0ed5229e6c7873abf410e669797968b18ec8e1a98fd40dc6c9644bb586168d62',
    [22, 14, 20], 11, 2, 450,
    {"teller":[12,4],"desk":[3,6],
      "worker":[[12,3],[11,3],[11,2],[3,2],[3,5]],
      "customer":[[12,5],[7,5],[7,8],[3,8],[3,7]],
      "approaches":[[[11,0],[11,2],[11,5],[12,5]],[[12,0],[12,2],[11,2],[11,5],[12,5]]]}),
  courtyard('snow', '01', 'small',
    '092f4fd511d7a23676b586913da95ae77b18b0f5ae1554225f96bc91126b561f', 'c6066b7dc73021f58a861969268d6a7d558e90f77b5b0c7c1b45191ef4f962a2',
    [28, 17, 37], 14, 2, 2131,
    {"teller":[21,4],"desk":[3,9],
      "worker":[[21,3],[18,3],[18,4],[7,4],[7,8],[3,8]],
      "customer":[[21,5],[7,5],[7,8],[4,8],[4,10],[3,10]],
      "approaches":[[[14,0],[14,2],[14,5],[21,5]],[[15,0],[15,2],[15,5],[21,5]]]}),
  courtyard('snow', '02', 'large',
    '79e8030ff3a8c3ee47a929bc89196b9bc2a820ba88cc19f542f01519a5b25e3c', '71984ecfa213e232d13e7d261b943a19ada8e7abbd9014733feed94a6aba39e5',
    [33, 20, 30], 16, 2, 2179,
    {"teller":[22,4],"desk":[3,9],
      "worker":[[22,3],[20,3],[20,4],[7,4],[7,8],[3,8]],
      "customer":[[22,5],[7,5],[7,8],[4,8],[4,10],[3,10]],
      "approaches":[[[16,0],[16,2],[16,5],[22,5]],[[17,0],[17,2],[17,5],[22,5]]]}),
  courtyard('temperate', '03', 'large',
    '65c233aa302f7640372aa9a67f409136f9044320dac8418cbbbd06ae85af786b', '164c84d0b2c54fb5047853c8f454de07ea88400e50dcd9e4e0965dc218f6cafb',
    [39, 21, 36], 19, 2, 3145,
    {"teller":[31,4],"desk":[3,9],
      "worker":[[31,3],[23,3],[23,4],[7,4],[7,8],[3,8]],
      "customer":[[31,5],[7,5],[7,8],[4,8],[4,10],[3,10]],
      "approaches":[[[19,0],[19,2],[19,5],[31,5]],[[20,0],[20,2],[20,5],[31,5]]]}),
  courtyard('mountain', '01', 'large',
    'd2fab0f351e51c44038696d8c8f5c8d87be8653ea8a0f73399541b726dcefce8', '6f1eac5d03a4ca881bd59403fa959fc93187cddb1da4616385a04e84106c4c16',
    [24, 15, 23], 11, 1, 1824,
    {"teller":[9,5],"desk":[3,9],
      "worker":[[9,4],[6,4],[6,8],[3,8]],
      "customer":[[9,6],[6,6],[6,8],[4,8],[4,10],[3,10]],
      "approaches":[[[11,0],[11,2],[10,2],[10,6],[9,6]]]}),
  courtyard('enchanted-forest', '01', 'medium',
    '3c525b681a50cbf2bd1292e9300e3e78d538219648df48897532425ee656d30b', '12054777af12d6658ec0a0c7e3703661153df2e053b07aa183c764fa084cf959',
    [20, 13, 19], 9, 1, 389,
    {"teller":[12,4],"desk":[3,8],
      "worker":[[12,3],[6,3],[6,7],[3,7]],
      "customer":[[12,5],[6,5],[6,7],[4,7],[4,9],[3,9]],
      "approaches":[[[9,0],[9,2],[9,5],[12,5]]]}),
  courtyard('temperate', '02', 'small',
    'a76b99b155e4fe1da3d5e05b7fcf36942e27ce661684d628e25c3200f4dca13d', 'd61a293d2ff8029cc75c05cffc400856d572715d1fcab5854874a13a7c6adb20',
    [43, 29, 44], 20, 2, 4325,
    {"teller":[25,5],"desk":[8,24],
      "worker":[[25,4],[24,4],[24,16],[17,16],[17,17],[16,17],[16,23],[8,23]],
      "customer":[[25,6],[25,16],[17,16],[17,17],[16,17],[16,25],[8,25]],
      "approaches":[[[20,0],[20,4],[21,4],[21,6],[25,6]],[[21,0],[21,6],[25,6]]],"tellerAccess":{"role":"bond-teller","route":[[20,7],[25,7],[25,6]]},"deskAccess":{"role":"record-desk","route":[[8,25]]}}),
  courtyard('temperate', '03', 'medium',
    '42f5c7ef238b976cc03aa4155e751bce52664812c3e216d9a05eb9fb8bad5ca8', 'd75a59fc5d7eee336402d1ba2b636f513b71023c600509e3263fe68b03b9b754',
    [52, 19, 51], 24, 2, 5586,
    {"teller":[28,6],"desk":[13,30],
      "worker":[[28,5],[27,5],[27,16],[14,16],[14,17],[13,17],[13,29]],
      "customer":[[28,7],[28,11],[27,11],[27,16],[14,16],[14,17],[13,17],[13,29],[12,29],[12,31],[13,31]],
      "approaches":[[[24,0],[24,4],[25,4],[25,7],[28,7]],[[25,0],[25,7],[28,7]]],"tellerAccess":{"role":"public-counter","route":[[24,6],[24,7],[28,7]]},"deskAccess":{"role":"records","route":[[11,29],[11,31],[13,31]]}}),
  eldercoin,
  source('desert', '01', 'ddc86b978739be49dcf5afc191ef807f571944aea49b7136734ecb61cdb1dd5a',
    'c78c04457d6e29cf77674ab4799b5c298919d383635f34f95cfac3ef99880dda', [49, 8, 43], 15),
  source('mountain', '02', 'eeac1c2f57b4542d734142ced9d5116c06302a3ba0fb7d43ace0ccb50ed77158',
    '90c9c29e6e9d8eabfd360227259e0576350cae1bed7e39c7c397c87b77ea41dc', [44, 8, 42], 14),
  source('mountain', '01', 'b353c390bd007ccf333d40b8174a2955c8aa8f0978d011fe57bc3ff35116c839',
    'c3b3aaf95cf1222c4e0a3840cf8846c000839183aba20be5d6ba457c46063c8b', [65, 8, 61], 30, 6, 'medium'),
  source('snow', '02', '75da8c762e53ba0ae4a0af3bd65a9d80398473e1a088af6448f295052705580a',
    '0f1eb9bf77352d4213cf7115893ae7d82ea25be057c31def440e27f477f80fa4', [48, 10, 42], 19, 5, 'small', 'EN29'),
  source('enchanted-forest', '01', '46a0fae4562d7563b24ad505c4fed8578e9cf3f09adbb2f51d8c60b33d94471c',
    'ab99bba9f8ac4e8fe830372455a4d1795014f99e50e41efb9726e43842f8eb30', [49, 10, 46], 20, 5, 'small', 'EN31'),
  source('desert', '02', '6db9215c249b9afa97c5d0d3560948b50f8a7f864cc0adfd390dc9ef6fc395b6',
    'bbb8ac1d8c75d7b0e0966acd108674fa9da8557474e1bd10de7159b83c64289e', [64, 10, 55], 23, 5, 'medium', 'EN25'),
  source('desert', '01', 'b8ed9d219242d7b677008c70d7b48140b77971430fa6b9ec1b2667e8e41d52b6',
    '2a9b9710c3f99d6d596550d42fe2a157f72d853d3cb8c9b08ee6f9f4118df990', [60, 10, 55], 10, 6, 'medium', 'C39'),
  source('snow', '02', 'a25b370549e598d3d83714cda2a91e67c2ed03c59911e800945b2ff7a5f8dff7',
    'ff07356455cfd21ae2b861222a0bd888e4c2cc614a0a9cd1d002cd196034fc7f', [61, 10, 52], 14, 5, 'medium', 'A29'),
  source('temperate', '01', '736f067e5c8d34006a15f38d22e51383156bc5b07ad17d019d609983bf8128bb',
    '2c7f31776ca9a7af1f7d0db6ea7e9b047e493991d5dd6454544eb041d27fae5e', [84, 10, 70], 39, 4, 'large', 'C39-Ironquill'),
]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const bankSource = plot => bankClerkSources.find(s =>
  s.canonicalId === plot?.canonicalId && s.sourceVersion === plot.sourceVersion);
export const stoneledgerBank = plot => plot?.canonicalId === 'r2:bank:mountain:medium:01' && bankSource(plot);
export const expandedLedgerBank = plot => stoneledgerBank(plot) ||
  (bankSource(plot)?.manualCells > 2048 && bankSource(plot)) ||
  (plot?.canonicalId === 'r2:bank:temperate:large:01' && bankSource(plot)) ||
  (bankSource(plot) === eldercoin && eldercoin);
export function bankHillSource(plot) {
  const row = bankSource(plot);
  return (row?.paths && row) || expandedLedgerBank(plot) || (['EN29', 'EN31', 'A29', 'C39'].includes(row?.audit) ? row : null);
}
export function fableApproach(contract) {
  return isFable(bankSource(contract)) && same(contract.entrances, fable.entrances) &&
    same(contract.dimensions, fable.contractDimensions) && same(contract.orientations, [0]) && contract.setbacks === 1;
}
export function eldercoinApproach(contract) {
  return bankSource(contract) === eldercoin && same(contract.entrances, eldercoin.entrances) &&
    same(contract.dimensions, eldercoin.contractDimensions) && same(contract.orientations, [0]) && contract.setbacks === 1;
}

function southPair(blueprint) {
  const entries = blueprint.openings.filter(o => o.type === 'entrance');
  const floor = new Set(blueprint.voxels.filter(v => v.kind === 'floor' && v.y === 1).map(v => [v.x, v.z].join()));
  const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([x, z]) =>
    entries.every(o => !floor.has([o.x + x, o.z + z].join()) && floor.has([o.x - x, o.z - z].join())));
  return same(normals, [[0, 1]]) && blueprint.circulation.some(c =>
    c.from === 'exterior' && c.to === 'public-hall' && c.via === 'south paired entry') &&
    same(entries.map(o => [o.x, o.y, o.z]), eldercoin.entrances.map(e => e.at)) &&
    entries.every(o => o.doorSymbol === 'pack2:020' && !blueprint.voxels.some(v => v.x === o.x && v.z > o.z));
}

// Only one direction may exit the original rectangle at each arcade.
// The threshold and its inward neighbor must both have authored floor.
function arcadeEntrances(blueprint) {
  if (blueprint.id !== fable.canonicalId || !same([blueprint.extents.x, blueprint.extents.y, blueprint.extents.z],
      fable.contractDimensions)) return false;
  const entries = blueprint.openings.filter(o => o.type === 'entrance');
  if (entries.length !== fable.entrances.length) return false;
  const cells = new Map(blueprint.voxels.map(v => [[v.x, v.y, v.z].join(), v]));
  const floor = (x, z) => cells.get([x, 1, z].join())?.kind === 'floor';
  const normals = [[0, -1, 'north'], [1, 0, 'east'], [0, 1, 'south'], [-1, 0, 'west']];
  return entries.every(({ x, y, z, clearHeightCells, doorSymbol }, i) => {
    const edges = normals.filter(([dx, dz]) => x + dx < 0 || x + dx >= blueprint.extents.x ||
      z + dz < 0 || z + dz >= blueprint.extents.z);
    if (edges.length !== 1) return false;
    const [[dx, dz, facing]] = edges;
    return same({ at: [x, y, z], facing, road: true }, fable.entrances[i]) && clearHeightCells === 3 &&
      doorSymbol === (i < 2 ? 'pack2:020' : undefined) && floor(x, z) && floor(x - dx, z - dz) &&
      [0, 1, 2].every(dy => !cells.has([x, y + dy, z].join()));
  });
}

// The stock helper assigns north to every door, regardless of facade.
// Only the two exact pinned sources below may correct those normals.
export async function bankPlacement(blueprint, stock, createPlacementContract) {
  const row = bankSource(stock);
  if (row !== eldercoin && !isFable(row)) return stock;
  const title = row === eldercoin ? 'Eldercoin' : 'Fablegrove';
  const raw = JSON.stringify(blueprint), old = JSON.stringify(stock);
  const digest = async value => {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
  };
  if (await digest(raw) !== row.sourceVersion || await digest(old) !== row.originalPlacementSha256 ||
      raw !== JSON.stringify(blueprint) || old !== JSON.stringify(stock) ||
      !(row === eldercoin ? southPair(blueprint) : arcadeEntrances(blueprint)))
    throw Error('Unverified ' + title + ' source or contract');
  const corrected = createPlacementContract({ ...stock, entrances: row.entrances });
  const bytes = JSON.stringify(corrected);
  if (await digest(bytes) !== row.placementSha256 || bytes !== JSON.stringify(corrected) ||
      raw !== JSON.stringify(blueprint) || old !== JSON.stringify(stock)) throw Error('Changed ' + title + ' entrance contract');
  return corrected;
}
export function bankApproachLength(contract, normal) {
  const row = bankSource(contract);
  if (!row || contract.setbacks !== 1 || !same(contract.dimensions, row.contractDimensions) ||
      !same(contract.entrances, row.entrances) || !same(contract.orientations, [0])) return normal;
  const z = row.entrances[0].at[2];
  const recess = row === eldercoin ? row.contractDimensions[2] - 1 - z : z;
  return Math.max(normal, recess + contract.setbacks + 3);
}
// Builder D EN29/EN31_EVIDENCE and EN25_PHYSICAL identify the seats at
// their unchanged source anchors. The two ledger counters are 624 vertices
// apiece. The civic desk adds 456. Use the same outward window normal as
// builder-d-enlightenment/en13-mixed-audit.mjs, never a guessed rotation.
// Builder A session29-pack1-2-5-entrances and Builder C session39-roof-support
// use the stock curio arcade for their ledger displays and record shelves.
const fixtureAudit = Object.freeze({
  EN25: [58, 2, 0, 1248, 541],
  EN29: [42, 2, 1, 1704, 394],
  EN31: [42, 2, 1, 1704, 394],
  C39: [51, 1, 0, 1872, 441],
  C40: [64, 2, 0, 3744, 590],
  'C39-Ironquill': [79, 2, 0, 3120, 644],
  A29: [69, 2, 0, 1872, 561],
});
export function auditedBankFixtures(blueprint, row) {
  if (!row.audit || row !== bankSource(row) || row.canonicalId !== blueprint.id) return null;
  const cells = new Map(blueprint.voxels.map(v => [[v.x, v.y, v.z].join(), v]));
  const floor = (x, z) => cells.get([x, 1, z].join())?.kind === 'floor';
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const fixtures = [];
  let vertices = 0, boxes = 0, counters = 0, desks = 0;
  for (const v of blueprint.voxels) {
    const { x, y, z, kind, role, material } = v;
    if (!['fixture', 'decor', 'window'].includes(kind)) continue;
    if (v.physicalVariant !== undefined || !floor(x, z)) return null;
    let orientation = 0, physicalVariant;
    if (kind === 'window') {
      const faces = dirs.filter(([dx, dz]) => !floor(x + dx, z + dz) && floor(x - dx, z - dz));
      if (faces.length !== 1 || material !== 'pack4:030' || y !== 3) return null;
      orientation = dirs.indexOf(faces[0]);
    } else if (y !== 2) return null;
    else if (kind === 'fixture' && material === 'pack5:086' && [
        'service-counter', 'ledger-counter', 'public-ledger-counter', 'administrative-desk', 'public-counter',
      ].includes(role)) {
      physicalVariant = 'ledger-service';
      counters++;
    } else if (kind === 'fixture' && material === 'pack5:091' && role === 'administrative-workspace') {
      physicalVariant = 'cartographers-oak-desk';
      desks++;
    } else if (kind === 'fixture' && material === 'pack5:087' &&
        ['ledger-display', 'ledger-shelves', 'record-shelves', 'archive-shelves', 'account-shelves', 'audit-shelves',
         'public-shelves', 'reserve-shelves', 'office-shelves'].includes(role)) {
      physicalVariant = 'curio-arcade';
    } else if (!['pack4:035', 'pack4:057', 'pack4:059'].includes(material)) return null;
    if (v.orientation !== undefined && v.orientation !== orientation) return null;
    const shape = resolveManualFivePackAsset(material, { orientation, variant: physicalVariant });
    if (shape.sourcePack === 5) {
      if (!floor(x, z + 1) || cells.has([x, y, z + 1].join()) || cells.has([x, y + 1, z + 1].join())) return null;
      vertices += shape.visibleBoxes.length * 24;
    }
    boxes += shape.collisionBoxes.length;
    fixtures.push({ ...v, orientation, physicalVariant });
  }
  const expected = fixtureAudit[row.audit];
  return same([fixtures.length, counters, desks, vertices, boxes], expected) ? fixtures : null;
}
export function bankDoorLeaves(blueprint, row) {
  if (row === eldercoin && !southPair(blueprint)) return null;
  if (isFable(row) && !arcadeEntrances(blueprint)) return null;
  const doors = blueprint.openings.filter(o => o.doorSymbol === 'pack2:020')
    .map((o, i) => ({ at: [o.x, o.y, o.z], external: o.type === 'entrance',
      facing: row === eldercoin ? ['north', 'south'][i] :
        o.intendedFacing ?? ((row.audit || row.paths) && o.type === 'entrance' ? 'north' : null) }));
  if (isFable(row) && (doors.length !== 2 || doors.some(d => !d.external || d.facing !== 'north'))) return null;
  if (row.paths) return doors;
  const front = doors.filter(d => d.external).map(({ at, facing }) => ({
    at, facing: row === eldercoin ? 'south' : facing, road: true,
  }));
  if (doors.length !== (row.audit ? 2 : 8) || !same(front, row.entrances) ||
      front.some(({ at: [x,, z], facing }) => blueprint.voxels.some(v =>
        v.x === x && (facing === 'south' ? v.z > z : v.z < z)))) return null;
  return doors;
}
const prepared = new WeakMap();
export async function prepareBankDoors(blueprint, plan) {
  const row = bankSource(plan);
  if (!row || plan.turns !== 0 || blueprint?.id !== row.canonicalId || blueprint.category !== 'bank') return false;
  const raw = JSON.stringify(blueprint);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') !== row.sourceVersion ||
      JSON.stringify(blueprint) !== raw) return false;
  const doors = bankDoorLeaves(blueprint, row);
  if (!doors) return false;
  const front = doors.filter(d => d.external).map(({ at, facing }) => ({ at, facing, road: true }));
  if (row.paths) {
    const lanes = blueprint.openings.filter(o => o.type === 'entrance');
    if (!bankLanternSupport(blueprint, plan) || !bankVault(blueprint, row) ||
        (!isFable(row) && !same(lanes.map(o => ({ at: [o.x, o.y, o.z], facing: 'north', road: true })), row.entrances)) ||
        lanes.some(o => o.doorSymbol && o.doorSymbol !== 'pack2:020') || !front.length ||
        front.length !== doors.length || !same(front, row.entrances.slice(0, doors.length))) return false;
  }
  const fixtures = row.audit ? auditedBankFixtures(blueprint, row) : [];
  if (!fixtures) return false;
  const choices = fixtures.filter(v => v.kind === 'window' || v.physicalVariant).map(v => ({
    at: [v.x, v.y, v.z], orientation: v.orientation, asset: v.material, authoredUse: v.role ?? v.kind,
    ...(v.physicalVariant && { variant: v.physicalVariant }),
  }));
  prepared.set(blueprint, { row, raw, doors, choices });
  return true;
}
function readPreparedBank(blueprint, plan) {
  const p = prepared.get(blueprint);
  if (!p || p.row !== bankSource(plan) || plan.turns !== 0 || p.raw !== JSON.stringify(blueprint))
    throw Error('Unverified bank door source');
  return p;
}
export function readBankDoors(blueprint, plan) {
  return structuredClone(readPreparedBank(blueprint, plan).doors);
}
export function readBankFixtures(blueprint, plan) {
  return structuredClone(readPreparedBank(blueprint, plan).choices);
}

// Only the anchor of the authored two-cell vault opening owns a gate.
export function bankVault(blueprint, row) {
  if (!row?.paths || row !== bankSource(row) || blueprint.id !== row.canonicalId) return null;
  const openings = blueprint.openings.filter(o => o.doorSymbol === 'pack5:094');
  const gate = openings[0];
  if (openings.length !== 1 || gate.role !== 'vault-threshold' || gate.type !== 'internal-doorway' ||
      gate.physicalVariant !== 'citadel-ironbound-leaves' || gate.y !== 2) return null;
  const orientation = ['north', 'east'].indexOf(gate.intendedFacing);
  if (orientation < 0) return null;
  const shape = resolveManualFivePackAsset(gate.doorSymbol, { orientation, variant: gate.physicalVariant });
  const footprint = shape.occupiedOffsets.map(([x,y,z]) => [gate.x + x, gate.y + y, gate.z + z]);
  if (isFable(row) && (orientation !== 1 || !same(footprint, [[33, 2, 27], [33, 2, 28]]))) return null;
  if (footprint.length !== 2 || !footprint.every(([x,y,z], i) =>
      blueprint.openings.some(o => o.x === x && o.y === y && o.z === z && o.clearHeightCells === 3 &&
        o.role === (i ? 'vault-wide-secondary' : 'vault-threshold')) &&
      blueprint.voxels.some(v => v.x === x && v.z === z && v.y === y - 1 && v.kind === 'floor') &&
      !blueprint.voxels.some(v => v.x === x && v.z === z && v.y >= y && v.y < y + 3))) return null;
  return { x: gate.x, y: gate.y, z: gate.z, material: gate.doorSymbol, physicalVariant: gate.physicalVariant,
    orientation, footprint };
}

// Builder emits the string "unresolved" for Stonecrest's two Pack 4 crates.
// 057 is the single numeric crate. Pack 4 has no variant string for this asset.
export function bankFixtureVariant(row, v) {
  if (row?.canonicalId === 'r2:bank:mountain:large:01' && row === bankSource(row) &&
      v.material === 'pack4:057' && v.kind === 'fixture' && v.physicalVariant === 'unresolved' &&
      v.y === 2 && v.z === 19 && ((v.x === 8 && v.role === 'vault-crate') ||
      (v.x === 19 && v.role === 'transit-crate'))) return undefined;
  return v.physicalVariant;
}
