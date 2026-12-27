// Exact owner-approved later-layout candidate.
export const laterLayoutForgeCandidates=Object.freeze([
  {
    "canonicalId": "r3:blacksmith:enchanted-forest:small:3",
    "producerId": "r3a:blacksmith:enchanted-forest:small:3",
    "sourceVersion": "394d5b9bf7bea43173c4e07e88ef9bd8663573c6b6bd03a1ea6a417ae6eb570d",
    "biome": "enchanted-forest",
    "size": "small",
    "classification": "village",
    "turns": 0,
    "entrance": [
      12,
      2,
      26
    ],
    "placementContractSha256": "d018f1d104319b9875c0098609ab6610847312309bb29398bfe75a584f561136",
    "layout": "cold-third",
    "fingerprint": "6de90134",
    "anvil": [
      16,
      2,
      21
    ],
    "hearth": [
      8,
      2,
      17
    ],
    "anvilName": "separate anvil-hammering station",
    "hearthName": "cold hearth with masonry back support and open shaft",
    "workSpace": "front",
    "stockSpace": "rear",
    "anvilSpace": "front",
    "stockPolicyRevision": "adventure:ad6:enchanted-forest-blacksmith-small3-workday-v1"
  },
  {
    "canonicalId": "r3:blacksmith:desert:small:5",
    "producerId": "r3a:blacksmith:desert:small:5",
    "sourceVersion": "3263d40035ee91c8e215b5307fd0fe978c338680eaa7f7f092fe4dae7fb2cac8",
    "biome": "desert",
    "size": "small",
    "classification": "village",
    "turns": 0,
    "entrance": [
      13,
      2,
      29
    ],
    "placementContractSha256": "b54f1505622ebdca1af24006bfdaaf7d7d92e45b63136db8f1f22454eadcf239",
    "layout": "cold-fifth",
    "fingerprint": "18b77c7c",
    "anvil": [
      23,
      2,
      24
    ],
    "hearth": [
      4,
      2,
      12
    ],
    "anvilName": "cold hammer station",
    "hearthName": "cold firebox and open smoke-shaft, NOT a working furnace",
    "workSpace": "nave-front",
    "stockSpace": "nave-rear",
    "anvilSpace": "east-open-court",
    "stockPolicyRevision": "adventure:ad6:desert-blacksmith-small5-workday-v1"
  }
].map(row=>Object.freeze({...row,entrance:Object.freeze(row.entrance)})));
