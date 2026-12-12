import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { PACK5_BUILDER_CATALOG } from '../../src/pack5-integration/catalog.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, district, mode, ...extra] = process.argv.slice(2);
assert.ok(builder && district && !extra.length && [undefined, '--summary'].includes(mode),
  'Pass pinned Builder and an exact Snow town or city survey report. Use --summary for per-variant counts.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [districtBytes, { inherited, builderHead }] = await Promise.all([readFile(district), openPinnedBuilderSources(builder)]);
const survey = JSON.parse(districtBytes);
assert.equal(survey.builderHead, builderHead);
assert.ok(['town', 'city'].includes(survey.site.classification));
assert.equal(survey.site.biome, 'snow');
const ids = new Set(survey.sourceRefusals.filter(row => row.reason === 'Pack 5 requires an explicit authored variant').map(row => row.id));
const catalog = new Map(PACK5_BUILDER_CATALOG.map(asset => [asset.symbolicId, asset.variants]));

function inspectVariant(blueprint, cell, variant, byCell) {
  const orientation = cell.orientation === 'none' ? 'north' : cell.orientation;
  const model = resolveManualFivePackAsset(cell.asset, { orientation, variant });
  const position = offset => cell.at.map((coordinate, axis) => coordinate + offset[axis]);
  const occupied = model.occupiedOffsets.map(position).filter(at => byCell.has(at.join(',')) && byCell.get(at.join(',')) !== cell);
  const missingBacking = model.supportOffsets.map(position).filter(at => byCell.get(at.join(','))?.occupancy?.kind !== 'full-cell');
  const collision = model.collisionBoxes.map(box => box.map((value, axis) => value + cell.at[axis % 3]));
  const obstructed = blueprint.walkable.filter(([px, feet, pz]) => {
    const x = px + .5, z = pz + .5;
    const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
    return collision.some(box => [0, 1, 2].every(axis => body[axis] < box[axis + 3] - 1e-8 && body[axis + 3] > box[axis] + 1e-8));
  });
  return { variant, occupied, missingBacking, obstructed, viable: !occupied.length && !missingBacking.length && !obstructed.length };
}

const rows = [];
for (const id of ids) {
  const { sourceVersion } = inherited.get(id);
  const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
  const byCell = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
  const unresolved = blueprint.placements.filter(cell => catalog.has(cell.asset) && !cell.variant).map(cell => {
    const variants = catalog.get(cell.asset).map(variant => inspectVariant(blueprint, cell, variant, byCell));
    return { at: cell.at, asset: cell.asset, orientation: cell.orientation, room: cell.room, occupancy: cell.occupancy,
      variants, viable: variants.filter(variant => variant.viable).length };
  });
  rows.push({ id, sourceVersion, title: blueprint.title, unresolved });
}
const unresolved = rows.flatMap(row => row.unresolved);
const evidence = mode === '--summary' ? rows.map(row => ({ ...row, unresolved: row.unresolved.map(cell => ({
  ...cell, variants: cell.variants.map(({ variant, occupied, missingBacking, obstructed, viable }) => ({
    variant, occupied: occupied.length, missingBacking: missingBacking.length, obstructed: obstructed.length, viable,
  })),
})) })) : rows;
console.log(JSON.stringify({ builderHead, surveySha256: sha(districtBytes), selectedVersions: rows.length, placements: unresolved.length,
  unambiguous: unresolved.filter(row => row.viable === 1).length, ambiguous: unresolved.filter(row => row.viable > 1).length,
  noCandidates: unresolved.filter(row => row.viable === 0).length, individualFitOnly: true, productionAdmitted: false,
  rows: evidence }, null, 2));
