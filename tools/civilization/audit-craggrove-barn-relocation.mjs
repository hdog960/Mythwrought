import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
const [builder, output, earlier, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Supply the pinned Builder checkout, fresh output and optionally its preceding control');
const root = new URL('../../', import.meta.url);
const project = path => import(new URL(path, root));
const [stage, worldPort, bridge, terrain, materializer, placement, roofModule, scanModule, roadModule, catalogModule, sources] = await Promise.all([
  'src/civilization/placement-stage.mjs', 'tools/civilization/village-plot-replay.mjs', 'src/manual-biomes/m2-runtime-bridge.mjs',
  'src/civilization/site-discovery.mjs', 'src/civilization/settlement-materializer.mjs', 'src/civilization/village-plot.mjs',
  'src/civilization/hearth-materializer.mjs', 'src/civilization/settlement-foundation-centers.mjs',
  'src/civilization/village-connection.mjs', 'src/civilization/ordinary-desert-production.mjs', 'tools/civilization/pinned-builder-sources.mjs',
].map(project));
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
const prior = earlier && JSON.parse(await readFile(earlier));
const [footings, cuts] = await Promise.all([
  project('src/civilization/settlement-footing-fills.mjs'), project('src/civilization/settlement-footprint-cuts.mjs'),
]);
const sha = raw => createHash('sha256').update(raw).digest('hex');
const evidence = name => new URL('docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/' + name, root);
const [pairBytes, heldBytes, bathBytes] = await Promise.all([
  readFile(evidence('native-stage-pair.json.gz')), readFile(evidence('craggrove-private-disjoint-scope.json')),
  readFile(evidence('scoped-owner-original-intrinsic.json.gz')),
]);
assert.equal(sha(pairBytes), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
assert.equal(sha(bathBytes), 'f65ffd204ef524eabd45a3771bc8609632b33f02a128292115d4070c39313e39');
const pair = JSON.parse(gunzipSync(pairBytes)), held = JSON.parse(heldBytes).plannedDisjointLots;
const scopedBath = JSON.parse(gunzipSync(bathBytes)).results.find(row => row.canonicalId === 'r1:bathhouse:mountain:small:001');
const original = await sources.openPinnedBuilderSources(builder);
const provenance = original.sources.get(scopedBath.canonicalId);
assert.equal(provenance.version, scopedBath.sourceVersion);
assert.equal(original.git('rev-parse', original.builderHead + ':' + provenance.sourcePath), scopedBath.producer.blob);
const scope = stage.villagePlacementStageScope(pair.placement);
const signed = stage.openVillagePlacementStage(pair.placement, scope).stage;
const storage = worldPort.storageForVillageImage(scope.seed, signed.before);
const { world, source } = bridge.openM2World(storage, bridge.planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
materializer.mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const site = terrain.discoverProceduralSettlementSite(world, 9, 8);
assert.equal(site.id, scope.site);
const initial = JSON.stringify([world.save(), world.pack2Snapshot()]);
const assets = new URL('assets/civilization/', root), assetLocation = new URL('http://localhost/assets/civilization/');
const production = await catalogModule.openOrdinaryDesertProduction({
  assets: assetLocation, async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice(assetLocation.pathname.length), assets)));
  },
});
const roof = roofModule.createHearthRoofScreen(production.catalog, production.buildHearthsDoorSuccessor);
const heights = new Map();
function bearing(x, z) {
  const key = x + ',' + z;
  if (!heights.has(key)) heights.set(key, terrain.settlementBiomeAt(x, z, scope.seed) === site.biome ?
    terrain.readSettlementPlotBearing(world, x, z, site.biome) : null);
  return heights.get(key);
}
const inside = (x, z) => terrain.settlementRegionContains(9, 8, x, z);
const isReserved = candidates => (x, z) => !inside(x, z) || candidates.some(({ reserve }) => reserve(x, z));
const entries = new Map();
async function owner(id) {
  if (entries.has(id)) return entries.get(id);
  const originalEntry = production.catalog.get(id);
  let result;
  if (id === scopedBath.canonicalId) result = {
    contract: createPlacementContract(scopedBath.placement), plan: planBuildingPlacement,
    screenPose: undefined, supportApproach: false, tradeApproach: true,
  };
  else {
    assert.ok(originalEntry?.sourceVersion);
    await roof.preparePlot(originalEntry, site);
    const contract = originalEntry.placement;
    const plan = (_contract, pose, terrain) => production.catalog.planPlacement(id, { ...pose,
      settlement: 'village', version: originalEntry.sourceVersion }, terrain);
    const supportApproach = originalEntry.category === 'house' || originalEntry.category === 'stable';
    result = { contract, plan, screenPose: pose => roof.screenPose(originalEntry, pose), supportApproach, tradeApproach: !supportApproach };
  }
  entries.set(id, result);
  return result;
}
function exact(authored, x, z, turns, reserved, { cut = false, observe } = {}) {
  const { contract, plan, screenPose, supportApproach, tradeApproach } = authored;
  const [width, , depth] = contract.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return placement.surveyHearthVillagePlot(world, site, contract, plan, {
    centers: [[x + Math.floor(w / 2), 17, z + Math.floor(d / 2)]], radius: 1, stride: 1,
    isReserved: reserved, bearingColumnAt: bearing, screenPose, supportApproach, tradeApproach,
    detourApproach: supportApproach, adaptFootprintTerrain: cut,
    adaptFootingTerrain: cut && authored.contract.canonicalId === 'r1:farm-barn:mountain:small:001',
    ...(cut && authored.contract.canonicalId === 'r1:farm-barn:mountain:small:001' && { maxFootprintCuts: 2 }),
    screenFoundation: (a, b, t) => a === x && b === z && t === turns ? undefined : 'different-pose',
    ...(observe && { acceptPlacement: observe }),
  });
}
const originalPlans = [];
for (const lot of held) {
  const authored = await owner(lot.canonicalId);
  assert.equal(authored.contract.sourceVersion, lot.sourceVersion);
  const { origin: [x, , z], turns } = lot;
  const check = exact(authored, x, z, turns, (x, z) => !inside(x, z));
  originalPlans.push({ lot, candidate: check.candidate, refusals: check.refusals,
    reserve: check.candidate && placement.hearthPlotReservation(check.candidate) });
}
const result = { scope, input: { historicalPair: sha(pairBytes), heldLots: sha(heldBytes), privateBathSource: sha(bathBytes) },
  catalog: production.qualifiedVersions, originalPlans: originalPlans.map(({ lot, candidate, refusals }) =>
    ({ lot, origin: candidate?.plan.origin, approaches: candidate?.approaches, refusals })), newBarns: [], additionalHomes: [] };
