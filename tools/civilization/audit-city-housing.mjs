import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, evidencePath, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && evidencePath && !extra.length, 'Pass pinned Builder, the city stage and its exact native report.');
const readJson = path => readFile(path, 'utf8').then(JSON.parse);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, bundle, evidence] = await Promise.all([
  openPinnedBuilderSources(builder), readJson(stagePath), readJson(evidencePath),
]);
const scope = villagePlacementStageScope(bundle.placement);
assert.ok(bundle.layout?.endsWith('-city') && scope && evidence.builderHead === builderHead);
assert.deepEqual(scope, evidence.scope);
assert.equal(sha(bundle.placement), evidence.placementSha256);
assert.equal(sha(bundle.paved), evidence.native.paved.stageSha256);
const { stage } = openVillagePlacementStage(bundle.placement, scope);
assert.deepEqual(stage.plots, evidence.selection);

const housing = await inspectSavedVillageStage(bundle.paved, async world => {
  const homes = [];
  const reservedStanding = new Set();
  for (const plot of stage.plots) {
    const entry = inherited.get(plot.canonicalId);
    if (entry?.category !== 'house') continue;
    const original = await inherited.inspectBlueprint(plot.canonicalId, plot.sourceVersion);
    assert.equal(sha(JSON.stringify(original)), plot.sourceVersion);
    const facing = ['north', 'east', 'south', 'west'][plot.turns];
    const { at } = housePositions({ original }, { ...plot, entrances: [{ facing }] });
    const beds = original.placements.filter(cell => cell.role === 'furnishing' && cell.asset === 'pack5:082').map(cell => {
      const anchor = at(cell.at);
      const { orientation, variant } = resolveManualFivePackAsset(cell.asset, {
        orientation: cell.orientation === 'none' ? 'north' : cell.orientation, variant: cell.variant,
      });
      const mounted = world.pack5Layer.cell(anchor);
      assert.equal(mounted?.symbolicId, cell.asset, plot.canonicalId);
      assert.equal(mounted.variant, variant);
      assert.equal(mounted.rotation, (orientation + plot.turns) % 4);
      assert.deepEqual(mounted.anchor, anchor);
      const room = original.rooms.find(({ id }) => id === cell.room);
      const distance = ([x, y, z]) => Math.abs(x - anchor[0]) + Math.abs(y - anchor[1]) + Math.abs(z - anchor[2]);
      const standing = room && original.walkable.filter(local => local.every((value, axis) =>
        value >= room.min[axis] && value < room.max[axis])).map(at).sort((a, b) => distance(a) - distance(b))
        .find(([x, feet, z]) => !reservedStanding.has([x, feet, z].join(',')) &&
          traverseRetainedDescent(world, [{ x, feet, z }]).ok);
      if (standing) reservedStanding.add(standing.join(','));
      return { room: cell.room, anchor, variant, ...(standing ? { standing } : {}) };
    });
    homes.push({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, beds });
  }
  return homes;
});
const beds = housing.flatMap(home => home.beds);
assert.equal(new Set(beds.map(({ anchor }) => anchor.join(','))).size, beds.length);
console.log(JSON.stringify({ builderHead, scope, placementSha256: evidence.placementSha256,
  pavedStageSha256: evidence.native.paved.stageSha256, placedBuildings: stage.plots.length,
  residences: housing.length, authoredResidentialBeds: beds.length,
  groundedResidentialPositions: beds.filter(({ standing }) => standing).length, proposedCityResidentRange: [32, 64],
  homes: housing, exactColdHousing: true }, null, 2));
