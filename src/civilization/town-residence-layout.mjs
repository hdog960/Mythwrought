import { readSettlementBearingColumn } from './site-discovery.mjs';
import { findVillageConnection } from './village-connection.mjs';
import { hearthPlotReservation, surveyHearthTownPlot } from './village-plot.mjs';
import { canStepFromPaving, prepareTownRoad } from './village-road.mjs';

const searchCenters = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, 2]];
const column = (x, z) => x + ',' + z;
const distance = ([x, , z], [otherX, , otherZ]) => Math.abs(x - otherX) + Math.abs(z - otherZ);

// Survey on the natural world with the original exact placement contracts.
// Catalog admission and canonical write ownership remain with the caller.
export function surveyTownResidenceLayout(world, site, contracts, planBuildingPlacement, { supportApproach = false, plotCenters } = {}) {
  if (site.classification !== 'town' || !Array.isArray(contracts) || contracts.length < 2 || contracts.length > 16 ||
      new Set(contracts.map(contract => contract.canonicalId)).size !== contracts.length)
    throw new TypeError('Expected a town and distinct residence contracts');
  const [cx, cy, cz] = site.center;
  const spacing = 2 ** Math.ceil(Math.log2(site.radius));
  const centers = searchCenters.map(([x, z]) => [cx + x * spacing, cy, cz + z * spacing]);
  const plots = [], links = [], surveys = [];
  const reservations = [];
  const road = new Set();
  const reservedPlot = (x, z) => reservations.some(check => check(x, z));
  const reserved = (x, z) => reservedPlot(x, z) || road.has(column(x, z));

  for (const contract of contracts) {
    let connection;
    const { candidate, attempts, refusals } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, {
      centers: plotCenters?.(contract) ?? centers, radius: spacing / 2, stride: 2, isReserved: reserved,
      supportApproach,
      acceptPlacement(plot) {
        if (!plots.length) return true;
        const own = hearthPlotReservation(plot);
        const end = plot.approaches[0].at(-1);
        const anchors = plots.map(entry => entry.approaches[0].at(-1))
          .sort((a, b) => distance(a, end) - distance(b, end));
        for (const start of anchors) {
          const blocked = (x, z) => reservedPlot(x, z) || own(x, z);
          const route = findTownPavingRoute(world, site, start, end, blocked);
          if (route) {
            connection = route;
            return true;
          }
        }
        return false;
      },
    });
    surveys.push({ canonicalId: contract.canonicalId, attempts, refusals });
    if (!candidate) return { ok: false, reason: 'no-connected-plot', centers, surveys };
    plots.push(candidate);
    reservations.push(hearthPlotReservation(candidate));
    if (connection) {
      links.push(connection);
      for (const [x, , z] of connection.route) road.add(column(x, z));
    }
  }
  return { ok: true, centers, plots, links, surveys };
}

export function findTownPavingRoute(world, site, start, end, reserved) {
  const endpoints = [start, end];
  const excludesUnwalkablePaving = (x, z) => {
    if (reserved(x, z)) return true;
    const nearby = endpoints.filter(end => distance([x, 0, z], end) === 1);
    if (!nearby.length) return false;
    const bearing = readSettlementBearingColumn(world, x, z);
    return !bearing || bearing.water || nearby.some(([, feet]) => !canStepFromPaving(bearing.topY + 1, feet));
  };
  const candidate = findVillageConnection(world, site, start, end, excludesUnwalkablePaving);
  return candidate?.forward.ok && candidate.reverse.ok &&
    prepareTownRoad(world, { site, route: candidate.route, reserved }) ? candidate : null;
}
