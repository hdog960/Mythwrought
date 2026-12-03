/** Summarize the source coordinates shared by the legacy blueprint families. */
export function describePlacementSource(blueprint, allocation) {
  const baseFootprint = [];
  const foundations = [];
  const baseY = blueprint.envelope?.y ?? 0;
  function addBaseCell([x, y, z], role) {
    if (y !== baseY) return;
    const point = [x, z];
    baseFootprint.push(point);
    if (role === 'foundation') foundations.push(point);
  }
  for (const group of blueprint.modules ?? []) {
    for (const cell of group.cells) addBaseCell(cell, group.role);
  }
  for (const cell of blueprint.placements ?? blueprint.voxels ?? blueprint.cells ?? []) {
    addBaseCell(cell.at ?? [cell.x, cell.y, cell.z], cell.role ?? cell.kind);
  }

  const openings = blueprint.portals
    ? blueprint.portals.filter(portal => portal.from === 'outside' && portal.passable !== false)
    : (blueprint.openings ?? []).filter(opening =>
      allocation === 'roadmap-3b' || (opening.kind ?? opening.type) === 'entrance');
  const entrances = openings.map(opening => ({
    at: opening.at ? [...opening.at] : [opening.x, opening.y, opening.z],
    facing: opening.facing ?? null,
    width: opening.width ?? null,
    height: opening.height ?? opening.clearHeightCells ?? null,
    ...(opening.id ? { id: opening.id } : {}),
  }));
  return {
    baseFootprint,
    foundations,
    entrances,
    navigation: blueprint.navigation ?? blueprint.circulation ??
      (blueprint.walkable ? { walkable: blueprint.walkable, portals: blueprint.portals } : null),
    clearance: blueprint.clearances ?? null,
    terrain: blueprint.worldPlacement ?? blueprint.worldRegistration ?? null,
  };
}
