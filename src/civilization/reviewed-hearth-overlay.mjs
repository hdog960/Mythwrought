export function buildReviewedHearthOverlay(blueprint, sourceVersion, review, buildHearthsDoorSuccessor) {
  const doors = review.doorOverlays?.[blueprint.id];
  const authored = doors || !blueprint.placements.some(cell => cell.role === 'door')
    ? { original: blueprint, staticPlacements: blueprint.placements, doors: doors ?? [] }
    : buildHearthsDoorSuccessor(blueprint);
  const fixture = review.fixtureOverlays?.[blueprint.id];
  if (!fixture) return authored;
  if (fixture.sourceVersion !== sourceVersion) throw Error('Reviewed hearth fixture source changed');

  const staticPlacements = authored.staticPlacements.slice();
  for (const [index, patch] of fixture.overrides) {
    if (!staticPlacements[index]) throw Error('Reviewed hearth fixture position changed');
    staticPlacements[index] = { ...staticPlacements[index], ...patch };
  }
  return { ...authored, staticPlacements };
}
