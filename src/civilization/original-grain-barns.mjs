// Exact authored service rooms and mounted, bidirectional native worker routes.
const grainWorkdayIntents = Object.freeze({ travel: ['walk-to-grain-reception', 'return-to-grain-store'],
  rest: ['attend-grain-reception', 'work-in-grain-store'] });

export const originalRegionalGrainBarns = [
  {"key":"r1-farm-barn-temperate-medium-002","canonicalId":"r1:farm-barn:temperate:medium:002","sourceVersion":"883ee3dfa93dd5a7c95bb56b6d1a49bcbf14248c512a87a51b69c750cf23150f","turns":0,"extents":{"x":68,"z":62},"building":"Oakfurrow Four-Wing Harvest Barn","displayName":"Oakfurrow Four-Wing Harvest Barn Barn Worker","occupation":"barn-worker","appearance":"aw:seed-trader","routeOffset":[[15.5,1,15.5],[16.5,1,15.5],[17.5,1,15.5],[18.5,1,15.5],[19.5,1,15.5],[20.5,1,15.5],[21.5,1,15.5],[22.5,1,15.5],[23.5,1,15.5],[24.5,1,15.5],[24.5,1,16.5],[24.5,1,17.5],[24.5,1,18.5],[25.5,1,18.5],[26.5,1,18.5],[27.5,1,18.5],[28.5,1,18.5],[29.5,1,18.5],[30.5,1,18.5],[31.5,1,18.5],[32.5,1,18.5]],"publicCell":[31,1,18],"floor":3,"publicShift":0,"intents":{"travel":["walk-to-grain-reception","return-to-grain-store"],"rest":["attend-grain-reception","work-in-grain-store"]},"stockPolicyRevision":"adventure:ad6:r1-farm-barn-temperate-medium-002-grain-v1"},
  {"key":"r1-farm-barn-enchanted-forest-small-004","canonicalId":"r1:farm-barn:enchanted-forest:small:004","sourceVersion":"4c4cc4ee77a88bf31e8c6a975fe740b48b93e64e8f93b9b6b032bf6682f04e65","turns":0,"extents":{"x":58,"z":48},"building":"Ferncrown Zigzag Harvest Barn","displayName":"Ferncrown Zigzag Harvest Barn Barn Worker","occupation":"barn-worker","appearance":"aw:seed-trader","routeOffset":[[27.5,1,18.5],[26.5,1,18.5],[25.5,1,18.5],[24.5,1,18.5],[23.5,1,18.5],[22.5,1,18.5],[22.5,1,17.5],[22.5,1,16.5],[21.5,1,16.5],[20.5,1,16.5],[19.5,1,16.5],[18.5,1,16.5],[17.5,1,16.5],[16.5,1,16.5],[15.5,1,16.5],[15.5,1,15.5],[15.5,1,14.5],[15.5,1,13.5],[15.5,1,12.5],[15.5,1,11.5]],"publicCell":[14,1,11],"floor":3,"publicShift":0,"intents":{"travel":["walk-to-grain-reception","return-to-grain-store"],"rest":["attend-grain-reception","work-in-grain-store"]},"stockPolicyRevision":"adventure:ad6:r1-farm-barn-enchanted-forest-small-004-grain-v1"},
  {"key":"r1-farm-barn-desert-small-003","canonicalId":"r1:farm-barn:desert:small:003","sourceVersion":"74ccd63a9e632fe678706375a754642fbe86c92ec89e8d20410d8f72ebc0b077","turns":0,"extents":{"x":44,"z":41},"building":"Sunthresh Forked Grain Barn","displayName":"Sunthresh Forked Grain Barn Barn Worker","occupation":"barn-worker","appearance":"aw:seed-trader","routeOffset":[[11.5,1,19.5],[11.5,1,18.5],[11.5,1,17.5],[11.5,1,16.5],[11.5,1,15.5],[11.5,1,14.5],[11.5,1,13.5],[11.5,1,12.5],[11.5,1,11.5],[11.5,1,10.5],[11.5,1,9.5],[11.5,1,8.5]],"publicCell":[10,1,8],"floor":3,"publicShift":0,"intents":{"travel":["walk-to-grain-reception","return-to-grain-store"],"rest":["attend-grain-reception","work-in-grain-store"]},"stockPolicyRevision":"adventure:ad6:r1-farm-barn-desert-small-003-grain-v1"},
  {"key":"r1-farm-barn-temperate-small-004","canonicalId":"r1:farm-barn:temperate:small:004","sourceVersion":"e6e9d687e395627d1c4e886fecca259462c2802330c2d12fb36da454afce5e49","turns":0,"extents":{"x":46,"z":45},"building":"Briarford Switchwing Grain Barn","displayName":"Briarford Switchwing Grain Barn Barn Worker","occupation":"barn-worker","appearance":"aw:seed-trader","routeOffset":[[11.5,1,20.5],[12.5,1,20.5],[13.5,1,20.5],[14.5,1,20.5],[15.5,1,20.5],[16.5,1,20.5],[17.5,1,20.5],[17.5,1,19.5],[17.5,1,18.5],[17.5,1,17.5],[17.5,1,16.5],[17.5,1,15.5],[17.5,1,14.5],[17.5,1,13.5],[17.5,1,12.5],[18.5,1,12.5],[19.5,1,12.5],[20.5,1,12.5],[21.5,1,12.5],[21.5,1,11.5],[21.5,1,10.5],[21.5,1,9.5],[21.5,1,8.5],[21.5,1,7.5]],"publicCell":[22,1,7],"floor":3,"publicShift":0,"intents":{"travel":["walk-to-grain-reception","return-to-grain-store"],"rest":["attend-grain-reception","work-in-grain-store"]},"stockPolicyRevision":"adventure:ad6:r1-farm-barn-temperate-small-004-grain-v1"},
  {"key":"r1-farm-barn-enchanted-forest-small-003","canonicalId":"r1:farm-barn:enchanted-forest:small:003","sourceVersion":"0a9b5cdc0b88a902c66606aee8f32ad103c57ea3cbb25623bab5db0eee00e81d","turns":0,"extents":{"x":33,"z":45},"building":"Fernbarrow Lantern Threshing Barn","displayName":"Fernbarrow Lantern Threshing Barn Barn Worker","occupation":"barn-worker","appearance":"aw:seed-trader","routeOffset":[[11.5,1,21.5],[10.5,1,21.5],[10.5,1,20.5],[9.5,1,20.5],[8.5,1,20.5],[8.5,1,19.5],[8.5,1,18.5],[8.5,1,17.5],[8.5,1,16.5],[8.5,1,15.5],[8.5,1,14.5],[8.5,1,13.5],[8.5,1,12.5],[9.5,1,12.5],[9.5,1,11.5],[9.5,1,10.5],[9.5,1,9.5],[9.5,1,8.5],[8.5,1,8.5],[8.5,1,7.5]],"publicCell":[7,1,7],"floor":3,"publicShift":0,"intents":{"travel":["walk-to-grain-reception","return-to-grain-store"],"rest":["attend-grain-reception","work-in-grain-store"]},"stockPolicyRevision":"adventure:ad6:r1-farm-barn-enchanted-forest-small-003-grain-v1"},
  {
    key: 'talus-storehouse', canonicalId: 'r1:farm-barn:mountain:small:001',
    sourceVersion: 'e4d7aab2923569f90578af8d22525f094daba364e3f8ce0d54da85c0452b494f',
    turns: 0, extents: { x: 19, z: 23 }, building: 'Talus Step Storehouse',
    displayName: 'Talus Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [5.5, 1, 15.5], [5.5, 1, 14.5], [5.5, 1, 13.5], [5.5, 1, 12.5],
      [5.5, 1, 11.5], [5.5, 1, 10.5], [5.5, 1, 9.5], [5.5, 1, 8.5],
      [6.5, 1, 8.5], [7.5, 1, 8.5], [8.5, 1, 8.5], [9.5, 1, 8.5],
      [10.5, 1, 8.5], [10.5, 1, 7.5], [10.5, 1, 6.5], [10.5, 1, 5.5],
    ],
    publicCell: [9, 1, 5], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:talus-storehouse-grain-v1',
    intents: grainWorkdayIntents,
  },
  {
    key: 'switchback-quarry-granary', canonicalId: 'r1:farm-barn:mountain:medium:001',
    sourceVersion: '2a828ac5b52347cdf357328fe1a2d8103c051ce570066199a4aae4445e4dae1f',
    turns: 0, extents: { x: 25, z: 23 }, building: 'Switchback Quarry Granary',
    displayName: 'Switchback Quarry Granary Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [6.5, 1, 14.5], [7.5, 1, 14.5], [8.5, 1, 14.5], [9.5, 1, 14.5],
      [9.5, 1, 13.5], [9.5, 1, 12.5], [9.5, 1, 11.5], [9.5, 1, 10.5],
      [9.5, 1, 9.5], [9.5, 1, 8.5], [9.5, 1, 7.5], [8.5, 1, 7.5],
      [7.5, 1, 7.5], [7.5, 1, 6.5], [7.5, 1, 5.5], [7.5, 1, 4.5],
    ],
    publicCell: [6, 1, 4], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:switchback-quarry-granary-grain-v1',
    intents: grainWorkdayIntents,
  },
  {
    key: 'brookrail', canonicalId: 'r1:farm-barn:temperate:medium:001',
    sourceVersion: 'b43037dae2763b40c5931f073777d7a09085e14020e2a96474a9f1c7359ced0e',
    turns: 0, extents: { x: 23, z: 27 }, building: 'Brookrail Riverside Granary',
    displayName: 'Brookrail Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [6.5, 1, 15.5], [5.5, 1, 15.5], [5.5, 1, 14.5], [5.5, 1, 13.5],
      [5.5, 1, 12.5], [5.5, 1, 11.5], [5.5, 1, 10.5], [5.5, 1, 9.5],
      [6.5, 1, 9.5], [7.5, 1, 9.5], [8.5, 1, 9.5], [9.5, 1, 9.5],
      [10.5, 1, 9.5], [11.5, 1, 9.5], [12.5, 1, 9.5], [12.5, 1, 8.5],
      [12.5, 1, 7.5], [12.5, 1, 6.5], [12.5, 1, 5.5],
    ],
    publicCell: [11, 1, 5], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:brookrail-grain-v1',
    intents: grainWorkdayIntents,
  },
  {
    key: 'wheatfield', canonicalId: 'r1:farm-barn:temperate:small:001',
    sourceVersion: '8a506310b2d64f465bd86b073a7407adf235659617c30cd949b49fca36e1eafe',
    turns: 0, extents: { x: 17, z: 19 }, building: 'Wheatfield Wagon Barn',
    displayName: 'Wheatfield Barn Worker', occupation: 'barn-worker',
    routeOffset: [
      [4.5, 1, 12.5], [5.5, 1, 12.5], [6.5, 1, 12.5], [7.5, 1, 12.5],
      [7.5, 1, 11.5], [7.5, 1, 10.5], [7.5, 1, 9.5], [7.5, 1, 8.5],
      [7.5, 1, 7.5], [8.5, 1, 7.5], [9.5, 1, 7.5], [9.5, 1, 6.5],
      [9.5, 1, 5.5], [9.5, 1, 4.5],
    ],
    publicCell: [8, 1, 4], publicShift: 0,
    stockPolicyRevision: 'adventure:ad6:wheatfield-grain-v1',
    intents: grainWorkdayIntents,
  },
];

