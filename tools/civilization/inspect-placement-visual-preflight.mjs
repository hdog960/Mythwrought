import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { MAX_VILLAGE_PLACEMENT_STAGE_LENGTH, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../../src/environment-ground.mjs';

const digest = /^[a-f0-9]{64}$/;
const buildingId = /^[a-z0-9:-]{1,128}$/;
const siteId = /^civ:surface-v1:(-?[0-9]+):(-?[0-9]+):(-?[0-9]+)$/;

/**
 * Developer-only input preflight. The expected pin, scope and original pose
 * must come from an independently checked native draft, not from its output.
 * This verifies serialized identity and owner slot shape, not live geometry,
 * rendering, gameplay, save/recovery, an approved placement or publication.
 */
export function inspectPlacementVisualPreflight(record, { expectedSha256, scope, plot } = {}) {
  assert.ok(Buffer.isBuffer(record) && record.length > 0 &&
    record.length <= MAX_VILLAGE_PLACEMENT_STAGE_LENGTH, 'Visual stage byte length/type limit');
  const bytes = Buffer.from(record);
  const placementSha256 = createHash('sha256').update(bytes).digest('hex');
  assert.ok(typeof expectedSha256 === 'string' && digest.test(expectedSha256) &&
    placementSha256 === expectedSha256, 'Visual stage digest mismatch');
  const coordinates = typeof scope?.site === 'string' && siteId.exec(scope.site)?.slice(1).map(Number);
  assert.ok(coordinates && coordinates.every(Number.isSafeInteger) && coordinates[0] === scope.seed &&
    scope.seed === (scope.seed | 0) && scope.site === 'civ:surface-v1:' + coordinates.join(':') &&
    scope.generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR, 'Visual stage scope must be exact v120');
  assert.ok(typeof plot?.canonicalId === 'string' && buildingId.test(plot.canonicalId) &&
    typeof plot.sourceVersion === 'string' && digest.test(plot.sourceVersion) && Array.isArray(plot.origin) &&
    plot.origin.length === 3 && Array.from(plot.origin).every(Number.isSafeInteger) &&
    [0, 1, 2, 3].includes(plot.turns), 'Visual stage expected original or pose is invalid');

  const exactScope = { site: scope.site, seed: scope.seed, generator: scope.generator };
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const result = openVillagePlacementStage(text, exactScope);
  assert.equal(result.state, 'verified', 'Visual stage scope or record refused');
  const { stage } = result;
  assert.ok(!['road', 'service', 'extension'].some(key => Object.hasOwn(stage, key)) &&
    !Object.hasOwn(stage.before, 'constructionFence') && !Object.hasOwn(stage.staged, 'constructionFence'),
  'Visual input requires a placement-only stage without a construction fence');
  assert.equal(stage.plots.length, 1, 'Visual input requires an exact single original');
  const [observed] = stage.plots;
  assert.ok(observed.canonicalId === plot.canonicalId && observed.sourceVersion === plot.sourceVersion &&
    observed.turns === plot.turns && observed.origin.every((n, axis) => n === plot.origin[axis]),
  'Visual stage original or pose mismatch');

  const layout = villagePlacementSaveKeys(scope.seed, { includePack3: true });
  const owners = Object.keys(layout);
  const stagedOwnerShape = {};
  for (const image of [stage.before, stage.staged]) {
    assert.ok(Object.keys(image).length === owners.length && owners.every(owner => Object.hasOwn(image, owner)),
      'Visual stage must include exactly the six owner groups');
    for (const owner of owners) {
      const slots = image[owner];
      assert.ok(Array.isArray(slots) && slots.length === layout[owner].length &&
        slots.every(value => value === null || typeof value === 'string'),
      'Visual stage has an invalid six owner slot shape: ' + owner);
      if (image === stage.staged) stagedOwnerShape[owner] = Object.freeze({
        slots: slots.length, populated: slots.filter(value => value !== null).length,
      });
    }
  }
  return Object.freeze({
    kind: 'development-visual-input-only', placementSha256, scope: Object.freeze(exactScope),
    plot: Object.freeze({ canonicalId: observed.canonicalId, sourceVersion: observed.sourceVersion,
      origin: Object.freeze([...observed.origin]), turns: observed.turns }),
    stagedOwnerShape: Object.freeze(stagedOwnerShape),
  });
}
