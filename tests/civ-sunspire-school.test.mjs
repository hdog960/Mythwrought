import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { inspectOriginalSunspireSchool, sunspireSchoolId } from '../src/civilization/sunspire-school.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const read = async name => gunzipSync(await readFile(new URL('original-sunspire-school-1287-' + name + '.json.gz', evidence)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('both original Sunspire placements bind the same teacher rooms and recover after exact fittings return', async () => {
  const source = await read('blueprint');
  const blueprint = JSON.parse(source), version = sha(source);
  assert.equal(blueprint.id, sunspireSchoolId);
  for (const [nativeReport, stageName, turns] of [['native', 'stage', 0], ['independent-native', 'independent-stage', 2]]) {
    const [nativeBytes, stageBytes] = await Promise.all([read(nativeReport), read(stageName)]);
    const [native] = JSON.parse(nativeBytes).results;
    assert.equal(native.sourceVersion, version);
    assert.equal(sha(stageBytes), native.accepted.stageSha256);
    const record = stageBytes.toString();
    const { stage } = openVillagePlacementStage(record, villagePlacementStageScope(record));
    const [plot] = stage.plots;
    assert.equal(plot.turns, turns);
    await inspectSavedVillageStage(record, world => {
      const mounted = inspectOriginalSunspireSchool(world, blueprint, plot);
      assert.ok(mounted?.hasOriginalFittings(world));
      const expected = native.accepted.interiors.schoolCourses;
      assert.deepEqual(mounted.workday.route, expected.workday.route);
      assert.deepEqual(mounted.study.route, expected.study.route);
      assert.equal(inspectOriginalSunspireSchool(world, blueprint, { ...plot, turns: 1 }), null);
      assert.equal(inspectOriginalSunspireSchool(world, blueprint, { ...plot, sourceVersion: '0'.repeat(64) }), null);

      const [x, y, z] = mounted.study.route.at(-1).map(Math.floor);
      assert.equal(world.get(x, y - 1, z), BLOCK.WOOD);
      assert.equal(world.set(x, y - 1, z, BLOCK.STONE), true);
      assert.equal(mounted.hasOriginalFittings(world), false);
      assert.equal(inspectOriginalSunspireSchool(world, blueprint, plot), null);
      assert.equal(world.set(x, y - 1, z, BLOCK.WOOD), true);
      assert.equal(mounted.hasOriginalFittings(world), true);

      const { at } = native.accepted.interiors.fixtures.at(-1);
      const original = world.manual14Layer.get(at);
      assert.equal(world.manual14Layer.remove(at), true);
      assert.equal(mounted.hasOriginalFittings(world), false);
      assert.equal(world.manual14Layer.placeMany([original]), 1);
      assert.equal(mounted.hasOriginalFittings(world), true);
    });
  }
});
