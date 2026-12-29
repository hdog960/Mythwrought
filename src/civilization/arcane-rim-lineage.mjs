// Exact pending replacements. Frozen Alpha membership remains on the predecessor.
const rows = [
  Object.freeze({
    "canonicalId": "r2:potion-shop:mountain:large:03",
    "predecessor": "217545a59876174db8457f396eabb3abf33320ecda4dbb15a91308b5d78cb5f0",
    "sourceVersion": "d82a58fcbe0c0b12b939dc07c73cb8b3c1836b58f3d711e7b88f2620954925c4",
    "placementSha256": "0c4d4747a0ffd1a67cea2a4f61619a34abc0a4b9c4923c809ab0c23694e4d3e5",
    "sourcePath": "src/building-pool/roadmap-2a/m1-signature-skyline.mjs",
    "sourceBlob": "1c35173361f5cac4df4862768e9cdabaeb7169c0",
    "material": "pack3:026",
    "count": 1127,
    "roof": 4971
  }),
  Object.freeze({
    "canonicalId": "r2:magic-shop:mountain:large:03",
    "predecessor": "7ffbd443b5017e593a65faa230f6062171fc93afc9c15aad818edf297b436479",
    "sourceVersion": "f75c071df5356ae621f53ccbdc6a58ff5daf6603ceefb729a315c6f3911de255",
    "placementSha256": "be5f616459e77ecd9b2f8a37beb323abca14695c81c881eeabb9baa470fcd022",
    "sourcePath": "src/building-pool/roadmap-2a/m1-landmark-shops.mjs",
    "sourceBlob": "d543163e2d7b003f2a20138cd39e55806f300eae",
    "material": "pack3:026",
    "count": 1064,
    "roof": 4577
  }),
  Object.freeze({
    "canonicalId": "r2:magic-shop:temperate:medium:03",
    "predecessor": "f4e847f684c87a4507ba7fc3087e78aa22d06a896c9eca0be21f2ba94c279a5e",
    "sourceVersion": "676c5dae34c21e2b34a2d26b18621f0ecdbcb2264a5c346b7e425ccd5f0a708a",
    "placementSha256": "393ce27c16befaf2137b25cf7a0d4fb9ef740cdf6af7f40bee08ffa5ffde72ee",
    "sourcePath": "src/building-pool/roadmap-2a/m1-signature-skyline.mjs",
    "sourceBlob": "1c35173361f5cac4df4862768e9cdabaeb7169c0",
    "material": "pack3:023",
    "count": 1080,
    "roof": 4455
  }),
];
export const arcaneRimLineage = id => rows.find(row => row.canonicalId === id);
