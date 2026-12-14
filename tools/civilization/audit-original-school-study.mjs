import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { desertSchoolReference } from '../../src/civilization/reviewed-desert-school.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass the pinned Builder checkout and a new evidence path.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [builderSource, archive, intake] = await Promise.all([
  openPinnedBuilderSources(builder),
  readFile(new URL('../../assets/civilization/seed32231-v55-desert-city/saffrongate-school.json.gz', import.meta.url)),
  readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v567-desert-schoolhouse-intake.json', import.meta.url)).then(JSON.parse),
]);
const { builderHead, builderTree, git, sources, inherited } = builderSource;
const { record, scope } = JSON.parse(gunzipSync(archive));
const { canonicalId, sourceVersion, origin, turns } = intake.plot;
const source = sources.get(canonicalId);
assert.deepEqual([sha(record), scope, turns, builderHead], [JSON.parse(desertSchoolReference).digest, intake.scope, 0, intake.builderHead]);
assert.equal(git('rev-parse', builderHead + ':' + source.sourcePath), source.sourceBlob);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
const localClassroom = blueprint.spaces.find(room => room.kind === 'classroom').access;
const localLibrary = blueprint.spaces.find(room => room.kind === 'astronomy-library').access;
const [start, finish] = [localClassroom, localLibrary].map(point => point.map((coordinate, axis) => coordinate + origin[axis]));
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const course = await inspectSavedVillageStage(record, world => {
  const grid = new Set(blueprint.navigation.map(({ at }) => at.map((coordinate, axis) => coordinate + origin[axis]).join(',')));
  const queue = [start], predecessors = new Map([[start.join(','), null]]);
  for (const point of queue) {
    if (point.join(',') === finish.join(',')) break;
    const [x, feet, z] = point;
    for (const [dx, dz] of directions) {
      const next = [x + dx, feet, z + dz], key = next.join(',');
      if (!grid.has(key) || predecessors.has(key) || collides(world, next[0] + .5, feet, next[2] + .5) ||
          !collides(world, next[0] + .5, feet - .002, next[2] + .5)) continue;
      predecessors.set(key, point);
      queue.push(next);
    }
  }
  assert.ok(predecessors.has(finish.join(',')), 'The exact original astronomy library needs a grounded route from the classroom');
  assert.equal(world.get(finish[0], finish[1] - 1, finish[2]), BLOCK.WOOD);
  const route = [];
  for (let point = finish; point; point = predecessors.get(point.join(',')))
    route.unshift([point[0] + .5, point[1], point[2] + .5]);
  const positions = route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, positions);
  const reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { route, forward, reverse };
});
await writeFile(output, JSON.stringify({ builderHead, builderTree, scope, canonicalId, sourceVersion, placement: sha(record),
  geometryReads: 1, start, finish, routeSha256: sha(JSON.stringify(course.route)), ...course }, null, 2) + '\n', { flag: 'wx' });
console.log(`${course.route.length} source-authenticated school positions grounded in both directions`);
