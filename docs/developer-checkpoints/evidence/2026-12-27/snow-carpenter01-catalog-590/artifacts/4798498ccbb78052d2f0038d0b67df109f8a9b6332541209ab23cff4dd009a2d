// Exact registered original libraries; route and authoring are source-bound. No catalog admission or placement authority.
import {BLOCK,collides} from '../voxel.mjs';
import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as generator} from '../environment-ground.mjs';
import {inspectVillageWorkplaces,openVillageWorkplaces} from './desert-village-workplaces.mjs';
import {settlementClassForSite} from './settlement-identity.mjs';
import {settlementRegionContains} from './site-discovery.mjs';
import {readVillageCohortPlacements,villagePlacementReceiptReference,villagePlacementReceiptRoute} from './placement-stage.mjs';
import {VILLAGE_ROAD_PAVING_ID} from './village-road.mjs';
import {fitAuthoredWorkerDoorway} from './worker-doorway-course.mjs';
import {tradePlacementTransform} from './trade-materializer.mjs';
import {createM7MobCollisionReader} from '../mobs/ecosystem-world-geometry.mjs';
import {createWorldQuery} from '../mobs/world-query.mjs';
import {ELDERWOOD_WORKERS} from '../world-ascension/aetherwilds-workplace-actors.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {waterImmersion} from '../physics.mjs';
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value)}return value};
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,'0')).join('');
export const registeredLibrarySources=freeze([{"canonicalId":"r4:library:mountain:large:01","sourceVersion":"49a18074609c3fe32baab434ca2734fc5171a9d783a43f743128a1b3363ea36e","biome":"mountain","size":"large","settlement":"town","key":"r4-library-mountain-large-01","building":"Mountain Town Library 01","displayName":"Town Librarian","placementContractSha256":"997ccf550b1aebdb680bd80e03f9d2f0c00a439a476837cea0eb73efc1d66e70","station":{"extents":{"x":39,"z":39},"course":[[18.5,2,6.5],[18.5,2,7.5],[18.5,2,8.5],[18.5,2,9.5],[18.5,2,10.5],[18.5,2,11.5],[18.5,2,12.5],[19.5,2,12.5],[20.5,2,12.5],[21.5,2,12.5],[22.5,2,12.5],[23.5,2,12.5],[24.5,2,12.5],[25.5,2,12.5],[26.5,2,12.5],[27.5,2,12.5],[28.5,2,12.5],[29.5,2,12.5],[30.5,2,12.5]],"publicCell":[30,2,12],"entrance":{"at":[18,2,1],"facing":"north"},"entry":[[18,2,1],[18,2,2],[18,2,3],[18,2,4],[18,2,5],[18,2,6]],"doorway":null,"floorAsset":"live:wood"}},{"canonicalId":"r4:library:enchanted-forest:large:01","sourceVersion":"c02c9f937b5338d026dd6bddb1545e3b8155b806bcd667510e68d9f69496bab6","biome":"enchanted-forest","size":"large","settlement":"town","key":"r4-library-enchanted-forest-large-01","building":"Enchanted Forest Town Library 01","displayName":"Town Librarian","placementContractSha256":"6d0bc39fcdfddc7be9a0a4c424afd158157ae178aa3b382889debc8770116ea7","station":{"extents":{"x":32,"z":34},"course":[[16.5,2,5.5],[16.5,2,6.5],[17.5,2,6.5],[18.5,2,6.5],[19.5,2,6.5],[20.5,2,6.5],[21.5,2,6.5],[22.5,2,6.5],[23.5,2,6.5],[24.5,2,6.5],[25.5,2,6.5]],"publicCell":[25,2,6],"entrance":{"at":[16,2,1],"facing":"north"},"entry":[[16,2,1],[16,2,2],[16,2,3],[16,2,4],[16,2,5]],"doorway":{"kind":"door","at":[18,2,6],"facing":"east","plannedClosure":"pack2:020"},"floorAsset":"live:stone"}},{"canonicalId":"r4:library:mountain:large:02","sourceVersion":"bd7c0742208b929de45487459ce9c1aa0021b2c8bd2a65c06dbdd794f2ec4c1d","biome":"mountain","size":"large","settlement":"town","key":"r4-library-mountain-large-02","building":"Mountain Town Library 02","displayName":"Town Librarian","placementContractSha256":"0a518fb83bc42469d1da3bffe415eef4c57d950bd9b47d968d71b5d6514e71a6","station":{"extents":{"x":41,"z":38},"course":[[19.5,2,5.5],[19.5,2,6.5],[19.5,2,7.5],[19.5,2,8.5],[19.5,2,9.5],[19.5,2,10.5],[19.5,2,11.5],[19.5,2,12.5],[20.5,2,12.5],[21.5,2,12.5],[22.5,2,12.5],[23.5,2,12.5],[24.5,2,12.5],[25.5,2,12.5],[26.5,2,12.5],[27.5,2,12.5],[28.5,2,12.5],[29.5,2,12.5],[30.5,2,12.5]],"publicCell":[30,2,12],"entrance":{"at":[19,2,1],"facing":"north"},"entry":[[19,2,1],[19,2,2],[19,2,3],[19,2,4],[19,2,5]],"doorway":null,"floorAsset":"live:wood"}},{"canonicalId":"r4:library:enchanted-forest:large:02","sourceVersion":"e1feb6c97149e7744a1f80902590e1a1a5ce8ffa9421cb9df8cbcd93f819895c","biome":"enchanted-forest","size":"large","settlement":"town","key":"r4-library-enchanted-forest-large-02","building":"Enchanted Forest Town Library 02","displayName":"Town Librarian","placementContractSha256":"f83f5c1caf612fba24020d15314e76c2ef22a31ea8eb7292a0ae3ae861a35edc","station":{"extents":{"x":40,"z":40},"course":[[19.5,2,6.5],[19.5,2,7.5],[19.5,2,8.5],[19.5,2,9.5],[19.5,2,10.5],[20.5,2,10.5],[20.5,2,11.5],[21.5,2,11.5],[22.5,2,11.5],[23.5,2,11.5],[23.5,2,12.5],[24.5,2,12.5],[24.5,2,13.5],[25.5,2,13.5],[25.5,2,14.5],[26.5,2,14.5],[26.5,2,15.5],[27.5,2,15.5],[27.5,2,16.5],[28.5,2,16.5],[29.5,2,16.5]],"publicCell":[29,2,16],"entrance":{"at":[19,2,1],"facing":"north"},"entry":[[19,2,1],[19,2,2],[19,2,3],[19,2,4],[19,2,5],[19,2,6]],"doorway":null,"floorAsset":"live:wood"}},{"canonicalId":"r4:library:snow:large:02","sourceVersion":"bc92e2bc09f41e388b2f052b050d0cbc5fa8bd8fc1be9e95256a4319728c95c2","biome":"snow","size":"large","settlement":"town","key":"r4-library-snow-large-02","building":"Snow Town Library 02","displayName":"Town Librarian","placementContractSha256":"7bbdb53b902e704b28d7604f3432e2510b1c226e753f82314468b9d0e1d6d051","station":{"extents":{"x":38,"z":34},"course":[[17.5,2,4.5],[17.5,2,5.5],[17.5,2,6.5],[18.5,2,6.5],[19.5,2,6.5],[20.5,2,6.5],[20.5,2,7.5],[21.5,2,7.5],[21.5,2,8.5],[21.5,2,9.5],[21.5,2,10.5],[21.5,2,11.5],[21.5,2,12.5],[22.5,2,12.5],[23.5,2,12.5],[24.5,2,12.5],[25.5,2,12.5],[26.5,2,12.5],[27.5,2,12.5],[28.5,2,12.5]],"publicCell":[28,2,12],"entrance":{"at":[17,2,1],"facing":"north"},"entry":[[17,2,1],[17,2,2],[17,2,3],[17,2,4]],"doorway":null,"floorAsset":"live:wood"}},{"canonicalId":"r4:library:snow:large:01","sourceVersion":"8f222002a4df7cb7b30fcc8b5227be251df19ce2741d745969d829f459367233","biome":"snow","size":"large","settlement":"town","key":"r4-library-snow-large-01","building":"Snow Town Library 01","displayName":"Town Librarian","placementContractSha256":"6eb9db8663c2fc4486f08e1323c9329d40b11a31282b325b6539b546d2210fb2","station":{"extents":{"x":36,"z":31},"course":[[16.5,2,15.5],[17.5,2,15.5],[17.5,2,14.5],[17.5,2,13.5],[18.5,2,13.5],[19.5,2,13.5],[20.5,2,13.5],[21.5,2,13.5],[22.5,2,13.5],[23.5,2,13.5],[24.5,2,13.5],[25.5,2,13.5],[25.5,2,12.5],[25.5,2,11.5],[25.5,2,10.5],[25.5,2,9.5],[25.5,2,8.5],[25.5,2,7.5],[25.5,2,6.5],[26.5,2,6.5],[27.5,2,6.5]],"publicCell":[27,2,6],"entrance":{"at":[6,2,2],"facing":"north"},"entry":[[6,2,2],[6,2,3],[6,2,4],[6,2,5],[6,2,6],[6,2,7],[6,2,8],[6,2,9],[6,2,10],[6,2,11],[6,2,12],[6,2,13],[7,2,13],[8,2,13],[9,2,13],[10,2,13],[11,2,13],[12,2,13],[13,2,13],[14,2,13],[15,2,13],[16,2,13],[17,2,13],[17,2,14],[17,2,15],[16,2,15]],"doorway":{"kind":"door","at":[17,2,14],"facing":"north","plannedClosure":"pack2:020"},"floorAsset":"live:wood"}},{"canonicalId":"r4:library:enchanted-forest:medium:02","sourceVersion":"74952021261af6ba9b909fc50801b6179e6a5d748be7bb1fa219996a240ebed5","biome":"enchanted-forest","size":"medium","settlement":"village","key":"r4-library-enchanted-forest-medium-02","building":"Enchanted Forest Village Library 02","displayName":"Village Librarian","placementContractSha256":"b5a7f5a89ad921661d3eee763959781c7346f3c86504d8b7f7a6521cfbf907d5","station":{"extents":{"x":34,"z":34},"course":[[17.5,2,6.5],[17.5,2,7.5],[17.5,2,8.5],[17.5,2,9.5],[17.5,2,10.5],[17.5,2,11.5],[17.5,2,12.5],[17.5,2,13.5],[18.5,2,13.5],[19.5,2,13.5],[20.5,2,13.5],[21.5,2,13.5],[22.5,2,13.5],[23.5,2,13.5],[24.5,2,13.5]],"publicCell":[24,2,13],"entrance":{"at":[17,2,1],"facing":"north"},"entry":[[17,2,1],[17,2,2],[17,2,3],[17,2,4],[17,2,5],[17,2,6]],"doorway":null,"floorAsset":"live:wood"}},{"canonicalId":"r4:library:enchanted-forest:small:02","sourceVersion":"42a538ac691a516db11bd1c908474e542230780a97a06938ea155abd9a004018","biome":"enchanted-forest","size":"small","settlement":"village","key":"r4-library-enchanted-forest-small-02","building":"Enchanted Forest Village Library 02","displayName":"Village Librarian","placementContractSha256":"04237240b6b13e4ae2d5555cd10b96a5e74ebdd1909fce219edd70d79bb3311a","station":{"extents":{"x":24,"z":25},"course":[[10.5,2,5.5],[10.5,2,6.5],[10.5,2,7.5],[10.5,2,8.5],[10.5,2,9.5],[11.5,2,9.5],[12.5,2,9.5],[13.5,2,9.5],[13.5,2,10.5],[13.5,2,11.5],[13.5,2,12.5],[13.5,2,13.5],[13.5,2,14.5],[13.5,2,15.5],[13.5,2,16.5],[14.5,2,16.5],[15.5,2,16.5],[16.5,2,16.5],[17.5,2,16.5]],"publicCell":[17,2,16],"entrance":{"at":[10,2,1],"facing":"north"},"entry":[[10,2,1],[10,2,2],[10,2,3],[10,2,4],[10,2,5]],"doorway":null,"floorAsset":"live:wood"}},{
  "canonicalId": "r4:library:desert:small:01",
  "sourceVersion": "a538999d0f05ddf4c0accdd8de7c978d1b3cce69b5d55d51da958733a81a53ee",
  "biome": "desert",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-desert-small-01",
  "building": "Desert Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "fbe3fb6d29fb9eec7e3f15ef0c0e7449af8570b97c545c775e0624a7ee6cba71",
  "station": {
    "extents": {
      "x": 19,
      "z": 21
    },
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
        10.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        15.5,
        2,
        6.5
      ]
    ],
    "publicCell": [
      15,
      2,
      6
    ],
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
        2,
        1
      ],
      [
        9,
        2,
        2
      ],
      [
        9,
        2,
        3
      ],
      [
        9,
        2,
        4
      ],
      [
        9,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        11,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},{
  "canonicalId": "r4:library:desert:small:02",
  "sourceVersion": "6b61032230324b1587f77c7a3178ef54400e9fb97cfd3359a368211a86fc9c4b",
  "biome": "desert",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-desert-small-02",
  "building": "Desert Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "6b05d45b28a9acd4db6840b02191ca37a13f8c4717eb89a5ed05130f4376fedf",
  "station": {
    "extents": {
      "x": 27,
      "z": 27
    },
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
        12.5,
        2,
        9.5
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
        13.5,
        2,
        13.5
      ],
      [
        13.5,
        2,
        14.5
      ],
      [
        13.5,
        2,
        15.5
      ],
      [
        13.5,
        2,
        16.5
      ],
      [
        13.5,
        2,
        17.5
      ],
      [
        13.5,
        2,
        18.5
      ],
      [
        14.5,
        2,
        18.5
      ],
      [
        15.5,
        2,
        18.5
      ],
      [
        16.5,
        2,
        18.5
      ],
      [
        17.5,
        2,
        18.5
      ],
      [
        18.5,
        2,
        18.5
      ],
      [
        19.5,
        2,
        18.5
      ]
    ],
    "publicCell": [
      19,
      2,
      18
    ],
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
        2,
        1
      ],
      [
        11,
        2,
        2
      ],
      [
        11,
        2,
        3
      ],
      [
        11,
        2,
        4
      ],
      [
        11,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        13,
        2,
        10
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:temperate:small:01",
  "sourceVersion": "90ebb5d1ada989b77fa04ff90ed716ad16e1f38538add6602c18d9c68402847b",
  "biome": "temperate",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-temperate-small-01",
  "building": "Temperate Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "9081da31ffb65e631467523c792ba6e1056e2fd13a16fdb3aeea2fb18a0f55ed",
  "station": {
    "extents": {
      "x": 17,
      "z": 19
    },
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
        9.5,
        2,
        6.5
      ],
      [
        10.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        6.5
      ]
    ],
    "publicCell": [
      13,
      2,
      6
    ],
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
        2,
        1
      ],
      [
        8,
        2,
        2
      ],
      [
        8,
        2,
        3
      ],
      [
        8,
        2,
        4
      ],
      [
        8,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        10,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:temperate:small:02",
  "sourceVersion": "d4c885347741c518d8b56526d9da2a9e061cd9262953e68a55e9251af39b0f5e",
  "biome": "temperate",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-temperate-small-02",
  "building": "Temperate Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "cc656c84760579a9c10c9db56c94d4027231882f86cc51dcd47f7bff31090647",
  "station": {
    "extents": {
      "x": 24,
      "z": 25
    },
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
        12.5,
        2,
        13.5
      ],
      [
        12.5,
        2,
        14.5
      ],
      [
        12.5,
        2,
        15.5
      ],
      [
        12.5,
        2,
        16.5
      ],
      [
        13.5,
        2,
        16.5
      ],
      [
        14.5,
        2,
        16.5
      ],
      [
        15.5,
        2,
        16.5
      ],
      [
        16.5,
        2,
        16.5
      ],
      [
        17.5,
        2,
        16.5
      ],
      [
        18.5,
        2,
        16.5
      ]
    ],
    "publicCell": [
      18,
      2,
      16
    ],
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
        2,
        1
      ],
      [
        12,
        2,
        2
      ],
      [
        12,
        2,
        3
      ],
      [
        12,
        2,
        4
      ],
      [
        12,
        2,
        5
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:temperate:medium:02",
  "sourceVersion": "e21ff87fbbe645e6d2b052d861d6a1db7a6f3e7b425f9ad375f88ea1ce1500c4",
  "biome": "temperate",
  "size": "medium",
  "settlement": "town",
  "key": "r4-library-temperate-medium-02",
  "building": "Temperate Town Library 02",
  "displayName": "Town Librarian",
  "placementContractSha256": "44c1244aea119cd95e5e5af8a98ff758b96b889b4d5b324a078088e12543493b",
  "station": {
    "extents": {
      "x": 33,
      "z": 31
    },
    "course": [
      [
        16.5,
        2,
        5.5
      ],
      [
        16.5,
        2,
        6.5
      ],
      [
        16.5,
        2,
        7.5
      ],
      [
        16.5,
        2,
        8.5
      ],
      [
        16.5,
        2,
        9.5
      ],
      [
        16.5,
        2,
        10.5
      ],
      [
        16.5,
        2,
        11.5
      ],
      [
        16.5,
        2,
        12.5
      ],
      [
        17.5,
        2,
        12.5
      ],
      [
        18.5,
        2,
        12.5
      ],
      [
        19.5,
        2,
        12.5
      ],
      [
        20.5,
        2,
        12.5
      ],
      [
        21.5,
        2,
        12.5
      ],
      [
        22.5,
        2,
        12.5
      ],
      [
        23.5,
        2,
        12.5
      ]
    ],
    "publicCell": [
      23,
      2,
      12
    ],
    "entrance": {
      "at": [
        16,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        16,
        2,
        1
      ],
      [
        16,
        2,
        2
      ],
      [
        16,
        2,
        3
      ],
      [
        16,
        2,
        4
      ],
      [
        16,
        2,
        5
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:temperate:large:01",
  "sourceVersion": "6265b4a54698f6f5b32698eafc8ed621fe17f24b84b2d1ab3f51297f37d1e324",
  "biome": "temperate",
  "size": "large",
  "settlement": "town",
  "key": "r4-library-temperate-large-01",
  "building": "Temperate Town Library 01",
  "displayName": "Town Librarian",
  "placementContractSha256": "1fb92f0f049ef01026740c03a01585a9088dbfcdd2e95beaea9c633587b66b7c",
  "station": {
    "extents": {
      "x": 30,
      "z": 33
    },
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
        16.5,
        2,
        6.5
      ],
      [
        17.5,
        2,
        6.5
      ],
      [
        18.5,
        2,
        6.5
      ],
      [
        19.5,
        2,
        6.5
      ],
      [
        20.5,
        2,
        6.5
      ],
      [
        21.5,
        2,
        6.5
      ],
      [
        22.5,
        2,
        6.5
      ],
      [
        23.5,
        2,
        6.5
      ]
    ],
    "publicCell": [
      23,
      2,
      6
    ],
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
        2,
        1
      ],
      [
        15,
        2,
        2
      ],
      [
        15,
        2,
        3
      ],
      [
        15,
        2,
        4
      ],
      [
        15,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        17,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:temperate:large:02",
  "sourceVersion": "e9acd445b8eb67bea1b191f3ff04dec0b0561a4fdb22d206ebcecabd9c769f9b",
  "biome": "temperate",
  "size": "large",
  "settlement": "town",
  "key": "r4-library-temperate-large-02",
  "building": "Temperate Town Library 02",
  "displayName": "Town Librarian",
  "placementContractSha256": "4bc52588a6a34aab67582866bd58ef6695d1629a67e1f20a804b941fd3ee4ab6",
  "station": {
    "extents": {
      "x": 38,
      "z": 35
    },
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
        20.5,
        2,
        9.5
      ],
      [
        21.5,
        2,
        9.5
      ],
      [
        22.5,
        2,
        9.5
      ],
      [
        23.5,
        2,
        9.5
      ],
      [
        24.5,
        2,
        9.5
      ],
      [
        25.5,
        2,
        9.5
      ],
      [
        26.5,
        2,
        9.5
      ],
      [
        27.5,
        2,
        9.5
      ],
      [
        28.5,
        2,
        9.5
      ]
    ],
    "publicCell": [
      28,
      2,
      9
    ],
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
        2,
        1
      ],
      [
        18,
        2,
        2
      ],
      [
        18,
        2,
        3
      ],
      [
        18,
        2,
        4
      ],
      [
        18,
        2,
        5
      ],
      [
        18,
        2,
        6
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:snow:small:01",
  "sourceVersion": "3edcf8d45dbfd71729d91e15959e669e4db4e5148c1f4d55b69aeeaa29f3d778",
  "biome": "snow",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-snow-small-01",
  "building": "Snow Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "c4643f410e0e9b6a6b397be05654b8cdefcac001bf271f9df74f7d0fd291e1ec",
  "station": {
    "extents": {
      "x": 19,
      "z": 20
    },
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
        10.5,
        2,
        6.5
      ],
      [
        11.5,
        2,
        6.5
      ],
      [
        12.5,
        2,
        6.5
      ],
      [
        13.5,
        2,
        6.5
      ],
      [
        14.5,
        2,
        6.5
      ],
      [
        15.5,
        2,
        6.5
      ]
    ],
    "publicCell": [
      15,
      2,
      6
    ],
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
        2,
        1
      ],
      [
        9,
        2,
        2
      ],
      [
        9,
        2,
        3
      ],
      [
        9,
        2,
        4
      ],
      [
        9,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        11,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:snow:small:02",
  "sourceVersion": "87ab46ec1c9e8f1a0f86251a5bbf02d8ff21c5b829552e5d0100000674cfb439",
  "biome": "snow",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-snow-small-02",
  "building": "Snow Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "82c6ef4c85f8be95abcc2dd895f628f1a425a07d3f71396258e2044b19ca86d9",
  "station": {
    "extents": {
      "x": 24,
      "z": 25
    },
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
        13.5,
        2,
        12.5
      ],
      [
        14.5,
        2,
        12.5
      ],
      [
        15.5,
        2,
        12.5
      ],
      [
        16.5,
        2,
        12.5
      ]
    ],
    "publicCell": [
      16,
      2,
      12
    ],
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
        2,
        1
      ],
      [
        11,
        2,
        2
      ],
      [
        11,
        2,
        3
      ],
      [
        11,
        2,
        4
      ],
      [
        11,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        12,
        2,
        10
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:mountain:small:01",
  "sourceVersion": "86cc53b6b9967510c9c0a38c81d113fd57761dbf25294827f3da768be8b8dfe7",
  "biome": "mountain",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-mountain-small-01",
  "building": "Mountain Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "ed7e54492115886874c2e8a22a6967bb050a4e70638386bbfb4c54e843dffd26",
  "station": {
    "extents": {
      "x": 25,
      "z": 25
    },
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
        12.5,
        2,
        14.5
      ],
      [
        13.5,
        2,
        14.5
      ],
      [
        14.5,
        2,
        14.5
      ],
      [
        15.5,
        2,
        14.5
      ],
      [
        15.5,
        2,
        15.5
      ],
      [
        16.5,
        2,
        15.5
      ],
      [
        17.5,
        2,
        15.5
      ],
      [
        18.5,
        2,
        15.5
      ]
    ],
    "publicCell": [
      18,
      2,
      15
    ],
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
        2,
        1
      ],
      [
        11,
        2,
        2
      ],
      [
        11,
        2,
        3
      ],
      [
        11,
        2,
        4
      ],
      [
        11,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        11,
        2,
        12
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:mountain:small:02",
  "sourceVersion": "fe44da15d9512531e6881cf32c837d3c231ad5c3a32ffada14f313f081d539e2",
  "biome": "mountain",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-mountain-small-02",
  "building": "Mountain Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "6a3f94e7c271f76a9ce993ece378d544b0d6757cc740aa0e143e7a1509c6ed80",
  "station": {
    "extents": {
      "x": 25,
      "z": 26
    },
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
        12.5,
        2,
        10.5
      ],
      [
        13.5,
        2,
        10.5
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
        14.5,
        2,
        14.5
      ],
      [
        14.5,
        2,
        15.5
      ],
      [
        14.5,
        2,
        16.5
      ],
      [
        15.5,
        2,
        16.5
      ],
      [
        16.5,
        2,
        16.5
      ],
      [
        17.5,
        2,
        16.5
      ]
    ],
    "publicCell": [
      17,
      2,
      16
    ],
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
        2,
        1
      ],
      [
        11,
        2,
        2
      ],
      [
        11,
        2,
        3
      ],
      [
        11,
        2,
        4
      ],
      [
        11,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        14,
        2,
        11
      ],
      "facing": "north",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:enchanted-forest:small:01",
  "sourceVersion": "c38ffbe5b3907690b01906ea9a2cf044ee28cd34a73e5e15582a0cb5b87f124f",
  "biome": "enchanted-forest",
  "size": "small",
  "settlement": "village",
  "key": "r4-library-enchanted-forest-small-01",
  "building": "Enchanted Forest Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "8d533f9a7ba6467c6d7cadc22960b2242a466c4cdf48c947563fecaa927361d8",
  "station": {
    "extents": {
      "x": 22,
      "z": 23
    },
    "course": [
      [
        14.5,
        2,
        11.5
      ],
      [
        14.5,
        2,
        10.5
      ],
      [
        14.5,
        2,
        9.5
      ],
      [
        14.5,
        2,
        8.5
      ],
      [
        14.5,
        2,
        7.5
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
        13.5,
        2,
        5.5
      ],
      [
        12.5,
        2,
        5.5
      ],
      [
        11.5,
        2,
        5.5
      ],
      [
        10.5,
        2,
        5.5
      ]
    ],
    "publicCell": [
      10,
      2,
      5
    ],
    "entrance": {
      "at": [
        10,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        10,
        2,
        1
      ],
      [
        10,
        2,
        2
      ],
      [
        10,
        2,
        3
      ],
      [
        10,
        2,
        4
      ],
      [
        10,
        2,
        5
      ],
      [
        10,
        2,
        6
      ],
      [
        10,
        2,
        7
      ],
      [
        10,
        2,
        8
      ],
      [
        10,
        2,
        9
      ],
      [
        10,
        2,
        10
      ],
      [
        10,
        2,
        11
      ],
      [
        11,
        2,
        11
      ],
      [
        12,
        2,
        11
      ],
      [
        13,
        2,
        11
      ],
      [
        14,
        2,
        11
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:mountain:medium:01",
  "sourceVersion": "b5719e006840608ba0ca4e79c8049e9fdaa8af80247eb1a829ba035e31db0c52",
  "biome": "mountain",
  "size": "medium",
  "settlement": "village",
  "key": "r4-library-mountain-medium-01",
  "building": "Mountain Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "3fca7387f8e21b7fda092416e048a9b747e969b33c687f7e4bb401f3129dec4d",
  "station": {
    "extents": {
      "x": 30,
      "z": 28
    },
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
        16.5,
        2,
        6.5
      ],
      [
        17.5,
        2,
        6.5
      ],
      [
        18.5,
        2,
        6.5
      ],
      [
        19.5,
        2,
        6.5
      ],
      [
        20.5,
        2,
        6.5
      ],
      [
        21.5,
        2,
        6.5
      ],
      [
        22.5,
        2,
        6.5
      ],
      [
        23.5,
        2,
        6.5
      ]
    ],
    "publicCell": [
      23,
      2,
      6
    ],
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
        2,
        1
      ],
      [
        15,
        2,
        2
      ],
      [
        15,
        2,
        3
      ],
      [
        15,
        2,
        4
      ],
      [
        15,
        2,
        5
      ]
    ],
    "doorway": {
      "kind": "door",
      "at": [
        17,
        2,
        6
      ],
      "facing": "east",
      "plannedClosure": "pack2:020"
    },
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:mountain:medium:02",
  "sourceVersion": "e0414258783d815152bc4cf4bb1b6b839747c82c96a560458f40decc883a1769",
  "biome": "mountain",
  "size": "medium",
  "settlement": "village",
  "key": "r4-library-mountain-medium-02",
  "building": "Mountain Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "558b943a48f27bb7a733bd60e393786f1be9b5aaf6fdf50a2c36a27ad5d5903c",
  "station": {
    "extents": {
      "x": 35,
      "z": 32
    },
    "course": [
      [
        16.5,
        2,
        5.5
      ],
      [
        16.5,
        2,
        6.5
      ],
      [
        16.5,
        2,
        7.5
      ],
      [
        16.5,
        2,
        8.5
      ],
      [
        16.5,
        2,
        9.5
      ],
      [
        16.5,
        2,
        10.5
      ],
      [
        16.5,
        2,
        11.5
      ],
      [
        16.5,
        2,
        12.5
      ],
      [
        16.5,
        2,
        13.5
      ],
      [
        16.5,
        2,
        14.5
      ],
      [
        16.5,
        2,
        15.5
      ],
      [
        16.5,
        2,
        16.5
      ],
      [
        16.5,
        2,
        17.5
      ],
      [
        16.5,
        2,
        18.5
      ],
      [
        16.5,
        2,
        19.5
      ],
      [
        16.5,
        2,
        20.5
      ],
      [
        16.5,
        2,
        21.5
      ],
      [
        17.5,
        2,
        21.5
      ],
      [
        18.5,
        2,
        21.5
      ],
      [
        19.5,
        2,
        21.5
      ],
      [
        20.5,
        2,
        21.5
      ],
      [
        21.5,
        2,
        21.5
      ],
      [
        22.5,
        2,
        21.5
      ],
      [
        23.5,
        2,
        21.5
      ],
      [
        24.5,
        2,
        21.5
      ],
      [
        25.5,
        2,
        21.5
      ],
      [
        26.5,
        2,
        21.5
      ]
    ],
    "publicCell": [
      26,
      2,
      21
    ],
    "entrance": {
      "at": [
        16,
        2,
        1
      ],
      "facing": "north"
    },
    "entry": [
      [
        16,
        2,
        1
      ],
      [
        16,
        2,
        2
      ],
      [
        16,
        2,
        3
      ],
      [
        16,
        2,
        4
      ],
      [
        16,
        2,
        5
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:snow:medium:02",
  "sourceVersion": "5a983d3691fc710dc80db371af636891943578fc0c50052d5d0f49d9c2f32cc9",
  "biome": "snow",
  "size": "medium",
  "settlement": "village",
  "key": "r4-library-snow-medium-02",
  "building": "Snow Village Library 02",
  "displayName": "Village Librarian",
  "placementContractSha256": "dc7a12f212807671ced49ef879bdf809033337e47a2b4fff65e97748f241601b",
  "station": {
    "extents": {
      "x": 32,
      "z": 29
    },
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
        15.5,
        2,
        7.5
      ],
      [
        15.5,
        2,
        8.5
      ],
      [
        15.5,
        2,
        9.5
      ],
      [
        15.5,
        2,
        10.5
      ],
      [
        16.5,
        2,
        10.5
      ],
      [
        17.5,
        2,
        10.5
      ],
      [
        18.5,
        2,
        10.5
      ],
      [
        19.5,
        2,
        10.5
      ],
      [
        20.5,
        2,
        10.5
      ],
      [
        21.5,
        2,
        10.5
      ],
      [
        22.5,
        2,
        10.5
      ],
      [
        23.5,
        2,
        10.5
      ],
      [
        24.5,
        2,
        10.5
      ]
    ],
    "publicCell": [
      24,
      2,
      10
    ],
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
        2,
        1
      ],
      [
        15,
        2,
        2
      ],
      [
        15,
        2,
        3
      ],
      [
        15,
        2,
        4
      ],
      [
        15,
        2,
        5
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
},
{
  "canonicalId": "r4:library:enchanted-forest:medium:01",
  "sourceVersion": "017ee28a21216a5e37abfa6a624302cca9621f9fa4b225cfd7ec589fae30c0a8",
  "biome": "enchanted-forest",
  "size": "medium",
  "settlement": "village",
  "key": "r4-library-enchanted-forest-medium-01",
  "building": "Enchanted Forest Village Library 01",
  "displayName": "Village Librarian",
  "placementContractSha256": "f7ab452faf4ad596ef34dd892ba5a6fa69a9187ece1c2bce80ecfd6a27c137f3",
  "station": {
    "extents": {
      "x": 35,
      "z": 26
    },
    "course": [
      [
        17.5,
        2,
        12.5
      ],
      [
        17.5,
        2,
        11.5
      ],
      [
        17.5,
        2,
        10.5
      ],
      [
        18.5,
        2,
        10.5
      ],
      [
        19.5,
        2,
        10.5
      ],
      [
        20.5,
        2,
        10.5
      ],
      [
        21.5,
        2,
        10.5
      ],
      [
        22.5,
        2,
        10.5
      ],
      [
        23.5,
        2,
        10.5
      ],
      [
        24.5,
        2,
        10.5
      ],
      [
        25.5,
        2,
        10.5
      ]
    ],
    "publicCell": [
      25,
      2,
      10
    ],
    "entrance": {
      "at": [
        9,
        2,
        5
      ],
      "facing": "north"
    },
    "entry": [
      [
        9,
        2,
        5
      ],
      [
        9,
        2,
        6
      ],
      [
        9,
        2,
        7
      ],
      [
        9,
        2,
        8
      ],
      [
        9,
        2,
        9
      ],
      [
        9,
        2,
        10
      ],
      [
        9,
        2,
        11
      ],
      [
        9,
        2,
        12
      ],
      [
        10,
        2,
        12
      ],
      [
        11,
        2,
        12
      ],
      [
        12,
        2,
        12
      ],
      [
        13,
        2,
        12
      ],
      [
        14,
        2,
        12
      ],
      [
        15,
        2,
        12
      ],
      [
        16,
        2,
        12
      ],
      [
        17,
        2,
        12
      ]
    ],
    "doorway": null,
    "floorAsset": "live:wood"
  }
}]);
export const registeredLibraryFor=plot=>registeredLibrarySources.find(s=>s.canonicalId===plot?.canonicalId&&s.sourceVersion===plot?.sourceVersion)??null;
export const includesRegisteredLibrary=plots=>plots?.some(p=>p.turns===0&&registeredLibraryFor(p))===true;
const appearance='aw:root-archivist',occupation='librarian',intents=freeze({travel:['walk-to-reading-room','walk-to-catalogue'],rest:['tend-reading-room','tend-catalogue']});
export function registeredLibraryWorkday(source){const {canonicalId,sourceVersion,key,building,displayName,station}=source;const d=station.doorway,floor=station.floorAsset==='live:wood'?BLOCK.WOOD:station.floorAsset==='live:stone'?BLOCK.STONE:null;if(floor===null)throw Error('Unsupported registered library floor material');return freeze({canonicalId,sourceVersion,key,building,displayName,occupation,appearance,extents:station.extents,turns:0,routeOffset:station.course,publicCell:station.publicCell,publicShift:0,floor,publicService:'library-visit',registryGeneration:'civ-'+source.biome+'-'+source.settlement+'-'+key,fixtures:d?[2,3].map(y=>({at:[d.at[0],y,d.at[2]],numericId:67,orientation:['north','east','south','west'].indexOf(d.facing),pack2:true,open:true})):[],intents});}
function stage(scope,pin,receipt,kind){if(!/^[a-f0-9]{64}$/.test(pin??''))return false;const ref=villagePlacementReceiptReference(scope,pin,kind),{source,claim}=villagePlacementReceiptRoute(ref);return receipt?.request?.source===source&&receipt.request.evidence===ref&&receipt.claim===claim&&Number.isSafeInteger(receipt.revision)&&receipt.revision>0&&(kind!=='road'||receipt.outcome===ref);}
export async function readRegisteredLibraryCustody({world,receipts,roads,catalog,isCurrent}={}){const {scope,placement,paving,placementSha256,pavedStageSha256}=receipts??{};if(isCurrent?.()!==true||scope?.generator!==generator||world?.seed!==scope.seed||world.base?.generationProfile?.generator!==generator||!stage(scope,placementSha256,placement,'placement')||!stage(scope,pavedStageSha256,paving,'road')||paving.revision!==placement.revision+1)return [];
const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number),classification=settlementClassForSite(scope.site),plots=readVillageCohortPlacements(placement.request.evidence,placement.outcome);if(seed!==scope.seed||!plots||!['village','town'].includes(classification)||!roads?.some(k=>{const at=typeof k==='string'&&/^-?\d+,-?\d+,-?\d+$/.test(k)?k.split(',').map(Number):null;return at&&settlementRegionContains(rx,rz,at[0],at[2])&&world.get(...at)===VILLAGE_ROAD_PAVING_ID&&world.getPack2State?.(...at)?.id===VILLAGE_ROAD_PAVING_ID}))return [];
const results=[];for(const plot of plots){const source=registeredLibraryFor(plot),entry=source&&catalog?.get?.(source.canonicalId);if(!source||plot.turns!==0||source.settlement!==classification||!settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2])||plots.some(p=>p.canonicalId.split(':')[2]!==source.biome)||entry?.category!=='library'||entry.canonicalId!==source.canonicalId||entry.sourceVersion!==source.sourceVersion||entry.biome!==source.biome||entry.size!==source.size||!entry.settlements?.includes(classification)||await sha(entry.placement)!==source.placementContractSha256||!isCurrent())continue;results.push({plot,source})}return results;
}
export function inspectRegisteredLibraryRoute(world,plot){const source=plot?.turns===0&&registeredLibraryFor(plot),worker=ELDERWOOD_WORKERS.find(x=>x.id===appearance)?.species;if(!source||!worker)return null;let workday=registeredLibraryWorkday(source);const {course,doorway}=source.station;if(doorway){const at=tradePlacementTransform(workday,plot),q=createWorldQuery(createM7MobCollisionReader(world),{resident:()=>true,sectionAt:runtimeSectionForY,observe:([x,feet,z])=>({hazard:waterImmersion(world,{x,feet,z})>0})});const points=fitAuthoredWorkerDoorway(world,{local:course,doorway,turns:plot.turns,at,playerAt:p=>at(p,0),check:([x,feet,z])=>q.grounded([x,feet,z],worker.body)&&!collides(world,x,feet,z)&&collides(world,x,feet-.002,z)&&waterImmersion(world,{x,feet,z})===0});if(!points)return null;workday=freeze({...workday,routeOffset:points.map(p=>p.map((v,i)=>v-plot.origin[i]))});}return inspectVillageWorkplaces(world,[plot],[workday]).length===1?workday:null;}
export async function openRegisteredLibraries(ports,receipts,{roads,catalog}={}){const world=ports.getWorld(),isCurrent=()=>ports.isCurrent()&&ports.getWorld()===world,rows=await readRegisteredLibraryCustody({world,receipts,roads,catalog,isCurrent});const result=[];for(const {plot,source} of rows){const contract=inspectRegisteredLibraryRoute(world,plot);if(!contract||!isCurrent())continue;const [owner]=await openVillageWorkplaces({...ports,isCurrent},receipts,{biome:source.biome,contracts:[contract]});if(owner&&isCurrent())result.push(Object.freeze({citizen:owner.citizen,observe:()=>isCurrent()&&ports.canTrade?.()===true&&['active','idle'].includes(ports.readCitizen(owner.citizen.id)?.actor?.state)?owner.observe():null}));}return result;}

