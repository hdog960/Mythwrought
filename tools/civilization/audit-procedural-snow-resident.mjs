import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, option, ...extra] = process.argv.slice(2);
assert.ok(builder && stagePath && !extra.length && (!option || option === '--alternate-snow'),
  'Pass the pinned Builder, the reviewed procedural Snow stage, and optionally --alternate-snow.');
const alternate = option === '--alternate-snow';
const { review } = await (alternate ? import('../../assets/civilization/seed38612-v55-snow/review.mjs')
  : import('../../assets/civilization/seed27193-v55-snow/procedural-review.mjs'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const { scope } = review;
const [{ builderHead, inherited }, doors, bundle] = await Promise.all([
  openPinnedBuilderSources(builder),
  import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
  readFile(stagePath),
]);
const fixture = JSON.parse(stagePath.endsWith('.gz') ? gunzipSync(bundle) : bundle);
assert.equal(digest(fixture.placement), review.placementSha256);
assert.equal(digest(fixture.paved), review.pavedStageSha256);
const { stage } = openVillagePlacementStage(fixture.placement, scope);
const housePayload = alternate ? 'seed38612-v55-snow' : 'seed180-snow';
const residentialPlots = await Promise.all(review.selection.filter(plot => plot.canonicalId.startsWith('r1:house:snow:'))
  .map(async selection => {
    const { canonicalId: house, sourceVersion } = selection;
    const plot = stage.plots.find(item => item.canonicalId === house);
    assert.deepEqual(plot, selection);
    assert.equal(inherited.get(house)?.sourceVersion, sourceVersion);
    const bytes = gunzipSync(await readFile(new URL('../../assets/civilization/' + housePayload + '/' + sourceVersion +
      '.json.gz', import.meta.url)));
    assert.equal(digest(bytes), sourceVersion);
    return { plot, original: JSON.parse(bytes) };
  }));
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const district = scope.site.split(':').slice(2).join(':');
const homes = await inspectSavedVillageStage(fixture.paved, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY });
  return residentialPlots.flatMap(({ plot, original }) => {
    const { canonicalId: house, sourceVersion } = plot;
    const facing = ['north', 'east', 'south', 'west'][plot.turns];
    const positions = housePositions({ original }, { ...plot, entrances: [{ facing }] });
    const overlay = new Map(review.fixtureOverlays[house]?.overrides ?? []);
    const building = original.title.toLowerCase().replaceAll(' ', '-');
    const beds = original.placements.map((item, index) => ({ ...item, ...overlay.get(index) }))
      .filter(item => item.role === 'furnishing' && item.asset === 'pack5:082');
    return beds.map(auditBed);

    function auditBed({ at, room: roomId, asset, orientation, variant }) {
      const anchor = positions.at(at), mounted = world.pack5Layer.cell(anchor);
      const shape = resolveManualFivePackAsset(asset, { orientation, variant });
      assert.equal(mounted?.symbolicId, asset);
      assert.equal(mounted.variant, shape.variant);
      assert.equal(mounted.rotation, (shape.orientation + plot.turns) % 4);
      const room = original.rooms.find(row => row.id === roomId);
      const distance = point => point.reduce((sum, value, axis) => sum + Math.abs(value - anchor[axis]), 0);
      const stances = original.walkable.filter(cell => cell.every((value, axis) =>
        value >= room.min[axis] && value < room.max[axis])).map(positions.at)
        .filter(point => distance(point) <= 2).sort((a, b) => distance(a) - distance(b));
      const routes = traceOriginalHearthRoutes(world, original, positions, stances, doors);
      for (const standing of stances) {
        const route = routes.get(standing.join(','));
        if (!route?.waypoints) continue;
        const forward = walkResidentRoute(query, route.waypoints, scope.seed, species);
        const reverse = walkResidentRoute(query, route.waypoints.toReversed(), scope.seed, species);
        if (!forward.ok || !reverse.ok) continue;
        return {
          home: {
            id: 'citizen:snow-village:' + district + ':' + building + ':' + roomId,
            house, sourceVersion, origin: plot.origin, turns: plot.turns, room: roomId,
            bed: anchor, bedVariant: mounted.variant, bedRotation: mounted.rotation, route: route.waypoints,
          },
          source: original.title, standing, positions: route.positions, routeSha256: digest(JSON.stringify(route.waypoints)),
          player: { forward: route.forward, reverse: route.reverse }, resident: { forward, reverse },
        };
      }
      throw Error('No bidirectional route to ' + original.title + ' ' + roomId);
    }
  });
});
assert.equal(homes.length, alternate ? 3 : 1);
console.log(JSON.stringify({ builderHead, scope, placementSha256: review.placementSha256,
  pavedStageSha256: review.pavedStageSha256, homes }, null, 2));
