import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import * as newSource from '../../src/manual-caves/opt-in-runtime.mjs';
import { chunkCoord } from '../../src/voxel.mjs';

const [baseline, output] = process.argv.slice(2);
assert.ok(baseline && output, 'Pass the prior runtime checkout and report output path');
const oldSource = await import(new URL('src/manual-caves/opt-in-runtime.mjs', pathToFileURL(baseline + '/')));
const seeds = [179, 27206, 30248];
const fixtures = [
  { name: 'original surface', low: [-185,-3,-185], high: [185,18,185], step: [2,1,2] },
  { name: 'retained underworld', low: [-192,-210,-192], high: [192,-4,192], step: [4,2,4] },
  { name: 'untouched dungeon region', low: [576,-201,62], high: [894,-103,248], step: [2,1,2] }
];
const reports = [];
const elapsed = (fn, repeats = 3) => {
  const times = [];
  for (let i = 0; i < repeats; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  return Math.round(times.sort((a,b)=>a-b)[Math.floor(times.length/2)]);
};
for (const seed of seeds) {
  const started = performance.now();
  const previous = oldSource.combinedEnvironmentCaves(seed);
  const oldConstructionMs = Math.round(performance.now() - started);
  const restarting = performance.now();
  const current = newSource.combinedEnvironmentCaves(seed);
  const newConstructionMs = Math.round(performance.now() - restarting);
  assert.deepEqual(current.entranceSites, previous.entranceSites);
  assert.deepEqual(current.cavePlanReport, previous.cavePlanReport);
  const world = oldSource.createStagedCaveRuntime(seed, null, { approved: true }).world;
  const base = world.base;
  const authored = new Set([base.cavePortalCells, base.caveEastCells, base.caveCellMap, base.caveConnectorCells]
    .flatMap(map => [...map.keys()]));
  let authoredAir = 0;
  const occupiedOwners = new Set();
  for (const key of authored) {
    const position = key.split(',').map(Number);
    const prior = previous.get(...position);
    assert.equal(current.get(...position), prior, key);
    if (prior !== undefined) occupiedOwners.add([chunkCoord(position[0]), position[1], chunkCoord(position[2])].join(','));
    if (prior === 0) authoredAir++;
  }
  const samples = [];
  for (const { name, low: [loX,loY,loZ], high: [hiX,hiY,hiZ], step: [dx,dy,dz] } of fixtures) {
    const size = (1+Math.floor((hiX-loX)/dx)) * (1+Math.floor((hiY-loY)/dy)) * (1+Math.floor((hiZ-loZ)/dz));
    const oldBytes = new Uint16Array(size), newBytes = new Uint16Array(size);
    const scan = (reader, bytes) => {
      let index = 0;
      for (let y = loY; y <= hiY; y+=dy) for (let z = loZ; z <= hiZ; z+=dz)
        for (let x = loX; x <= hiX; x+=dx) bytes[index++] = (reader.get(x,y,z) ?? -1) + 1;
    };
    scan(previous, oldBytes);
    scan(current, newBytes);
    assert.deepEqual(newBytes, oldBytes, name);
    const beforeMs = elapsed(()=>scan(previous, oldBytes));
    const afterMs = elapsed(()=>scan(current, newBytes));
    const digest = createHash('sha256').update(Buffer.from(newBytes.buffer)).digest('hex');
    samples.push({ name, size, beforeMs, afterMs, digest });
  }
  const report = { seed, authoredCoordinates: authored.size, authoredAir, occupiedOwners: occupiedOwners.size,
    oldConstructionMs, newConstructionMs, samples };
  reports.push(report);
  console.log(JSON.stringify(report));
}
await writeFile(output, JSON.stringify({ sourceEquivalent: true, reports }, null, 2) + '\n');
