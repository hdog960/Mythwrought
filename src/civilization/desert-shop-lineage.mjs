// Exact pending replacements. Frozen Alpha membership remains on the predecessor.
const rows = [
  Object.freeze({
    "canonicalId": "r2:jeweler:desert:small:04",
    "predecessor": "96223152e4f27ab60da5a08fbc44dcf19da6c6b4b1ec2db50636d60e84bfb21e",
    "sourceVersion": "c9566b900336b64ad232dfd8c2b19fcc4f7250a6524ba94f8c9349333238488a",
    "placementSha256": "858891669e486666ce22afcf863a966d3b9e930c429f134734063e699f479dcc",
    "sourcePath": "src/building-pool/roadmap-b/wave4-trades-b2.mjs",
    "sourceBlob": "7a5a0409940d41f79d6c0ec24e4fbc81a4b7c671"
  }),
  Object.freeze({
    "canonicalId": "r2:jeweler:desert:medium:01",
    "predecessor": "0fb0a569ae425dda938dc53ea528a87169e251fd83ea5d442b5831c548d84d96",
    "sourceVersion": "c96dfd0069a4b46bbb635a3bdb76367843c625b1ea06a091c711d2c4253ac129",
    "placementSha256": "8dbd03f0455e912ecff7944a86e4ed33ef8060af96f9b5127249b5430b95c1f1",
    "sourcePath": "src/building-pool/roadmap-2b/m1-regional-exemplars.mjs",
    "sourceBlob": "0a43995558754a71aeda62624a70c65f07e94f75"
  }),
  Object.freeze({
    "canonicalId": "r2:bookshop:desert:large:04",
    "predecessor": "d818ea7bb33a4cd45be76000d73ae404c8b595a1818ab976073b366093749b93",
    "sourceVersion": "f0d7db1d0085f118bfc522636be534d047304ce785fa423c3e93e21d6bf9c707",
    "placementSha256": "c0d9205dfa3c49827bfdcd366d577c422be8d3092476c0b53c4380452c2154fd",
    "sourcePath": "src/building-pool/roadmap-b/wave3-trades-b2.mjs",
    "sourceBlob": "f007fb70d66a3a93ae81fc1370ca023e09b69c5f"
  }),
];
export const desertShopLineage = id => rows.find(row => row.canonicalId === id);
