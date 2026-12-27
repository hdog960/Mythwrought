// Exact owner-approved inactive second-layout smiths; no pool credit without installed proof.
export const secondLayoutForgeCandidates=Object.freeze([
  {
    "canonicalId": "r3a:blacksmith:temperate:small:2",
    "producerId": "r3a:blacksmith:temperate:small:2",
    "sourceVersion": "d7cf3cacc4ba4e7e9f2249b985d560ee140226c25586326eef41acc5a6012fff",
    "biome": "temperate",
    "size": "small",
    "classification": "village",
    "turns": 0,
    "entrance": [
      9,
      2,
      21
    ],
    "placementContractSha256": "ff978bc5554372fa29639d5f368f998f4c4b9046cd120d37604ebf57b9d078c9",
    "layout": "cold-second",
    "fingerprint": "664c4da9",
    "anvil": [
      12,
      2,
      15
    ],
    "hearth": [
      3,
      2,
      13
    ],
    "stockPolicyRevision": "adventure:ad6:temperate-blacksmith-small2-workday-v1"
  }
].map(row=>Object.freeze({...row,entrance:Object.freeze(row.entrance),anvil:Object.freeze(row.anvil),hearth:Object.freeze(row.hearth)})));

