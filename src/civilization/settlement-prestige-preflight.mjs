import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { allowsNewAlphaBuilding } from './alpha-building-scope.mjs';
import { settlementEarthworksDigest } from './settlement-earthworks.mjs';
import { inSettlementSiteRegion, previewSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { prepareHillsideReceiver } from './settlement-hillside.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { connectorRoadPointLimit, createPrestigeRoadPlanner, endpointConflict, point, prepareRoad } from './prestige-road-detour.mjs';
import { scoutCatalogFooting } from './prestige-footing-scout.mjs';
import { prestigeProposalKind } from './settlement-prestige.mjs';
import { readSettlementPlotBearing, settlementBiomeAt, settlementCellProtected } from './site-discovery.mjs';
import { isSettlementSizeEligible } from './settlement-catalog-offer.mjs';
import { scanHearthPlot } from './village-plot.mjs';

const digest = /^[a-f0-9]{64}$/;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha = value => settlementEarthworksDigest(JSON.stringify(value));
const column = ([x, , z]) => x + ',' + z;
const inside = ([x, , z], { min, max }) => x >= min[0] && x < max[0] && z >= min[2] && z < max[2];

function scanReviewedTurn(world, site, entry, catalog, parcel, turns, reservedAt) {
  const { origin } = parcel.pose;
  const [x, y, z] = origin;
  const [width, , depth] = entry.placement.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const candidatePose = { origin, turns };
  const { at: [dx, , dz], facing } = entry.placement.entrances[0];
  const [ex, ez] = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[facing];
  const recessed = dx + ex >= 0 && dx + ex < width && dz + ez >= 0 && dz + ez < depth;
  const search = scanHearthPlot(world, site, entry.placement,
    (_contract, pose, terrain) => catalog.planPlacement(entry.canonicalId,
      { ...pose, version: entry.sourceVersion, settlement: site.classification }, terrain), site.classification, {
      centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], radius: 1, stride: 1,
      screenFoundation: (px, pz, direction) => px !== x || pz !== z || direction !== turns ? 'unreviewed-pose' : null,
      isReserved: (px,pz) => reservedAt(px, y, pz) !== false,
      tradeApproach: !recessed,
      acceptPlacement: ({ plan, approachFill, approaches }) => same(plan.origin, origin) && plan.turns === turns &&
        !approachFill?.length && approaches[0]?.length >= 3,
    });
  let step = search.next();
  while (!step.done) step = search.next();
  if (!step.value.candidate) return { refusals: step.value.refusals };
  const { plan, approaches } = step.value.candidate;
  return { parcel: { ...parcel, pose: candidatePose, entrance: plan.entrances[0],
    approach: approaches[0], road: undefined, bounds: plan.bounds } };
}

