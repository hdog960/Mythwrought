import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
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
      return { room: cell.room, anchor, variant };
    });
    homes.push({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, beds });
  }
  return homes;
});
const beds = housing.flatMap(home => home.beds);
assert.equal(new Set(beds.map(({ anchor }) => anchor.join(','))).size, beds.length);
console.log(JSON.stringify({ builderHead, scope, placementSha256: evidence.placementSha256,
  pavedStageSha256: evidence.native.paved.stageSha256, placedBuildings: stage.plots.length,
  residences: housing.length, authoredResidentialBeds: beds.length, proposedCityResidentRange: [32, 64],
  homes: housing, exactColdHousing: true }, null, 2));
