import { livestockFeedItem, rimecroftFeedProduction } from './rimecroft-feed-stock.mjs';

function course([x, z], ...corners) {
  const path = [[x, 2, z]];
  for (const [tx, tz] of corners) {
    if (x !== tx && z !== tz) throw Error('The shop route must follow an aisle');
    while (x !== tx || z !== tz) {
      x += Math.sign(tx - x);
      z += Math.sign(tz - z);
      path.push([x, 2, z]);
    }
  }
  return path;
}

// These north-facing originals retain both authored doors and every original display.
const counter = (x, z, orientation = 2, variant = 'ledger-service') =>
  ({ at: [x, 2, z], asset: 'pack5:086', orientation, variant, authoredUse: 'service-counter' });
const shelf = (x, z, authoredUse = 'display-shelves', orientation = 1, variant = 'stepped-market-tray') =>
  ({ at: [x, 2, z], asset: 'pack5:087', orientation, variant, authoredUse });
const stand = (x, z, asset, role) => ({ at: [x, 2, z], asset, role });

function northShop({ key, canonicalId, building, sourceVersion, placementSha256, dimensions, entrance, publicAisle,
  clerkAisle, choices, workstations, lanterns, internalDoors = [] }) {
  const [x, y, z] = dimensions;
  const [left, front] = entrance;
  const entrances = [left, left + 1].map(column => ({ at: [column, 2, front], facing: 'north', road: true }));
  const publicCourses = entrances.map(({ at, facing }) => ({
    entry: at, facing, route: course([at[0], front], [at[0], publicAisle[0][1]], ...publicAisle),
  }));
  const paired = {
    entrances,
    corridors: entrances.map(({ at, facing }) => ({
      entry: at, facing, boundaryExit: [at[0], -1],
      clearSourceColumns: Array.from({ length: front }, (_, step) => [at[0], front - step - 1]),
    })),
    publicCourses, choices,
    doors: [...entrances.map(({ at, facing }) => ({ at, facing, external: true })),
      ...internalDoors.map(([a, b, facing]) => ({ at: [a, 2, b], facing, external: false }))],
  };
  return Object.freeze({
    key, canonicalId, category: 'pet-shop', biome: canonicalId.split(':')[2], building, sourceVersion,
    originalPlacementSha256: placementSha256, placementSha256, extents: { x, y, z }, contractDimensions: dimensions,
    size: canonicalId.split(':')[3], ...(canonicalId.split(':')[3]==='large'?{settlement:'town',
      manual14Rows:{dunepaw:2813,willowpaw:4576}[key]}:{}), occupation: 'shopkeeper',
    itemId: livestockFeedItem.id, stockPolicyRevision: 'adventure:ad6:' + key + '-feed-v1',
    finiteDelivery: true, dailyTopUp: false, floor: 59, floorSymbol: 'pack2:013',
    publicCell: publicCourses[0].route.at(-1), route: course(...clerkAisle), paired,
    counters: 1, stacks: 0, mixedStacks: 0, singleShelves: choices.length - 1, plaster: 0,
    workstations, lanternAsset: 'pack4:035', lanternRetained: lanterns.map(([a, b]) => [a, 2, b]),
    frontWing: 'north',
  });
}

