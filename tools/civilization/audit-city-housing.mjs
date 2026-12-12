import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, evidencePath, ...extra] = process.argv.slice(2);
const checkRoutes = extra.includes('--routes');
const village = extra.includes('--village');
const town = extra.includes('--town');
assert.ok(builder && stagePath && evidencePath && !(village && town) &&
  extra.length === Number(checkRoutes) + Number(village) + Number(town),
  'Pass pinned Builder, the settlement stage and exact native report. Add --routes to walk home routes, --village for a generated Desert village or --town for a native town.');
const readJson = async path => {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, bundle, evidence] = await Promise.all([
  openPinnedBuilderSources(builder), readJson(stagePath), readJson(evidencePath),
]);
const scope = villagePlacementStageScope(bundle.placement);
const pinRotation = village || scope?.generator === WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
assert.ok((village ? bundle.layout === 'generated-desert-village' :
  town ? evidence.site?.classification === 'town' && bundle.layout === 'natural-' + evidence.site.biome + '-town' :
    bundle.layout?.endsWith('-city')) &&
  scope && evidence.builderHead === builderHead);
assert.deepEqual(scope, evidence.scope);
const exact = village ? { placementSha256: evidence.materialized.placementSha256, paved: evidence.materialized.paved,
  selection: evidence.plotted.map(({ id, version, origin, turns }) => ({ canonicalId: id, sourceVersion: version, origin, turns })) }
  : { placementSha256: evidence.placementSha256, paved: evidence.native.paved, selection: evidence.selection };
assert.equal(sha(bundle.placement), exact.placementSha256);
assert.equal(sha(bundle.paved), exact.paved.stageSha256);
const { stage } = openVillagePlacementStage(bundle.placement, scope);
assert.deepEqual(stage.plots, exact.selection);
const doors = checkRoutes && await import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));


const housing = await inspectSavedVillageStage(bundle.paved, async world => {
  const homes = [];
  const reservedStanding = new Set();
  for (const plot of stage.plots) {
    const entry = inherited.get(plot.canonicalId);
    if (entry?.category !== 'house') continue;
    const original = await inherited.inspectBlueprint(plot.canonicalId, plot.sourceVersion);
    assert.equal(sha(JSON.stringify(original)), plot.sourceVersion);
    const facing = ['north', 'east', 'south', 'west'][plot.turns];
    const positions = housePositions({ original }, { ...plot, entrances: [{ facing }] });
    const { at } = positions;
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
      return { room: cell.room, anchor, variant, ...(pinRotation ? { rotation: mounted.rotation } : {}),
        ...(standing ? { standing } : {}) };
    });
    if (checkRoutes && beds.length) {
      const routes = traceOriginalHearthRoutes(world, original, positions, beds.flatMap(bed => bed.standing ? [bed.standing] : []), doors);
      for (const bed of beds) {
        const route = routes.get(bed.standing?.join(','));
        if (route) bed.route = route;
      }
    }
    homes.push({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, beds });
  }
  return homes;
});
const beds = housing.flatMap(home => home.beds);
assert.equal(new Set(beds.map(({ anchor }) => anchor.join(','))).size, beds.length);
console.log(JSON.stringify({ builderHead, scope, placementSha256: exact.placementSha256,
  pavedStageSha256: exact.paved.stageSha256, placedBuildings: stage.plots.length,
  residences: housing.length, authoredResidentialBeds: beds.length,
  groundedResidentialPositions: beds.filter(({ standing }) => standing).length,
  ...(checkRoutes ? { bidirectionalHomeRoutes: beds.filter(({ route }) => route?.forward.ok && route.reverse.ok).length } : {}),
  ...(village ? { settlement: 'village' } : town ? { settlement: 'town', proposedTownResidentRange: [16, 32] } :
    { proposedCityResidentRange: [32, 64] }),
  homes: housing, exactColdHousing: true }, null, 2));
