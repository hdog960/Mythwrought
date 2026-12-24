// Exact authored service rooms and mounted, bidirectional native worker routes.
const grainWorkdayIntents = Object.freeze({ travel: ['walk-to-grain-reception', 'return-to-grain-store'],
  rest: ['attend-grain-reception', 'work-in-grain-store'] });

export const originalRegionalGrainBarns = [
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
