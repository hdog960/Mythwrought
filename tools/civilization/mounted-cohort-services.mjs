/** Verify services on the already-opened native paved stage, as the stock receiver does. */
export function verifyMountedCohortServices(production, world, site, stage, surveyedPlots) {
  return production.verifyServices(world, site, stage.plots, surveyedPlots, { includeHomes: true, road: stage.road });
}
