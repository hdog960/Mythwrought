import { maxBuildingConnectorSteps } from './prestige-road-detour.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroveGround } from './terrain-preparation-protection.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { inSettlementSiteRegion } from './settlement-entrance-cuts.mjs';
import { readSettlementPlotBearing, settlementBiomeAt } from './site-discovery.mjs';
import { createPlotClearanceCache, scanHearthPlot } from './village-plot.mjs';

const facings = ['north', 'east', 'south', 'west'];
const steps = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const hearthApproachReach = 6;
/** Stated defaults. targetFills is the "good enough" foundation edit count that ends a staged search. */
/** Column-read budgets scale with the prefab's own setback rectangle so a large original gets the same number of
 * neighbouring looks as a small one. */
export const prestigeFootingDefaults = Object.freeze({ doorRadius: 3, targetFills: 16, readsPerFootprint: 2.5, maxStockChecks: 3,
  alternateRadius: 8, alternateSockets: 4, maxCandidates: 160, rescue: false, rescueReadsPerFootprint: 8, rescueStockChecks: 4 });
const surfaceKindAt = (contract, biome) => biome === 'enchanted-forest' && contract.surfaceKinds.includes('enchanted') ? 'enchanted' : biome;

function oriented(x, z, width, depth, turns) {
  switch (turns) {
    case 1: return [depth - 1 - z, x];
    case 2: return [width - 1 - x, depth - 1 - z];
    case 3: return [z, width - 1 - x];
    default: return [x, z];
  }
}

function orientedDoor(contract, turns) {
  const [width, , depth] = contract.dimensions;
  const { at: [lx, ly, lz], facing } = contract.entrances[0];
  const [dx, dz] = oriented(lx, lz, width, depth, turns);
  return { dx, dy: ly, dz, facing: facings[(facings.indexOf(facing) + turns) % 4] };
}

// Inside the footprint only explicit exterior notches are eligible. Outside,
// keep the one-cell setback occupied by leaves only if no legal connector
// could reach it. Rotation preserves the cardinal distance from the door.
function exteriorNotches(contract, bp) {
  const [w,h,d] = contract.dimensions;
  const design = bp?.architecturalIdentity;
  const notches = design?.exteriorNotches === undefined ? [] : design.exteriorNotches;
  if (bp?.schema !== 'mythwrought.building-pool.roadmap-1.v1' || bp.id !== contract.canonicalId ||
      bp.biome !== 'temperate' || bp.footprint?.width !== w || bp.footprint.height !== h || bp.footprint.depth !== d ||
      !design || !Array.isArray(notches) || design.outdoorCourtyard ||
      !bp.placements?.length || !bp.walkable?.length || !Array.isArray(bp.footprintReservations) ||
      !Array.isArray(bp.rooms) || !Array.isArray(bp.portals) || contract.entrances.length !== 1) return null;
  const empty = new Set();
  const mark = ([x,,z]) => empty.delete(x + ',' + z);
  const entry = contract.entrances[0];
  const outside = bp.portals.filter(p => p.from === 'outside');
  if (contract.setbacks === 1 && entry.road === true && outside.length === 1 &&
      (design.sourceWings === undefined || Array.isArray(design.sourceWings)) &&
      outside[0].passable === true && outside[0].at?.join() === entry.at.join()) {
    const [ex,,ez] = entry.at;
    const consider = (a,b) => {
      if (Math.abs(a-ex)+Math.abs(b-ez) > maxBuildingConnectorSteps) empty.add(a+','+b);
    };
    for (let a=-1;a<=w;a++) { consider(a,-1); consider(a,d); }
    for (let b=0;b<d;b++) { consider(-1,b); consider(w,b); }
    for (const wing of design.sourceWings ?? []) {
      if (!Array.isArray(wing?.r) || wing.r.length !== 4 || !wing.r.every(Number.isSafeInteger)) return null;
      const [l,t,r,b] = wing.r;
      if (l<0 || t<0 || r>=w || b>=d || l>r || t>b) return null;
    }
  }
  if (!notches.length && !empty.size) return null;
  for (const rect of notches) {
    if (rect.length !== 4 || !rect.every(Number.isSafeInteger)) return null;
    const [l,t,r,b] = rect;
    if (l < 0 || t < 0 || r >= w || b >= d || r < l || b < t) return null;
    for (let x = l; x <= r; x++) for (let z = t; z <= b; z++) empty.add(x + ',' + z);
  }
  for (const [x,z] of contract.foundations) mark([x,0,z]);
  for (const {at} of bp.placements) mark(at);
  for (const at of bp.walkable) mark(at);
  for (const {anchor,extraCells} of bp.footprintReservations) { mark(anchor); extraCells.forEach(mark); }
  for (const {min,max} of bp.rooms)
    for (let x = min[0]; x < max[0]; x++) for (let z = min[2]; z < max[2]; z++) mark([x,0,z]);
  for (const {rect:[l,t,r,b]} of design.roofWings ?? [])
    for (let x=l; x<=r; x++) for (let z=t; z<=b; z++) mark([x,0,z]);
  for (const {at} of bp.portals) mark(at);
  const {at:[x,,z],facing} = contract.entrances[0], [dx,dz] = steps[facing];
  mark([x-dx,0,z-dz]);
  for (let a=x,b=z; a>=0 && a<w && b>=0 && b<d; a+=dx,b+=dz) mark([a,0,b]);
  return empty;
}

