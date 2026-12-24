// Exact stock source-bound candidate; no catalog or job authority.
export const originalMoonmossBath = Object.freeze({
  "key": "moonmoss-bath-attendant",
  "canonicalId": "r1:bathhouse:enchanted-forest:small:003",
  "sourceVersion": "3a81164e488c68d97778775761fc1ec70099a9f62f713837b02854ffab502e14",
  "biome": "enchanted-forest",
  "extents": {
    "x": 41,
    "z": 38
  },
  "building": "Moonmoss Sheltered Basin House",
  "displayName": "Moonmoss Bath Attendant",
  "occupation": "bath-attendant",
  "publicShift": 0,
  "publicService": "bathhouse",
  "turns": 0,
  "floor": 3,
  "publicCell": [
    28,
    1,
    21
  ],
  "routeOffset": [
    [
      34.5,
      1,
      21.5
    ],
    [
      33.5,
      1,
      21.5
    ],
    [
      32.5,
      1,
      21.5
    ],
    [
      31.5,
      1,
      21.5
    ],
    [
      30.5,
      1,
      21.5
    ],
    [
      29.5,
      1,
      21.5
    ]
  ],
  "fixtures": [
    {
      "at": [
        33,
        1,
        22
      ],
      "asset": "pack4:058",
      "numericId": 171,
      "orientation": 0
    },
    {
      "at": [
        27,
        1,
        21
      ],
      "asset": "pack4:059",
      "numericId": 172,
      "orientation": 0
    }
  ],
  "intents": {
    "travel": [
      "walk-to-rest-bench",
      "return-to-service-table"
    ],
    "rest": [
      "attend-rest-bench",
      "attend-service-table"
    ]
  }
});