// Preserve the original paired east entrances and all six interior leaves.
// The two pins cover the raw trade contract and its exact authored facing.
function sideShop({ key, canonicalId, building, sourceVersion, originalPlacementSha256, placementSha256,
  dimensions, facing, entrance, publicAisle, clerkAisle, internalDoors, counter, shelf, display, storage, lantern }) {
  const [x, y, z] = dimensions, [threshold, first] = entrance;
  const outward = facing === 'west' ? -1 : 1, edge = facing === 'west' ? -1 : x;
  const entrances = [first, first + 1].map(row => ({ at: [threshold, 2, row], facing, road: true }));
  const publicCourses = entrances.map(({ at }) => ({
    entry: at, facing, route: course([threshold, at[2]], [publicAisle[0][0], at[2]], ...publicAisle),
  }));
  const paired = {
    entrances,
    corridors: entrances.map(({ at }) => ({
      entry: at, facing, boundaryExit: [edge, at[2]],
      clearSourceColumns: Array.from({ length: Math.abs(edge - threshold) - 1 },
        (_, step) => [threshold + outward * (step + 1), at[2]]),
    })),
    publicCourses,
    choices: [
      { at: counter, asset: 'pack5:086', orientation: 2, variant: 'ledger-service', authoredUse: 'service-counter' },
      { at: shelf, asset: 'pack5:087', orientation: 2, variant: 'stepped-market-tray', authoredUse: 'sales-floor' },
    ],
    doors: [
      ...entrances.map(({ at }) => ({ at, facing, external: true })),
      ...internalDoors.map(([a, b, side]) => ({ at: [a, 2, b], facing: side, external: false })),
    ],
  };
  return Object.freeze({
    key, canonicalId, category: 'pet-shop', size: 'small', biome: canonicalId.split(':')[2], building, sourceVersion,
    originalPlacementSha256, placementSha256, extents: { x, y, z }, contractDimensions: dimensions,
    occupation: 'shopkeeper', itemId: livestockFeedItem.id, stockPolicyRevision: 'adventure:ad6:' + key + '-feed-v1',
    finiteDelivery: true, dailyTopUp: false, floor: 59, floorSymbol: 'pack2:013',
    publicCell: publicCourses[0].route.at(-1), route: course(...clerkAisle), paired,
    counters: 1, stacks: 0, mixedStacks: 0, singleShelves: 1, plaster: 0,
    workstations: [
      { at: display, asset: 'pack4:057', role: 'empty-animal-display' },
      { at: storage, asset: 'pack4:057', role: 'storage' },
    ],
    lanternAsset: 'pack4:035', lanternRetained: [lantern], frontWing: facing,
  });
}