// Keep the shared memo strict. A notch in this pose could be a contact in
// the next one, and neither the road socket nor a fill can use this view.
function poseColumns(memo, world, contract, empty, options, origin, turns) {
  const [w,,d] = contract.dimensions, [x,,z] = origin;
  const rows = new Map();
  function column(px,pz) {
    const raw = memo.column(px,pz);
    if (raw.bearing || !raw.inRegion || !raw.kind) return raw;
    const [a,b] = oriented(px-x,pz-z,turns%2?d:w,turns%2?w:d,(4-turns)%4);
    if (!memo.current() || !empty.has(a+','+b)) return raw;
    const key = px+','+pz;
    if (!rows.has(key)) {
      const ground = observeGroveGround(world,px,pz,options);
      rows.set(key, ground ? { ...raw, bearing:ground } : raw);
    }
    return rows.get(key);
  }
  return { column, read:(px,pz)=>column(px,pz).bearing,
    // Only for the generated tree index. Never subtract a reservation
    // from the real plot, construction, paver or saved-owner readers.
    preservedSetback(px,pz) {
      const a=px-x, b=pz-z;
      return (a<0 || b<0 || a>=(turns%2?d:w) || b>=(turns%2?w:d)) &&
        memo.current() && !!column(px,pz).bearing?.leaves?.length && rows.has(px+','+pz);
    },
    clearance(cache) {
      return { clear:()=>cache.clear(), isColumnClear(px,pz,bottom,top) {
        const leaves = rows.get(px+','+pz)?.bearing?.leaves;
        if (!leaves) return cache.isColumnClear(px,pz,bottom,top);
        for (let y=bottom; y<top; y++) {
          if (leaves.includes(y) && memo.current() && world.get(px,y,pz) === BLOCK.LEAVES) continue;
          if (!cache.isColumnClear(px,pz,y,y+1)) return false;
        }
        return true;
      }};
    }
  };
}

/** One region, bearing and surface-kind read per column for one immutable source revision. A column outside the
 * site region is refused without a bearing read. */
export function createColumnBearingMemo(world, site, contract, read = readSettlementPlotBearing, notch) {
  const revision = createMobSourceRevision(world);
  const observed = revision();
  const columns = new Map();
  const kind = surfaceKindAt(contract, site.biome);
  const outside = Object.freeze({ inRegion: false, bearing: null, kind: false });
  let calls = 0;
  const column = (x, z) => {
    const key = (x + 1048576) * 2097152 + z + 1048576;
    let row = columns.get(key);
    if (!row) {
      if (!inSettlementSiteRegion(site, x, z)) row = outside;
      else {
        calls++;
        row = { inRegion: true, bearing: read(world, x, z, site.biome),
          kind: surfaceKindAt(contract, settlementBiomeAt(x, z, world.seed)) === kind };
      }
      columns.set(key, row);
    }
    return row;
  };
  const memo = {
    get calls() { return calls; },
    get unique() { return calls; },
    current: () => revision() === observed,
    column,
    read: (x, z) => column(x, z).bearing,
  };
  if (site.biome === 'temperate' && typeof notch?.reservedAt === 'function') {
    const empty = exteriorNotches(contract, notch.blueprint);
    if (empty?.size) memo.forPose = (origin, turns) => contract.orientations.includes(turns)
      ? poseColumns(memo, world, contract, empty, notch, origin, turns) : memo;
  }
  return memo;
}

