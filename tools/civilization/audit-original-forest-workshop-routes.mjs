import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [builder, civilization, reportPath, stagePath, output] = process.argv.slice(2);
assert.ok(builder && civilization && reportPath && stagePath && output);
assert.equal(execFileSync('git', ['-C', civilization, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  'ccb08c332dcaae1bd73163241abb89f383c84543');
const load = (checkout, path) => import(pathToFileURL(resolve(checkout, path)));
const sha = value => createHash('sha256').update(value).digest('hex');
const [source, stage, { openPinnedBuilderSources }, { prepareOriginalWorkshop }, { inspectSavedVillageStage },
  { housePositions }, { traverseRetainedDescent }, { collides }, { createPlacementContract }] = await Promise.all([
  readFile(reportPath, 'utf8').then(JSON.parse), readFile(stagePath, 'utf8'),
  load(civilization, 'tools/civilization/pinned-builder-sources.mjs'),
  load(civilization, 'tools/civilization/original-workshop-placement.mjs'),
  load(civilization, 'tools/civilization/village-plot-replay.mjs'),
  load(civilization, 'src/civilization/hearth-materializer.mjs'),
  load(civilization, 'src/living-underworld/retained-switchback-descent-route.mjs'),
  load(civilization, 'src/voxel.mjs'), load(builder, 'src/building-pool/unified/placement.mjs'),
]);
assert.equal(sha(stage), source.stageSha256);
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
assert.equal(builderHead, source.builderHead);
const blueprint = await inherited.inspectBlueprint(source.id, source.sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), source.sourceVersion);
const { overlay, routes } = prepareOriginalWorkshop(blueprint, source.sourceVersion, createPlacementContract);
const { at } = housePositions(overlay, { origin: source.origin, turns: source.turns, entrances: [source.stockEntrance.anchor] });
const lanes = routes.map(({ from, to, lanes }) => ({ from, to, lanes: lanes.map(lane => lane.map(at)) }));
const [fromX, fromY, fromZ] = source.stockEntrance.from;
const start = [Math.floor(fromX), fromY, Math.floor(fromZ)];
const entrance = source.stockEntrance.anchor.at;
assert.equal(fromX, entrance[0] + .5);

const checked = await inspectSavedVillageStage(stage, world => {
  function supports([x, feet, z]) {
    return !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5);
  }
  function walk(path) {
    const steps = path.map(([x, feet, z]) => ({ x, feet, z }));
    const forward = traverseRetainedDescent(world, steps);
    const reverse = traverseRetainedDescent(world, steps.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ first: path[0], last: path.at(-1), forward, reverse }));
    return { path, forward, reverse };
  }
  const exterior = [start];
  for (let z = start[2] - 1; z >= entrance[2]; z--) {
    const previous = exterior.at(-1)[1];
    const step = [previous, previous + 1, previous - 1].map(y => [start[0], y, z]).find(supports);
    assert.ok(step, JSON.stringify({ previous, z }));
    exterior.push(step);
  }
  assert.deepEqual(exterior.at(-1), entrance);
  const entryLanes = lanes[0].lanes;
  const connections = entryLanes.map(lane => [entrance, lane[0]].filter((point, index) => !index || point.join() !== entrance.join()));
  for (const { lanes: branch } of lanes.slice(1)) {
    assert.deepEqual(branch.map(path => path[0]), entryLanes.map(path => path.at(-1)));
  }
  return { exterior: walk(exterior), connections: connections.map(walk),
    lanes: lanes.map(({ from, to, lanes }) => ({ from, to, lanes: lanes.map(walk) })) };
});
await writeFile(output, JSON.stringify({ scope: source.scope, id: source.id, sourceVersion: source.sourceVersion,
  stageSha256: source.stageSha256, ...checked }, null, 2) + '\n', { flag: 'wx' });
