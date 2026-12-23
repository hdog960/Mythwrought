import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { createPrestigeRoadPlanner, maxAlternateAnchors, maxRoadPoints, pavingProtection } from '../src/civilization/prestige-road-detour.mjs';
import { settlementEarthworksDigest } from '../src/civilization/settlement-earthworks.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { preflightPrestigeParcels } from '../src/civilization/settlement-prestige-preflight.mjs';
import { preparePrestigeSettlement, prestigeProposalKind } from '../src/civilization/settlement-prestige.mjs';
import { discoverProceduralSettlementSite } from '../src/civilization/site-discovery.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { paveVillageRoad, prepareVillageRoad } from '../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { at, bounds, cx, cz, feet, generator, lane, openPlain, openPreflight, openProduction, parcel, reservedAt, row, straight }
  from './helpers/prestige-road-fixture.mjs';

const start = at(0, 0), trunk = row(-12, 12, -4);
const planner = (fixture, options = {}) => createPrestigeRoadPlanner({ world: fixture.world, site: fixture.site,
  reservedAt, ...options });
const columns = route => new Set(route.map(([x, , z]) => [x - cx, z - cz].join()));
const timeless = ({ roadSearch, ...result }) => {
  if (!roadSearch) return result;
  const { milliseconds, ...counts } = roadSearch;
  assert.ok(milliseconds >= 0);
  return { ...result, roadSearch: counts };
};

async function preflight(t, options, reviewed) {
  const fixture = openPlain(options);
  const opened = await openPreflight(fixture, [reviewed]);
  const before = opened.image();
  const result = timeless(await preflightPrestigeParcels(opened.input));
  assert.equal(opened.image(), before, 'the detached before-image changed');
  assert.deepEqual(timeless(await preflightPrestigeParcels(opened.input)), result, 'replay differs');
  if (result.roadSearch) t.diagnostic(JSON.stringify({ trials: result.roadDetours.flatMap(({ trials }) => trials), ...result.roadSearch }));
  return { ...fixture, result };
}

// Pave a fresh copy of the same fixture and walk the finished cobble.
function walkPaved(options, road) {
  const { world } = openPlain(options);
  assert.ok(paveVillageRoad(world, road.cells));
  assert.deepEqual(verifyPavedVillageConnections(world, [road.route]), { ok: true });
}

test('a passing straight road keeps its exact reviewed plan and never opens a detour', async t => {
  for (const length of [2, 4, 8]) {
    const road = straight(length);
    const { result } = await preflight(t, { trunk: row(-12, 12, -length) }, parcel(at(0, -length),
      { road, reviewedRoadAnchors: [at(3, -length)] }));
    assert.equal(result.ok, true);
    assert.equal(result.preferredStep, 'reviewed');
    assert.deepEqual(result.proposal.road, road);
    assert.deepEqual(result.candidates.map(({ step, state }) => [step, state]), [['reviewed', 'preflight-pass']]);
    assert.equal(Object.hasOwn(result, 'roadDetours') || Object.hasOwn(result, 'roadSearch'), false);
  }
});

for (const kind of ['tree', 'landmark', 'cave', 'water', 'saved'])
  test('a direct road blocked by a protected ' + kind + ' reaches the same anchor by the shortest legal detour', async t => {
    const options = { [kind]: [[0, -2]], trunk };
    const { result } = await preflight(t, options, parcel(at(0, -4), { road: straight(4) }));
    assert.equal(result.candidates[0].state, 'refused');
    assert.equal(result.preferredStep, 'bend');
    const { approach, pose, road } = result.proposal;
    assert.deepEqual([approach, pose.turns], [lane, 0]);
    assert.deepEqual([road.route[0], road.route.at(-1)], [start, at(0, -4)]);
    assert.equal(road.route.length, 7, 'one blocked column costs exactly one step out and one back');
    assert.equal(columns(road.route).has('0,-2'), false);
    walkPaved(options, road);
  });

