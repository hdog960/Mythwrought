import { createPlayerTreatment } from '../age-of-integration/player-health-lifecycle.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator } from '../environment-ground.mjs';
import { createM7MobCollisionReader } from '../mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../mobs/world-query.mjs';
import { waterImmersion } from '../physics.mjs';
import { collides } from '../voxel.mjs';
import { ELDERWOOD_WORKERS } from '../world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../world-height.mjs';
import { inspectVillageWorkplaces, openVillageWorkplaces } from './desert-village-workplaces.mjs';
import { readVillageCohortPlacements, villagePlacementReceiptReference, villagePlacementReceiptRoute } from './placement-stage.mjs';
import { settlementClassForSite } from './settlement-identity.mjs';
import { settlementRegionContains } from './site-discovery.mjs';
import { tradePlacementTransform } from './trade-materializer.mjs';
import { VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';
import { fitAuthoredWorkerDoorway } from './worker-doorway-course.mjs';

// One healer for an exact Alpha healers-house in an ordinary Village. The station is the one
// healer-station.mjs derives from the original's own waiting and treatment rooms (tests rederive it
// from the exact Builder bytes). The treatment is the stock createPlayerTreatment: heal to full,
// only while the healer staffs the treatment cell and the patient stands on the patient cell.
// No price, item or stock: this worker has no commerce.
const settlement = 'village', turns = 0, occupation = 'healer', appearance = 'aw:canopy-healer';
const intents = Object.freeze({ travel: Object.freeze(['walk-to-treatment', 'return-to-waiting']), rest: Object.freeze(['staff-treatment', 'staff-waiting']) });
export const villageHealerAidSource = 'civ:village-healer-aid';
export const healerSettlementFor = source => source?.settlement ?? 'village';
export const villageHealerWard = (biome, classification='village') => Object.freeze({ namespace: 'ordinary-' + biome + '-' + classification, name: classification + ' healer' });

const freeze = value => Array.isArray(value) ? Object.freeze(value.map(freeze)) :
  value && typeof value === 'object' ? Object.freeze(Object.fromEntries(Object.entries(value).map(([key, row]) => [key, freeze(row)]))) : value;

/**
 * Exact sources this worker may staff. placementContractSha256 is the digest of the owner's catalog
 * placement contract for the row; it stays null until the owner pins it, and every reader refuses null.
 */
export const ordinaryVillageHealerSources = freeze([{"canonicalId":"r4:healers-house:mountain:large:02","sourceVersion":"0e50e37658abcc4e5608e7d36d30504c97c6b6bd647edc08f2e7ca78e36099b0","biome":"mountain","size":"large","key":"mountain-large-healers-house-02","building":"Mountain Large Town Healer House 02","settlement":"town","displayName":"Town Healer","placementContractSha256":"a6ce75a7e81805dab29bc01020e3412c4df09c2f95ed9ad5efba057727e9528f","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[19.5,2,5.5],[19.5,2,6.5],[19.5,2,7.5],[19.5,2,8.5],[19.5,2,9.5],[19.5,2,10.5],[19.5,2,11.5],[19.5,2,12.5],[18.5,2,12.5],[17.5,2,12.5],[16.5,2,12.5],[15.5,2,12.5],[14.5,2,12.5],[13.5,2,12.5],[12.5,2,12.5],[11.5,2,12.5],[10.5,2,12.5],[9.5,2,12.5]],"patient":[10,2,12],"extents":{"x":41,"z":38},"entrance":{"at":[19,2,1],"facing":"north"},"entry":[[19,1],[19,2],[19,3],[19,4],[19,5]],"doorway":{"at":[14,2,12],"facing":"east","plannedClosure":"pack2:020"}}},{"canonicalId":"r4:healers-house:mountain:large:01","sourceVersion":"cdce808a76ad3a38ee258cda73afc339c70621efce157e431a6ef85e6bb108c6","biome":"mountain","size":"large","key":"mountain-large-healers-house-01","building":"Mountain Large Town Healer House 01","settlement":"town","displayName":"Town Healer","placementContractSha256":"cbc73541a5f619cb15da7a9808235777ef939ce1d00607e4c73d2af2a20d12a3","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[18.5,2,5.5],[18.5,2,6.5],[18.5,2,7.5],[18.5,2,8.5],[18.5,2,9.5],[18.5,2,10.5],[18.5,2,11.5],[18.5,2,12.5],[17.5,2,12.5],[17.5,2,13.5],[16.5,2,13.5],[15.5,2,13.5],[14.5,2,13.5],[13.5,2,13.5],[12.5,2,13.5],[11.5,2,13.5],[10.5,2,13.5],[9.5,2,13.5],[8.5,2,13.5]],"patient":[9,2,13],"extents":{"x":38,"z":35},"entrance":{"at":[18,2,1],"facing":"north"},"entry":[[18,1],[18,2],[18,3],[18,4],[18,5]],"doorway":{"at":[14,2,13],"facing":"east","plannedClosure":"pack2:020"}}},{"canonicalId":"r4:healers-house:enchanted-forest:large:02","sourceVersion":"cae7cddeb2a687571ad25bffb3921a09cb043438c06f4871b1645b41b7d9afe2","biome":"enchanted-forest","size":"large","key":"enchanted-forest-large-healers-house-02","building":"Enchanted Forest Large Town Healer House 02","settlement":"town","displayName":"Town Healer","placementContractSha256":"9b1450f8988104e3df0fe57ef39f1ccf1cfbdcbb024bb1588e24f28a882f51a5","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[19.5,2,5.5],[19.5,2,6.5],[19.5,2,7.5],[19.5,2,8.5],[19.5,2,9.5],[19.5,2,10.5],[19.5,2,11.5],[19.5,2,12.5],[19.5,2,13.5],[19.5,2,14.5],[19.5,2,15.5],[19.5,2,16.5],[19.5,2,17.5],[18.5,2,17.5],[18.5,2,18.5],[18.5,2,19.5],[18.5,2,20.5],[18.5,2,21.5],[18.5,2,22.5],[18.5,2,23.5],[18.5,2,24.5],[17.5,2,24.5],[16.5,2,24.5],[15.5,2,24.5],[14.5,2,24.5],[14.5,2,25.5],[14.5,2,26.5],[14.5,2,27.5],[13.5,2,27.5],[12.5,2,27.5],[11.5,2,27.5],[10.5,2,27.5]],"patient":[11,2,27],"extents":{"x":40,"z":40},"entrance":{"at":[19,2,1],"facing":"north"},"entry":[[19,1],[19,2],[19,3],[19,4],[19,5]],"doorway":{"at":[15,2,24],"facing":"east","plannedClosure":"pack2:020"}}},{"canonicalId":"r4:healers-house:snow:large:02","sourceVersion":"d223511edbe2a27295a7df32da7827c7a7179615a8c4355a41eb438ca145dc8b","biome":"snow","size":"large","key":"snow-large-healers-house-02","building":"Snow Large Town Healer House 02","settlement":"town","displayName":"Town Healer","placementContractSha256":"85d2c0cefdc24f8b0d9c1c8f7c33da6c7b9a6a261c90be36df22b084260247de","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[16.5,2,4.5],[16.5,2,5.5],[15.5,2,5.5],[14.5,2,5.5],[14.5,2,6.5],[13.5,2,6.5],[13.5,2,7.5],[13.5,2,8.5],[13.5,2,9.5],[12.5,2,9.5],[11.5,2,9.5],[10.5,2,9.5],[9.5,2,9.5],[8.5,2,9.5],[7.5,2,9.5]],"patient":[8,2,9],"extents":{"x":36,"z":34},"entrance":{"at":[16,2,1],"facing":"north"},"entry":[[16,1],[16,2],[16,3],[16,4]],"doorway":null}},{"canonicalId":"r4:healers-house:enchanted-forest:large:01","sourceVersion":"9c5fb789f71986e560c6706f86c4cf1dbf25a2dd7d9a22be8643cd270a576f98","biome":"enchanted-forest","size":"large","key":"enchanted-forest-large-healers-house-01","building":"Enchanted Forest Large Town Healer House 01","settlement":"town","displayName":"Town Healer","placementContractSha256":"c6d74f916262357cdcc8d71b4ac1263928c5a30c6798a8597b5afcb68aabee4f","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[17.5,2,7.5],[17.5,2,8.5],[17.5,2,9.5],[16.5,2,9.5],[15.5,2,9.5],[14.5,2,9.5],[13.5,2,9.5],[12.5,2,9.5],[11.5,2,9.5],[10.5,2,9.5],[10.5,2,10.5],[10.5,2,11.5],[10.5,2,12.5],[10.5,2,13.5],[10.5,2,14.5],[10.5,2,15.5],[10.5,2,16.5],[10.5,2,17.5],[9.5,2,17.5],[8.5,2,17.5]],"patient":[9,2,17],"extents":{"x":36,"z":36},"entrance":{"at":[17,2,3],"facing":"north"},"entry":[[17,3],[17,4],[17,5],[17,6],[17,7]],"doorway":null}},{"canonicalId":"r4:healers-house:snow:large:01","sourceVersion":"1803f17b28987db111f936ea855cbef4c142e2ee8f0588413e7cf4b9120d8915","biome":"snow","size":"large","key":"snow-large-healers-house-01","building":"Snow Large Town Healer House 01","settlement":"town","displayName":"Town Healer","placementContractSha256":"3015d2a7c06e012eda14633e947c779a7c8b52b760ecec83b124995b85a9b414","station":{"waitingRoom":"waiting-2","treatmentRoom":"treatment-0","level":2,"floor":4,"course":[[16.5,2,5.5],[16.5,2,6.5],[16.5,2,7.5],[16.5,2,8.5],[16.5,2,9.5],[15.5,2,9.5],[14.5,2,9.5],[13.5,2,9.5],[12.5,2,9.5],[11.5,2,9.5],[11.5,2,10.5],[11.5,2,11.5],[11.5,2,12.5],[10.5,2,12.5],[9.5,2,12.5],[8.5,2,12.5],[7.5,2,12.5]],"patient":[8,2,12],"extents":{"x":33,"z":31},"entrance":{"at":[16,2,2],"facing":"north"},"entry":[[16,2],[16,3],[16,4],[16,5]],"doorway":null}},{"canonicalId":"r4:healers-house:enchanted-forest:medium:02","sourceVersion":"8de55114a4afef2cc17798c5f7f7c455658cc132a36c745b930c223b37db2f0c","biome":"enchanted-forest","size":"medium","key":"enchanted-forest-medium-healers-house-02","building":"Enchanted Forest Medium Village Healer's House 02","displayName":"Village Healer","placementContractSha256":"3ad3c8cea9e9711c2c031bc32552e637e184e01569a816d792ed390d314f1e01","station":{"waitingRoom":"waiting-0","treatmentRoom":"treatment-1","level":2,"floor":4,"course":[[15.5,2,6.5],[15.5,2,7.5],[15.5,2,8.5],[15.5,2,9.5],[15.5,2,10.5],[15.5,2,11.5],[15.5,2,12.5],[15.5,2,13.5],[15.5,2,14.5],[14.5,2,14.5],[13.5,2,14.5],[12.5,2,14.5],[11.5,2,14.5],[10.5,2,14.5]],"patient":[11,2,14],"extents":{"x":32,"z":32},"entrance":{"at":[15,2,2],"facing":"north"},"entry":[[15,2],[15,3],[15,4],[15,5],[15,6]],"doorway":null}},{
  "canonicalId": "r4:healers-house:snow:medium:02",
  "sourceVersion": "df4116577de85d53d7a2f8f6137a7b0251c67001fa338e3052737b5ade8c7d34",
  "biome": "snow",
  "size": "medium",
  "key": "snow-medium-healers-house-02",
  "building": "Snow Medium Village Healer's House 02",
  "displayName": "Village Healer",
  "placementContractSha256": "1b4d960881fa9be7a4ed3cca84a95a5b938cfbb5d84e183d320bc5ffe71ec5c9",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        12.5,
        2,
        5.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        7.5
      ],
      [
        12.5,
        2,
        8.5
      ],
      [
        12.5,
        2,
        9.5
      ],
      [
        12.5,
        2,
        10.5
      ],
      [
        12.5,
        2,
        11.5
      ],
      [
        12.5,
        2,
        12.5
      ],
      [
        11.5,
        2,
        12.5
      ],
      [
        10.5,
        2,
        12.5
      ]
    ],
    "patient": [
      11,
      2,
      12
    ],
    "extents": {
      "x": 32,
      "z": 29
    },
    "entrance": {
      "at": [
        12,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        12,
        1
      ],
      [
        12,
        2
      ],
      [
        12,
        3
      ],
      [
        12,
        4
      ],
      [
        12,
        5
      ]
    ],
    "doorway": null
  }
},{
  "canonicalId": "r4:healers-house:enchanted-forest:small:02",
  "sourceVersion": "3dee72f13f8af4f7a96e80d9ef2f4bca3a3416f493196df0ade7a9cc911ca187",
  "biome": "enchanted-forest",
  "size": "small",
  "key": "enchanted-forest-small-healers-house-02",
  "building": "Enchanted Forest Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "f5c9c57b4fcb3c85304e31c92b0a77521255cd8b7fc3840f65ca96d3e00de8fa",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        11.5,
        2,
        5.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        7.5
      ],
      [
        11.5,
        2,
        8.5
      ],
      [
        11.5,
        2,
        9.5
      ],
      [
        11.5,
        2,
        10.5
      ],
      [
        11.5,
        2,
        11.5
      ],
      [
        10.5,
        2,
        11.5
      ],
      [
        9.5,
        2,
        11.5
      ],
      [
        8.5,
        2,
        11.5
      ],
      [
        7.5,
        2,
        11.5
      ]
    ],
    "patient": [
      8,
      2,
      11
    ],
    "extents": {
      "x": 24,
      "z": 24
    },
    "entrance": {
      "at": [
        11,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        11,
        1
      ],
      [
        11,
        2
      ],
      [
        11,
        3
      ],
      [
        11,
        4
      ],
      [
        11,
        5
      ]
    ],
    "doorway": {
      "at": [
        11,
        2,
        9
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    }
  }
},{
  canonicalId: 'r4:healers-house:temperate:small:01',
  sourceVersion: '6772f4f2c0dfe51362bff7f3b805534cdc89488e838d57b411ebbfb780b471db',
  biome: 'temperate', size: 'small', key: 'temperate-small-healers-house-01',
  building: "Village Healer's House", displayName: 'Village Healer', placementContractSha256: '1356f5be7a06345897376434cabfa0685b9d032a345bb7f34712aca61d3440d2',
  station: {
    waitingRoom: 'front-waiting', treatmentRoom: 'treatment-bay', level: 2, floor: 4,
    course: [[8.5, 2, 3.5], [8.5, 2, 4.5], [8.5, 2, 5.5], [8.5, 2, 6.5], [7.5, 2, 6.5], [6.5, 2, 6.5], [5.5, 2, 6.5], [4.5, 2, 6.5], [3.5, 2, 6.5], [2.5, 2, 6.5]],
    patient: [3, 2, 6], extents: { x: 19, z: 18 }, entrance: { at: [9, 2, 1], facing: 'north' },
    entry: [[9, 1], [9, 2], [9, 3], [8, 3]], doorway: null,
  },
},
{
  "canonicalId": "r4:healers-house:snow:small:01",
  "sourceVersion": "cedee7a8c606a60f4c7b3ef825d2559a5a155c7bb96ec4b6eb2f2e962ddb611d",
  "biome": "snow",
  "size": "small",
  "key": "snow-small-healers-house-01",
  "building": "Snow Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "a1cf9f1a053e4b567a4d3de548d3707abaf1adce5483a3591b29885c11f7c2b9",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 4,
    "course": [
      [
        8.5,
        2,
        5.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        6.5,
        2,
        6.5
      ],
      [
        5.5,
        2,
        6.5
      ],
      [
        4.5,
        2,
        6.5
      ],
      [
        3.5,
        2,
        6.5
      ]
    ],
    "patient": [
      4,
      2,
      6
    ],
    "extents": {
      "x": 16,
      "z": 17
    },
    "entrance": {
      "at": [
        8,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        8,
        1
      ],
      [
        8,
        2
      ],
      [
        8,
        3
      ],
      [
        8,
        4
      ],
      [
        8,
        5
      ]
    ],
    "doorway": {
      "at": [
        6,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:enchanted-forest:small:01",
  "sourceVersion": "ad8da06712ee5f9f37718007fbbfc9dde73b0bd66755352c76942793b2fe5b86",
  "biome": "enchanted-forest",
  "size": "small",
  "key": "enchanted-forest-small-healers-house-01",
  "building": "Enchanted Forest Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "945758d76a3576dee1b7beb4e5ae80abedf3de0df591c6c04130ad863dbf6860",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 3,
    "course": [
      [
        9.5,
        2,
        5.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        6.5,
        2,
        6.5
      ],
      [
        5.5,
        2,
        6.5
      ],
      [
        4.5,
        2,
        6.5
      ]
    ],
    "patient": [
      5,
      2,
      6
    ],
    "extents": {
      "x": 18,
      "z": 20
    },
    "entrance": {
      "at": [
        9,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        9,
        1
      ],
      [
        9,
        2
      ],
      [
        9,
        3
      ],
      [
        9,
        4
      ],
      [
        9,
        5
      ]
    ],
    "doorway": {
      "at": [
        7,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:mountain:small:01",
  "sourceVersion": "c857423b15d1cd8d2eb5245e667c77617b8e869f94bf0c88270ccd90a81b98b0",
  "biome": "mountain",
  "size": "small",
  "key": "mountain-small-healers-house-01",
  "building": "Mountain Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "7ed0c95c5a05de1dcc32c0a1b4f7f35f800b81781aea247a650ab04d8748e639",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        11.5,
        2,
        4.5
      ],
      [
        11.5,
        2,
        5.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        7.5
      ],
      [
        11.5,
        2,
        8.5
      ],
      [
        10.5,
        2,
        8.5
      ],
      [
        9.5,
        2,
        8.5
      ],
      [
        8.5,
        2,
        8.5
      ],
      [
        7.5,
        2,
        8.5
      ],
      [
        7.5,
        2,
        9.5
      ],
      [
        6.5,
        2,
        9.5
      ],
      [
        5.5,
        2,
        9.5
      ]
    ],
    "patient": [
      6,
      2,
      9
    ],
    "extents": {
      "x": 23,
      "z": 23
    },
    "entrance": {
      "at": [
        11,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        11,
        1
      ],
      [
        11,
        2
      ],
      [
        11,
        3
      ],
      [
        11,
        4
      ]
    ],
    "doorway": null
  }
},{
  "canonicalId": "r4:healers-house:desert:small:01",
  "sourceVersion": "fbd0c2c4ca05ef355625fc8a5e9ed2ce890b58034f52a5f2dcbd17d7c54e9d29",
  "biome": "desert",
  "size": "small",
  "key": "desert-small-healers-house-01",
  "building": "Desert Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "7937eed5c6f4fcca5e606543c9992966a7bdfdd6724480c6e95095dec3da3abf",
  "station": {
    "waitingRoom": "waiting-2",
    "treatmentRoom": "treatment-0",
    "level": 2,
    "floor": 4,
    "course": [
      [
        9.5,
        2,
        5.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        7.5
      ],
      [
        6.5,
        2,
        7.5
      ],
      [
        6.5,
        2,
        8.5
      ],
      [
        6.5,
        2,
        9.5
      ],
      [
        6.5,
        2,
        10.5
      ],
      [
        5.5,
        2,
        10.5
      ],
      [
        4.5,
        2,
        10.5
      ]
    ],
    "patient": [
      5,
      2,
      10
    ],
    "extents": {
      "x": 21,
      "z": 22
    },
    "entrance": {
      "at": [
        9,
        2,
        3
      ],
      "facing": "north"
    },
    "entry": [
      [
        9,
        3
      ],
      [
        9,
        4
      ],
      [
        9,
        5
      ]
    ],
    "doorway": {
      "at": [
        4,
        2,
        10
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
}, {
  "canonicalId": "r4:healers-house:desert:small:02",
  "sourceVersion": "cab665df98767937ba6a2dd969e663543b8d95bfbdae1e8a9cf3f6fcd217b526",
  "biome": "desert",
  "size": "small",
  "key": "desert-small-healers-house-02",
  "building": "Desert Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "38f0ab82943c18f915e88db05b7df01a4d00c18199a56e5788eae1ee4fcc192c",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        12.5,
        2,
        5.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        7.5
      ],
      [
        11.5,
        2,
        7.5
      ],
      [
        10.5,
        2,
        7.5
      ],
      [
        10.5,
        2,
        8.5
      ],
      [
        10.5,
        2,
        9.5
      ],
      [
        9.5,
        2,
        9.5
      ],
      [
        8.5,
        2,
        9.5
      ],
      [
        7.5,
        2,
        9.5
      ],
      [
        6.5,
        2,
        9.5
      ]
    ],
    "patient": [
      7,
      2,
      9
    ],
    "extents": {
      "x": 24,
      "z": 24
    },
    "entrance": {
      "at": [
        12,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        12,
        1
      ],
      [
        12,
        2
      ],
      [
        12,
        3
      ],
      [
        12,
        4
      ],
      [
        12,
        5
      ]
    ],
    "doorway": null
  }
},{
  "canonicalId": "r4:healers-house:mountain:small:02",
  "sourceVersion": "d454e235cde3f8b9b55b987f5ddc78ddc02129608417a733b42f335822d588c6",
  "biome": "mountain",
  "size": "small",
  "key": "mountain-small-healers-house-02",
  "building": "Mountain Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "1cea44a52c14ed5ab04ba5553fe67af5d42939b48e1ad65c3b3a2d1d588ebab2",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        13.5,
        2,
        4.5
      ],
      [
        13.5,
        2,
        5.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        7.5
      ],
      [
        13.5,
        2,
        8.5
      ],
      [
        13.5,
        2,
        9.5
      ],
      [
        13.5,
        2,
        10.5
      ],
      [
        12.5,
        2,
        10.5
      ],
      [
        11.5,
        2,
        10.5
      ],
      [
        10.5,
        2,
        10.5
      ],
      [
        9.5,
        2,
        10.5
      ],
      [
        8.5,
        2,
        10.5
      ],
      [
        7.5,
        2,
        10.5
      ],
      [
        6.5,
        2,
        10.5
      ]
    ],
    "patient": [
      7,
      2,
      10
    ],
    "extents": {
      "x": 25,
      "z": 25
    },
    "entrance": {
      "at": [
        13,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        13,
        1
      ],
      [
        13,
        2
      ],
      [
        13,
        3
      ],
      [
        13,
        4
      ]
    ],
    "doorway": {
      "at": [
        12,
        2,
        10
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:temperate:small:02",
  "sourceVersion": "ca378121e0212634a95c4af50d5545a4069f70d27cba9af48b6c1a4dc2a1dcf3",
  "biome": "temperate",
  "size": "small",
  "key": "temperate-small-healers-house-02",
  "building": "Temperate Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "bc73fb3464b4497d6f9df35eb9b4dc0d52773a758bd9c9cb6d20a0073bb7c6b2",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        11.5,
        2,
        4.5
      ],
      [
        11.5,
        2,
        5.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        7.5
      ],
      [
        9.5,
        2,
        7.5
      ],
      [
        9.5,
        2,
        8.5
      ],
      [
        9.5,
        2,
        9.5
      ],
      [
        9.5,
        2,
        10.5
      ],
      [
        8.5,
        2,
        10.5
      ],
      [
        7.5,
        2,
        10.5
      ],
      [
        6.5,
        2,
        10.5
      ]
    ],
    "patient": [
      7,
      2,
      10
    ],
    "extents": {
      "x": 22,
      "z": 23
    },
    "entrance": {
      "at": [
        11,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        11,
        1
      ],
      [
        11,
        2
      ],
      [
        11,
        3
      ],
      [
        11,
        4
      ]
    ],
    "doorway": null
  }
},{
  "canonicalId": "r4:healers-house:desert:medium:01",
  "sourceVersion": "885ecbdc505107473ff0fe9169ead9d3048d5547e98298d3d20a9608c0984262",
  "biome": "desert",
  "size": "medium",
  "key": "desert-medium-healers-house-01",
  "building": "Desert Medium Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "4fc39b690345b2a63a679bfa518554d90ac5faf54f5b5063962e45d034ab3e87",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 4,
    "course": [
      [
        11.5,
        2,
        5.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        6.5,
        2,
        6.5
      ],
      [
        5.5,
        2,
        6.5
      ]
    ],
    "patient": [
      6,
      2,
      6
    ],
    "extents": {
      "x": 23,
      "z": 22
    },
    "entrance": {
      "at": [
        11,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        11,
        1
      ],
      [
        11,
        2
      ],
      [
        11,
        3
      ],
      [
        11,
        4
      ],
      [
        11,
        5
      ]
    ],
    "doorway": {
      "at": [
        9,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:mountain:medium:01",
  "sourceVersion": "6bc6bc6a8ba5f5b14e9cdd8db034db6b19a1f751fe54e47db28a4d0928601eb1",
  "biome": "mountain",
  "size": "medium",
  "key": "mountain-medium-healers-house-01",
  "building": "Mountain Medium Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "915dfaa6628bf5dcb7d9b436c196248d243e1f0e6bcd1d9b7e88e851f4332ae7",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 4,
    "course": [
      [
        14.5,
        2,
        5.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        6.5,
        2,
        6.5
      ]
    ],
    "patient": [
      7,
      2,
      6
    ],
    "extents": {
      "x": 28,
      "z": 25
    },
    "entrance": {
      "at": [
        14,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        14,
        1
      ],
      [
        14,
        2
      ],
      [
        14,
        3
      ],
      [
        14,
        4
      ],
      [
        14,
        5
      ]
    ],
    "doorway": {
      "at": [
        12,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:desert:medium:02",
  "sourceVersion": "7217eee90bf18252414401b3cac82d72e53ba3aff5bed8659ddea967eb243c3d",
  "biome": "desert",
  "size": "medium",
  "key": "desert-medium-healers-house-02",
  "building": "Desert Medium Village Healer 02's House",
  "displayName": "Village Healer",
  "placementContractSha256": "d20ee2a50a79838559b8d6661d35d6e1f13586e4c09954b9f9a071f475f43c82",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        14.5,
        2,
        5.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        7.5
      ],
      [
        13.5,
        2,
        7.5
      ],
      [
        13.5,
        2,
        8.5
      ],
      [
        12.5,
        2,
        8.5
      ],
      [
        11.5,
        2,
        8.5
      ],
      [
        10.5,
        2,
        8.5
      ],
      [
        9.5,
        2,
        8.5
      ],
      [
        8.5,
        2,
        8.5
      ],
      [
        7.5,
        2,
        8.5
      ]
    ],
    "patient": [
      8,
      2,
      8
    ],
    "extents": {
      "x": 29,
      "z": 28
    },
    "entrance": {
      "at": [
        14,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        14,
        1
      ],
      [
        14,
        2
      ],
      [
        14,
        3
      ],
      [
        14,
        4
      ],
      [
        14,
        5
      ]
    ],
    "doorway": null
  }
},{
  "canonicalId": "r4:healers-house:temperate:medium:02",
  "sourceVersion": "f3d7cdcdfd1c84d9f7317b330b4bacc4f0153352ddc1491cf44718f7581a3ead",
  "biome": "temperate",
  "size": "medium",
  "key": "temperate-medium-healers-house-02",
  "building": "Temperate Medium Village Healer 02's House",
  "displayName": "Village Healer",
  "placementContractSha256": "d8344b0d4f2fd6c11f249212bea9eb7a0bd5dfafe0461f8b61ab26cf6c0d6d7c",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        14.5,
        2,
        5.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        7.5
      ],
      [
        14.5,
        2,
        8.5
      ],
      [
        14.5,
        2,
        9.5
      ],
      [
        14.5,
        2,
        10.5
      ],
      [
        14.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        12.5
      ],
      [
        14.5,
        2,
        13.5
      ],
      [
        13.5,
        2,
        13.5
      ],
      [
        12.5,
        2,
        13.5
      ],
      [
        11.5,
        2,
        13.5
      ],
      [
        10.5,
        2,
        13.5
      ],
      [
        9.5,
        2,
        13.5
      ],
      [
        8.5,
        2,
        13.5
      ],
      [
        7.5,
        2,
        13.5
      ]
    ],
    "patient": [
      8,
      2,
      13
    ],
    "extents": {
      "x": 29,
      "z": 29
    },
    "entrance": {
      "at": [
        14,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        14,
        1
      ],
      [
        14,
        2
      ],
      [
        14,
        3
      ],
      [
        14,
        4
      ],
      [
        14,
        5
      ]
    ],
    "doorway": {
      "at": [
        14,
        2,
        11
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:mountain:medium:02",
  "sourceVersion": "5e607ded74373a0bf3ffbc02f2999abf325c0d342fe4f79ba317d171659fb195",
  "biome": "mountain",
  "size": "medium",
  "key": "mountain-medium-healers-house-02",
  "building": "Mountain Medium Village Healer 02's House",
  "displayName": "Village Healer",
  "placementContractSha256": "9bd097994d3d937e953874a66aecd1d7a4fc8ea5bc51925d69ee3f530509f0f0",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        17.5,
        2,
        5.5
      ],
      [
        17.5,
        2,
        6.5
      ],
      [
        17.5,
        2,
        7.5
      ],
      [
        17.5,
        2,
        8.5
      ],
      [
        17.5,
        2,
        9.5
      ],
      [
        17.5,
        2,
        10.5
      ],
      [
        17.5,
        2,
        11.5
      ],
      [
        17.5,
        2,
        12.5
      ],
      [
        17.5,
        2,
        13.5
      ],
      [
        16.5,
        2,
        13.5
      ],
      [
        15.5,
        2,
        13.5
      ],
      [
        14.5,
        2,
        13.5
      ],
      [
        13.5,
        2,
        13.5
      ],
      [
        12.5,
        2,
        13.5
      ],
      [
        11.5,
        2,
        13.5
      ],
      [
        10.5,
        2,
        13.5
      ],
      [
        9.5,
        2,
        13.5
      ],
      [
        8.5,
        2,
        13.5
      ]
    ],
    "patient": [
      9,
      2,
      13
    ],
    "extents": {
      "x": 35,
      "z": 32
    },
    "entrance": {
      "at": [
        17,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        17,
        1
      ],
      [
        17,
        2
      ],
      [
        17,
        3
      ],
      [
        17,
        4
      ],
      [
        17,
        5
      ]
    ],
    "doorway": {
      "at": [
        13,
        2,
        13
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:temperate:large:01",
  "sourceVersion": "51eefc2231c9d1ef6a66c05765ebe2b329b017334ef915f28c6db87e3abad768",
  "biome": "temperate",
  "size": "large",
  "settlement": "town",
  "key": "temperate-large-healers-house-01",
  "building": "Temperate Large Town Healer's House",
  "displayName": "Town Healer",
  "placementContractSha256": "18225721224ce8aa1b853059b2939279f28df4de4505c53c103da160f474d0b0",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 4,
    "course": [
      [
        13.5,
        2,
        5.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ],
      [
        6.5,
        2,
        6.5
      ]
    ],
    "patient": [
      7,
      2,
      6
    ],
    "extents": {
      "x": 27,
      "z": 27
    },
    "entrance": {
      "at": [
        13,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        13,
        1
      ],
      [
        13,
        2
      ],
      [
        13,
        3
      ],
      [
        13,
        4
      ],
      [
        13,
        5
      ]
    ],
    "doorway": {
      "at": [
        11,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:snow:small:02",
  "sourceVersion": "7cc8dea5a75f4c9a56786ea7e1e9fc989a30603476fe550441d1d93bcec55e8f",
  "biome": "snow",
  "size": "small",
  "key": "snow-small-healers-house-02",
  "building": "Snow Small Village Healer 02's House",
  "displayName": "Village Healer",
  "placementContractSha256": "1523ff5f9f0e29e7a413b5073dec0397b08052b351d615f0368ef7626326371d",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        12.5,
        2,
        5.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        7.5
      ],
      [
        12.5,
        2,
        8.5
      ],
      [
        13.5,
        2,
        8.5
      ],
      [
        13.5,
        2,
        9.5
      ],
      [
        13.5,
        2,
        10.5
      ],
      [
        13.5,
        2,
        11.5
      ],
      [
        13.5,
        2,
        12.5
      ],
      [
        12.5,
        2,
        12.5
      ],
      [
        11.5,
        2,
        12.5
      ],
      [
        10.5,
        2,
        12.5
      ],
      [
        9.5,
        2,
        12.5
      ],
      [
        8.5,
        2,
        12.5
      ],
      [
        7.5,
        2,
        12.5
      ],
      [
        6.5,
        2,
        12.5
      ]
    ],
    "patient": [
      7,
      2,
      12
    ],
    "extents": {
      "x": 25,
      "z": 25
    },
    "entrance": {
      "at": [
        12,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        12,
        1
      ],
      [
        12,
        2
      ],
      [
        12,
        3
      ],
      [
        12,
        4
      ],
      [
        12,
        5
      ]
    ],
    "doorway": {
      "at": [
        13,
        2,
        9
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:temperate:large:02",
  "sourceVersion": "874fb0db42609fcbca37c34be582bea0e4d37b19c15828263f7700b4a4a60682",
  "biome": "temperate",
  "size": "large",
  "settlement": "town",
  "key": "temperate-large-healers-house-02",
  "building": "Temperate Large Town Healer's House",
  "displayName": "Town Healer",
  "placementContractSha256": "e7c88e485bb9dfcc2dc89c36bbc1f01a77190c4d838801a0915344ea69fc7142",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        19.5,
        2,
        5.5
      ],
      [
        19.5,
        2,
        6.5
      ],
      [
        19.5,
        2,
        7.5
      ],
      [
        19.5,
        2,
        8.5
      ],
      [
        19.5,
        2,
        9.5
      ],
      [
        19.5,
        2,
        10.5
      ],
      [
        19.5,
        2,
        11.5
      ],
      [
        18.5,
        2,
        11.5
      ],
      [
        17.5,
        2,
        11.5
      ],
      [
        16.5,
        2,
        11.5
      ],
      [
        15.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        11.5
      ],
      [
        13.5,
        2,
        11.5
      ],
      [
        12.5,
        2,
        11.5
      ],
      [
        11.5,
        2,
        11.5
      ],
      [
        10.5,
        2,
        11.5
      ],
      [
        9.5,
        2,
        11.5
      ]
    ],
    "patient": [
      10,
      2,
      11
    ],
    "extents": {
      "x": 41,
      "z": 38
    },
    "entrance": {
      "at": [
        19,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        19,
        1
      ],
      [
        19,
        2
      ],
      [
        19,
        3
      ],
      [
        19,
        4
      ],
      [
        19,
        5
      ]
    ],
    "doorway": {
      "at": [
        13,
        2,
        11
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:desert:large:01",
  "sourceVersion": "023e2a5d5e7e8f9535f1391391b881041c48a6baf39145e836cdeda2b9d7a85b",
  "biome": "desert",
  "size": "large",
  "settlement": "town",
  "key": "desert-large-healers-house-01",
  "building": "Desert Large Town Healer's House",
  "displayName": "Town Healer",
  "placementContractSha256": "a8af2dd6fae66ef2390bc2df31dbf4afe6576982914b19c0b98436bc810f06e4",
  "station": {
    "waitingRoom": "arrival-waiting",
    "treatmentRoom": "examination-suite",
    "level": 2,
    "floor": 4,
    "course": [
      [
        15.5,
        2,
        5.5
      ],
      [
        15.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        9.5,
        2,
        6.5
      ],
      [
        8.5,
        2,
        6.5
      ],
      [
        7.5,
        2,
        6.5
      ]
    ],
    "patient": [
      8,
      2,
      6
    ],
    "extents": {
      "x": 30,
      "z": 34
    },
    "entrance": {
      "at": [
        15,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        15,
        1
      ],
      [
        15,
        2
      ],
      [
        15,
        3
      ],
      [
        15,
        4
      ],
      [
        15,
        5
      ]
    ],
    "doorway": {
      "at": [
        13,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    }
  }
},
{
  "canonicalId": "r4:healers-house:desert:large:02",
  "sourceVersion": "8f12a4e3a706f0b5e9224a616fa4d0bacf942aabbe25a5f679f839a9ba234709",
  "biome": "desert",
  "size": "large",
  "settlement": "town",
  "key": "desert-large-healers-house-02",
  "building": "Desert Large Town Healer's House",
  "displayName": "Town Healer",
  "placementContractSha256": "eb3b5d3793f99688d40b9482e2f503192873709b3b76b913587e7e5849398495",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        18.5,
        2,
        6.5
      ],
      [
        18.5,
        2,
        7.5
      ],
      [
        18.5,
        2,
        8.5
      ],
      [
        18.5,
        2,
        9.5
      ],
      [
        18.5,
        2,
        10.5
      ],
      [
        17.5,
        2,
        10.5
      ],
      [
        17.5,
        2,
        11.5
      ],
      [
        16.5,
        2,
        11.5
      ],
      [
        15.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        12.5
      ],
      [
        13.5,
        2,
        12.5
      ],
      [
        12.5,
        2,
        12.5
      ],
      [
        11.5,
        2,
        12.5
      ],
      [
        10.5,
        2,
        12.5
      ],
      [
        9.5,
        2,
        12.5
      ],
      [
        8.5,
        2,
        12.5
      ]
    ],
    "patient": [
      9,
      2,
      12
    ],
    "extents": {
      "x": 38,
      "z": 38
    },
    "entrance": {
      "at": [
        18,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        18,
        1
      ],
      [
        18,
        2
      ],
      [
        18,
        3
      ],
      [
        18,
        4
      ],
      [
        18,
        5
      ],
      [
        18,
        6
      ]
    ],
    "doorway": {
      "at": [
        18,
        2,
        9
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    }
  }
},{
  "canonicalId": "r4:healers-house:enchanted-forest:medium:01",
  "sourceVersion": "ef9d4e79e815498d403315a89b28dd82b1606d8c7e02730fbe803556c5be64bf",
  "biome": "enchanted-forest",
  "size": "medium",
  "key": "enchanted-forest-medium-healers-house-01",
  "building": "Enchanted Forest Medium Village Healer's House",
  "displayName": "Village Healer",
  "placementContractSha256": "ebbeb6f58d867bb292f1789975c2d262c489f7325777420dddea01b3d398ac4c",
  "station": {
    "waitingRoom": "waiting-0",
    "treatmentRoom": "treatment-1",
    "level": 2,
    "floor": 4,
    "course": [
      [
        14.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        7.5
      ],
      [
        14.5,
        2,
        8.5
      ],
      [
        14.5,
        2,
        9.5
      ],
      [
        14.5,
        2,
        10.5
      ],
      [
        14.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        12.5
      ],
      [
        13.5,
        2,
        12.5
      ],
      [
        12.5,
        2,
        12.5
      ],
      [
        11.5,
        2,
        12.5
      ],
      [
        11.5,
        2,
        13.5
      ],
      [
        11.5,
        2,
        14.5
      ],
      [
        11.5,
        2,
        15.5
      ],
      [
        11.5,
        2,
        16.5
      ],
      [
        11.5,
        2,
        17.5
      ],
      [
        11.5,
        2,
        18.5
      ],
      [
        10.5,
        2,
        18.5
      ],
      [
        9.5,
        2,
        18.5
      ],
      [
        8.5,
        2,
        18.5
      ],
      [
        7.5,
        2,
        18.5
      ]
    ],
    "patient": [
      8,
      2,
      18
    ],
    "extents": {
      "x": 30,
      "z": 27
    },
    "entrance": {
      "at": [
        14,
        2,
        2
      ],
      "facing": "north"
    },
    "entry": [
      [
        14,
        2
      ],
      [
        14,
        3
      ],
      [
        14,
        4
      ],
      [
        14,
        5
      ],
      [
        14,
        6
      ]
    ]
  }
}]);

