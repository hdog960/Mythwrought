// Exact stock source-bound candidate; no catalog or job authority.
export const originalThimblebrookBath = Object.freeze({
  "key": "thimblebrook-bath-attendant",
  "canonicalId": "r1:bathhouse:temperate:small:001",
  "sourceVersion": "97ce0e7c3a9fca3324a3826702520b55f2280c49300fda44da089819506ab070",
  "biome": "temperate",
  "extents": {
    "x": 15,
    "z": 17
  },
  "building": "Thimblebrook Public Baths",
  "displayName": "Thimblebrook Bath Attendant",
  "occupation": "bath-attendant",
  "publicShift": 0,
  "publicService": "bathhouse",
  "turns": 0,
  "floor": 3,
  "publicCell": [
    10,
    1,
    3
  ],
  "routeOffset": [
    [
      9.5,
      1,
      8.5
    ],
    [
      9.5,
      1,
      7.5
    ],
    [
      9.5,
      1,
      6.5
    ],
    [
      9.5,
      1,
      5.5
    ],
    [
      9.5,
      1,
      4.5
    ],
    [
      10.5,
      1,
      4.5
    ]
  ],
  "fixtures": [
    {
      "at": [
        11,
        1,
        3
      ],
      "block": 4,
      "orientation": 0
    },
    {
      "at": [
        10,
        1,
        8
      ],
      "block": 4,
      "orientation": 0
    }
  ],
  "intents": {
    "travel": [
      "walk-to-towel-counter",
      "return-to-wash-service"
    ],
    "rest": [
      "attend-towel-counter",
      "attend-wash-service"
    ]
  }
});