test('a graded detour keeps the stock single step in both directions', async t => {
  const options = { tree: row(-2, 2, -3), trunk: [[0, -6]], relief: (dx, dz) => dz <= -3 ? 1 : 0 };
  const { result } = await preflight(t, options, parcel(at(0, -6, feet + 1)));
  const [trial] = result.roadDetours[0].trials;
  assert.equal(trial.ok, true);
  const bend = result.candidates.find(({ step }) => step === 'bend');
  const { route } = bend.readOnly.road.length ? { route: bend.readOnly.road } : {};
  assert.ok(route.slice(1).every(([, y], i) => Math.abs(y - route[i][1]) <= 1));
  assert.ok(route.some(([, y]) => y === feet) && route.some(([, y]) => y === feet + 1));
  walkPaved(options, { route, cells: bend.writes.pavers });
});

test('a retained connector can detour beyond nine points without crossing protected columns', async t => {
  const options = { landmark: row(-4, 4, -2), trunk };
  const { result } = await preflight(t, options, parcel(at(0, -4), { road: straight(4) }));
  assert.equal(result.preferredStep, 'bend');
  assert.equal(result.reviewRequest, undefined);
  assert.equal(result.proposal.road.route.length, 15);
  for (const key of options.landmark) assert.ok(!columns(result.proposal.road.route).has(key.join()));
  walkPaved(options, result.proposal.road);
});

test('retain the original reviewed anchor when a legal longer bend now fits', async t => {
  const reviewed = (wall, anchors) => preflight(t, { landmark: row(-4, wall, -2), trunk },
    parcel(at(0, -4), { road: straight(4), reviewedRoadAnchors: anchors }));
  for (const width of [1, 3, 5]) {
    const { result } = await reviewed(width, [at(6, -4), at(4, -4)]);
    assert.equal(result.preferredStep, 'bend');
    assert.deepEqual(result.proposal.road.route.at(-1), at(0, -4));
    assert.equal(result.roadDetours[0].trials.length, 1);
  }
});

test('count the recessed porch, approach and every detour edge against 50 steps', async t => {
  // One porch step, three approach steps, 46 road edges. The unscoped
  // road planner retains its separate 45-point ceiling.
  assert.equal(maxRoadPoints, 45);
  const options = { trunk: [[0, -46]] };
  const { result } = await preflight(t, options, parcel(at(0, -46)));
  assert.equal(result.ok, true);
  assert.deepEqual(result.proposal.road, straight(46));
  walkPaved(options, result.proposal.road);
  const blocked = { landmark: [[0, -10]], trunk: [[0, -45]] };
  const bent = await preflight(t, blocked, parcel(at(0, -45)));
  assert.equal(bent.result.ok, false, 'the extra two bend edges must count');
  const tooFar = { trunk: [[0, -47]] };
  const refused = await preflight(t, tooFar, parcel(at(0, -47)));
  assert.equal(refused.result.ok, false);
  assert.equal(refused.result.roadDetours[0].trials[0].reason, 'road-beyond-bound');
  const reviewed = parcel(at(0, -47), { road: straight(47) });
  const opened = await openPreflight(openPlain(tooFar), [reviewed]);
  const before = opened.image();
  const denied = await receive(opened, reviewed);
  assert.equal(denied.state, 'connector-too-long');
  assert.equal(denied.placement, undefined);
  assert.equal(opened.image(), before);
});

test('a longer connector requires an intact retained anchor and a clear corridor', async t => {
  const distance = 36, reviewed = parcel(at(0, -distance), { road: straight(distance) });
  const absent = await openPreflight(openPlain(), [reviewed]);
  assert.equal((await receive(absent, reviewed)).state, 'unverified-paving');
  const options = { landmark: row(-40, 40, -18), trunk: [[0, -distance]] };
  const { result } = await preflight(t, options, reviewed);
  assert.equal(result.ok, false);
  assert.equal(result.proposal, undefined);
  assert.ok(result.candidates[0].conflicts.some(c => c.reason === 'protected-paving'));
});

