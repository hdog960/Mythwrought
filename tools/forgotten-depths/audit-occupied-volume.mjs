import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { candidateForRegion } from '../../src/forgotten-depths/foundation.mjs';
import { buildGraph } from '../../src/forgotten-depths/graph.mjs';
import { buildDungeonGeometry, CELLS } from '../../src/forgotten-depths/geometry.mjs';

const [repo, output] = process.argv.slice(2);
assert.ok(repo && output, 'Pass the prior source checkout and the report output path');
const { buildDungeonGeometry: previousGeometry } =
  await import(new URL('src/forgotten-depths/geometry.mjs', pathToFileURL(repo + '/')));
const candidates = new Map();
for (let seed = 179; seed <= 240 && candidates.size < 5; seed++) {
  for (const [rx, rz] of [[0, 0], [-4, 2], [3, -2]]) {
    const candidate = candidateForRegion(seed, rx, rz);
    if (candidate && !candidates.has(candidate.floors)) candidates.set(candidate.floors, candidate);
  }
}
assert.equal(candidates.size, 5);

const results = [];
for (const candidate of candidates.values()) {
  const graph = buildGraph(candidate);
  const originalBounds = candidate.bounds;
  const dx = -candidate.x - 630 - candidate.seed * 2, dz = -candidate.z + 911 + candidate.seed * 3;
  const dy = -86 - originalBounds.maxY;
  const bounds = { minX: originalBounds.minX + dx, maxX: originalBounds.maxX + dx,
    minY: originalBounds.minY + dy, maxY: originalBounds.maxY + dy,
    minZ: originalBounds.minZ + dz, maxZ: originalBounds.maxZ + dz };
  const translated = { ...candidate, x: candidate.x + dx, z: candidate.z + dz, bounds };
  const before = previousGeometry(translated, graph);
  const after = buildDungeonGeometry(translated, graph);
  const width = bounds.maxX - bounds.minX + 1, length = bounds.maxZ - bounds.minZ + 1;
  const depth = bounds.maxY - bounds.minY + 1;
  const index = (x, y, z) => ((y - bounds.minY) * length + z - bounds.minZ) * width + x - bounds.minX;
  const kind = new Uint8Array(width * length * depth);
  const oldRuns = new Uint8Array(kind.length);
  const newRuns = new Uint8Array(kind.length);
  const start = performance.now();
  let occupied = 0;
  for (let y = bounds.minY; y <= bounds.maxY; y++)
    for (let z = bounds.minZ; z <= bounds.maxZ; z++) for (let x = bounds.minX; x <= bounds.maxX; x++) {
      const address = index(x, y, z);
      const value = before.cell(x, y, z);
      kind[address] = value;
      if (value !== CELLS.outside) {
        oldRuns[address] = 1;
        occupied++;
      }
    }
  const scanMs = performance.now() - start;
  const runStart = performance.now();
  let last = -1, runCells = 0, runs = 0;
  for (const [low, high, y, z] of after.occupiedRuns()) {
    const lower = index(low, y, z), upper = index(high, y, z);
    assert.ok(lower > last && upper >= lower && upper < kind.length);
    newRuns.fill(1, lower, upper + 1);
    runCells += upper - lower + 1;
    runs++;
    last = upper;
  }
  const runsMs = performance.now() - runStart;
  assert.deepEqual(newRuns, oldRuns);
  assert.equal(runCells, occupied);
  for (let y = bounds.minY; y <= bounds.maxY; y++)
    for (let z = bounds.minZ; z <= bounds.maxZ; z++) for (let x = bounds.minX; x <= bounds.maxX; x++)
      if (after.cell(x, y, z) !== kind[index(x, y, z)]) throw Error('Changed classification at ' + [x, y, z].join(','));
  const result = { seed: candidate.seed, region: [candidate.rx, candidate.rz], floors: candidate.floors,
    cells: kind.length, occupied, occupiedRuns: runs, scanMs: Math.round(scanMs), runsMs: Math.round(runsMs),
    geometrySha256: createHash('sha256').update(kind).digest('hex') };
  results.push(result);
  console.log(JSON.stringify(result));
}
await writeFile(output, JSON.stringify({ exactClassification: true, exactOrderedVolume: true, results }, null, 2) + '\n');
