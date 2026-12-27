import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildReviewedHearthOverlay, inventoryWorktableOverrides } from '../src/civilization/reviewed-hearth-overlay.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { deriveHearthVariants } from '../tools/civilization/prestige-hearth-variants.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';

const targets = [
  ['r1:farm-barn:enchanted-forest:large:002', [4103,4106], [[16,1,5],[39,1,19]]],
  ['r1:greenhouse:mountain:large:002', [5115,5117], [[22,1,5],[6,1,22]]],
  ['r1:greenhouse:snow:large:001', [3424,3427], [[6,1,6],[28,1,7]]],
];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const table = { asset: 'pack4:059', numericId: 172 };
const review = (id, sourceVersion, overrides) => ({ fixtureOverlays: { [id]: { sourceVersion, overrides } } });

test('worktable substitutions reject stale versions and injection into other originals', () => {
  for (const [id] of targets) assert.throws(() => inventoryWorktableOverrides({ id }, '0'.repeat(64)), /source changed/);
  for (const category of ['greenhouse', 'farm-barn']) {
    const id = 'r1:' + category + ':snow:large:999';
    const source = { id, category, placements: [{ asset: 'live:wood' }] };
    assert.deepEqual(inventoryWorktableOverrides(source, digest(source)), []);
    assert.throws(() => buildReviewedHearthOverlay(source, digest(source),
      review(id, digest(source), [[0, table]])), /Unapproved inventory/);
  }
});

const builder = process.env.BUILDER;
let pinned;
for (const [id, indices, positions] of targets) {
  test(id + ' mounts only the approved pair, with unchanged supports and inert mechanics',
    { skip: !builder && 'set BUILDER to the frozen checkout' }, async () => {
      const { sources, inherited } = await (pinned ??= openPinnedBuilderSources(builder));
      const source = sources.get(id), version = source.version;
      const { blueprint } = await readPinnedBlueprint(inherited, source);
      const { auditM1PhysicalSources } = await import(pathToFileURL(resolve(builder,
        'src/building-pool/roadmap-1a/m1-physical-sources.mjs')));
      const overrides = indices.map(i => [i, table]);
      assert.deepEqual(inventoryWorktableOverrides(blueprint, version), overrides);
      const { binding, mounted, overlaySha256 } = deriveHearthVariants(blueprint, version, auditM1PhysicalSources);
      assert.deepEqual(binding, { sourceVersion: version, overrides });
      assert.equal(digest(blueprint), version);
      assert.equal(digest(mounted.original), version);
      assert.deepEqual(mounted.doors, []);
      assert.equal(mounted.staticPlacements.length, blueprint.placements.length);
      assert.equal(digest(buildReviewedHearthOverlay(blueprint, version, {})), overlaySha256);
      assert.deepEqual(mounted.staticPlacements.filter(p => p.asset === table.asset).map(p => p.at), positions);
      for (const [i, original] of blueprint.placements.entries()) {
        const actual = mounted.staticPlacements[i];
        if (!indices.includes(i)) {
          assert.equal(actual, original);
          continue;
        }
        assert.equal(original.asset, 'live:wood');
        assert.deepEqual(actual, { ...original, ...table });
        assert.equal(actual.workingMechanics, false);
        const shape = resolveHearthCell(actual);
        assert.equal(shape.numericId, 172);
        assert.deepEqual(shape.occupiedOffsets, [[0,0,0]]);
        assert.deepEqual(shape.supportOffsets, [[0,-1,0]]);
        const [x,y,z] = actual.at;
        const floor = blueprint.placements.find(p => String(p.at) === String([x,y-1,z]));
        assert.equal(floor.asset, 'live:stone');
        assert.equal(floor.role, 'foundation');
      }
      for (const changed of [overrides.slice(1), overrides.toReversed(), [...overrides, [0,table]],
        [[indices[0], { ...table, numericId: 171 }], overrides[1]]]) {
        assert.throws(() => buildReviewedHearthOverlay(blueprint, version, review(id, version, changed)),
          /worktable receiving changed/);
      }
      const moved = structuredClone(blueprint);
      moved.placements[indices[1]].at[0]++;
      assert.throws(() => buildReviewedHearthOverlay(moved, version, {}), /worktable/);
      const unsupported = structuredClone(blueprint);
      const [x,y,z] = positions[0];
      unsupported.placements.find(p => String(p.at) === String([x,y-1,z])).asset = 'live:wood';
      assert.throws(() => buildReviewedHearthOverlay(unsupported, version, {}), /support changed/);
    });
}