export const ordinaryVillageHealerFor = row => ordinaryVillageHealerSources.find(source =>
  source.canonicalId === row?.canonicalId && source.sourceVersion === row.sourceVersion) ?? null;
const isExactPlot = plot => plot?.turns === turns && ordinaryVillageHealerFor(plot) !== null;
export const includesOrdinaryVillageHealer = plots => plots?.some(isExactPlot) === true;

/** The stock village workplace contract for one registered source. */
export function villageHealerWorkday(source) {
  const { canonicalId, sourceVersion, key, building, displayName, station } = source;
  return freeze({ canonicalId, sourceVersion, turns, key, extents: station.extents, building, displayName, occupation, appearance,
    routeOffset: station.course, publicCell: station.patient, publicShift: 0, floor: station.floor,
    fixtures: station.doorway ? [2, 3].map(y => ({ at: [station.doorway.at[0], y, station.doorway.at[2]], numericId: 67,
      orientation: ['north', 'east', 'south', 'west'].indexOf(station.doorway.facing), pack2: true, open: true })) : [],
    registryGeneration: 'civ-' + source.biome + '-village-healer-' + key, intents });
}

const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))),
  byte => byte.toString(16).padStart(2, '0')).join('');

function isCommittedStage(scope, sha256, receipt, kind) {
  if (!/^[a-f0-9]{64}$/.test(sha256 ?? '')) return false;
  const reference = villagePlacementReceiptReference(scope, sha256, kind), { source, claim } = villagePlacementReceiptRoute(reference);
  return receipt?.request?.evidence === reference && receipt.request.source === source && receipt.claim === claim &&
    Number.isSafeInteger(receipt.revision) && receipt.revision > 0 && (kind !== 'road' || receipt.outcome === reference);
}

