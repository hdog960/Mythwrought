/** Carry a proven room and interior route to another exact placement of its source. */
export function locateSettlementHomes(site, plots, templates) {
  const bySource = new Map(plots.map(plot => [plot.canonicalId, plot]));
  return templates.flatMap(template => {
    const plot = bySource.get(template.house);
    if (plot?.sourceVersion !== template.sourceVersion || plot.turns !== template.turns) return [];
    const translation = plot.origin.map((coordinate, axis) => coordinate - template.origin[axis]);
    const transfer = point => point.map((coordinate, axis) => coordinate + translation[axis]);
    return [{ ...template, id: site + ':' + template.house + ':' + template.room,
      origin: plot.origin, bed: transfer(template.bed), route: template.route.map(transfer) }];
  });
}