// Town grain handling uses the same finite stock and shifts as the Village
// barns. Each Town has its own source, placement, fixtures and worker route.
function townGrainBarn(source) {
  const key = source.canonicalId.replaceAll(':', '-');
  return Object.freeze({
    ...source, key, settlement: 'town', turns: 0,
    displayName: source.building + ' Barn Worker', occupation: 'barn-worker',
    appearance: 'aw:seed-trader', publicShift: 0, intents: grainWorkdayIntents,
    stockPolicyRevision: 'adventure:ad6:' + key + '-grain-v1',
  });
}

const fernharvest = townGrainBarn({
  canonicalId: "r1:farm-barn:enchanted-forest:large:003",
  sourceVersion: "f41877251d5ec8f585cf61453b4020fbd35ba4cdb27fcfc3bd84c38b1377bfad",
  placementContractSha256: "a6c64a1e484cfc0a02db090456d7a810669481811ad9bcf11c4ee61eede8915e",
  building: "Fernharvest Seven-Spur Granary",
  extents: {"x":82,"z":84},
  fixtures: [{"at":[14,1,9],"asset":"pack4:058","numericId":171,"orientation":0},{"at":[36,1,42],"asset":"pack4:059","numericId":172,"orientation":0}],
  publicCell: [21,1,18],
  floor: 3,
  routeOffset: [[43.5,1,37.5],[42.5,1,37.5],[41.5,1,37.5],[40.5,1,37.5],[39.5,1,37.5],[38.5,1,37.5],[37.5,1,37.5],[36.5,1,37.5],[35.5,1,37.5],[34.5,1,37.5],[33.5,1,37.5],[32.5,1,37.5],[31.5,1,37.5],[30.5,1,37.5],[29.5,1,37.5],[28.5,1,37.5],[27.5,1,37.5],[26.5,1,37.5],[25.5,1,37.5],[24.5,1,37.5],[23.5,1,37.5],[22.5,1,37.5],[21.5,1,37.5],[21.5,1,36.5],[21.5,1,35.5],[21.5,1,34.5],[21.5,1,33.5],[21.5,1,32.5],[21.5,1,31.5],[21.5,1,30.5],[21.5,1,29.5],[22.5,1,29.5],[22.5,1,28.5],[22.5,1,27.5],[22.5,1,26.5],[22.5,1,25.5],[22.5,1,24.5],[22.5,1,23.5],[22.5,1,22.5],[22.5,1,21.5],[22.5,1,20.5],[22.5,1,19.5],[22.5,1,18.5]],
});

