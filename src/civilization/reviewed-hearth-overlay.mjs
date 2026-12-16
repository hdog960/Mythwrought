import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const cellKey = at => at.join(',');

export function prepareHearthDoorFixtureInput(blueprint, overrides) {
  const moved = overrides.filter(([index, patch]) => patch.at && blueprint.placements[index]?.asset === 'pack4:064');
  if (!moved.length) return blueprint;

  const authored = new Map(blueprint.placements.map(placement => [cellKey(placement.at), placement]));
  const walk = new Set(blueprint.walkable.map(cellKey));
  const passages = new Set(blueprint.portals.map(portal => cellKey(portal.at)));
  const standsIn = (roomId, at) => {
    const room = blueprint.rooms.find(room => room.id === roomId);
    return room && at.every((n, axis) => n >= room.min[axis] && n < room.max[axis]);
  };
  const placements = blueprint.placements.slice(), walkable = blueprint.walkable.slice();
  for (const [index, patch] of moved) {
    const lamp = blueprint.placements[index];
    const [x, y, z] = lamp.at;
    const floor = authored.get(cellKey([x, y - 1, z]));
    const at = cellKey(lamp.at), destination = cellKey(patch.at);
    if (!['foundation', 'floor'].includes(floor?.role) || authored.has(cellKey([x, y + 1, z])) ||
        walk.has(at) || authored.has(destination) || walk.has(destination) || passages.has(destination)) continue;

    // A mounted fixture can reopen an authored internal connection only when the
    // old footprint is the one intervening stance between existing walk cells.
    const opensPortal = blueprint.portals.some(({ from, to, at: [px, py, pz], opening, passable }) => {
      const dx = px - x, dz = pz - z;
      if (from === 'outside' || !passable || opening !== 'hinged-leaf' || py !== y || Math.abs(dx) + Math.abs(dz) !== 1) return false;
      const near = [x - dx, y, z - dz], far = [px + dx, y, pz + dz];
      const other = lamp.room === from ? to : lamp.room === to ? from : null;
      return other && standsIn(lamp.room, lamp.at) && standsIn(lamp.room, near) && standsIn(other, far) &&
        walk.has(cellKey(near)) && walk.has(cellKey(far));
    });
    const sameColumn = patch.at[0] === x && patch.at[2] === z;
    if (!opensPortal || sameColumn && patch.at[1] <= y + 1) continue;
    placements[index] = { ...lamp, ...patch };
    walkable.push(lamp.at);
  }
  return walkable.length === blueprint.walkable.length ? blueprint : { ...blueprint, placements, walkable };
}

function replayReviewedStableDividers(blueprint, staticPlacements, pairs) {
  const fail = () => { throw Error('Reviewed stable divider footprint changed'); };
  if (blueprint.schema !== 'mythwrought.building-pool.roadmap-1.v1' || blueprint.category !== 'stable' ||
      blueprint.architecturalIdentity?.plan !== 'stable' || !Array.isArray(pairs) || !pairs.length) fail();
  const unresolved = cell => cell?.asset === 'pack5:096' && cell.role === 'partition' &&
    cell.orientation === 'north' && cell.variant === undefined && cell.occupancy?.kind === 'unresolved';
  const at = new Map(blueprint.placements.map(cell => [cellKey(cell.at), cell]));
  const walk = new Set(blueprint.walkable.map(cellKey));
  const portals = new Set(blueprint.portals.map(cell => cellKey(cell.at)));
  const reserved = new Set((blueprint.footprintReservations ?? []).flatMap(row => row.extraCells.map(cellKey)));
  const claimed = new Set(), anchors = new Set(), covered = new Set();
  const variant = 'oak-stall-divider';
  const shape = resolveManualFivePackAsset('pack5:096', { orientation: 'north', variant });
  const placement = new Map(staticPlacements.map(cell => [cellKey(cell.at), cell]));
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some(cell =>
      !Array.isArray(cell) || cell.length !== 3 || !cell.every(Number.isSafeInteger))) fail();
    const [anchor, extension] = pair, keys = pair.map(cellKey);
    const occupied = new Set(shape.occupiedOffsets.map(offset => cellKey(anchor.map((n, axis) => n + offset[axis]))));
    if (occupied.size !== 2 || new Set(keys).size !== 2 || !keys.every(key => occupied.has(key))) fail();
    for (const point of pair) {
      const key = cellKey(point);
      const floor = at.get(cellKey([point[0], point[1] - 1, point[2]]));
      if (claimed.has(key) || walk.has(key) || portals.has(key) || reserved.has(key) || !unresolved(at.get(key)) ||
          !unresolved(placement.get(key)) || !['foundation', 'floor'].includes(floor?.role) ||
          (floor.occupancy?.kind !== 'full-cell' && floor.asset !== 'pack2:013')) fail();
      claimed.add(key);
    }
    anchors.add(cellKey(anchor));
    covered.add(cellKey(extension));
  }
  if (blueprint.placements.some(cell => cell.asset === 'pack5:096' && cell.role === 'partition' &&
      cell.variant === undefined && !claimed.has(cellKey(cell.at)))) fail();
  return staticPlacements.flatMap(cell => {
    const key = cellKey(cell.at);
    if (covered.has(key)) return [];
    return [anchors.has(key) ? { ...cell, variant } : cell];
  });
}

export function buildReviewedHearthOverlay(blueprint, sourceVersion, review, buildHearthsDoorSuccessor) {
  const fixture = review.fixtureOverlays?.[blueprint.id];
  if (fixture && fixture.sourceVersion !== sourceVersion) throw Error('Reviewed hearth fixture source changed');
  const doors = review.doorOverlays?.[blueprint.id];
  const received = fixture && !doors ? prepareHearthDoorFixtureInput(blueprint, fixture.overrides) : blueprint;
  const authored = doors || !blueprint.placements.some(cell => cell.role === 'door')
    ? { original: blueprint, staticPlacements: blueprint.placements, doors: doors ?? [] }
    : { ...buildHearthsDoorSuccessor(received), original: blueprint };
  if (!fixture) return authored;

  const staticPlacements = authored.staticPlacements.slice();
  for (const [index, patch] of fixture.overrides) {
    if (!staticPlacements[index]) throw Error('Reviewed hearth fixture position changed');
    staticPlacements[index] = { ...staticPlacements[index], ...patch };
  }
  return { ...authored, staticPlacements: fixture.dividerPairs === undefined ? staticPlacements :
    replayReviewedStableDividers(blueprint, staticPlacements, fixture.dividerPairs) };
}
