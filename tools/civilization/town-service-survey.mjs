import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, prepareHearthTownPlacement, prepareHearthVillagePlacement,
  surveyCityServicePlot, surveyHearthTownPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';

import { readBuilderBlob } from './pinned-builder-sources.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function openTownService({ builder, inherited, createPlacementContract }, id, version, settlement = 'town') {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await inherited.loadBlueprint(id, { settlement, version }), null);
  const original = readBuilderBlob(builder, 'HEAD', 'docs/building-pool/unified/' + fixture.testedSite.evidence);
  assert.equal(hash(original), fixture.testedSite.evidenceSha256);
  const native = JSON.parse(original).rows.find(row => row.canonicalId === id);
  assert.equal(native.replay.snapshotDigest, fixture.testedSite.snapshotSha256);
  const { traceTradeNavigation } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/trace-trade-navigation.mjs')));
  return { blueprint, contract: createPlacementContract(fixture.placement), traceTradeNavigation,
    expectedNavigation: native.replay.navigation.reachedPositions };
}

export const connectTownService = options => connectSettlementService(surveyHearthTownPlot, prepareHearthTownPlacement, options);
export const connectCityService = options => connectSettlementService(surveyCityServicePlot, prepareCityServicePlacement, options);
export const connectVillageService = options => connectSettlementService(surveyHearthVillagePlot, prepareHearthVillagePlacement, options);

export const hasDescendingApproaches = lanes =>
  lanes.every(lane => lane.every(([, feet], i) => !i || feet <= lane[i - 1][1]));

export function townServiceCenters(site, road) {
  const [x, y, z] = road[Math.floor(road.length / 2)];
  const spacing = site.radius * 2;
  const offsets = [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0], [-1, 1], [1, 1]];
  return offsets.map(([dx, dz]) => [x + dx * spacing, y, z + dz * spacing]);
}

function connectSettlementService(survey, prepare, { terrain, site, source, road, centers, isReserved, planBuildingPlacement,
  radius = 32, stride, reserveApproaches = false, anchors = road, acceptApproaches = () => true, acceptPlacement = () => true }) {
  const { contract } = source;
  let connections;
  const report = survey(terrain, site, contract, planBuildingPlacement, {
    radius, stride, centers, isReserved, tradeApproach: true,
    acceptPlacement(candidate) {
      const { plan: { bounds: { min, max } }, approaches } = candidate;
      if (!acceptApproaches(approaches)) return false;
      const ownReservation = reserveApproaches ? hearthPlotReservation(candidate) :
        (x, z) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];
      const links = [];
      for (const lane of approaches) {
        const end = lane.at(-1);
        const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
        let link;
        for (const point of anchors.toSorted((a, b) => distance(a) - distance(b)).slice(0, 6)) {
          const found = findVillageConnection(terrain, site, point, end,
            (x, z) => isReserved(x, z) || ownReservation(x, z));
          if (found?.forward.ok && found.reverse.ok) {
            link = { roadIndex: road.indexOf(point), route: found.route };
            break;
          }
        }
        if (!link) return false;
        links.push(link);
      }
      if (!acceptPlacement(candidate)) return false;
      connections = links;
      return true;
    },
  });
  const { candidate } = report;
  if (!candidate) return report;
  return { ...report, ...source, connections,
    prepare: getWorld => prepare(getWorld, site, contract, planBuildingPlacement, candidate,
      { isReserved, tradeApproach: true }) };
}