/** Exact no-cut footing of one pose, in the same terms as the stock plot planner. */
export function screenPrestigeFooting(site, contract, origin, turns, memo, reservedAt) {
  memo = memo.forPose?.(origin, turns) ?? memo;
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const [x, , z] = origin;
  const margin = contract.setbacks;
  const contacts = contract.foundations.map(([lx, lz]) => {
    const [dx, dz] = oriented(lx, lz, width, depth, turns);
    return [x + dx, z + dz];
  });
  const check = (px, pz) => {
    const { inRegion, bearing, kind } = memo.column(px, pz);
    if (!inRegion) return 'outside-site-region';
    if (reservedAt(px, pz)) return 'plot-reserved';
    if (bearing?.water) return 'water';
    if (!bearing) return 'no-bearing';
    if (!kind) return 'plot-surface';
  };
  // Read the setback rectangle row by row, as the stock planner does, and stop at the first refused column.
  let highest = -Infinity;
  const visit = (px, pz) => {
    const reason = check(px, pz);
    if (!reason) highest = Math.max(highest, memo.read(px, pz).topY);
    return reason;
  };
  for (let pz = z - margin; pz < z + d + margin; pz++) for (let px = x - margin; px < x + w + margin; px++) {
    const reason = visit(px, pz);
    if (reason) return { reason, at: [px, pz] };
  }
  let fills = 0, low = Infinity, high = -Infinity;
  for (const [px, pz] of contacts) {
    const { topY } = memo.read(px, pz);
    const gap = highest - topY;
    if (gap > contract.maxFoundationDepth) return { reason: 'foundation-depth', at: [px, pz], gap };
    low = Math.min(low, topY);
    high = Math.max(high, topY);
    if (high - low > contract.maxSurfaceRise) return { reason: 'surface-rise', at: [px, pz] };
    fills += gap;
    if (fills > contract.maxFoundationCells) return { reason: 'foundation-budget', fills };
  }
  return { ok: true, baseY: highest + 1, fills, contacts: contacts.length };
}

/** Deterministic candidate poses: the original, then door-anchored offsets on approved turns grouped by ring,
 * then (only when asked) poses whose approach lands on another existing paver near the reviewed anchor. */
export function prestigeFootingCandidates(contract, parcel, memo, roadPaving, options = {}, includeSockets = true) {
  const { doorRadius, alternateRadius, alternateSockets, maxCandidates } = { ...prestigeFootingDefaults, ...options };
  const turnsAllowed = contract.orientations.filter(turns => !Array.isArray(parcel.reviewedTurns) ||
    turns === parcel.pose.turns || parcel.reviewedTurns.includes(turns));
  const original = orientedDoor(contract, parcel.pose.turns);
  const [ox, , oz] = parcel.pose.origin;
  const doorX = ox + original.dx, doorZ = oz + original.dz;
  const rows = [], keys = new Set();
  const add = (source, turns, dxDoor, dzDoor, cost, ring) => {
    const door = orientedDoor(contract, turns);
    const origin = [dxDoor - door.dx, parcel.pose.origin[1], dzDoor - door.dz];
    const key = origin[0] + ',' + origin[2] + ',' + turns;
    if (keys.has(key) || rows.length >= maxCandidates) return;
    keys.add(key);
    rows.push({ source, origin, turns, door: [dxDoor, dzDoor], facing: door.facing, cost, ring });
  };
  add('original', parcel.pose.turns, doorX, doorZ, 0, 0);
  const offsets = [];
  for (let dz = -doorRadius; dz <= doorRadius; dz++) for (let dx = -doorRadius; dx <= doorRadius; dx++) offsets.push([dx, dz]);
  const ring = ([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz));
  offsets.sort((a, b) => ring(a) - ring(b) || a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[1] - b[1] || a[0] - b[0]);
  const turnOrder = [parcel.pose.turns, ...turnsAllowed.filter(turns => turns !== parcel.pose.turns)];
  for (const [dx, dz] of offsets) for (const turns of turnOrder)
    add(turns === parcel.pose.turns ? 'near-door' : 'rotation', turns, doorX + dx, doorZ + dz,
      dx * dx + dz * dz + (turns === parcel.pose.turns ? 0 : 1), ring([dx, dz]));
  return includeSockets ? [...rows, ...prestigeSocketCandidates(contract, parcel, memo, roadPaving, options, keys)].slice(0, maxCandidates) : rows;
}

