import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { openUnifiedBuildingCatalog } from '../../src/building-pool/unified/catalog.mjs';

if (typeof global.gc !== 'function') throw new Error('Run Node with --expose-gc for the retained heap sample');
global.gc();
const before = process.memoryUsage();
const start = performance.now();
const catalog = await openUnifiedBuildingCatalog({
  readJson: async file => JSON.parse(await readFile(file)),
});
const openMilliseconds = performance.now() - start;
global.gc();
const after = process.memoryUsage();

const queryCount = 1000;
const queryStart = performance.now();
let matches = 0;
for (let i = 0; i < queryCount; i++) {
  matches += catalog.query({ biome: 'temperate', size: 'medium' }).length;
}
const queryMilliseconds = performance.now() - queryStart;
const entries = catalog.query();
const result = {
  scope: 'Native metadata indexing and query sample. JSON read and parse included. This sample decodes no geometry and qualifies no device memory cap.',
  node: process.version,
  entries: entries.length,
  sourceBindings: entries.filter(entry => entry.sourceVersion).length,
  openMilliseconds,
  retainedV8HeapDeltaBytes: after.heapUsed - before.heapUsed,
  residentBytesDelta: after.rss - before.rss,
  queryCount,
  queryMilliseconds,
  matches,
  compiledGeometryLoads: 0,
};
console.log(JSON.stringify(result, null, 2));
