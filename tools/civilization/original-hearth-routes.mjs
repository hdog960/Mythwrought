import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';

const cardinals = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const walkingPoints = points => points.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
export function traceOriginalHearthRoutes(world, original, { at, playerAt }, targets, doors, start) {
  const entry = start ?? original.portals.find(portal => portal.from === 'outside' && portal.passable).at;
  const { doors: panels } = doors.buildHearthsDoorSuccessor(original);
  const panelsByCell = new Map(panels.map(panel => [panel.portalAt.join(','), panel]));
  const byCell = new Map(original.walkable.map(cell => [cell.join(','), cell]));
  const pending = new Set(targets.map(point => point.join(',')));
  const routes = new Map();
  const center = ([x, y, z]) => [x + .5, y, z + .5];
  function lane(cell, panel) {
    const point = center(cell);
    if (panel) {
      const lateral = panel.axis[0] ? 2 : 0;
      point[lateral] += panel.openOffset;
    }
    return point;
  }
  const queue = [{ cell: entry, prior: null, segment: [playerAt(lane(entry, panelsByCell.get(entry.join(','))))] }];
  const reached = new Set([entry.join(',')]);
  const tested = new Set();
  for (let index = 0; index < queue.length && pending.size; index++) {
    const current = queue[index];
    const key = current.cell.join(',');
    const destination = at(current.cell).join(',');
    if (pending.has(destination)) {
      const segments = [];
      for (let item = current; item; item = item.prior) segments.push(item.segment);
      const waypoints = segments.reverse().flat();
      const points = walkingPoints(waypoints);
      const forward = traverseRetainedDescent(world, points);
      const reverse = traverseRetainedDescent(world, points.toReversed());
      routes.set(destination, { positions: points.length, forward, reverse, ...(forward.ok && reverse.ok ? { waypoints } : {}) });
      pending.delete(destination);
    }
    if (!pending.size) break;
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
  return routes;
}
