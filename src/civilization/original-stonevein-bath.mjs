// Exact stock source-bound candidate; no catalog or job authority.
export const originalStoneveinBath = Object.freeze({
  "key": "stonevein-bath-attendant",
  "canonicalId": "r1:bathhouse:mountain:medium:004",
  "sourceVersion": "97566dbdf668edd765454ef541f823a362e32d14adb577b2bc85420c63cab965",
  "biome": "mountain",
  "extents": {
    "x": 38,
    "z": 43
  },
  "building": "Stonevein Switchback Thermal Baths",
  "displayName": "Stonevein Bath Attendant",
  "occupation": "bath-attendant",
  "publicShift": 0,
  "publicService": "bathhouse",
  "turns": 0,
  "floor": 3,
  "publicCell": [
    23,
    1,
    8
  ],
  "routeOffset": [
    [
      17.5,
      1,
      7.5
    ],
    [
      18.5,
      1,
      7.5
    ],
    [
      19.5,
      1,
      7.5
    ],
    [
      20.5,
      1,
      7.5
    ],
    [
      21.5,
      1,
      7.5
    ],
    [
      22.5,
      1,
      7.5
    ],
    [
      23.5,
      1,
      7.5
    ]
  ],
  "fixtures": [
    {
      "at": [
        17,
        1,
        6
      ],
      "asset": "pack4:059",
      "numericId": 172,
      "orientation": 0
    },
    {
      "at": [
        24,
        1,
        6
      ],
      "asset": "pack4:059",
      "numericId": 172,
      "orientation": 0
    }
  ],
  "intents": {
    "travel": [
      "walk-to-towel-cabinet",
      "return-to-changing-bench"
    ],
    "rest": [
      "attend-towel-cabinet",
      "attend-changing-bench"
    ]
  }
});