test('an alternate reviewed anchor on the same road is used when the first cannot be reached', async t => {
  // The reviewed anchor itself sits against protected ground on every open side.
  const options = { landmark: [[-1, -3], [0, -3], [1, -3], [0, -5], [-1, -5], [1, -5]], trunk };
  const reviewed = parcel(at(0, -4), { road: straight(4), reviewedRoadAnchors: [at(5, -4), at(3, -4), at(-9, -4)] });
  const { result } = await preflight(t, options, reviewed);
  assert.equal(result.preferredStep, 'detour');
  const chosen = result.candidates.at(-1);
  assert.deepEqual(chosen.roadAnchor, at(3, -4));
  assert.equal(result.proposal.road.route.length, 8);
  assert.deepEqual(result.roadDetours[0].trials.map(({ anchor, ok }) => [anchor, ok]), [[at(0, -4), false], [at(3, -4), true]]);
  walkPaved(options, result.proposal.road);
});

test('alternates must be reviewed, paved and joined to the same road', async t => {
  const options = { landmark: [[-1, -3], [0, -3], [1, -3], [0, -5]], trunk: row(-1, 1, -4), spurs: [[4, -2]] };
  const refused = async (reviewedRoadAnchors, reasons) => {
    const { result } = await preflight(t, options, parcel(at(0, -4), { road: straight(4), reviewedRoadAnchors }));
    assert.equal(result.ok, false);
    const trials = result.roadDetours[0].trials;
    assert.deepEqual(trials.slice(1).map(({ reason }) => reason), reasons);
  };
  await refused(undefined, []);
  await refused([at(4, -2)], ['unproven-road-connection']);
  await refused([at(2, 0)], ['unproven-road-connection']);
  await refused(Array.from({ length: maxAlternateAnchors + 1 }, (_, i) => at(i - 1, -4)), ['invalid-reviewed-road-anchors']);
});

test('no safe detour refuses with a byte-identical before-image and no proposal', async t => {
  const enclosed = [[-1, 0], [1, 0], [0, -1]];
  for (const options of [{ landmark: enclosed, trunk }, { saved: enclosed, trunk },
    { water: row(-40, 40, -2), trunk }, { cave: row(-40, 40, -2), trunk }]) {
    const { result } = await preflight(t, options, parcel(at(0, -4), { road: straight(4), reviewedRoadAnchors: [at(3, -4), at(-3, -4)] }));
    assert.deepEqual([result.ok, result.state, result.proposal, result.reviewRequest],
      [false, 'no-reviewed-parcel', undefined, undefined]);
    assert.deepEqual(result.roadDetours[0].trials.map(({ reason }) => reason), Array(3).fill('no-legal-detour'));
  }
});

test('a blocked doorway never searches for a road or a different doorway', async t => {
  const { result } = await preflight(t, { landmark: [[0, 0]], trunk }, parcel(at(0, -4), { road: straight(4), reviewedRoadAnchors: [at(3, -4)] }));
  assert.equal(result.ok, false);
  assert.ok(result.candidates.every(({ step }) => step === 'reviewed'));
  assert.equal(result.roadSearch?.searches ?? 0, 0);
});

test('a named court floor that resembles natural stone is never paved by a detour', () => {
  const court = row(-3, 3, -2), fixture = openPlain({ court, trunk });
  const planned = planner(fixture);
  const road = planned.connect(start, at(0, -4), bounds, lane.slice(0, -1));
  assert.equal(road.ok, true);
  assert.equal(road.route.length, 13);
  const floor = new Set(court.map(String));
  assert.equal([...columns(road.route)].some(cell => floor.has(cell)), false);
  assert.equal(planned.report().searches, 2);
  const walled = planner(openPlain({ court: row(-40, 40, -2), trunk }));
  assert.equal(walled.connect(start, at(0, -4), bounds).reason, 'no-legal-detour');
});

test('a thin collision wider than the stock retry count still finds its native gap', () => {
  const fixture = openPlain({ trunk });
  // Between two cell rows, so every bearing center remains open.
  fixture.world.stagedNonblockCollision = ([x, y, z, maxX, maxY, maxZ]) =>
    x < cx + 5 && maxX > cx - 5 && y < feet + 2 && maxY > feet && z < cz - .98 && maxZ > cz - 1.02;
  const planned = planner(fixture);
  const road = planned.connect(start, at(0, -4), bounds);
  assert.equal(road.ok, true);
  assert.ok(verifyPavedVillageConnections(fixture.world, [road.route]).ok);
  assert.equal(planned.report().searches, 2);
});