function inspectRoad(world, site, parcel, inspection, reservedAt, contract) {
  const { road, roadAnchor } = parcel;
  const terminal = parcel.approach.at(-1);
  const route = Array.isArray(road?.route) ? road.route : [];
  const reversed = route.length > 0 && same(route.at(-1), terminal);
  const farEnd = road ? (reversed ? route[0] : route.at(-1)) : terminal;
  const conflicts = [];
  const startConflict = endpointConflict(world, site, terminal, same(terminal, roadAnchor), reservedAt);
  const endConflict = same(terminal, roadAnchor) ? null : endpointConflict(world, site, roadAnchor, true, reservedAt);
  if (startConflict) conflicts.push(startConflict);
  if (endConflict) conflicts.push(endConflict);
  if (!same(farEnd, roadAnchor)) conflicts.push({ kind: 'road-socket', reason: 'reviewed-road-anchor-mismatch', at: farEnd });
  if (road === undefined) return conflicts;
  if (!Array.isArray(road?.route) || road.route.length < 3 ||
      road.route.length > connectorRoadPointLimit(contract, parcel.approach) ||
      !road.route.every(point) || !reversed && !same(road.route[0], terminal) || !Array.isArray(road.cells) ||
      !road.cells.every(row => point(row?.at)))
    return [...conflicts, { kind: 'road', reason: 'invalid-reviewed-road-plan' }];
  if (new Set(road.route.map(column)).size !== road.route.length ||
      road.route.slice(1).some(([x,y,z], i) => Math.abs(x - road.route[i][0]) + Math.abs(z - road.route[i][2]) !== 1 ||
        Math.abs(y - road.route[i][1]) > 1))
    return [...conflicts, { kind: 'road', reason: 'disconnected-reviewed-road-plan' }];

  const bounds = inspection?.bounds;
  if (!bounds) return [...conflicts, { kind: 'road', reason: 'missing-verified-parcel-bounds' }];
  const routeFloors = new Map(road.route.map(([x, y, z]) => [column([x, y, z]), [x, y - 1, z]]));
  const inLot = at => inside(at, bounds);
  const projected = Object.assign(Object.create(world), previewSettlementEntranceCuts(world,
    new Set([...inspection.terrain.cuts.map(({ at }) => at), ...(inspection.temperateTree?.cells ?? [])]
      .map(at => worldKey(...at)))));
  const writes = new Set(road.cells.map(({ at }) => worldKey(...at)));
  for (const at of road.route) {
    const floor = routeFloors.get(column(at));
    const plannedWrite = writes.has(worldKey(...floor));
    if (!inSettlementSiteRegion(site, at[0], at[2]) || inLot(at) ||
        settlementBiomeAt(at[0], at[2], world.seed) !== site.biome) {
      conflicts.push({ kind: plannedWrite ? 'paving' : 'road-path', reason: 'road-outside-reviewed-corridor',
        at, ...(plannedWrite && { writeAt: floor }) });
      continue;
    }
    if (!plannedWrite) continue;
    const bearing = readSettlementPlotBearing(projected, at[0], at[2], site.biome);
    if (reservedAt(...floor) !== false || settlementCellProtected(world, ...floor)) {
      conflicts.push({ kind: 'paving', reason: 'protected-paving', at: floor, writeAt: floor });
    } else if (bearing?.topY !== floor[1] || bearing?.water) {
      conflicts.push({ kind: 'paving', reason: bearing?.water ? 'road-water' : 'unsupported-road-bearing', at: floor, writeAt: floor });
    }
  }
  const native = prepareRoad[site.classification](projected, { site, routes: [road.route], retainNaturalApproaches: true,
    reserved: (x, z) => {
      const floor = routeFloors.get(x + ',' + z);
      return !floor || inLot(floor) || reservedAt(...floor) !== false || settlementCellProtected(world, ...floor);
    } });
  if (native ? !same(native.cells, road.cells) : conflicts.length === 0)
    conflicts.push({ kind: 'road', reason: 'stock-road-plan-mismatch' });
  return conflicts;
}

// Read-only terrain check. Never escalate a neighbor's observedAt to a
// removal request or retry an explicit hint, accepted plan or other failure.
// The caller must still validate the actual road, entrance and before-image.
export function inspectPrestigeParcelTerrain(inputs) {
  const request = { ...inputs, prestige: true, preflight: true };
  const projected = prepareHillsideReceiver(request);
  const { site, world, temperateTreeAt, sharedYardEdge } = request;
  const first = projected.inspection?.conflicts[0];
  if (projected.ok || temperateTreeAt !== undefined || request.temperateTreeContacts !== undefined || sharedYardEdge !== undefined ||
      site?.classification !== 'village' || site.biome !== 'temperate' ||
      first?.kind !== 'cut' || !point(first.writeAt) || !same(first.at, first.writeAt)) return { projected };
  // Depth and budget can be charged before the stock source inspection.
  if (!(first.reason === 'protected-cut' && first.protection === 'district-feature' &&
      same(first.observedAt, first.writeAt)) &&
      !['prestige-cut-depth', 'hillside-cut-budget'].includes(first.reason)) return { projected };
  const material = world.get(...first.writeAt);
  if (material !== BLOCK.WOOD && material !== BLOCK.LEAVES) return { projected };
  // Exactly one retry of this pose. The ordinary transaction verifies the
  // transformed contact, complete seeded owner, water halo and all conflicts.
  // An additional tree or any other remaining conflict retains the refusal.
  const retried = prepareHillsideReceiver({ ...request, temperateTreeAt: first.writeAt });
  return retried.ok && retried.inspection?.temperateTree && retried.inspection.groundPlanComplete &&
    !retried.inspection.conflicts.length ? { projected, treeProjection: retried.inspection } : { projected };
}

/** Compare a finite list of owner-reviewed parcel/door/road options against the
 * same detached input. A result is a preflight, with no owner write capability.
 */
