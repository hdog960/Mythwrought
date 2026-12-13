import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { reviewedBrassfanCatalog } from '../../src/civilization/brassfan-sites.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, originalPath, ...stagePaths] = process.argv.slice(2);
assert.ok(builder && originalPath && stagePaths.length, 'Pass the pinned Builder checkout, original Brassfan geometry and one or more exact native stages.');
const sha = value => createHash('sha256').update(value).digest('hex');
const id = 'r1:inn:desert:small:004';
const version = '862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d';
const [{ builderHead, inherited }, bytes, doors] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(originalPath),
  import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
]);
assert.equal(inherited.get(id)?.sourceVersion, version);
assert.equal(sha(bytes), version);
const original = JSON.parse(bytes);
const furnishings = original.placements.filter(cell => cell.role === 'furnishing' && cell.asset === 'pack5:082');
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const sites = [];
for (const file of stagePaths) {
  const packed = await readFile(file);
  const record = (file.endsWith('.gz') ? gunzipSync(packed) : packed).toString('utf8');
  const stageSha256 = sha(record);
  const scope = villagePlacementStageScope(record);
  const catalog = reviewedBrassfanCatalog(scope?.seed);
  assert.ok(catalog, 'The saved stage must belong to a reviewed Brassfan scope');
  const { review } = await catalog.read();
  assert.deepEqual(scope, review.scope);
  assert.equal(stageSha256, review.pavedStageSha256);
  const { stage } = openVillagePlacementStage(record, scope);
  assert.equal(stage.plots.length, 1);
  const [plot] = stage.plots;
  assert.equal(plot.canonicalId, id);
  assert.equal(plot.sourceVersion, version);
  const facing = ['north', 'east', 'south', 'west'][plot.turns];
  const positions = housePositions({ original }, { ...plot, entrances: [{ facing }] });
  const { at } = positions;
  const guests = await inspectSavedVillageStage(record, world => {
    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
    const beds = furnishings.map(cell => {
      const anchor = at(cell.at);
      const mounted = world.pack5Layer.cell(anchor);
      const shape = resolveManualFivePackAsset(cell.asset, {
        orientation: cell.orientation === 'none' ? 'north' : cell.orientation, variant: cell.variant,
      });
      assert.equal(mounted?.symbolicId, cell.asset);
      assert.equal(mounted.variant, shape.variant);
      assert.equal(mounted.rotation, (shape.orientation + plot.turns) % 4);
      const room = original.rooms.find(row => row.id === cell.room);
      const distance = point => point.reduce((sum, value, axis) => sum + Math.abs(value - anchor[axis]), 0);
      const stances = original.walkable.filter(local => local.every((value, axis) =>
        value >= room.min[axis] && value < room.max[axis])).map(at)
        .filter(point => distance(point) <= 2).toSorted((a, b) => distance(a) - distance(b));
      return { room: room.id, anchor, variant: shape.variant, rotation: mounted.rotation, stances };
    });
    const routes = traceOriginalHearthRoutes(world, original, positions, beds.flatMap(bed => bed.stances), doors);
    return beds.map(({ stances, ...bed }) => {
      for (const standing of stances) {
        const route = routes.get(standing.join(','));
        if (!route?.waypoints) continue;
        const forward = walkResidentRoute(query, route.waypoints, scope.seed, species);
        const reverse = walkResidentRoute(query, route.waypoints.toReversed(), scope.seed, species);
        if (forward.ok && reverse.ok) return { ...bed, standing, positions: route.positions, waypoints: route.waypoints,
          sha256: sha(JSON.stringify(route.waypoints)), player: { forward: route.forward, reverse: route.reverse },
          resident: { forward, reverse } };
      }
      return { ...bed, state: 'unreachable-by-both-controllers' };
    });
  });
  sites.push({ scope, stageSha256, plot, guests });
}
console.log(JSON.stringify({ builderHead, name: original.title, sourceVersion: version, sites, productionAdmitted: false }, null, 2));
if (sites.some(site => site.guests.length !== 3 || site.guests.some(guest => guest.state))) process.exitCode = 1;