test('the road bound, reuse within one revision and later edits are enforced', () => {
  const far = openPlain({ trunk: [[0, -maxRoadPoints]] });
  const distant = planner(far);
  far.resetReads();
  assert.equal(distant.connect(start, at(0, -maxRoadPoints), bounds).reason, 'road-beyond-bound');
  assert.equal(distant.report().columnReads, 0);

  const fixture = openPlain({ tree: [[0, -2]], trunk });
  const planned = planner(fixture);
  const first = planned.connect(start, at(0, -4), bounds);
  const { columnReads, ownerReads } = planned.report();
  assert.deepEqual(planned.connect(start, at(0, -4), bounds), first);
  assert.deepEqual([planned.report().columnReads, planned.report().ownerReads], [columnReads, ownerReads]);
  fixture.world.set(cx + 20, feet, cz + 20, 1);
  assert.equal(planned.connect(start, at(0, -4), bounds).reason, 'stale-road-revision');
  assert.deepEqual(planner(fixture).connect(start, at(0, -4), bounds), first);
  assert.equal(planner(fixture, { isCurrent: () => false }).connect(start, at(0, -4), bounds).reason, 'stale-road-revision');
});

const stockRoad = (fixture, route) => {
  const { cells } = prepareVillageRoad(fixture.world, { site: fixture.site, routes: [route], reserved: reservedAt, retainNaturalApproaches: true });
  return { route, cells };
};
const receive = ({ input, buildHearthsDoorSuccessor }, { pose, approach, road }) => preparePrestigeSettlement({ ...input,
  buildHearthsDoorSuccessor, proposal: { kind: prestigeProposalKind, beforeSha256: input.beforeSha256, original: input.original,
    scope: { site: input.site.id, seed: input.world.seed, generator }, pose, approach, road } });

for (const kind of ['court', 'shell'])
  test('a reviewed straight road never paves a standing ' + kind + ' floor', async t => {
    const options = { [kind]: [[0, -2]], trunk }, road = stockRoad(openPlain(options), straight(4).route);
    assert.equal(road.cells.length, 3, 'the stock planner alone would pave the floor');
    const reviewed = parcel(at(0, -4), { road });
    const { result } = await preflight(t, options, reviewed);
    const [direct, bend] = result.candidates;
    assert.deepEqual(direct.conflicts, [{ kind: 'paving', reason: 'protected-paving', at: at(0, -2, feet - 1),
      writeAt: at(0, -2, feet - 1), protection: 'district-feature', observedAt: at(0, -2, feet - 1) }]);
    assert.deepEqual([bend.step, bend.state, result.proposal.road.route.length], ['bend', 'preflight-pass', 7]);
    assert.equal(columns(result.proposal.road.route).has('0,-2'), false);
    walkPaved(options, result.proposal.road);

    // A proposal that skips the preflight meets the same rule in the receiver.
    const opened = await openPreflight(openPlain(options), [reviewed]), before = opened.image();
    const refused = await receive(opened, reviewed);
    assert.deepEqual([refused.ok, refused.state, refused.protection, refused.at],
      [false, 'protected-paving', 'district-feature', at(0, -2, feet - 1)]);
    assert.equal(opened.image(), before);
  });

test('a reviewed road across an unavoidable court refuses without a proposal or a write', async t => {
  const options = { court: row(-40, 40, -2), trunk }, road = stockRoad(openPlain(options), straight(4).route);
  const { result } = await preflight(t, options, parcel(at(0, -4), { road, reviewedRoadAnchors: [at(3, -4)] }));
  assert.deepEqual([result.ok, result.proposal, result.reviewRequest], [false, undefined, undefined]);
  assert.deepEqual(result.roadDetours[0].trials.map(({ reason }) => reason), ['no-legal-detour', 'no-legal-detour']);
});

test('a named feature that does not stand leaves a clean road byte-identical', async t => {
  const reviewed = parcel(at(0, -4), { road: straight(4) });
  const plain = await preflight(t, { trunk }, reviewed), named = await preflight(t, { absent: row(-1, 1, -2), trunk }, reviewed);
  assert.equal(plain.result.preferredStep, 'reviewed');
  assert.equal(JSON.stringify(named.result), JSON.stringify(plain.result));
});