/** Read one live ordinary Village that already holds one registered healers-house, its road and its Village approval. It plans and approves nothing. */
export async function readOrdinaryVillageHealerCustody({ world, receipts, roads, catalog, isCurrent } = {}) {
  const { scope, placement, paving, placementSha256, pavedStageSha256 } = receipts ?? {};
  if (isCurrent?.() !== true || scope?.generator !== generator || world?.seed !== scope.seed ||
      world.base?.generationProfile?.generator !== generator || !['village','town'].includes(settlementClassForSite(scope.site)) ||
      !isCommittedStage(scope, placementSha256, placement, 'placement') || !isCommittedStage(scope, pavedStageSha256, paving, 'road') ||
      paving.revision !== placement.revision + 1) return null;
  const [seed, regionX, regionZ] = scope.site.split(':').slice(2).map(Number);
  const plots = readVillageCohortPlacements(placement.request.evidence, placement.outcome);
  const healers = plots?.filter(isExactPlot) ?? [], [plot] = healers, source = ordinaryVillageHealerFor(plot);
  if (seed !== scope.seed || healers.length !== 1 || settlementClassForSite(scope.site) !== healerSettlementFor(source) || !settlementRegionContains(regionX, regionZ, plot.origin[0], plot.origin[2]) ||
      plots.some(row => row.canonicalId.split(':')[2] !== source.biome) || !/^[a-f0-9]{64}$/.test(source.placementContractSha256 ?? '')) return null;
  const entry = catalog?.get?.(source.canonicalId);
  if (entry?.canonicalId !== source.canonicalId || entry.sourceVersion !== source.sourceVersion || entry.category !== 'healers-house' ||
      entry.biome !== source.biome || entry.size !== source.size || !entry.settlements?.includes(healerSettlementFor(source)) ||
      await digest(entry.placement) !== source.placementContractSha256 || !isCurrent()) return null;
  const isPaved = cell => {
    const at = typeof cell === 'string' && /^-?\d+,-?\d+,-?\d+$/.test(cell) ? cell.split(',').map(Number) : null;
    return at?.every(Number.isSafeInteger) && settlementRegionContains(regionX, regionZ, at[0], at[2]) &&
      world.get(...at) === VILLAGE_ROAD_PAVING_ID && world.getPack2State?.(...at)?.id === VILLAGE_ROAD_PAVING_ID;
  };
  return Array.isArray(roads) && roads.some(isPaved) ? Object.freeze({ plot, source, placementSha256, pavedStageSha256 }) : null;
}

