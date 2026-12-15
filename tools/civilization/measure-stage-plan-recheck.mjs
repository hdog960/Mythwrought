import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { gunzipSync } from 'node:zlib';
import { matchesVillagePlacementPlans, openVillagePlacementStage, openVillagePlacementStageForPlans,
  villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';

const samples = [
  '2026-12-14/ordinary-second-desert-town-v1108-native-stages.json.gz',
  '2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz',
  '2026-12-11/v494-duneclasp-wall.stage.json.gz',
];
const iterations = 10, rounds = 5;
if (!globalThis.gc) throw Error('Run this measurement with Node --expose-gc');

function previous(record, scope, plans) {
  const { stage } = openVillagePlacementStage(record, scope);
  return stage && !stage.road && !stage.service && !stage.extension && matchesVillagePlacementPlans(record, scope, plans)
    ? stage : undefined;
}

function current(record, scope, plans) {
  return openVillagePlacementStageForPlans(record, scope, plans).stage;
}

function time(read, input) {
  const start = performance.now();
  let verified = 0;
  for (let iteration = 0; iteration < iterations; iteration++) verified += Number(Boolean(read(...input)));
  const milliseconds = performance.now() - start;
  assert.equal(verified, iterations);
  return Number((milliseconds / iterations).toFixed(3));
}

for (const file of samples) {
  const path = new URL('../../docs/developer-checkpoints/evidence/' + file, import.meta.url);
  const { placement: record } = JSON.parse(gunzipSync(readFileSync(path)));
  const scope = villagePlacementStageScope(record);
  const { stage } = openVillagePlacementStage(record, scope);
  const input = [record, scope, stage.plots];
  assert.deepEqual(previous(...input), stage);
  assert.deepEqual(current(...input), stage);
  // Alternate the first workload each round after both share the same warmup.
  time(previous, input);
  time(current, input);
  const elapsed = { previous: [], current: [] };
  for (let round = 0; round < rounds; round++) {
    for (const read of round % 2 === 0 ? [previous, current] : [current, previous]) {
      globalThis.gc();
      elapsed[read.name].push(time(read, input));
    }
  }
  const median = Object.fromEntries(Object.entries(elapsed).map(([key, values]) =>
    [key, [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]]));
  const version = JSON.parse(record).version;
  const expandedOwnerUnits = [stage.before, stage.staged].flatMap(Object.values).flat()
    .reduce((units, raw) => units + (raw?.length ?? 0), 0);
  console.log(JSON.stringify({ file, version, size: Buffer.byteLength(record), plots: stage.plots.length,
    expandedOwnerUnits, iterations, rounds, medianMillisecondsPerCheck: median, elapsed }));
}