export const petShopSources = Object.freeze([
  Object.freeze({"key":"whistlemere","canonicalId":"r2:pet-shop:temperate:small:05","category":"pet-shop","biome":"temperate","size":"small","sourceVersion":"4bd45bc0ccf46bd2a9f6f9fe98edaa1deebd70eecae88e2a86dba81c78c8fb8b","payloadSha256":"4bd45bc0ccf46bd2a9f6f9fe98edaa1deebd70eecae88e2a86dba81c78c8fb8b","placementSha256":"65e397391bbe06783ffa2bd834ddd2801e6b0418e905998deb137ebe9f04e52f","building":"Whistlemere Companion Stalls","extents":{"x":54,"y":21,"z":37},"contractDimensions":[54,21,37],"counterVariant":"ledger-service","stockPolicyRevision":"adventure:ad6:whistlemere-feed-v1","itemId":"artifice:material:livestock-feed","occupation":"shopkeeper","finiteDelivery":true,"dailyTopUp":false,"floor":59,"floorSymbol":"pack2:013","publicCell":[30,2,7],"route":[[22,2,34],[22,2,33],[21,2,33],[21,2,32],[21,2,31],[21,2,30],[21,2,29],[21,2,28],[21,2,27],[21,2,26],[21,2,25],[21,2,24],[21,2,23],[21,2,22],[21,2,21],[21,2,20],[21,2,19],[21,2,18],[21,2,17],[21,2,16],[21,2,15],[22,2,15],[22,2,14],[23,2,14],[24,2,14],[25,2,14],[26,2,14],[27,2,14],[28,2,14],[29,2,14],[29,2,13],[29,2,12],[29,2,11],[29,2,10],[29,2,9],[29,2,8],[29,2,7],[29,2,6],[29,2,5],[30,2,5]],"customerCourse":[[26,2,0],[26,2,1],[26,2,2],[26,2,3],[27,2,3],[28,2,3],[29,2,3],[29,2,4],[29,2,5],[29,2,6],[29,2,7],[30,2,7]],"entrance":[26,2,0],"exactWhistlemereFittedRole":true,"priorRoleCredit":false,"priorPlacementCredit":false}),
  Object.freeze({"key":"dunepip","canonicalId":"r2:pet-shop:desert:small:01","category":"pet-shop","sourceVersion":"e007cf1b55aec9d7c36b5e2ccb58c067f544593ea028bde58e62f47b97a14cc0","payloadSha256":"e007cf1b55aec9d7c36b5e2ccb58c067f544593ea028bde58e62f47b97a14cc0","biome":"desert","size":"small","placementSha256":"4cc4b4c8931d3a3b75be5cc4296c8a7fc2325b226bbcf64f75eb9e22476cfe1b","building":"Dunepip Split-Paddock Supply Hall","extents":{"x":43,"y":8,"z":45},"contractDimensions":[43,8,45],"frontWing":"west","counterVariant":"ledger-service","stockPolicyRevision":"adventure:ad6:dunepip-feed-v1","itemId":"artifice:material:livestock-feed","occupation":"shopkeeper","finiteDelivery":true,"dailyTopUp":false,"floor":59,"floorSymbol":"pack2:013","publicCell":[10,2,26],"route":[[25,2,32],[25,2,31],[25,2,30],[24,2,30],[23,2,30],[22,2,30],[21,2,30],[20,2,30],[19,2,30],[19,2,29],[18,2,29],[17,2,29],[16,2,29],[15,2,29],[15,2,28],[15,2,27],[15,2,26],[15,2,25],[15,2,24],[14,2,24],[13,2,24],[12,2,24],[11,2,24],[10,2,24]],"counters":1,"stacks":0,"mixedStacks":0,"singleShelves":1,"plaster":0,"workstations":[{"at":[30,2,15],"asset":"pack4:057","role":"empty-animal-display"},{"at":[25,2,33],"asset":"pack4:057","role":"storage"}],"lanternAsset":"pack4:035","lanternMoves":[],"lanternSupports":[],"lanternRetained":[[16,2,14]],"paired":{"entrances":[{"at":[4,2,10],"facing":"west","road":true},{"at":[4,2,11],"facing":"west","road":true}],"corridors":[{"entry":[4,2,10],"facing":"west","clearSourceColumns":[[0,10],[1,10],[2,10],[3,10]],"boundaryExit":[-1,10]},{"entry":[4,2,11],"facing":"west","clearSourceColumns":[[0,11],[1,11],[2,11],[3,11]],"boundaryExit":[-1,11]}],"publicCourses":[{"entry":[4,2,10],"facing":"west","route":[[4,2,10],[5,2,10],[6,2,10],[7,2,10],[8,2,10],[9,2,10],[10,2,10],[10,2,11],[10,2,12],[10,2,13],[10,2,14],[10,2,15],[10,2,16],[10,2,17],[10,2,18],[10,2,19],[10,2,20],[9,2,20],[9,2,21],[9,2,22],[9,2,23],[9,2,24],[9,2,25],[9,2,26],[10,2,26]]},{"entry":[4,2,11],"facing":"west","route":[[4,2,11],[5,2,11],[6,2,11],[7,2,11],[8,2,11],[9,2,11],[10,2,11],[10,2,12],[10,2,13],[10,2,14],[10,2,15],[10,2,16],[10,2,17],[10,2,18],[10,2,19],[10,2,20],[9,2,20],[9,2,21],[9,2,22],[9,2,23],[9,2,24],[9,2,25],[9,2,26],[10,2,26]]}],"choices":[{"at":[12,2,11],"asset":"pack5:087","variant":"stepped-market-tray","orientation":0,"authoredUse":"sales-floor"},{"at":[10,2,25],"asset":"pack5:086","variant":"ledger-service","orientation":0,"authoredUse":"service-counter"}],"doors":[{"at":[4,2,10],"facing":"west","external":true},{"at":[4,2,11],"facing":"west","external":true},{"at":[10,2,18],"facing":"south","external":false},{"at":[11,2,18],"facing":"south","external":false},{"at":[20,2,13],"facing":"east","external":false},{"at":[20,2,14],"facing":"east","external":false},{"at":[17,2,29],"facing":"east","external":false},{"at":[17,2,30],"facing":"east","external":false}]}}),
  Object.freeze({"key":"mossfin","canonicalId":"r2:pet-shop:temperate:small:02","category":"pet-shop","sourceVersion":"9f3e1a5852fc1668dfdb028f6f377a1e8afe84a79d9804d31fcad55a4971341f","payloadSha256":"9f3e1a5852fc1668dfdb028f6f377a1e8afe84a79d9804d31fcad55a4971341f","biome":"temperate","size":"small","placementSha256":"1d9926155982a83133506d5400873f3405aa83594c036324f727edf958d0d038","building":"Mossfin Three-Pen Supply Court","extents":{"x":48,"y":8,"z":45},"contractDimensions":[48,8,45],"frontWing":"north","counterVariant":"festival-fascia","stockPolicyRevision":"adventure:ad6:mossfin-feed-v1","itemId":"artifice:material:livestock-feed","occupation":"shopkeeper","finiteDelivery":true,"dailyTopUp":false,"floor":59,"floorSymbol":"pack2:013","publicCell":[14,2,21],"route":[[18,2,33],[18,2,32],[18,2,31],[18,2,30],[18,2,29],[18,2,28],[18,2,27],[17,2,27],[16,2,27],[16,2,26],[16,2,25],[16,2,24],[16,2,23],[16,2,22],[16,2,21],[16,2,20],[16,2,19],[15,2,19],[14,2,19]],"counters":1,"stacks":0,"mixedStacks":0,"singleShelves":1,"plaster":0,"workstations":[{"at":[32,2,23],"asset":"pack4:057","role":"empty-feed-display"},{"at":[18,2,34],"asset":"pack4:057","role":"storage"}],"lanternAsset":"pack4:035","lanternMoves":[],"lanternSupports":[],"lanternRetained":[[28,2,10]],"paired":{"entrances":[{"at":[23,2,3],"facing":"north","road":true},{"at":[24,2,3],"facing":"north","road":true}],"corridors":[{"entry":[23,2,3],"facing":"north","clearSourceColumns":[[23,0],[23,1],[23,2]],"boundaryExit":[23,-1]},{"entry":[24,2,3],"facing":"north","clearSourceColumns":[[24,0],[24,1],[24,2]],"boundaryExit":[24,-1]}],"publicCourses":[{"entry":[23,2,3],"facing":"north","route":[[23,2,3],[23,2,4],[22,2,4],[21,2,4],[20,2,4],[19,2,4],[19,2,5],[19,2,6],[19,2,7],[19,2,8],[19,2,9],[19,2,10],[19,2,11],[19,2,12],[19,2,13],[19,2,14],[19,2,15],[19,2,16],[19,2,17],[18,2,17],[17,2,17],[16,2,17],[15,2,17],[15,2,18],[15,2,19],[15,2,20],[15,2,21],[14,2,21]]},{"entry":[24,2,3],"facing":"north","route":[[24,2,3],[24,2,4],[23,2,4],[22,2,4],[21,2,4],[20,2,4],[19,2,4],[19,2,5],[19,2,6],[19,2,7],[19,2,8],[19,2,9],[19,2,10],[19,2,11],[19,2,12],[19,2,13],[19,2,14],[19,2,15],[19,2,16],[19,2,17],[18,2,17],[17,2,17],[16,2,17],[15,2,17],[15,2,18],[15,2,19],[15,2,20],[15,2,21],[14,2,21]]}],"choices":[{"at":[23,2,9],"asset":"pack5:087","variant":"stepped-market-tray","orientation":0,"authoredUse":"sales-floor"},{"at":[14,2,20],"asset":"pack5:086","variant":"festival-fascia","orientation":0,"authoredUse":"service-counter"}],"doors":[{"at":[23,2,3],"facing":"north","external":true},{"at":[24,2,3],"facing":"north","external":true},{"at":[19,2,15],"facing":"south","external":false},{"at":[20,2,15],"facing":"south","external":false},{"at":[27,2,15],"facing":"south","external":false},{"at":[28,2,15],"facing":"south","external":false},{"at":[24,2,20],"facing":"east","external":false},{"at":[24,2,21],"facing":"east","external":false},{"at":[16,2,25],"facing":"south","external":false},{"at":[17,2,25],"facing":"south","external":false}]}}),
  sideShop({
    key: 'stonepaws', canonicalId: 'r2:pet-shop:mountain:small:02', building: 'Stonepaws Switchback Habitat Store',
    sourceVersion: 'f8510738e6ca38e4b89ec3c287f39dcc4e942ced5d53233fe8870e7055ce39a3',
    originalPlacementSha256: 'e9d726608f1dae7e569f0ee3c2be3920c9cbf4923de5f826f3b7a6342bdcc901',
    placementSha256: '9a87011328fc06b0cce8889d50280cffbaf510f82bb963bf05af3335597f1877',
    dimensions: [49, 8, 47], facing: 'east', entrance: [43, 23],
    publicAisle: [[39, 20], [34, 20], [34, 8], [32, 8]],
    clerkAisle: [[36, 22], [33, 22], [33, 10], [32, 10]],
    internalDoors: [[33, 15, 'north'], [34, 15, 'north'], [29, 24, 'west'], [29, 25, 'west'],
      [15, 34, 'south'], [16, 34, 'south']],
    counter: [32, 2, 9], shelf: [36, 2, 23], display: [18, 2, 27], storage: [13, 2, 38], lantern: [39, 2, 26],
  }),
  northShop({
    key: 'rimefin', canonicalId: 'r2:pet-shop:snow:small:01', building: 'Rimefin Three-Pocket Winter Menagerie',
    sourceVersion: 'ad25f28a5c2981aa40d78ba1a57b093f9d296a54d1f3185755105d3d8b64db19',
    placementSha256: 'ecf74b93204eadbf470ba0c86fd414fd7c635856e905797008475c6e99550cb6',
    dimensions: [50, 10, 48], entrance: [23, 5], publicAisle: [[15, 7]], clerkAisle: [[33, 8], [32, 8], [32, 11], [15, 11], [15, 9]],
    choices: [counter(15, 8), shelf(34, 8)],
    workstations: [stand(8, 30, 'pack4:059', 'empty-animal-display'), stand(16, 33, 'pack4:057', 'empty-habitat-fixture'),
      stand(33, 34, 'pack4:059', 'service-table'), stand(26, 35, 'pack4:057', 'habitat-supply')],
    lanterns: [[23, 9], [10, 19], [30, 23], [12, 27], [12, 36], [29, 39]],
  }),

  northShop({
    key: 'fernmantle', canonicalId: 'r2:pet-shop:enchanted-forest:small:01', building: 'Fernmantle Staggered Companion Arcade',
    sourceVersion: '8eebf61570f939138f11ae588ef22c3aaef87ca91974efac8284ff80990589f4',
    placementSha256: '01169c8fb36795d331d38efa3f5958b41517c44addd2d942e56cb756bdbb779b',
    dimensions: [57, 10, 40], entrance: [10, 5], publicAisle: [[8, 7], [8, 6], [6, 6]], clerkAisle: [[14, 7], [14, 8], [6, 8]],
    choices: [counter(6, 7), shelf(15, 7, 'supply-display'), shelf(20, 12, 'empty-animal-display', 1, 'curio-arcade'),
      shelf(32, 20, 'empty-animal-display', 3, 'curio-arcade'), shelf(27, 21, 'supply-display')],
    workstations: [stand(45, 24, 'pack4:057', 'storage'), stand(40, 28, 'pack4:057', 'storage'),
      stand(50, 34, 'pack4:057', 'storage')],
    lanterns: [[12, 9], [24, 16], [36, 25], [48, 30]],
  }),
]);

export const petShopWares = Object.freeze(petShopSources.map(source => Object.freeze({
  canonicalId: source.canonicalId, policy: source.stockPolicyRevision,
  item: livestockFeedItem, capacity: rimecroftFeedProduction.capacity,
})));

// Town eligibility follows the frozen original and its registered class.
// A request cannot turn a village merchant into a town merchant.
export function isRegisteredTownPetShop(subject) {
  return petShopSources.some(s=>s.size==='large' && s.settlement==='town' &&
    s.category==='pet-shop' && s.occupation==='shopkeeper' && s.itemId===livestockFeedItem.id &&
    s.canonicalId===subject?.canonicalId && s.sourceVersion===subject?.sourceVersion &&
    s.frontWing==='north' && s.paired.entrances.length===2 &&
    s.paired.entrances.every(e=>e.road&&e.facing==='north'));
}