/** The derived waiting-to-treatment walk through any real open leaf on it, or null when a wall, floor, leaf or patient cell differs. */
export function inspectOrdinaryVillageHealerRoute(world, plot) {
  const source = isExactPlot(plot) && Array.isArray(plot.origin) ? ordinaryVillageHealerFor(plot) : null;
  const healer = ELDERWOOD_WORKERS.find(({ id }) => id === appearance)?.species;
  if (!source || !healer) return null;
  const workday = villageHealerWorkday(source), { course, doorway } = source.station;
  let contract = workday;
  if (doorway) {
    const at = tradePlacementTransform(workday, plot);
    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
      observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
    const certifiedEndpoint = [course[0], course.at(-1)].some(point => point.map(Math.floor).join() === doorway.at.join());
    const fitted = fitAuthoredWorkerDoorway(world, { local: course, doorway, turns: plot.turns, at, playerAt: point => at(point, 0), certifiedEndpoint,
      check: ([x, feet, z]) => query.grounded([x, feet, z], healer.body) && !collides(world, x, feet, z) &&
        collides(world, x, feet - .002, z) && waterImmersion(world, { x, feet, z }) === 0 });
    if (!fitted) return null;
    contract = freeze({ ...workday, routeOffset: fitted.map(point => point.map((value, axis) => value - plot.origin[axis])) });
  }
  return inspectVillageWorkplaces(world, [plot], [contract]).length === 1 ? contract : null;
}

