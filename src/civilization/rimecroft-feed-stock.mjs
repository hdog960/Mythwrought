// Exact authored route and inventory identity. Approved finite livestock-feed production; independent of grain policies.
export const livestockFeedItem=Object.freeze({id:'artifice:material:livestock-feed',name:'Livestock Feed',stackMax:32});
export const rimecroftFeedPolicy='adventure:ad6:r1-farm-barn-snow-medium-002-feed-v1';
export const rimecroftFeedWorkplace=Object.freeze({...{
  "key": "r1-farm-barn-snow-medium-002",
  "canonicalId": "r1:farm-barn:snow:medium:002",
  "sourceVersion": "ffbe15c44f832289421aff6e8dcfec5c72623bd59e927372f37011f2cae73048",
  "turns": 0,
  "extents": {
    "x": 35,
    "z": 39
  },
  "building": "Rimecroft Forked Hay Depot",
  "displayName": "Rimecroft Forked Hay Depot Barn Worker",
  "occupation": "barn-worker",
  "appearance": "aw:seed-trader",
  "routeOffset": [
    [
      13.5,
      1,
      31.5
    ],
    [
      12.5,
      1,
      31.5
    ],
    [
      12.5,
      1,
      30.5
    ],
    [
      12.5,
      1,
      29.5
    ],
    [
      12.5,
      1,
      28.5
    ],
    [
      12.5,
      1,
      27.5
    ],
    [
      12.5,
      1,
      26.5
    ],
    [
      12.5,
      1,
      25.5
    ],
    [
      11.5,
      1,
      25.5
    ],
    [
      11.5,
      1,
      24.5
    ],
    [
      10.5,
      1,
      24.5
    ],
    [
      9.5,
      1,
      24.5
    ],
    [
      9.5,
      1,
      23.5
    ],
    [
      9.5,
      1,
      22.5
    ],
    [
      9.5,
      1,
      21.5
    ],
    [
      9.5,
      1,
      20.5
    ],
    [
      9.5,
      1,
      19.5
    ],
    [
      9.5,
      1,
      18.5
    ],
    [
      9.5,
      1,
      17.5
    ],
    [
      9.5,
      1,
      16.5
    ],
    [
      9.5,
      1,
      15.5
    ],
    [
      9.5,
      1,
      14.5
    ],
    [
      9.5,
      1,
      13.5
    ],
    [
      9.5,
      1,
      12.5
    ],
    [
      9.5,
      1,
      11.5
    ],
    [
      9.5,
      1,
      10.5
    ],
    [
      9.5,
      1,
      9.5
    ],
    [
      10.5,
      1,
      9.5
    ],
    [
      10.5,
      1,
      8.5
    ],
    [
      11.5,
      1,
      8.5
    ],
    [
      12.5,
      1,
      8.5
    ],
    [
      13.5,
      1,
      8.5
    ],
    [
      14.5,
      1,
      8.5
    ],
    [
      15.5,
      1,
      8.5
    ],
    [
      16.5,
      1,
      8.5
    ],
    [
      17.5,
      1,
      8.5
    ],
    [
      17.5,
      1,
      7.5
    ],
    [
      17.5,
      1,
      6.5
    ],
    [
      17.5,
      1,
      5.5
    ]
  ],
  "publicCell": [
    16,
    1,
    5
  ],
  "floor": 3,
  "publicShift": 0,
  "intents": {
    "travel": [
      "walk-to-feed-reception",
      "return-to-feed-store"
    ],
    "rest": [
      "attend-feed-reception",
      "work-in-feed-store"
    ]
  }
}});
export const rimecroftFeedProduction=Object.freeze({canonicalId:rimecroftFeedWorkplace.canonicalId,
  itemId:livestockFeedItem.id,capacity:8,foundingLots:8});
