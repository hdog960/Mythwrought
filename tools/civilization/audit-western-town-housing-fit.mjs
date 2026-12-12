import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { discoverProceduralSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { rankFoundationCenters } from './foundation-survey-centers.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance } from './village-plot-replay.mjs';

const [builder, basePath, baseHousingPath, alternatePath, alternateHousingPath, ...extra] = process.argv.slice(2);
const relocate = extra[0] === '--relocate';
assert.ok(builder && basePath && baseHousingPath && alternatePath && alternateHousingPath && extra.length === Number(relocate),
  'Pass pinned Builder, the original town stage and its housing audit, and the alternate stage and housing audit. Add --relocate to scout fresh poses for those originals.');
const sha = raw => createHash('sha256').update(raw).digest('hex');
async function read(path) {
  const raw = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(raw) : raw);
}
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement },
  { createHearthFixtureContract }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }, base, baseHousing, alternate, alternateHousing] =
  await Promise.all([
    openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
    load('tools/building-pool/fixture-placement-contracts.mjs'),
    load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
    read(basePath), read(baseHousingPath), read(alternatePath), read(alternateHousingPath),
  ]);
const scope = villagePlacementStageScope(base.paved);
for (const [stage, housing] of [[base, baseHousing], [alternate, alternateHousing]]) {
  assert.equal(stage.layout, 'natural-desert-town');
  assert.equal(housing.settlement, 'town');
  assert.equal(housing.builderHead, builderHead);
  assert.deepEqual(housing.scope, scope);
  assert.equal(housing.placementSha256, sha(stage.placement));
  assert.equal(housing.pavedStageSha256, sha(stage.paved));
  assert.equal(housing.bidirectionalHomeRoutes, housing.authoredResidentialBeds);
}
const originalTown = openVillagePlacementStage(base.paved, scope).stage;
const alternateTown = openVillagePlacementStage(alternate.paved, scope).stage;
const originalIds = new Set(originalTown.plots.map(plot => plot.canonicalId));
const available = alternateHousing.homes.filter(({ canonicalId }) => !originalIds.has(canonicalId))
  .toSorted((a, b) => b.beds.length - a.beds.length || a.canonicalId.localeCompare(b.canonicalId, 'en'));
const [, , , rx, rz] = scope.site.split(':').map(Number);
const natural = new Pack2LiveWorld(new FourRegionWorld(scope.seed, fourRegionProfile(scope.seed, scope.generator)));
const site = discoverProceduralSettlementSite(natural, rx, rz);
assert.equal(site?.id, scope.site);
assert.equal(site.classification, 'town');
const homes = [];
for (const residence of available) {
  const { canonicalId, sourceVersion, beds } = residence;
  const plot = alternateTown.plots.find(row => row.canonicalId === canonicalId);
  assert.equal(plot?.sourceVersion, sourceVersion);
  const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
  const contract = fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
    sourceVersion, turns: 0, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
  });
  const overlay = blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
    { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
  assert.equal(overlay.staticPlacements.filter(cell => cell.role === 'furnishing' && cell.asset === 'pack5:082').length, beds.length);
  homes.push({ plot, contract, overlay, beds: beds.length });
}

