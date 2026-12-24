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

// Exact stock source-bound candidate; no catalog or job authority.
export const originalWrenstepBath = Object.freeze({
  "key": "wrenstep-bath-attendant",
  "canonicalId": "r1:bathhouse:temperate:small:002",
  "sourceVersion": "131e106dc1e6500ad141e1fa3ab21fe09fe83fcf66f95e9ffca11355e2c3d0a7",
  "biome": "temperate",
  "extents": {
    "x": 28,
    "z": 32
  },
  "building": "Wrenstep Reed-Braid Bath Gallery",
  "displayName": "Wrenstep Bath Attendant",
  "occupation": "bath-attendant",
  "publicShift": 0,
  "publicService": "bathhouse",
  "turns": 0,
  "floor": 3,
  "publicCell": [
    14,
    1,
    4
  ],
  "routeOffset": [
    [
      13.5,
      1,
      7.5
    ],
    [
      13.5,
      1,
      6.5
    ],
    [
      13.5,
      1,
      5.5
    ]
  ],
  "fixtures": [
    {
      "at": [
        14,
        1,
        5
      ],
      "block": 4,
      "orientation": 0
    }
  ],
  "intents": {
    "travel": [
      "walk-to-spa-route-card",
      "return-to-front-hall"
    ],
    "rest": [
      "attend-spa-route-card",
      "attend-front-hall"
    ]
  }
});