export async function preflightPrestigeParcels({ world, storage, site, catalog, original, beforeSha256,
  reviewedParcels, reservedAt, knownEmptyOwners, sharedYardEdge }) {
  const scope = { site: site?.id, seed: world?.seed, generator: world?.base?.generationProfile?.generator };
  const { canonicalId, sourceVersion } = original ?? {};
  const entry = catalog?.get(canonicalId);
  if (typeof reservedAt !== 'function' || typeof storage?.getItem !== 'function' || typeof scope.site !== 'string' ||
      !Number.isSafeInteger(scope.seed) || typeof scope.generator !== 'string' || !Object.hasOwn(prepareRoad, site.classification) ||
      !digest.test(beforeSha256 ?? '') || !Array.isArray(reviewedParcels) || reviewedParcels.length < 1 || reviewedParcels.length > 8 ||
      new Set(reviewedParcels.map(parcel => parcel?.id)).size !== reviewedParcels.length ||
      reviewedParcels.some(parcel => typeof parcel?.id !== 'string' || !parcel.id))
    return { ok: false, state: 'invalid-reviewed-parcels' };
  if (entry?.canonicalId !== canonicalId || entry?.sourceVersion !== sourceVersion || !entry?.placement ||
      !entry.settlements.includes(site.classification) || entry.biome !== site.biome ||
      !isSettlementSizeEligible(site.classification, entry.size) || !allowsNewAlphaBuilding(entry) ||
      entry.placement.entrances.length !== 1)
    return { ok: false, state: 'exact-placement-contract-required' };

  const readBefore = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true });
  const before = readBefore();
  const revision = createMobSourceRevision(world);
  const initialRevision = revision();
  const current = () => revision() === initialRevision && same(readBefore(), before);
  if (await sha(before) !== beforeSha256) return { ok: false, state: 'wrong-prestige-before-image' };
  const pack2 = world.pack2Snapshot();
  if (before.base[0] !== JSON.stringify(world.save()) ||
      (before.pack2[0] === null ? pack2.cells.length !== 0 : before.pack2[0] !== JSON.stringify(pack2)))
    return { ok: false, state: 'unsaved-prestige-before-image' };
  const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: site.classification, version: sourceVersion });
  if (!blueprint || await sha(blueprint) !== (entry.authenticatedPayloadSha256??sourceVersion)) return { ok: false, state: 'wrong-prestige-source' };
  if (!current()) return { ok: false, state: 'stale-prestige-before-image' };

  const candidates = [];
  let reviewRequest, requestStep;
  async function inspect(parcel, step) {
    const { id, pose, approach, road, roadAnchor, entrance } = parcel;
    const { projected, treeProjection } = inspectPrestigeParcelTerrain({ world, site, catalog, blueprint, canonicalId, pose, approach,
      deferredRoad: road, reservedAt, knownEmptyOwners,
      temperateTreeAt: parcel.temperateTreeAt, temperateTreeContacts: parcel.temperateTreeContacts,
      ...(sharedYardEdge !== undefined && { sharedYardEdge }) });
    let data = projected.inspection;
    if (!data) {
      const row = { id, step, state: 'refused', conflicts: [{ kind: 'placement', reason: projected.reason, at: projected.at }] };
      candidates.push(row);
      return row;
    }
    const checkRoad = inspection => inspectRoad(world, site, { road, roadAnchor, approach }, inspection, reservedAt, entry.placement);
    if (treeProjection && (entrance === undefined || same(entrance, treeProjection.entrance)) &&
        current() && !checkRoad(treeProjection).length) data = treeProjection;
    const roadConflicts = data === treeProjection ? [] : checkRoad(data);
    if (entrance !== undefined && !same(entrance, data.entrance))
      roadConflicts.push({ kind: 'entrance', reason: 'different-prestige-entrance' });
    const conflicts = Array.from(new Map([...data.conflicts, ...roadConflicts]
      .map(conflict => [JSON.stringify(conflict), conflict])).values());
    const writes = { cuts: data.terrain.cuts, foundation: data.terrain.foundation, pavers: Array.isArray(road?.cells) ? road.cells : [],
      mountCells: data.mountCells, ...(data.temperateTree && { temperateTree: data.temperateTree }) };
    const derivedApproachFill = data.derivedApproachFill;
    const recessLanding = data.recessLanding;
    const supportRows = writes.foundation.concat(derivedApproachFill ?? [], recessLanding?.rows ?? []);
    const foundationRanges = new Map(supportRows.map(row => [column([row.x, 0, row.z]), row]));
    const writeKeys = new Set([...writes.mountCells, ...writes.cuts.map(row => row.at),
      ...(data.temperateTree?.cells ?? []),
      ...writes.pavers.flatMap(row => point(row?.at) ? [row.at] : [])].map(at => worldKey(...at)));
    const neighbors = new Map();
    for (const { observedAt } of conflicts) {
      if (!observedAt) continue;
      const key = worldKey(...observedAt);
      const support = foundationRanges.get(column(observedAt));
      if (!writeKeys.has(key) && !(support && observedAt[1] >= support.fromY && observedAt[1] < support.toYExclusive))
        neighbors.set(key, observedAt);
    }
    const readOnly = { approach: data.readOnlyPath, road: road?.route ?? [], protectionNeighbors: [...neighbors.values()] };
    const earthworkCells = writes.cuts.length + (data.temperateTree?.cells.length ?? 0) + supportRows
      .reduce((count, row) => count + row.toYExclusive - row.fromY, 0);
    const editCount = earthworkCells + writes.pavers.length;
    const proposal = { kind: prestigeProposalKind, scope, beforeSha256, original: { canonicalId, sourceVersion },
      ...(data.temperateTree && (data.temperateTree.trees
        ? {temperateTreeContacts:data.temperateTree.trees.map(tree=>tree.at)}
        : {temperateTreeAt:data.temperateTree.at})),
      pose, approach, ...(data.entrance && { entrance: data.entrance }), ...(road && { road }), earthworks: data.terrain };
    // A reversed reviewed survey still needs the existing signed permit (10+ points).
    // Overlength connectors fail in the receiver before any review request.
    const ceilingOnly = conflicts.length === 1 && conflicts[0].reason === 'unverified-paving' &&
      road?.route?.length > 9 && data.groundPlanComplete;
    // A shorter alternate replaces only this parcel's own detour request.
    const shorter = step === 'detour' && requestStep === 'bend' && reviewRequest.parcelId === id &&
      road?.route?.length < reviewRequest.routePoints;
    if (ceilingOnly && (!reviewRequest || shorter)) {
      requestStep = step;
      reviewRequest = { kind: 'reviewed-paving-ceiling-request', parcelId: id, scope, beforeSha256,
        original: { canonicalId, sourceVersion }, pose, approachSha256: await sha(approach),
        roadAnchor, routePoints: road.route.length, surveySha256: await sha(road.route), paversSha256: await sha(road.cells) };
    }
    const row = { id, step, state: conflicts.length ? 'refused' : 'preflight-pass',
      ...(step === 'detour' && { roadAnchor }),
      bounds: data.bounds, fullGroundPlan: data.groundPlanComplete, conflicts, writes, readOnly, earthworkCells, editCount,
      // Read-only projection; never place these rows in a proposal or grant a road permit.
      ...(derivedApproachFill && { firstExteriorSupportAdvisory: {
        state: 'pending-native-receiver', rows: derivedApproachFill,
      } }),
      ...(recessLanding && { recessLandingAdvisory: {
        state: 'pending-native-receiver', ...recessLanding,
      } }),
      ...(!conflicts.length && { proposal }) };
    candidates.push(row);
    if (data.sharedYardEdge) row.sharedYardEdge = data.sharedYardEdge;
    return row;
  }

  // Every other conflict belongs to the lot, its doorway or its approach.
  const roadKinds = new Set(['road', 'road-path', 'road-socket', 'road-endpoint', 'paving']);
  const wantsBend = row => row.fullGroundPlan && row.conflicts.length &&
    row.conflicts.every(({ kind, reason }) => roadKinds.has(kind) || reason === 'missing-paved-socket');
  const noEarthworks = row => row.state === 'preflight-pass' && row.earthworkCells === 0;
  let planner;
  const roadDetours = [];
  async function detour(parcel, bounds, reviewedStep) {
    planner ??= createPrestigeRoadPlanner({ world, site, reservedAt, isCurrent: current });
    const trials = [];
    roadDetours.push({ id: parcel.id, step: reviewedStep, turns: parcel.pose.turns, trials });
    let planned = false;
    for (const { anchor, road } of planner.roads(parcel, bounds, trials, entry.placement)) {
      planned = true;
      const alternate = !same(anchor, parcel.roadAnchor);
      if (!alternate && same(road, parcel.road)) continue;
      const row = await inspect({ ...parcel, road, roadAnchor: anchor }, alternate ? 'detour' : reviewedStep);
      if (row.state === 'preflight-pass') return { planned, clear: noEarthworks(row) };
    }
    return { planned, clear: false };
  }
  for (const parcel of structuredClone(reviewedParcels)) {
    const direct = await inspect(parcel, 'reviewed');
    if (noEarthworks(direct)) break;
    if (wantsBend(direct) && (await detour(parcel, direct.bounds, 'bend')).clear) break;
    // Only try turns the parcel owner reviewed for this exact lot. Each trial
    // uses the same original and the stock scanner, with terrain adaptation off.
    let turned = false;
    const reviewedTurns = Array.isArray(parcel.reviewedTurns) ? parcel.reviewedTurns : [];
    for (const turns of entry.placement.orientations) {
      if (turns === parcel.pose?.turns || !point(parcel.pose?.origin) || !reviewedTurns.includes(turns)) continue;
      const trial = scanReviewedTurn(world, site, entry, catalog, parcel, turns, reservedAt);
      const rotated = trial.parcel;
      if (!rotated) {
        candidates.push({ id: parcel.id, step: 'rotation', turns, state: 'refused',
          conflicts: [{ kind: 'rotation', reason: 'stock-rotation-refused', stockRefusals: trial.refusals }] });
        continue;
      }
      let clear;
      if (same(rotated.approach.at(-1), parcel.roadAnchor)) clear = noEarthworks(await inspect(rotated, 'rotation'));
      else {
        const found = await detour(rotated, rotated.bounds, 'rotation');
        clear = found.clear;
        if (!found.planned) candidates.push({ id: parcel.id, step: 'rotation', turns, state: 'refused',
          conflicts: [{ kind: 'road', reason: 'rotation-road-unavailable' }] });
      }
      if (clear) { turned = true; break; }
    }
    if (turned) break;
  }
  // An opted-in parcel can offer a nearby footprint for review. It cannot
  // inherit the old lot's entrance, road, reservation or authority.
  const footing = [];
  if (!candidates.some(row => row.state === 'preflight-pass')) {
    const slots = reviewedParcels.filter(parcel => parcel.scoutFooting === true &&
      point(parcel.pose?.origin) && point(parcel.roadAnchor)).slice(0, 2);
    for (const parcel of slots) {
      const found = scoutCatalogFooting({ world, site, catalog, canonicalId, sourceVersion,
        notch: { blueprint, reservedAt, knownEmptyOwners: ['manual14','pack3','pack5'].filter(name =>
          before[name]?.length && before[name].every(cell => cell === null)) },
        parcel: { ...parcel, reviewedTurns: Array.isArray(parcel.reviewedTurns) ? parcel.reviewedTurns : [] },
        reservedAt: (x, z) => reservedAt(x, parcel.pose.origin[1], z) !== false,
        isCurrent: current,
      });
      const nearby = found.ok && !same(found.parcel.pose, parcel.pose);
      footing.push({
        parcelId: parcel.id, state: nearby ? 'needs-new-parcel-review' : found.ok ? 'original-pose' : found.state,
        ...(nearby && { suggestion: { ...found.parcel, approach: found.approach, entrance: found.entrance },
          foundationCells: found.fills, meetsTarget: found.meetsTarget }),
        ...(found.counts && { screened: found.counts.candidates, stockChecks: found.counts.stockChecks }),
      });
    }
  }
  if (!current()) return { ok: false, state: 'stale-prestige-before-image' };
  const ranked = candidates.filter(row => row.state === 'preflight-pass').sort((a, b) =>
    a.earthworkCells - b.earthworkCells || a.editCount - b.editCount);
  return { ok: ranked.length > 0, state: ranked.length ? 'reviewed-parcel-preflight' : 'no-reviewed-parcel',
    candidates, preferred: ranked[0]?.id, preferredStep: ranked[0]?.step, proposal: ranked[0]?.proposal,
    eligibleOrder: [...new Set(ranked.map(row => row.id))],
    ...(!ranked.length && reviewRequest && { reviewRequest }),
    ...(roadDetours.length && { roadDetours, roadSearch: planner.report() }),
    ...(footing.length && { footing }) };
}