const barn = held.find(lot => lot.canonicalId === 'r1:farm-barn:mountain:small:001');
const cottage = held.find(lot => lot.canonicalId === 'r1:house:mountain:small:001');
const validBaseline = originalPlans.every(({ lot, candidate }) =>
  candidate && candidate.plan.origin.every((n, axis) => n === lot.origin[axis]));
if (validBaseline) {
  const fixed = originalPlans.filter(({ lot }) => lot !== barn && lot !== cottage);
  const newHome = exact(await owner(cottage.canonicalId), 7350, 6460, cottage.turns, isReserved(fixed), { cut: true });
  result.relocatedCottage = newHome.candidate ? {
    origin: newHome.candidate.plan.origin, cuts: newHome.candidate.footprintCuts,
    approaches: newHome.candidate.approaches,
  } : { refusals: newHome.refusals, authoredHoldNames: fixed.map(({ lot }) => lot.canonicalId) };
  if (newHome.candidate) {
    const kept = [...fixed, { candidate: newHome.candidate, reserve: placement.hearthPlotReservation(newHome.candidate) }];
    const fixedReservation = isReserved(kept);
    const sectors = [[7332, 6398, 7357, 6440], [7332, 6520, 7368, 6564], [7350, 6605, 7377, 6635]];
    const barnEntry = await owner(barn.canonicalId);
    const barnRoad = candidate => {
      const start = candidate.approaches[0].at(-1);
      const nextReservation = placement.hearthPlotReservation(candidate);
      const reserved = (x, z) => fixedReservation(x, z) || nextReservation(x, z);
      const roads = kept.map(({ candidate }) => candidate.approaches[0].at(-1))
        .sort((a, b) => Math.hypot(a[0] - start[0], a[2] - start[2]) - Math.hypot(b[0] - start[0], b[2] - start[2]));
      for (const end of roads.slice(0, 2)) {
        const link = roadModule.findVillageConnection(world, site, start, end, reserved);
        if (link?.forward.ok && link.reverse.ok) return link.route;
      }
      return null;
    };
    for (const sector of sectors) {
      const screened = scanModule.scanFoundationBearingWindow(world, site, barnEntry.contract, sector,
        { turns: barn.turns, isReserved: fixedReservation });
      const ordered = screened.eligible.sort((a, b) =>
        Math.hypot(a[0] - barn.origin[0], a[1] - barn.origin[2]) - Math.hypot(b[0] - barn.origin[0], b[1] - barn.origin[2]));
      const envelope = [];
      if (prior) {
        assert.deepEqual([prior.scope, prior.input], [scope, result.input]);
        const shape = barnEntry.contract;
        const [width, , depth] = shape.dimensions;
        const margin = shape.setbacks;
        const remainingCuts = cuts.maxSettlementFootprintCuts - newHome.candidate.footprintCuts.length;
        assert.equal(remainingCuts, 2);
        const firstExact = prior.newBarns.find(row => row.sector.join() === sector.join()).exact;
        const alreadyRefused = new Set(firstExact.map(({ origin }) => origin.join(',')));
        for (const [x, z] of ordered) {
          let highest = -Infinity, border = -Infinity, clean = true;
          for (let pz = z - margin; pz < z + depth + margin && clean; pz++) {
            for (let px = x - margin; px < x + width + margin; px++) {
              const column = bearing(px, pz);
              if (!column || column.water) { clean = false; break; }
              highest = Math.max(highest, column.topY);
              if (px < x || pz < z || px >= x + width || pz >= z + depth)
                border = Math.max(border, column.topY);
            }
          }
          if (!clean) {
            envelope.push({ origin: [x, z], reason: 'source-bearing-unavailable' });
            continue;
          }
          const pose = { origin: [x, highest + 1, z], turns: barn.turns };
          const contacts = footings.settlementFootingContacts(shape, pose);
          const lows = contacts.map(([px, pz]) => bearing(px, pz).topY);
          const gap = highest - Math.min(...lows);
          const reserve = (px, _y, pz) => fixedReservation(px, pz);
          const needed = gap - shape.maxFoundationDepth;
          const observed = { origin: [x, z], minY: Math.min(...lows), highest, maxFoundationDepth: shape.maxFoundationDepth };
          if (!alreadyRefused.has([x, z].join(',')) && needed <= 0) observed.natural = true;
          if (needed <= 1) {
            const fill = footings.planBoundedFootingFill(world, site, shape, contacts, highest + 1, { reservedAt: reserve });
            observed.fill = fill.ok ? { cells: fill.fills.length } : { refused: fill.reason };
          }
          // Two levels at most can be cleared and one level may be filled beneath an original contact.
          if (needed <= 3 && highest > border) {
            observed.cuts = [];
            for (const drop of [1, 2]) {
              const level = highest + 1 - drop;
              const cut = cuts.planSettlementFootprintCuts(world, site, shape, { origin: [x, level, z], turns: barn.turns },
                { maxCuts: remainingCuts, reservedAt: reserve, bearingAt: bearing });
              if (!cut.ok) observed.cuts.push({ drop, refused: cut.reason });
              else {
                const mixed = footings.planBoundedFootingFill(world, site, shape, contacts, level,
                  { bearingWorld: cut.prepared, preparationCells: cut.cuts.length, reservedAt: reserve });
                observed.cuts.push({ drop, cuts: cut.cuts.length, ...(mixed.ok ? { footing: mixed.fills.length } : { refused: mixed.reason }) });
              }
            }
          }
          envelope.push(observed);
        }
      }
      const perturbed = envelope.filter(item => item.natural || item.fill?.cells || item.cuts?.some(cut => cut.footing !== undefined));
      const exactOrigins = prior ? perturbed.map(item => item.origin).slice(0, 12) : ordered.slice(0, 12);
      const row = { sector, attempted: screened.attempted, examined: screened.examinedColumns, eligibility: screened.eligible.length,
        refused: screened.refused, exact: [], ...(prior && { envelope }) };
      result.newBarns.push(row);
      for (const [x, z] of exactOrigins) {
        const attempt = exact(barnEntry, x, z, barn.turns, fixedReservation, { cut: Boolean(prior) });
        const candidate = attempt.candidate;
        const link = candidate && barnRoad(candidate);
        row.exact.push({ origin: [x, z], refusals: attempt.refusals, actual: candidate?.plan.origin, link });
        if (!candidate || !link) continue;
        const withBarn = isReserved([...kept, { reserve: placement.hearthPlotReservation(candidate) }]);
        for (const id of ['r1:house:mountain:medium:010', 'r1:house:mountain:small:012']) {
          const author = await owner(id);
          const turn = author.contract.orientations[0];
          // Test the cleared original barn/cottage corridor, not the prior four eastern windows.
          const lots = scanModule.scanFoundationBearingWindow(world, site, author.contract,
            [7357, 6472, 7376, 6500], { turns: turn, isReserved: withBarn });
          const homes = [];
          for (const [px, pz] of lots.eligible.slice(0, 12)) {
            const received = exact(author, px, pz, turn, withBarn, { cut: true });
            homes.push({ origin: [px, pz], refusals: received.refusals, accepted: received.candidate?.plan.origin });
          }
          result.additionalHomes.push({ id, candidateOrigins: lots.eligible.length, screened: lots.attempted,
            refused: lots.refused, homes });
        }
        break;
      }
      if (row.exact.some(item => item.link)) break;
    }
  }
}
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]), initial);
result.worldUnchanged = true;
await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result));