/** Another legitimate near-road parcel: an existing paver near the reviewed anchor receives the approach. */
export function prestigeSocketCandidates(contract, parcel, memo, roadPaving, options = {}, keys = new Set(), afford = () => true) {
  const { alternateRadius, alternateSockets } = { ...prestigeFootingDefaults, ...options };
  if (!Number.isSafeInteger(roadPaving)) return [];
  const turnsAllowed = contract.orientations.filter(turns => !Array.isArray(parcel.reviewedTurns) ||
    turns === parcel.pose.turns || parcel.reviewedTurns.includes(turns));
  const [ax, , az] = parcel.roadAnchor;
  const sockets = [];
  for (let dz = -alternateRadius; dz <= alternateRadius; dz++) for (let dx = -alternateRadius; dx <= alternateRadius; dx++) {
    if (dx === 0 && dz === 0) continue;
    if (!afford()) break;
    const bearing = memo.read(ax + dx, az + dz);
    if (bearing && !bearing.water && bearing.id === roadPaving) sockets.push([ax + dx, bearing.topY + 1, az + dz, dx * dx + dz * dz]);
  }
  sockets.sort((a, b) => a[3] - b[3] || a[2] - b[2] || a[0] - b[0]);
  const rows = [];
  for (const [sx, , sz, distance] of sockets.slice(0, alternateSockets)) for (const turns of turnsAllowed) {
    const door = orientedDoor(contract, turns);
    const [fx, fz] = steps[door.facing];
    const dxDoor = sx - fx * hearthApproachReach, dzDoor = sz - fz * hearthApproachReach;
    const origin = [dxDoor - door.dx, parcel.pose.origin[1], dzDoor - door.dz];
    const key = origin[0] + ',' + origin[2] + ',' + turns;
    if (keys.has(key)) continue;
    keys.add(key);
    rows.push({ source: 'road-socket', origin, turns, door: [dxDoor, dzDoor], facing: door.facing, cost: 100 + distance, ring: 'socket' });
  }
  return rows;
}

/** Bounded foundation-first discovery for one exact prefab; it writes nothing and claims no global optimum.
 * Default: a sound original goes straight to the stock check. A refused original searches door rings outward and
 * stops at the first stock-accepted pose within targetFills; when the fixed read or stock budget runs out it returns
 * the best stock-accepted pose found so far. rescue: true screens the whole bounded set and ranks by fills. */
