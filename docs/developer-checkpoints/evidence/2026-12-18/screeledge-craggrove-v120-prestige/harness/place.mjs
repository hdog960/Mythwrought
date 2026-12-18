// Exact Prestige plan + native mount for one scanned pose on pristine v120 Craggrove; deterministic replay; preflight
// recorded as-is. In-memory clones only. Usage: REPO=… CANON=… node place.mjs SCAN.json X,Y,Z OUT_DIR
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { assert, sha, digest, imp, scope, canonicalId, sourceVersion, beforeSha256, review, reviewed, stockEntry,
  buildHearthsDoorSuccessor, clone, reservedAt } from './setup.mjs';
const [scanPath, originText, outDir] = process.argv.slice(2);
const scan = JSON.parse(await readFile(scanPath));
assert.equal(scan.beforeSha256, beforeSha256);
const origin = originText.split(',').map(Number);
const row = scan.rows.find(r => JSON.stringify(r.pose.origin) === JSON.stringify(origin) && r.state === 'mounted');
assert.ok(row, 'pose was not mounted in the scan');
const { proposal } = row;
const same = p => JSON.stringify(p.origin) === JSON.stringify(proposal.pose.origin) && p.turns === proposal.pose.turns;
const detached = Object.freeze({ get: id => id === canonicalId ? stockEntry : null, query: () => [],
  loadBlueprint: async (id, o = {}) => id === canonicalId && o.settlement === 'village' && o.version === sourceVersion
    ? reviewed.catalog.loadBlueprint(id, o) : null,
  planPlacement: (id, p, terrain) => id === canonicalId && p.settlement === 'village' && p.version === sourceVersion && same(p)
    ? reviewed.catalog.planPlacement(id, p, terrain) : null });
const { preparePrestigeSettlement } = await imp('src/civilization/settlement-prestige.mjs');
const { preflightPrestigeParcels } = await imp('src/civilization/settlement-prestige-preflight.mjs');
const { buildReviewedHearthOverlay } = await imp('src/civilization/reviewed-hearth-overlay.mjs');
const { consecutiveVillageRoadStages, openVillagePlacementStage } = await imp('src/civilization/placement-stage.mjs');
const hearth = bp => buildReviewedHearthOverlay(bp, sourceVersion, review, buildHearthsDoorSuccessor);
const report = { label: 'prestige (detached receiver + scoped Pack 3 owner adapter), developer-only', scope, beforeSha256,
  original: { canonicalId, sourceVersion, builderHead: review.builderHead }, proposal };

const a = clone();
const pre = await preflightPrestigeParcels({ world: a.world, storage: a.port, site: a.site, catalog: detached,
  original: { canonicalId, sourceVersion }, beforeSha256, reservedAt: reservedAt(a.world),
  reviewedParcels: [{ id: 'screeledge-craggrove', pose: proposal.pose, approach: proposal.approach, road: proposal.road,
    roadAnchor: proposal.road.route.at(-1) }] });
report.preflight = { state: pre.state, rows: pre.candidates.map(({ step, state, earthworkCells, conflicts }) =>
  ({ step, state, earthworkCells, conflicts: conflicts.map(({ kind, reason, at }) => ({ kind, reason, at })) })) };
assert.equal(digest(a.read()), beforeSha256);

const b = clone();
const placed = await preparePrestigeSettlement({ world: b.world, storage: b.port, site: b.site, catalog: detached, proposal,
  reservedAt: reservedAt(b.world), buildHearthsDoorSuccessor: hearth });
assert.ok(placed.ok, 'mount refused: ' + placed.state);
assert.equal(placed.planSha256, row.planSha256, 'plan differs from the scan');
assert.ok(consecutiveVillageRoadStages(placed.placement, placed.paving, scope));
const placement = openVillagePlacementStage(placed.placement, scope).stage;
assert.equal(digest(placement.before), beforeSha256, 'placement before is not the Prestige before-image');
const c = clone();
const replay = await preparePrestigeSettlement({ world: c.world, storage: c.port, site: c.site, catalog: detached, proposal,
  reservedAt: reservedAt(c.world), buildHearthsDoorSuccessor: hearth, expectedPlanBytes: placed.planBytes });
assert.ok(replay.ok && replay.planSha256 === placed.planSha256 && replay.placement === placed.placement && replay.paving === placed.paving);
const plan = JSON.parse(placed.planBytes);
// Only the planned cuts, footing and pavers change; everything else in the world save stays untouched.
const beforeEdits = JSON.parse(placement.before.base[0]).edits.length;
const pavedStage = openVillagePlacementStage(placed.paving, scope).stage;
report.placement = { planSha256: placed.planSha256, placementSha256: sha(placed.placement), pavingSha256: sha(placed.paving),
  pose: plan.pose, cuts: plan.cuts.length, foundationColumns: plan.foundation.length,
  foundationCells: plan.foundation.reduce((n, r) => n + r.toYExclusive - r.fromY, 0), volumeCells: plan.volumeCells,
  approach: plan.approaches[0], road: plan.road, approachFill: plan.approachFill ?? null, beforeEdits,
  stagedEdits: JSON.parse(pavedStage.staged.base[0]).edits.length, pavers: pavedStage.road.length,
  replay: 'identical plan, placement and paving bytes from an independent clone' };
await mkdir(outDir, { recursive: true });
await writeFile(outDir + '/plan.json', placed.planBytes, { flag: 'wx' });
await writeFile(outDir + '/stage-pair.json', JSON.stringify({ placement: placed.placement, paving: placed.paving }), { flag: 'wx' });
await writeFile(outDir + '/receiver-report.json', JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ preflight: report.preflight.state, conflicts: report.preflight.rows.map(r => [r.step, r.conflicts.map(x => x.reason).join('|')]),
  ...report.placement, approach: undefined, road: report.placement.road.route }));