// The single cart entrance is seven empty columns inside the north boundary.
// Retain the entire setback and inspect three more treads on the same heading.
export function fernharvestApproachLength(contract, site, normal) {
  if (contract?.canonicalId !== fernharvest.canonicalId || contract.sourceVersion !== fernharvest.sourceVersion ||
      site?.classification !== 'town' || site.biome !== 'enchanted-forest' ||
      contract.setbacks !== 1 || JSON.stringify(contract.dimensions) !== '[82,19,84]' ||
      JSON.stringify(contract.orientations) !== '[0]' || JSON.stringify(contract.surfaceKinds) !== '["enchanted"]' ||
      JSON.stringify(contract.entrances) !== '[{"at":[20,1,7],"facing":"north","road":true}]' ||
      contract.maxFoundationDepth !== 4 || contract.maxFoundationCells !== 12252 || contract.maxSurfaceRise !== 4 ||
      !Array.isArray(contract.foundations) || contract.foundations.length !== 3063) return normal;

  // Check the six original foundation rectangles in Builder order. No
  // foundation or new threshold may occupy the recessed lane.
  let index = 0;
  for (const [x0, x1, z0, z1] of [[10,69,30,44], [12,31,7,29], [47,68,12,29],
    [10,27,45,72], [34,50,45,63], [55,69,45,76]]) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const at = contract.foundations[index++];
      if (!Array.isArray(at) || at.length !== 2 || at[0] !== x || at[1] !== z) return normal;
    }
  }
  return Math.max(normal, contract.entrances[0].at[2] + contract.setbacks + 3);
}

