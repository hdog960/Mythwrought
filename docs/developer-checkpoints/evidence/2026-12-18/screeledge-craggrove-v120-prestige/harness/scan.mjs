// Stock-scanner parcel search for Screeledge at pristine v120 Craggrove, then the unchanged native Prestige mount for
// each candidate pose. Terrain adaptation off, no approach fill, no Earthworks permit. In-memory clones only.
// Usage: REPO=<prestige scratch> CANON=<canonical> node scan.mjs OUT.json
import { writeFile } from 'node:fs/promises';
import { assert, digest, imp, scope, canonicalId, sourceVersion, beforeSha256, review, reviewed, stockEntry,
  buildHearthsDoorSuccessor, clone, reservedAt } from './setup.mjs';
const [out] = process.argv.slice(2);
assert.ok(out);
const { scanHearthPlot } = await imp('src/civilization/village-plot.mjs');
const { inSettlementSiteRegion } = await imp('src/civilization/settlement-entrance-cuts.mjs');
const { readSettlementPlotBearing } = await imp('src/civilization/site-discovery.mjs');
const { prepareVillageRoad } = await imp('src/civilization/village-road.mjs');
const { preparePrestigeSettlement } = await imp('src/civilization/settlement-prestige.mjs');
const { buildReviewedHearthOverlay } = await imp('src/civilization/reviewed-hearth-overlay.mjs');
const hearth = bp => buildReviewedHearthOverlay(bp, sourceVersion, review, buildHearthsDoorSuccessor);
const contract = stockEntry.placement;
const c = clone();
const { world, site } = c;
const plan = (_contract, p, terrain) => reviewed.catalog.planPlacement(canonicalId,
  { ...p, version: sourceVersion, settlement: 'village' }, terrain);

// 1. Stock scanner over the site region, collecting every accepted pose with a natural approach and no fill.
const found = new Map();
const centers = [];
for (let dx = -40; dx <= 40; dx += 16) for (let dz = -40; dz <= 40; dz += 16) {
  const x = site.center[0] + dx, z = site.center[2] + dz;
  if (inSettlementSiteRegion(site, x, z)) centers.push([x, site.center[1], z]);
}
const scanStats = { centers: centers.length, attempts: 0, refusals: {} };
for (let i = 0; i < centers.length; i += 8) {
  const search = scanHearthPlot(world, site, contract, plan, 'village', {
    centers: centers.slice(i, i + 8), radius: 8, stride: 2, isReserved: () => false, tradeApproach: false,
    acceptPlacement: ({ plan: p, approachFill, approaches }) => {
      if (!approachFill?.length && approaches[0]?.length >= 3) {
        const key = JSON.stringify([p.origin, p.turns]);
        if (!found.has(key)) found.set(key, { pose: { origin: p.origin, turns: p.turns }, approach: approaches[0], entrance: p.entrances[0] });
      }
      return false;
    },
  });
  let step = search.next();
  while (!step.done) step = search.next();
  scanStats.attempts += step.value.attempts;
  for (const [k, n] of Object.entries(step.value.refusals)) scanStats.refusals[k] = (scanStats.refusals[k] ?? 0) + n;
}
assert.equal(digest(c.read()), beforeSha256);
console.log(JSON.stringify({ scanStats, candidates: found.size }));

// 2. A short stock road continuing from each approach terminal on natural dry bearing (straight, then either side).
function roadFor(candidate) {
  const { approach, pose } = candidate;
  const terminal = approach.at(-1), prior = approach.at(-2);
  const ahead = [terminal[0] - prior[0], terminal[2] - prior[2]];
  const [w, , d] = contract.dimensions, [fw, fd] = pose.turns % 2 ? [d, w] : [w, d];
  const [ox, , oz] = pose.origin;
  for (const [ax, az] of [ahead, [ahead[1], ahead[0]], [-ahead[1], -ahead[0]]]) {
    const route = [terminal];
    for (let k = 1; k <= 4; k++) {
      const x = terminal[0] + ax * k, z = terminal[2] + az * k;
      const b = readSettlementPlotBearing(world, x, z, site.biome);
      if (!b || b.water || Math.abs(b.topY + 1 - route.at(-1)[1]) > 1) break;
      route.push([x, b.topY + 1, z]);
    }
    if (route.length < 5) continue;
    const paved = prepareVillageRoad(world, { site, routes: [route], retainNaturalApproaches: true,
      reserved: (x, z) => x >= ox - 1 && x < ox + fw + 1 && z >= oz - 1 && z < oz + fd + 1 });
    if (paved) return { route, cells: paved.cells };
  }
}

// 3. Unchanged native Prestige mount per candidate (refusals never write; the clone is checked after each).
const rows = [];
for (const candidate of [...found.values()].slice(0, Number(process.env.LIMIT ?? 99))) {
  const road = roadFor(candidate);
  const row = { pose: candidate.pose, approachLength: candidate.approach.length, road: road ? road.route.length : null };
  rows.push(row);
  if (!road) { row.state = 'no-natural-road'; continue; }
  const same = p => JSON.stringify(p.origin) === JSON.stringify(candidate.pose.origin) && p.turns === candidate.pose.turns;
  const detached = Object.freeze({ get: id => id === canonicalId ? stockEntry : null, query: () => [],
    loadBlueprint: async (id, o = {}) => id === canonicalId && o.settlement === 'village' && o.version === sourceVersion
      ? reviewed.catalog.loadBlueprint(id, o) : null,
    planPlacement: (id, p, terrain) => id === canonicalId && p.settlement === 'village' && p.version === sourceVersion && same(p)
      ? reviewed.catalog.planPlacement(id, p, terrain) : null });
  const proposal = { kind: 'mythwrought.settlement-prestige.v1', scope, beforeSha256, original: { canonicalId, sourceVersion },
    pose: candidate.pose, approach: candidate.approach, road };
  const fresh = clone();
  const placed = await preparePrestigeSettlement({ world: fresh.world, storage: fresh.port, site: fresh.site, catalog: detached,
    proposal, reservedAt: reservedAt(fresh.world), buildHearthsDoorSuccessor: hearth });
  Object.assign(row, { state: placed.ok ? 'mounted' : placed.state, reason: placed.reason ?? null, at: placed.at ?? null,
    lane: placed.lane ?? null });
  if (placed.ok) {
    const p = JSON.parse(placed.planBytes);
    Object.assign(row, { planSha256: placed.planSha256, cuts: p.cuts.length,
      foundationCells: p.foundation.reduce((n, r) => n + r.toYExclusive - r.fromY, 0), proposal });
  }
  console.log(JSON.stringify([row.pose, row.state, row.reason, row.cuts ?? null, row.foundationCells ?? null]));
}
await writeFile(out, JSON.stringify({ scope, beforeSha256, scanStats, rows }, null, 1) + '\n', { flag: 'wx' });