/** Open the stock healer, their saved workday and the staffed treatment at one ordinary Village. */
export async function openOrdinaryVillageHealer(ports, receipts, { roads, catalog } = {}) {
  const world = ports?.getWorld?.(), isCurrent = () => ports?.isCurrent?.() === true && ports.getWorld() === world;
  const custody = await readOrdinaryVillageHealerCustody({ world, receipts, roads, catalog, isCurrent });
  const contract = custody && inspectOrdinaryVillageHealerRoute(world, custody.plot);
  if (!contract) return null;
  const { source } = custody;
  const [owner] = await openVillageWorkplaces({ ...ports, isCurrent }, receipts, { biome: source.biome, contracts: [contract] });
  if (!owner || !isCurrent()) return null;
  const { citizen } = owner;
  const observe = () => isCurrent() && ports.canTrade?.() === true &&
    ['active', 'idle'].includes(ports.readCitizen(citizen.id)?.actor?.state) ? owner.observe() : null;
  // This healer, at this site, beside this patient: the same evidence shape the Garden-Court ward records.
  function readTreatment() {
    const visit = observe();
    return visit && { clinic: source.canonicalId, sourceVersion: source.sourceVersion, healerId: citizen.id,
      registrationRevision: citizen.registrationRevision, placement: custody.placementSha256, sourceRevision: visit.sourceRevision, point: visit.point };
  }
  function createTreatment({ scope, actorId, isPresent }) {
    if (typeof isPresent !== 'function') throw new TypeError('A current patient in the world health owner is required');
    return createPlayerTreatment({ scope, actorId, source: villageHealerAidSource, observe: readTreatment, isPresent });
  }
  return Object.freeze({ citizen, observe, readTreatment, createTreatment, healthSite: receipts.scope.site, label: contract.displayName,
    ward: villageHealerWard(source.biome, healerSettlementFor(source)), canonicalId: source.canonicalId });
}