export const originalTownGrainBarns = Object.freeze([
  townGrainBarn({
    canonicalId: "r1:farm-barn:mountain:small:004",
    sourceVersion: "be7122b0af3b2664bb57f1efee3cd45787a083d8bdd33e0df27c1d7bc9f42696",
    placementContractSha256: "26ecc7032b32524f1c47e5dc7fd3a2da0f4d45f39635d33dfa51b205ec1a46f7",
    building: "Ironheather Switchridge Granary",
    extents: {"x":124,"z":62},
    fixtures: [{"at":[52,1,6],"asset":"pack4:059","numericId":172,"orientation":0},{"at":[38,1,27],"asset":"pack4:059","numericId":172,"orientation":0}],
    publicCell: [59,1,7],
    floor: 4,
    routeOffset: [[65.5,1,30.5],[66.5,1,30.5],[67.5,1,30.5],[68.5,1,30.5],[69.5,1,30.5],[70.5,1,30.5],[71.5,1,30.5],[72.5,1,30.5],[73.5,1,30.5],[73.5,1,29.5],[73.5,1,28.5],[73.5,1,27.5],[73.5,1,26.5],[73.5,1,25.5],[73.5,1,24.5],[73.5,1,23.5],[73.5,1,22.5],[73.5,1,21.5],[73.5,1,20.5],[73.5,1,19.5],[73.5,1,18.5],[73.5,1,17.5],[73.5,1,16.5],[73.5,1,15.5],[73.5,1,14.5],[72.5,1,14.5],[72.5,1,13.5],[71.5,1,13.5],[70.5,1,13.5],[69.5,1,13.5],[68.5,1,13.5],[67.5,1,13.5],[66.5,1,13.5],[65.5,1,13.5],[64.5,1,13.5],[63.5,1,13.5],[62.5,1,13.5],[61.5,1,13.5],[60.5,1,13.5],[60.5,1,12.5],[60.5,1,11.5],[60.5,1,10.5],[60.5,1,9.5],[60.5,1,8.5],[60.5,1,7.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:desert:large:004",
    sourceVersion: "15aaf1387ce623a95a1d1e78a12141569bc90abd5cbe7238d7e1d76bd606d7d6",
    placementContractSha256: "8a9459e5865a883c22bfb62d0511cdce55abaa9fddb06484ecc3014eb0b7a1ce",
    building: "Saffron Mesa Split Granary",
    extents: {"x":44,"z":46},
    fixtures: [{"at":[8,1,19],"asset":"pack4:059","numericId":172,"orientation":0},{"at":[36,1,20],"asset":"pack4:059","numericId":172,"orientation":0}],
    publicCell: [21,1,7],
    floor: 3,
    routeOffset: [[8.5,1,23.5],[9.5,1,23.5],[10.5,1,23.5],[11.5,1,23.5],[12.5,1,23.5],[12.5,1,22.5],[13.5,1,22.5],[14.5,1,22.5],[14.5,1,21.5],[14.5,1,20.5],[14.5,1,19.5],[14.5,1,18.5],[14.5,1,17.5],[14.5,1,16.5],[14.5,1,15.5],[14.5,1,14.5],[14.5,1,13.5],[14.5,1,12.5],[14.5,1,11.5],[15.5,1,11.5],[16.5,1,11.5],[17.5,1,11.5],[18.5,1,11.5],[19.5,1,11.5],[20.5,1,11.5],[21.5,1,11.5],[22.5,1,11.5],[22.5,1,10.5],[22.5,1,9.5],[22.5,1,8.5],[22.5,1,7.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:mountain:large:001",
    sourceVersion: "b36a528bedaf0ca103f427174090d4facf9ce2efe333add04659e065ad8e8905",
    placementContractSha256: "3859977111ce7bceed048d084a7cfe33081444d42b0878e1d3be0fcbf089b8f5",
    building: "Highhay Cliff-Branch Storage Barn",
    extents: {"x":41,"z":47},
    fixtures: [{"at":[15,1,5],"block":4},{"at":[6,1,22],"block":4}],
    publicCell: [19,1,7],
    floor: 3,
    routeOffset: [[7.5,1,25.5],[8.5,1,25.5],[9.5,1,25.5],[10.5,1,25.5],[11.5,1,25.5],[12.5,1,25.5],[13.5,1,25.5],[13.5,1,24.5],[13.5,1,23.5],[13.5,1,22.5],[13.5,1,21.5],[13.5,1,20.5],[13.5,1,19.5],[13.5,1,18.5],[13.5,1,17.5],[13.5,1,16.5],[13.5,1,15.5],[13.5,1,14.5],[13.5,1,13.5],[14.5,1,13.5],[14.5,1,12.5],[15.5,1,12.5],[16.5,1,12.5],[17.5,1,12.5],[18.5,1,12.5],[19.5,1,12.5],[20.5,1,12.5],[20.5,1,11.5],[20.5,1,10.5],[20.5,1,9.5],[20.5,1,8.5],[20.5,1,7.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:snow:large:004",
    sourceVersion: "a36b0f18be8866cd03a9dd040cce90f9b843089e9a0a208194c7b8968998b02b",
    placementContractSha256: "ff5588024698f9df447e3137f91e3ac7bcc9571e0d25fd401c4586a758c2b946",
    building: "Icemeadow Shinglefold Grain Bastion",
    extents: {"x":56,"z":55},
    fixtures: [{"at":[16,1,5],"asset":"pack4:059","numericId":172,"orientation":0},{"at":[34,1,14],"asset":"pack4:059","numericId":172,"orientation":0}],
    publicCell: [24,1,7],
    floor: 3,
    routeOffset: [[40.5,1,19.5],[39.5,1,19.5],[38.5,1,19.5],[37.5,1,19.5],[36.5,1,19.5],[35.5,1,19.5],[34.5,1,19.5],[33.5,1,19.5],[32.5,1,19.5],[31.5,1,19.5],[30.5,1,19.5],[29.5,1,19.5],[28.5,1,19.5],[27.5,1,19.5],[26.5,1,19.5],[25.5,1,19.5],[25.5,1,18.5],[25.5,1,17.5],[25.5,1,16.5],[25.5,1,15.5],[25.5,1,14.5],[25.5,1,13.5],[25.5,1,12.5],[25.5,1,11.5],[25.5,1,10.5],[25.5,1,9.5],[25.5,1,8.5],[25.5,1,7.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:temperate:large:002",
    sourceVersion: "513789fee51015eb4c4f8b0ff216a0fa6d6a6d529696bb9246a822bf4e462493",
    placementContractSha256: "92b642afc1d1773e0ee99481f4cdc68759c68543cf086a40a5bd5ae186a05f43",
    building: "Alderfield Windmill-Cross Barn",
    extents: {"x":45,"z":50},
    fixtures: [{"at":[32,1,5],"block":4},{"at":[5,1,27],"block":4}],
    publicCell: [23,1,6],
    floor: 3,
    routeOffset: [[7.5,1,26.5],[8.5,1,26.5],[9.5,1,26.5],[10.5,1,26.5],[11.5,1,26.5],[12.5,1,26.5],[13.5,1,26.5],[14.5,1,26.5],[15.5,1,26.5],[16.5,1,26.5],[17.5,1,26.5],[18.5,1,26.5],[19.5,1,26.5],[20.5,1,26.5],[21.5,1,26.5],[22.5,1,26.5],[23.5,1,26.5],[23.5,1,25.5],[23.5,1,24.5],[23.5,1,23.5],[23.5,1,22.5],[23.5,1,21.5],[23.5,1,20.5],[23.5,1,19.5],[23.5,1,18.5],[23.5,1,17.5],[23.5,1,16.5],[23.5,1,15.5],[23.5,1,14.5],[23.5,1,13.5],[23.5,1,12.5],[23.5,1,11.5],[23.5,1,10.5],[23.5,1,9.5],[23.5,1,8.5],[23.5,1,7.5],[23.5,1,6.5],[24.5,1,6.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:desert:large:002",
    sourceVersion: "dacc14f23bc84569bbbc33959dc562243f5e6f3d918d521ae55f18e4bad60587",
    placementContractSha256: "63184b5390fd271fe1d8da537436256400edb17524d72bdc750cc85add22c8b0",
    building: "Sunthresh Three-Ridge Granary",
    extents: {"x":92,"z":78},
    fixtures: [{"at":[38,1,6],"asset":"pack4:057","numericId":170,"orientation":0},{"at":[38,1,48],"asset":"pack4:059","numericId":172,"orientation":0}],
    publicCell: [45,1,16],
    floor: 3,
    routeOffset: [[45.5,1,40.5],[45.5,1,39.5],[45.5,1,38.5],[45.5,1,37.5],[45.5,1,36.5],[45.5,1,35.5],[45.5,1,34.5],[45.5,1,33.5],[45.5,1,32.5],[45.5,1,31.5],[45.5,1,30.5],[45.5,1,29.5],[45.5,1,28.5],[46.5,1,28.5],[46.5,1,27.5],[46.5,1,26.5],[46.5,1,25.5],[46.5,1,24.5],[46.5,1,23.5],[46.5,1,22.5],[46.5,1,21.5],[46.5,1,20.5],[46.5,1,19.5],[46.5,1,18.5],[46.5,1,17.5],[46.5,1,16.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:temperate:large:003",
    sourceVersion: "9d0d7a4e61c9351e53ac7ba4bbc58d173b53360842068e8e199ae7ce61a493b2",
    placementContractSha256: "4a6065e6c13a15527185c70e59230dc77a2dde8b9778259bea3cd270b1fc1ffc",
    building: "Oakridge Seven-Bay Harvest Exchange",
    extents: {"x":96,"z":84},
    fixtures: [{"at":[28,1,11],"asset":"pack4:059","numericId":172,"orientation":0},{"at":[8,1,23],"asset":"pack4:057","numericId":170,"orientation":0}],
    publicCell: [43,1,17],
    floor: 3,
    routeOffset: [[18.5,1,17.5],[19.5,1,17.5],[20.5,1,17.5],[21.5,1,17.5],[22.5,1,17.5],[23.5,1,17.5],[24.5,1,17.5],[25.5,1,17.5],[26.5,1,17.5],[27.5,1,17.5],[28.5,1,17.5],[29.5,1,17.5],[30.5,1,17.5],[31.5,1,17.5],[32.5,1,17.5],[33.5,1,17.5],[34.5,1,17.5],[35.5,1,17.5],[36.5,1,17.5],[37.5,1,17.5],[38.5,1,17.5],[39.5,1,17.5],[40.5,1,17.5],[41.5,1,17.5],[42.5,1,17.5],[43.5,1,17.5],[44.5,1,17.5]],
  }),
  townGrainBarn({
    canonicalId: "r1:farm-barn:mountain:large:002",
    sourceVersion: "1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8",
    placementContractSha256: "da6361dcc3bc0d9acc806c82f237811a9a05604d028596ce904567f11f233339",
    building: "Stoneharrow Cross-Ridge Harvest Barn",
    extents: {"x":93,"z":88},
    fixtures: [{"at":[38,1,6],"asset":"pack4:058","numericId":171,"orientation":0},{"at":[48,1,59],"asset":"pack4:059","numericId":172,"orientation":0}],
    publicCell: [44,1,19],
    floor: 3,
    routeOffset: [[44.5,1,48.5],[44.5,1,47.5],[44.5,1,46.5],[44.5,1,45.5],[44.5,1,44.5],[44.5,1,43.5],[44.5,1,42.5],[44.5,1,41.5],[44.5,1,40.5],[44.5,1,39.5],[44.5,1,38.5],[44.5,1,37.5],[44.5,1,36.5],[44.5,1,35.5],[44.5,1,34.5],[44.5,1,33.5],[45.5,1,33.5],[45.5,1,32.5],[45.5,1,31.5],[45.5,1,30.5],[45.5,1,29.5],[45.5,1,28.5],[45.5,1,27.5],[45.5,1,26.5],[45.5,1,25.5],[45.5,1,24.5],[45.5,1,23.5],[45.5,1,22.5],[45.5,1,21.5],[45.5,1,20.5],[45.5,1,19.5]],
  }),
  fernharvest,
]);