const [target] = baseHousing.proposedTownResidentRange;
const originalRoad = originalTown.road.map(({ at: [x,y,z] }) => [x,y+1,z]);
const key = (x,z) => x+','+z;
const roadCells = new Set(originalRoad.map(([x,,z]) => key(x,z)));
const occupied = originalTown.plots.map(({ canonicalId, origin: [x,,z], turns }) => {
  const [width,,depth] = inherited.get(canonicalId).dimensions;
  const [w,d] = turns % 2 ? [depth,width] : [width,depth];
  return (px,pz) => px >= x && px < x+w && pz >= z && pz < z+d;
});
const proof = await inspectSavedVillageStage(base.paved, world => {
  const found = [], corridors = new Set(), foundationSamples = new Map();
  const observedBearing = new Map();
  const bearingColumnAt = (x, z) => {
    const coordinate = key(x, z);
    if (!observedBearing.has(coordinate)) {
      if (observedBearing.size >= 65536) observedBearing.clear();
      observedBearing.set(coordinate, readSettlementBearingColumn(world, x, z));
    }
    return observedBearing.get(coordinate);
  };
  const reserved = (x,z) => roadCells.has(key(x,z)) || corridors.has(key(x,z)) || occupied.some(covers => covers(x,z));
  let retainedBeds = baseHousing.authoredResidentialBeds;
  for (const { plot, contract, overlay, beds } of homes) {
    const { origin: [x,y,z], turns } = plot;
    const [width,,depth] = contract.dimensions;
    const [w,d] = turns % 2 ? [depth,width] : [width,depth];
    const originalCenter = [x+Math.floor(w/2),y,z+Math.floor(d/2)];
    const centers = relocate ? rankFoundationCenters(world, site, contract, foundationSamples,
      { reach: 220, isReserved: reserved, separation: 28, limit: 16 }) : [originalCenter];
    let joined = null, nativeFailure = null;
    const options = { radius: relocate ? 10 : 2, stride: 2, supportApproach: true, detourApproach: true,
      isReserved: reserved, bearingColumnAt,
      acceptPlacement(candidate) {
        if (!relocate && (candidate.plan.turns !== turns || !candidate.plan.origin.every((value, axis) => value === plot.origin[axis]))) return false;
        try {
          if (!probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing, reason => { nativeFailure = reason; })) return false;
        } catch (error) {
          if (!['House approach is occupied','House foundation is occupied','House voxel is occupied',
                'Pack 3 physical chunk GPU budget exceeded'].includes(error.message)) throw error;
          nativeFailure = error.message;
          return false;
        }
        const endpoint = candidate.approaches[0].at(-1);
        const [x,,z] = endpoint;
        const distance = ([px,,pz]) => Math.abs(x-px)+Math.abs(z-pz);
        const own = hearthPlotReservation(candidate);
        for (const stop of originalRoad.toSorted((a,b) => distance(a)-distance(b)).slice(0,8)) {
          const connection = findVillageConnection(world, site, endpoint, stop,
            (x,z) => reserved(x,z) || own(x,z), { bearingColumnAt });
          if (connection?.forward.ok && connection.reverse.ok) {
            joined = connection.route;
            return true;
          }
        }
        nativeFailure = 'No connection to the original paving';
        return false;
      },
    };
    let candidate = null, attempts = 0;
    const refusals = {};
    for (let offset = 0; offset < centers.length && !candidate; offset += 8) {
      const batch = surveyHearthTownPlot(world, site, contract, planBuildingPlacement,
        { ...options, centers: centers.slice(offset, offset + 8) });
      candidate = batch.candidate;
      attempts += batch.attempts;
      for (const [reason, count] of Object.entries(batch.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
    }
    if (candidate) {
      occupied.push(hearthPlotReservation(candidate));
      for (const [x,,z] of joined.slice(1,-1)) corridors.add(key(x,z));
      retainedBeds += beds;
    }
    found.push({ ...plot, ...(relocate && candidate ? { origin: candidate.plan.origin, turns: candidate.plan.turns } : {}),
      authoredBeds: beds, ...(relocate ? { centers: centers.length } : {}), attempts, refusals,
      nativeFailure: candidate ? null : nativeFailure, connection: joined });
    console.error(plot.canonicalId, attempts, candidate ? 'connected to existing paving' : 'no connected pose');
    if (retainedBeds >= target || originalTown.plots.length + found.filter(row => row.connection).length >= 16) break;
  }
  return { candidates: found, priorBeds: baseHousing.authoredResidentialBeds, proposedBeds: retainedBeds, target };
});
console.log(JSON.stringify({ builderHead, scope, priorPlacementSha256: sha(base.placement), priorPavingSha256: sha(base.paved),
  alternatePlacementSha256: sha(alternate.placement), ...(relocate ? { relocatedHousingSearch: true } : {}),
  ...proof, sourceSavePreserved: true, productionAdmitted: false }, null, 2));