test('crossing a court floor without paving it stays a read-only traversal', async t => {
  // Paving the first lower step would exceed the stock step, so it stays natural.
  const options = { court: [[0, -1]], trunk, relief: (dx, dz) => dz <= -1 ? -1 : 0 };
  const road = stockRoad(openPlain(options), [start, ...[-1, -2, -3, -4].map(dz => at(0, dz, feet - 1))]);
  assert.deepEqual(road.cells.map(cell => cell.at), [at(0, -2, feet - 2), at(0, -3, feet - 2)]);
  const { result } = await preflight(t, options, parcel(at(0, -4, feet - 1), { road }));
  assert.deepEqual([result.ok, result.preferredStep], [true, 'reviewed']);
  assert.deepEqual(result.proposal.road, road);
});

test('the archived Pinewick court refuses its reviewed straight road at the exact floor cell', async t => {
  const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-frostgate-pinewick-v120-independent-stage-pair.json.gz', import.meta.url);
  const { placement } = JSON.parse(gunzipSync(await readFile(archive)));
  const scope = villagePlacementStageScope(placement), { stage } = openVillagePlacementStage(placement, scope);
  const storage = storageForVillageImage(scope.seed, stage.before);
  const { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const site = discoverProceduralSettlementSite(world, -3, 3), fixture = { world, site };
  // The real court floor lies on the direct line to one test-only road socket.
  const floor = [-1938, 7, 2840], route = Array.from({ length: 6 }, (_, i) => [-1941 + i, 8, 2840]), anchor = route.at(-1);
  const socket = { at: [anchor[0], 7, anchor[2]], prior: world.get(anchor[0], 7, anchor[2]), state: straight(2).cells[0].state };
  assert.ok(paveVillageRoad(world, [socket]));
  assert.equal(saveM2World(storage, world).ok, true);
  const road = stockRoad(fixture, route);
  assert.ok(road.cells.some(cell => String(cell.at) === String(floor)), 'stock paving accepts the court floor');
  assert.deepEqual(road.cells.map(cell => pavingProtection(world, cell.at)), [null, null, 'district-feature', null]);

  const { catalog, buildHearthsDoorSuccessor } = await openProduction();
  const { canonicalId, sourceVersion } = catalog.get('r1:house:snow:small:001');
  const approach = [2842, 2841, 2840].map(z => [-1941, 8, z]);
  const [doorX] = catalog.get(canonicalId).placement.entrances[0].at;
  const lot = { id: 'court-lot', pose: { origin: [-1941 - doorX, 8, 2843], turns: 0 }, approach, road, roadAnchor: anchor };
  const keys = () => JSON.stringify([world.save(), world.pack2Snapshot(),
    Array.from({ length: storage.length }, (_, i) => [storage.key(i), storage.getItem(storage.key(i))])]);
  const before = keys();
  const beforeSha256 = await settlementEarthworksDigest(JSON.stringify(readVillagePlacementSave(storage, scope.seed, { includePack3: true })));
  const input = { world, storage, site, catalog, original: { canonicalId, sourceVersion }, beforeSha256, reservedAt };
  const result = await preflightPrestigeParcels({ ...input, reviewedParcels: [lot] });
  assert.deepEqual([result.ok, result.proposal], [false, undefined]);
  assert.deepEqual(result.candidates[0].conflicts.filter(({ kind }) => kind === 'paving'),
    [{ kind: 'paving', reason: 'protected-paving', at: floor, writeAt: floor, protection: 'district-feature', observedAt: floor }]);
  const refused = await receive({ input, buildHearthsDoorSuccessor }, lot);
  assert.deepEqual([refused.state, refused.at, refused.protection], ['protected-paving', floor, 'district-feature']);

  const detour = createPrestigeRoadPlanner({ ...fixture, reservedAt }).connect(route[0], anchor, { min: [0, 0, 0], max: [0, 0, 0] });
  assert.equal(detour.route.length, 8);
  assert.ok(detour.cells.every(cell => pavingProtection(world, cell.at) === null));
  assert.equal(keys(), before, 'the archived image changed');
  t.diagnostic(JSON.stringify({ floor, detour: detour.route }));
});
