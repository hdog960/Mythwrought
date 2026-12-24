// Exact stock source-bound candidate; no catalog or job authority.
export const originalRimewellBath = Object.freeze({
  "key": "rimewell-bath-attendant",
  "canonicalId": "r1:bathhouse:snow:small:004",
  "sourceVersion": "c4aac9f3fe0c03f360073d3f1f816c45fce510b8c42bf30c9be920829e145fa1",
  "biome": "snow",
  "extents": {
    "x": 43,
    "z": 34
  },
  "building": "Rimewell Three-Basin Baths",
  "displayName": "Rimewell Bath Attendant",
  "occupation": "bath-attendant",
  "publicShift": 0,
  "publicService": "bathhouse",
  "turns": 0,
  "floor": 3,
  "publicCell": [
    7,
    1,
    26
  ],
  "routeOffset": [
    [
      8.5,
      1,
      23.5
    ],
    [
      8.5,
      1,
      24.5
    ],
    [
      8.5,
      1,
      25.5
    ],
    [
      8.5,
      1,
      26.5
    ]
  ],
  "fixtures": [
    {
      "at": [
        6,
        1,
        27
      ],
      "block": 3,
      "orientation": 0
    },
    {
      "at": [
        7,
        1,
        27
      ],
      "block": 3,
      "orientation": 0
    }
  ],
  "intents": {
    "travel": [
      "walk-to-west-basin",
      "return-to-warming-entry"
    ],
    "rest": [
      "attend-west-basin",
      "attend-warming-entry"
    ]
  }
});