export function scoutPrestigeFooting({ world, site, contract, parcel, planBuildingPlacement, reservedAt = () => false,
  roadPaving, connectRoad, notch, isCurrent = () => true, options = {} }) {
  const started = performance.now();
  if (!world || !site || !contract?.foundations?.length || contract.entrances?.length !== 1 ||
      !Array.isArray(parcel?.pose?.origin) || !contract.orientations.includes(parcel.pose.turns) ||
      !Array.isArray(parcel.roadAnchor) || typeof planBuildingPlacement !== 'function')
    return { ok: false, state: 'invalid-scout-input' };
  const opts = { ...prestigeFootingDefaults, ...options };
  const mode = opts.rescue ? 'rescue' : 'staged';
  const [fw, , fd] = contract.dimensions;
  const area = (fw + 2 * contract.setbacks) * (fd + 2 * contract.setbacks);
  const maxReads = Math.ceil(area * (opts.rescue ? opts.rescueReadsPerFootprint : opts.readsPerFootprint));
  const maxStock = opts.rescue ? opts.rescueStockChecks : opts.maxStockChecks;
  const memo = createColumnBearingMemo(world, site, contract, opts.read, notch);
  const current = () => memo.current() && isCurrent();
  const reasons = {}, refusals = [], stockRefusals = {};
  const sound = [];
  let screened = 0, stockChecks = 0, stockAttempts = 0, readBudgetSpent = false, stockBudgetSpent = false, best = null, stage = 'original';
  const count = (table, reason) => { table[reason] = (table[reason] ?? 0) + 1; };

  const screen = row => {
    screened++;
    const footing = screenPrestigeFooting(site, contract, row.origin, row.turns, memo, reservedAt);
    if (footing.ok) return sound.push({ ...row, baseY: footing.baseY, fills: footing.fills, checked: false }) && true;
    count(reasons, footing.reason);
    if (row.source === 'original' || refusals.length < 3)
      refusals.push({ source: row.source, origin: row.origin, turns: row.turns, reason: footing.reason, at: footing.at });
    return false;
  };
  const [width, , depth] = contract.dimensions;
  // One stock clearance cache for every exact-pose check on this revision, as one stock sweep shares its own.
  const clearance = createPlotClearanceCache(world);
  const stockCheck = row => {
    row.checked = true;
    stockChecks++;
    const [w, d] = row.turns % 2 ? [depth, width] : [width, depth];
    const [x, , z] = row.origin;
    const view = memo.forPose?.(row.origin, row.turns) ?? memo;
    const search = scanHearthPlot(world, site, contract, planBuildingPlacement, site.classification, {
      centers: [[x + Math.floor(w / 2), row.baseY, z + Math.floor(d / 2)]], radius: 1, stride: 1,
      bearingColumnAt: view.read, clearance: view.clearance?.(clearance) ?? clearance,
      isReserved: (px, pz) => reservedAt(px, pz),
      screenFoundation: (px, pz, turns) => px !== x || pz !== z || turns !== row.turns ? 'other-pose' : null,
      acceptPlacement: ({ plan, approaches }) => plan.origin[0] === x && plan.origin[2] === z && plan.turns === row.turns &&
        plan.origin[1] === row.baseY && approaches?.[0]?.length >= 3,
    });
    let step = search.next();
    while (!step.done) step = search.next();
    stockAttempts += step.value.attempts;
    if (!step.value.candidate) {
      for (const [reason, n] of Object.entries(step.value.refusals)) if (reason !== 'other-pose') stockRefusals[reason] = (stockRefusals[reason] ?? 0) + n;
      return null;
    }
    const candidate = step.value.candidate, plan = candidate.plan, approach = candidate.approaches[0];
    const road = typeof connectRoad === 'function' ? connectRoad({ ...row, plan, approach }) : { evaluated: false };
    if (road?.ok === false) {
      count(stockRefusals, 'road-' + (road.reason ?? 'unavailable'));
      return null;
    }
    return { row, plan, approach, road, candidate };
  };
  const better = (a, b) => !b || a.row.fills < b.row.fills || a.row.fills === b.row.fills && a.row.cost < b.row.cost;
  // Stock-check sound, unchecked poses in order of fewest fills, at or under a ceiling, within the stock budget.
  const shortlist = ceiling => {
    const pending = sound.filter(row => !row.checked && row.fills <= ceiling)
      .sort((a, b) => a.fills - b.fills || a.cost - b.cost || a.turns - b.turns || a.origin[2] - b.origin[2] || a.origin[0] - b.origin[0]);
    for (const row of pending) {
      if (best && row.fills >= best.row.fills) break;
      if (stockChecks >= maxStock) { stockBudgetSpent = true; break; }
      const accepted = stockCheck(row);
      if (!current()) return 'stale';
      if (accepted && better(accepted, best)) best = accepted;
      if (best && best.row.fills <= opts.targetFills) return 'target';
    }
  };
  const finish = state => {
    if (!current()) return { ok: false, state: 'stale-world' };
    const counts = { readBudget: maxReads, candidates: screened, footingRejected: screened - sound.length, footingSound: sound.length, stockChecks, stockAttempts,
      uniqueColumnReads: memo.unique, bearingCalls: memo.calls, milliseconds: Math.round((performance.now() - started) * 10) / 10 };
    const common = { mode, stage, budgetSpent: { reads: readBudgetSpent, stockChecks: stockBudgetSpent }, footingReasons: reasons, refusals, stockRefusals, counts, optimum: 'not-claimed' };
    if (!best) return { ok: false, state: sound.length ? 'no-stock-plot' : 'no-sound-footing', ...common };
    const { row, plan, approach, road, candidate } = best;
    return { ok: true, state, source: row.source, meetsTarget: row.fills <= opts.targetFills, targetFills: opts.targetFills,
      parcel: { id: parcel.id + ':' + row.source + ':' + row.origin.join(',') + ':' + row.turns,
        pose: { origin: [row.origin[0], row.baseY, row.origin[2]], turns: row.turns }, roadAnchor: parcel.roadAnchor },
      fills: row.fills, entrance: plan.entrances[0], approach, road, candidate, ...common };
  };

  const originalRow = prestigeFootingCandidates(contract, parcel, memo, roadPaving, { ...opts, doorRadius: 0 }, false)[0];
  const originalSound = screen(originalRow);
  if (originalSound && !opts.rescue) {
    // Keep a valid original fast: one footing screen and one stock check, exactly as first fit would.
    if (shortlist(Infinity) === 'stale') return { ok: false, state: 'stale-world' };
    if (best) return finish('footing-candidate');
  }
  const rows = prestigeFootingCandidates(contract, parcel, memo, roadPaving, opts, false).slice(1);
  const keys = new Set([originalRow, ...rows].map(row => row.origin[0] + ',' + row.origin[2] + ',' + row.turns));
  const sockets = () => originalSound ? [] : prestigeSocketCandidates(contract, parcel, memo, roadPaving, opts, keys,
    () => memo.unique < maxReads || (readBudgetSpent = true, false));
  if (opts.rescue) {
    stage = 'rescue';
    for (const row of [...rows, ...sockets()]) {
      if (memo.unique >= maxReads) { readBudgetSpent = true; break; }
      screen(row);
    }
    if (shortlist(Infinity) === 'stale') return { ok: false, state: 'stale-world' };
    return finish(best ? 'footing-candidate' : 'none');
  }
  const rings = [...new Set(rows.map(row => row.ring)), 'socket'];
  for (const ring of rings) {
    if (memo.unique >= maxReads) { readBudgetSpent = true; break; }
    stage = ring === 'socket' ? 'road-socket' : 'ring-' + ring;
    for (const row of ring === 'socket' ? sockets() : rows.filter(candidate => candidate.ring === ring)) {
      if (memo.unique >= maxReads) { readBudgetSpent = true; break; }
      screen(row);
    }
    const outcome = shortlist(opts.targetFills);
    if (outcome === 'stale') return { ok: false, state: 'stale-world' };
    if (outcome === 'target') return finish('footing-candidate');
    if (readBudgetSpent) break;
  }
  // Nothing met the target inside the budget: stock-check the lowest-fill sound poses left, within the stock
  // budget, and return the safest stock-accepted pose found so far. No optimum is claimed.
  if (shortlist(Infinity) === 'stale') return { ok: false, state: 'stale-world' };
  stage = 'best-so-far';
  return finish(best ? 'best-so-far' : 'none');
}

/** Shared entry point for any catalogued prefab: the exact contract and stock planner come from the catalog entry,
 * so no building has code of its own. The entry must match the requested version, settlement class and biome. */
export function scoutCatalogFooting({ world, site, catalog, canonicalId, sourceVersion, parcel, ...rest }) {
  const entry = catalog?.get?.(canonicalId);
  if (!entry?.placement || entry.sourceVersion !== sourceVersion || entry.biome !== site?.biome ||
      !entry.settlements?.includes(site.classification) || typeof catalog.planPlacement !== 'function')
    return { ok: false, state: 'exact-catalog-entry-required' };
  const planBuildingPlacement = (_contract, pose, terrain) =>
    catalog.planPlacement(canonicalId, { ...pose, settlement: site.classification, version: sourceVersion }, terrain);
  return { ...scoutPrestigeFooting({ world, site, contract: entry.placement, parcel, planBuildingPlacement, ...rest }),
    canonicalId, sourceVersion };
}
