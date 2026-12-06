import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, stagePath, evidencePath, ...extra] = process.argv.slice(2);
const checkRoutes = extra[0] === '--routes';
assert.ok(builder && stagePath && evidencePath && extra.length === Number(checkRoutes),
  'Pass pinned Builder, the city stage and its exact native report. Add --routes to walk authored home routes.');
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
const doors = checkRoutes && await import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));

const cardinals = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const walkingPoints = points => points.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
function verifyHomeRoutes(world, original, { at, playerAt }, beds) {
  const entry = original.portals.find(portal => portal.from === 'outside' && portal.passable);
  const { doors: panels } = doors.buildHearthsDoorSuccessor(original);
  const panelsByCell = new Map(panels.map(panel => [panel.portalAt.join(','), panel]));
  const byCell = new Map(original.walkable.map(cell => [cell.join(','), cell]));
  const targets = new Map(beds.filter(bed => bed.standing).map(bed => [bed.standing.join(','), bed]));
  const center = ([x, y, z]) => [x + .5, y, z + .5];
  function lane(cell, panel) {
    const point = center(cell);
    if (panel) {
      const lateral = panel.axis[0] ? 2 : 0;
      point[lateral] += panel.openOffset;
    }
    return point;
  }
  const queue = [{ cell: entry.at, prior: null, segment: [playerAt(lane(entry.at, panelsByCell.get(entry.at.join(','))))] }];
  const reached = new Set([entry.at.join(',')]);
  const tested = new Set();
  for (let index = 0; index < queue.length && targets.size; index++) {
    const current = queue[index];
    const key = current.cell.join(',');
    const bed = targets.get(at(current.cell).join(','));
    if (bed) {
      const segments = [];
      for (let item = current; item; item = item.prior) segments.push(item.segment);
      const waypoints = segments.reverse().flat();
      const points = walkingPoints(waypoints);
      const forward = traverseRetainedDescent(world, points);
      const reverse = traverseRetainedDescent(world, points.toReversed());
      bed.route = { positions: points.length, forward, reverse, ...(forward.ok && reverse.ok ? { waypoints } : {}) };
      targets.delete(bed.standing.join(','));
    }
    if (!targets.size) break;
    const [x, y, z] = current.cell;
    for (const [dx, dz] of cardinals) {
      const nextKey = [x + dx, y, z + dz].join(',');
      const next = byCell.get(nextKey);
      if (!next || reached.has(nextKey)) continue;
      const edge = [key, nextKey].sort().join('|');
      if (tested.has(edge)) continue;
      tested.add(edge);
      const startPanel = panelsByCell.get(key);
      const endPanel = panelsByCell.get(nextKey);
      const a = lane(current.cell, startPanel);
      const b = lane(next, endPanel);
      const local = [a, b];
      const panel = startPanel ?? endPanel;
      if (panel) local.splice(1, 0, startPanel ? lane(next, panel) : lane(current.cell, panel));
      const segment = local.map(playerAt);
      const points = walkingPoints(segment);
      if (!traverseRetainedDescent(world, points).ok || !traverseRetainedDescent(world, points.toReversed()).ok) continue;
      reached.add(nextKey);
      queue.push({ cell: next, prior: current, segment: segment.slice(1) });
    }
  }
}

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
      return { room: cell.room, anchor, variant, ...(standing ? { standing } : {}) };
    });
    if (checkRoutes && beds.length) verifyHomeRoutes(world, original, positions, beds);
    homes.push({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, beds });
  }
  return homes;
});
const beds = housing.flatMap(home => home.beds);
assert.equal(new Set(beds.map(({ anchor }) => anchor.join(','))).size, beds.length);
console.log(JSON.stringify({ builderHead, scope, placementSha256: evidence.placementSha256,
  pavedStageSha256: evidence.native.paved.stageSha256, placedBuildings: stage.plots.length,
  residences: housing.length, authoredResidentialBeds: beds.length,
  groundedResidentialPositions: beds.filter(({ standing }) => standing).length,
  ...(checkRoutes ? { bidirectionalHomeRoutes: beds.filter(({ route }) => route?.forward.ok && route.reverse.ok).length } : {}),
  proposedCityResidentRange: [32, 64],
  homes: housing, exactColdHousing: true }, null, 2));
