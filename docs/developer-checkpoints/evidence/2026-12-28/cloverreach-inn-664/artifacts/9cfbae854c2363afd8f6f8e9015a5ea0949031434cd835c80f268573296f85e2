const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
// One real innkeeper's day at a registered Village or Town inn, in a detached build that its owner has already prepared.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-registered-inn-browser.mjs MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight]
// Run it from the root of that build. It must already carry a row for the inn in its own settlement class under its pinned placement contract, and the pair must already
// hold the signed placement and road. This runner adds neither: when one is missing it stops before opening a browser.
// The guest walks in from the paved road and waits near the desk while the innkeeper works one whole shift: desk, arrival hall and back. The guest then walks
// up and rents the first room for the approved tariff.
// Another guest room refuses them, the paid bed rests them once, and only once. After the normal Settings Save the server stops, and a separate offline
// browser start must recover the same innkeeper, payment, used stay and building. The report has the shape that verifyReviewedRegisteredInn reads.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { readLodgingPolicy } from '../src/civilization/lodging-policy.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { guestBeds, inspectVillageGuestRooms } from '../src/civilization/village-lodging.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { collides } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { readDocumentHistory, retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import {recheckHugeShellPlan} from '../tools/civilization/prestige-huge-shell-plan.mjs';import{recheckForegroundExteriorPlan}from'../tools/civilization/prestige-foreground-clear-exterior.mjs';import{fullSourceEnvelope,projectSourceEnvelopeBounds}from'../tools/civilization/source-composition-screen.mjs';
import {assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification,recoverScopedSettlementFixture} from './helpers/civ-reviewed-offline-stage.mjs';

import{awaitObservedQualificationHealth}from'./helpers/civ-institution-health-readiness.mjs';import{withQualificationCanvasMode}from'./helpers/civ-qualification-owned-canvas-mode.mjs';import{awaitOwnedCanvasLayout}from'./helpers/civ-shop-owned-canvas-readiness.mjs';import{measureOwnedCanvas,verifyCapturedCanvasRaster,verifyCaptureWitness}from'./helpers/civ-owned-canvas-raster.mjs';import{beginBankWitness}from'./helpers/civ-bank-witness-baseline.mjs';
const [manifestSha256,pairPath,nativePath,outputArgument,visualPath,visualPin,operation,mode,...extra]=process.argv.slice(2);const visualOnly=operation==='visual-only';assert(['role','visual-only'].includes(operation)&&/^[a-f0-9]{64}$/.test(visualPin));
assert.ok(outputArgument && !extra.length && (mode === undefined || mode === '--preflight') && /^[a-f0-9]{64}$/.test(manifestSha256),
  'Pass MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight]');
const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const out = name => resolve(outputArgument, name);

// 1. The exact build, signed pair, native report and catalog row.
const manifest = await readFile('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), manifestSha256, 'This is not the pinned build');
const { placement, paving } = JSON.parse(await readFile(pairPath)), { site, seed, generator } = villagePlacementStageScope(placement), scope = { site, seed, generator };
assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'The placement and road are not one signed pair');
const pairBytes = Buffer.from(JSON.stringify({ scope, placement, paving }));const inputPair=await readFile(pairPath);assert.deepEqual(inputPair,pairBytes,'Exact scoped stock inn pair required');
const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage, [plot] = placed.plots;
const role = originalRegionalInns.find(row => row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion && row.turns === plot.turns);
assert.ok(['village', 'town'].includes(role?.settlement) && placed.plots.length === 1, 'The pair does not hold one registered inn');
const nativeBytes = await readFile(nativePath), native = JSON.parse(nativeBytes), accepted = native.results.find(row => row.canonicalId === plot.canonicalId)?.accepted;
assert.deepEqual([native.saveUnchanged, native.site.id, accepted?.origin, accepted?.stageSha256, accepted?.pavedStageSha256],
  [true, scope.site, plot.origin, sha(placement), sha(paving)], 'The native report describes a different placement');
const root = new URL('http://localhost/assets/civilization/');
const { catalog } = await openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(root.pathname.length))) });
const entry = catalog.get(plot.canonicalId), { tariff } = readLodgingPolicy(plot);
assert.ok(entry?.sourceVersion === plot.sourceVersion && entry.settlements?.includes(role.settlement) && sha(entry.placement) === role.placementContractSha256,
  "Blocked: this build's own catalog carries no row for this inn in its settlement class under its pinned contract");
const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: role.settlement, version: plot.sourceVersion });
const visualBytes=await readFile(visualPath),visual=JSON.parse(visualBytes);assert.equal(sha(visualBytes),visualPin);assert.deepEqual([visual.schema,visual.plot,visual.scope,visual.sourceVersion,visual.manifestSha256,visual.pairSha256,visual.nativeReportSha256,visual.operation],['mythwrought.cloverreach-mixed-inn-dispatch.v1',plot,scope,plot.sourceVersion,manifestSha256,sha(pairBytes),sha(nativeBytes),operation]);const segmentPlan=visual.plan,segmentRows=blueprint.placements.map(c=>({at:c.at.map((v,i)=>v+plot.origin[i]),asset:c.asset,role:c.role,orientation:c.orientation,variant:c.variant??null}));assert.equal(sha(segmentRows),segmentPlan.rowsSha256);assert(segmentPlan.ready&&!segmentPlan.wholeShellCredit&&segmentPlan.uncovered.length===0&&segmentPlan.views.length===(visualOnly?4:2));assert.equal(plot.canonicalId,'r1:inn:temperate:large:005');assert.equal(plot.sourceVersion,'61119e877f843c7c017b2fe45315799393f086fa0f818d51f975512bb292a96b');assert.equal(segmentPlan.schema,visualOnly?'mythwrought.foreground-clear-exterior-plan.v1':'mythwrought.huge-shell-segments.v1');assert.deepEqual([segmentPlan.pairSha256,segmentPlan.nativeSha256],[visual.ownerReservation.nativePairSha256??visual.pairSha256,visual.nativeReportSha256]);const planIdentity={viewport:segmentPlan.viewport,plot,pairSha256:segmentPlan.pairSha256,nativeSha256:segmentPlan.nativeSha256,manifestSha256:segmentPlan.manifestSha256,...(segmentPlan.fallback&&{fallback:segmentPlan.fallback})};assert(await inspectSavedVillageStage(paving,world=>visualOnly?recheckForegroundExteriorPlan(world,segmentRows,segmentPlan,planIdentity):recheckHugeShellPlan(world,segmentRows,segmentPlan,planIdentity),{allowCompactPack1:true}));assert(visual.ownerReservation.road.every(v=>Array.isArray(v)&&v.length===3));assert.deepEqual(visual.ownerReservation.cameraOnlyColumns,segmentPlan.views.map(v=>v.seat));
const inspected = await inspectSavedVillageStage(paving, world => ({ workers: inspectVillageWorkplaces(world, [plot], [role]), rooms: inspectVillageGuestRooms(world, plot) }), { allowCompactPack1: true });
assert.ok(inspected.workers.length === 1 && inspected.rooms?.rooms.length === role.rooms.length, 'The placed desk or a guest bed is missing');

// 2. The guest's real way in, to the desk, to another guest room and to the paid bed, on the stock collision of the placed inn.
// Source cells and exact points, moved the way the game itself turns this placement.
const turned = tradePlacementTransform(role, plot), at = cell => turned(cell), spot = point => turned(point, 0);
const centre = ([x, feet, z]) => [x + .5, feet, z + .5];
const desk = centre(at(role.publicCell)), station = centre(at(role.route.at(-1))), [paid, other] = role.rooms, workerId = scope.site + ':' + role.key + ':innkeeper';
const beds = role.rooms.concat(role.nonGuestRooms ?? []).flatMap(guestBeds);
const workdayKey = 'mythwrought-civ-' + scope.site + ':' + role.key + '-workday-v1:' + scope.seed;
// Reopen the signed image through the same construction owner that checked
// the rooms. Oversized originals must keep their authenticated save fence.
const world = await inspectSavedVillageStage(paving, world => world, { allowCompactPack1: true });
const [door] = accepted.mountedEntrances, [dx, dz] = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[door.facing];
const stands = ([x, feet, z]) => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5);
const settle = ([x, feet, z]) => {
  for (let y = feet + .02; y > feet - .6; y -= .005) if (!collides(world, x, y, z) && collides(world, x, y - .006, z)) return [x, y, z];
  return assert.fail('No ground under the guest at ' + [x, feet, z]);
};
const clear = (a, b) => { for (let step = 0; step <= 20; step++) { const [x, feet, z] = a.map((value, axis) => value + (b[axis] - value) * step / 20); if (collides(world, x, feet, z) || !collides(world, x, feet - .002, z)) return false; } return true; };
/** Shortest level walk on cell centres; beside an open door leaf it may pass a tenth or two off centre, as the native room routes do. */
function insideWalk(from, to) {
  const sides = [[0, 0], [.1, 0], [-.1, 0], [0, .1], [0, -.1], [.2, 0], [-.2, 0], [0, .2], [0, -.2]], feet = from[1], point = ([x, z, side]) => [x + .5 + sides[side][0], feet, z + .5 + sides[side][1]];
  const start = [Math.floor(from[0]), Math.floor(from[2]), 0], goal = [Math.floor(to[0]), Math.floor(to[2])].join(), queue = [[start]], seen = new Set([start.join()]);
  for (const path of queue) {
    const [x, z, side] = path.at(-1);
    if ([x, z].join() === goal && side === 0) {
      const points = [...path.map(point), to];
      return points.filter((p, i) => !i || i === points.length - 1 || Math.abs((p[0] - points[i - 1][0]) * (points[i + 1][2] - p[2]) - (p[2] - points[i - 1][2]) * (points[i + 1][0] - p[0])) > 1e-9);
    }
    for (const next of [...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ax, az]) => [x + ax, z + az, side]), ...sides.map((_, index) => [x, z, index])])
      if (!seen.has(next.join()) && clear(point([x, z, side]), point(next))) { seen.add(next.join()); queue.push([...path, next]); }
  }
  return assert.fail('The guest cannot walk from ' + from + ' to ' + to);
}
function walkFromRoad() {
  const goal = [door.at[0] + dx, door.at[2] + dz].join(), queue = paved.road.map(({ at: [x, y, z] }) => [[x, y + 1, z]]), seen = new Set(queue.map(([cell]) => cell.join()));
  for (const path of queue) {
    const [x, y, z] = path.at(-1);
    if ([x, z].join() === goal && Math.abs(y - door.at[1]) <= 1) return path;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const feet of [y, y + 1, y - 1]) {
      const next = [x + ax, feet, z + az];
      if (seen.has(next.join()) || path.length > 32 || !stands(next) || !verifyPavedVillageConnections(world, [[[x, y, z], next]]).ok) continue;
      seen.add(next.join());
      queue.push([...path, next]);
    }
  }
}
const outside = walkFromRoad();
assert.ok(outside, 'The paved road does not reach the front door on foot');
const steps = outside.map(centre).map(settle), hall = centre([door.at[0] - dx, door.at[1], door.at[2] - dz]);
const shift = [0, .1, -.1, .2, -.2].map(value => dx ? [0, value] : [value, 0]).find(([sx, sz]) => [steps.at(-1), centre(door.at), hall].every(([x, feet, z]) => !collides(world, x + sx, feet, z + sz)));
assert.ok(shift, 'The open front door leaves no room to pass');
const through = [steps.at(-1), centre(door.at), hall].map(([x, feet, z]) => [x + shift[0], feet, z + shift[1]]);
// The innkeeper stays at the desk while a guest stands there, so the guest first waits a few clear steps away.
const waiting = [[3, 0], [-3, 0], [0, -3], [2, -2], [-2, -2], [4, 0], [-4, 0]].map(([ax, az]) => [desk[0] + ax, desk[1], desk[2] + az]).find(point => clear(point, desk));
assert.ok(waiting, 'No clear place to wait near the desk');
const walkIn = [...steps.slice(0, -1), ...through, ...insideWalk(hall, waiting)], toDesk = insideWalk(waiting, desk), toOther = insideWalk(desk, spot(other.stance)), toPaid = insideWalk(spot(other.stance), spot(paid.stance));
const excluded = role.nonGuestRooms ?? [];
const restrictedWalk = excluded.map((room, i) => ({
  room, stops: insideWalk(spot((excluded[i - 1] ?? paid).stance), spot(room.stance)),
}));
const backToGuest = excluded.length && insideWalk(spot(excluded.at(-1).stance), spot(paid.stance));
const bunks = (paid.extraBeds ?? []).map(bed => ({
  bed: at(bed.bed), out: insideWalk(spot(paid.stance), spot(bed.stance)),
  back: insideWalk(spot(bed.stance), spot(paid.stance)),
}));
// Each picture waits only for the part of the inn that stands around its subject; the game does not load the far wings from there.
const cells = blueprint.placements.map(row => ({ at: at(row.at) }));
const around = ([x, , z], across = 8, deep = 8) => cells.filter(({ at: [cx, , cz] }) => Math.abs(dx ? cz + .5 - z : cx + .5 - x) <= across && Math.abs(dx ? cx + .5 - x : cz + .5 - z) <= deep);
// A standing place in front of the door with a clear view of the entrance wing.
const [wide, deep] = plot.turns % 2 ? [role.extents.z, role.extents.x] : [role.extents.x, role.extents.z];
const inside = ([x, , z]) => x >= plot.origin[0] && z >= plot.origin[2] && x < plot.origin[0] + wide && z < plot.origin[2] + deep;
const target = [door.at[0] + .5, door.at[1] + 1.8, door.at[2] + .5], front = [];
for (let reach = 7; reach <= 14; reach++) for (let side = -7; side <= 7; side++) {
  const x = door.at[0] + dx * reach - dz * side, z = door.at[2] + dz * reach + dx * side;
  const feet = Array.from({ length: 14 }, (_, drop) => door.at[1] + 5 - drop).find(y => stands([x, y, z]));
  if (feet === undefined || inside([x, feet, z])) continue;
  const eye = [x + .5, feet + 1.55, z + .5], seen = [[0, 0], [-3, 0], [3, 0], [-3, 2], [3, 2], [0, 3], [-5, 1], [5, 1]].filter(([across, up]) => {
    const goal = [target[0] - dz * across, target[1] + up, target[2] + dx * across], count = Math.ceil(Math.hypot(...goal.map((value, axis) => value - eye[axis])) * 5);
    for (let step = 1; step < count; step++) {
      const cell = goal.map((value, axis) => Math.floor(eye[axis] + (value - eye[axis]) * step / count));
      if (inside(cell)) return true;
      if (world.get(...cell) || world.manual14Layer?.get(cell) || world.pack5Layer?.cell(cell)) return false;
    }
    return true;
  }).length;
  front.push({ at: [x, feet, z], clear: seen, score: seen * 100 - Math.abs(reach - 11) * 5 - Math.abs(side) * 4 });
}
front.sort((a, b) => b.score - a.score);
assert.ok(front[0]?.clear >= 3, 'No clear standing view of the entrance');
if (mode) {
  console.log(JSON.stringify({ ready: true, scope, plot, tariff, desk, station, workerId, rooms: role.rooms.map(room => room.label), walkIn: walkIn.length, waiting, toOther: toOther.length, toPaid: toPaid.length, front: front[0], pairSha256: sha(pairBytes), manifestSha256, installed: false }));
  process.exit(0);
}

// 3. Only the sealed files of this build are ever served.
const types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
await mkdir(out('.'));
await writeFile(out('pair.json'), pairBytes);
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Inn job</title>');
    const name = '.' + pathname, body = await readFile(pathname === '/' ? 'index.html' : name);
    assert.ok(Object.hasOwn(assets, name) && sha(body) === assets[name]);
    response.writeHead(200, { 'content-type': pathname === '/' ? 'text/html' : types[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, profile = out('profile'), started = performance.now();
assertPrestigeQualificationLaunch(); const { chromium } = __prestigeInstalledDependency, custody = await startColdCustody(profile, origin);
const report = { scope, plot, source: plot.canonicalId, sourceVersion: plot.sourceVersion, pairSha256: sha(pairBytes), manifestSha256, nativeSha256: sha(nativeBytes), native: inspected, role,
  steps: [], errors: [], pictures: {}, candidateOnly: true, installed: false, admitted: false };
const step = message => { report.steps.push({ message, seconds: Math.round(performance.now() - started) / 1000 }); console.log(report.steps.at(-1).seconds + 's ' + message); };
let context, page, ledger, workday;
const wait = (test, argument, timeout = 300000) => page.waitForFunction(test, argument, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: process.env.CHROMIUM_ARGS?.split(' '),
    viewport: { width: 932, height: 520 }, isMobile: true, hasTouch: true });
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await custody.begin(page, label);assert(await armPrestigeQualification(page,origin,scope,[sha(placement),sha(paving)]));
  if (label === 'cold') await page.addInitScript(key => { globalThis.savedInnWorkday = localStorage.getItem(key); }, V8_STORAGE_PREFIX + workdayKey);
}
async function enterWorld() {
  await context.setOffline(true);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker() && sha(await response.body()) === assets['./']);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile(), status = game?.ordinarySettlementStatus();
    return profile?.seed === seed && profile.generator === generator && status.saveLease && status.pack5Ready;
  }, scope);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();await verifyPrestigeQualification(page,scope,[sha(placement),sha(paving)]);
}
const base = raw => { const value = JSON.parse(raw); return { ...value, edits: [...value.edits].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
/** The signed receipt, road, desk, guest beds and every saved construction owner, read from the running game. */
async function owners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: sha(placement), pavedStageSha256: sha(paving), plots: [plot] });
  const { banks, ...live } = await page.evaluate(async ({ seed, road, fixture, beds, includeConstructionFence }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest;
    return { banks: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true, includeConstructionFence }), road: road.map(cell => game.block(...cell)),
      desk: game.manual14Block(...fixture) ?? game.pack5Block(...fixture), beds: beds.map(cell => game.pack5Block(...cell)) };
  }, { seed: scope.seed, road: paved.road.map(row => row.at), fixture: at(role.fixture.at), beds: beds.map(bed => at(bed.bed)),
    includeConstructionFence: Object.hasOwn(paved.staged, 'constructionFence') });
  assert.deepEqual(live.road, paved.road.map(() => 71));
  assert.deepEqual(base(banks.base[0]), base(paved.staged.base[0]));
  for (const owner of Object.keys(paved.staged).filter(owner => owner !== 'base')) assert.deepEqual(banks[owner], paved.staged[owner], 'Changed saved owner ' + owner);
  const unused = Object.keys(banks).filter(owner => !Object.hasOwn(paved.staged, owner));
  assert.ok(unused.every(owner => banks[owner].every(bytes => bytes === null)), 'An owner this inn does not use holds construction');
  assert.ok(role.fixture.numericId === undefined ? live.desk?.symbolicId === role.fixture.asset && live.desk.variant === role.fixture.variant : live.desk?.numericId === role.fixture.numericId, 'The authored desk is missing');
  assert.equal(live.beds.length, beds.length);
  live.beds.forEach((bed, index) => assert.deepEqual([bed?.symbolicId, bed?.variant, bed?.anchor], ['pack5:082', beds[index].variant, at(beds[index].bed)]));
  return { receipt, ...live, banks: { base: sha(base(banks.base[0])), ...Object.fromEntries(Object.entries(banks).filter(([owner]) => owner !== 'base' && !unused.includes(owner)).map(([owner, bytes]) => [owner, sha(bytes)])) } };
}
const pose = ([x, feet, z], reach = .14) => wait(([x, feet, z, reach]) => { const p = window.__mythwroughtTest.m5ObservedPose(); return p.onGround && !p.creative && Math.hypot(p.x - x, p.z - z) < reach && Math.abs(p.feet - feet) < .03 && p; }, [x, feet, z, reach]);
const stand = async point => { await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.floor(y + .1), Math.floor(z)), point); return pose(point, .6); };
async function walk(stops) {
  const walked = [];
  for (let index = 0; index < stops.length; index += 60) {
    const result = await walkStockStopBatch(page, stops.slice(index, index + 60));
    assert.ok(!result.blocked, 'The guest could not walk on: ' + JSON.stringify(result.blocked));
    walked.push(...result.completed);
  }
  return { stops: walked.length, reached: walked.at(-1).reached };
}
/** One whole real shift, watched in the running game: at the desk, then in the arrival hall, then back at the desk. */
const wholeShift = () => wait(({ site, id, stops }) => {
  const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('innkeeper', site), seen = globalThis.innShift ??= [];
  const place = worker?.id === id && worker.actor?.grounded && stops.find(({ intent, at }) => worker.intent === intent && Math.hypot(worker.actor.position[0] - at[0], worker.actor.position[2] - at[2]) <= .17);
  if (place && seen.at(-1)?.intent !== place.intent) seen.push({ intent: place.intent, position: [...worker.actor.position], seconds: Math.round(performance.now()) / 1000 });
  const first = seen.findIndex(row => row.intent === stops[0].intent);
  return first >= 0 && seen.length >= first + 3 && seen.slice(first, first + 3);
}, { site: scope.site, id: workerId, stops: [{ intent: role.intents.rest[0], at: station }, { intent: role.intents.rest[1], at: centre(at(role.route[0])) }] }, 900000);
/** The innkeeper at the desk, ready for the guest. */
const serving = () => wait(({ site, id, intent, station }) => {
  const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('innkeeper', site);
  return worker?.id === id && worker.actor?.grounded && worker.intent === intent && Math.hypot(worker.actor.position[0] - station[0], worker.actor.position[2] - station[2]) <= .17 && worker;
}, { site: scope.site, id: workerId, intent: role.intents.rest[role.publicShift], station }, 900000);
/** Waits until the running game really draws the inn in view and its Pack 5 pieces, four frames in a row, then takes the picture. */
async function picture(name, point, rows = around(point)) {
  await page.evaluate(point => { const game = window.__mythwroughtTest; game.aimAtStagedPoint(...point); game.startCivVisualWitness(); }, point);
  try {
    let n = 0, previous = -1, seen;
    for (const until = Date.now() + 90000; Date.now() < until && n < 4; await page.waitForTimeout(90)) {
      const { frame, pack5Pending, faults } = await page.evaluate(() => ({ frame: window.__mythwroughtTest.civVisualWitnessFrame(), faults: window.__mythwroughtTest.gpuUploadFaults(), pack5Pending: Number(document.getElementById('scene').dataset.pack5PendingPages) }));
      if (!frame || frame.frame === previous) continue;
      previous = frame.frame;
      const view = visualFrameHandoff(rows, frame, { target: point });
      n = view.ready && pack5Pending === 0 && !faults.length ? n + 1 : 0;
      seen = { frame: frame.frame, n, reason: view.reason, drawnInView: view.expected?.length, pack5Pending };
    }
    report.pictures[name] = seen;
    console.log(name + ' ' + JSON.stringify(seen));
    return sha(await page.screenshot({ path: out(name) }));
  } finally { await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness()); }
}
const writeAtomic=async(name,value)=>writeFile(out(name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});async function observedHealth(label,seat=null){const read=()=>page.evaluate(()=>{const t=window.__mythwroughtTest,scene=document.querySelector('#scene');return{mob:t.mobStatus(),writer:scene?.dataset.mobWriter??null,lease:t.ordinarySettlementStatus().saveLease,qualification:t.prestigeQualificationEcologyStatus(),pose:t.m5ObservedPose(),resident:t.flightInfo().resident,faults:t.gpuUploadFaults()};});return await awaitObservedQualificationHealth({scope,read,seat,record:doc=>writeAtomic('health-'+label+'.json',doc)});}
async function captureSegments(){const captures=[];let prior=0;await withQualificationCanvasMode(page,{width:1252,height:595},async()=>{await awaitOwnedCanvasLayout(page,{width:1252,height:595},{record:x=>writeAtomic('segment-layout.json',x)});for(const [i,v]of segmentPlan.views.entries()){await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAtStagedPoint(...target);},v);await observedHealth('segment-before-'+i,v.seat);const base=await beginBankWitness(page,prior),samples=[];const judge=f=>{assert(f?.pose?.seed===scope.seed&&f.pose.onGround&&!f.pose.creative&&Math.abs(f.pose.feet-v.seat[1])<.025&&Math.abs(f.pose.x-v.seat[0]-.5)<.025&&Math.abs(f.pose.z-v.seat[2]-.5)<.025);const x=visualFrameHandoff(segmentRows,f,{target:v.target,priorFrame:base});if(visualOnly&&i<2){assert.equal(f.camera.aspect,1252/595);const actualComposition=projectSourceEnvelopeBounds(segmentRows,f.camera);assert(fullSourceEnvelope(actualComposition),'Actual complete authored voxel corners outside broad raster');x.actualComposition=actualComposition;}assert(x.legal&&x.aimed&&x.fresh&&x.healthy&&!x.missing.length&&!x.pending.length&&!x.notDrawn.length);assert(v.countable.every(k=>x.expected.includes(k)),'Missing planned exact source owner in actual frame');assert(x.expected.every(k=>segmentPlan.owners.includes(k)));return x;};try{let streak=[],previous=-1;for(const start=Date.now();Date.now()-start<45000&&streak.length<4;){const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());if(!f||f.frame===previous){await page.evaluate(()=>new Promise(requestAnimationFrame));continue;}try{const witness=judge(f);if(previous+1!==f.frame)streak=[];streak.push({frame:f,witness});}catch(e){streak=[];if(samples.length<256)samples.push({frame:f?.frame,pose:f?.pose,reason:String(e)});}previous=f.frame;await page.evaluate(()=>new Promise(requestAnimationFrame));}assert.equal(streak.length,4,'No four consecutive exact source segment frames');const locator=page.locator('#scene'),before=await page.evaluate(measureOwnedCanvas),beforeLocator=await locator.boundingBox(),name='source-segment-'+i+'.png',png=await locator.screenshot({path:out(name),scale:'css'}),after=await page.evaluate(measureOwnedCanvas),afterLocator=await locator.boundingBox(),raster=verifyCapturedCanvasRaster(png,before,after,beforeLocator,afterLocator,{width:1252,height:595});const pre=judge(before.witness),post=judge(after.witness);verifyCaptureWitness({before:before.witness,after:after.witness,last:streak.at(-1).frame,priorFrame:base,plannedDrawing:{width:1252,height:595},countable:v.countable,seat:v.seat,frameValid:judge});const capture={label:v.label,seat:v.seat,target:v.target,kind:v.kind??'whole-projected-source',frame:after.witness,sustained:streak,pre,post,before,after,beforeLocator,afterLocator,raster,priorFrame:base,image:name,imageSha256:sha(png),reviewPending:true,wholeShellCredit:false};await writeAtomic('source-segment-'+i+'.json',capture);captures.push(capture);prior=after.witness.frame;await observedHealth('segment-after-'+i,v.seat);}catch(e){await writeAtomic('source-segment-failure-'+i+'.json',{label:v.label,seat:v.seat,error:String(e),samples});throw e;}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}}});const union=[...new Set(captures.flatMap(c=>c.post.expected))].sort();assert.deepEqual(union,[...segmentPlan.owners].sort());return{schema:'mythwrought.cloverreach-mixed-inn-visual.v1',scope,plot,sourceVersion:plot.sourceVersion,manifestSha256,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),wholeShellCredit:false,cameraMode:visualOnly?'foreground-clear':'segmented',rootDirectReviewPending:true,captures,union};}
const rest = () => page.getByRole('button', { name: 'Rest in rented room', exact: true });
async function checkExcluded(expectedLedger, afterSave) {
  const visits = [];
  for (const { room, stops } of restrictedWalk) {
    const arrived = await walk(stops);
    await pose(spot(room.stance), .18);
    await rest().waitFor({ state: 'hidden', timeout: 5000 });
    const offered = await rest().isVisible();
    assert.equal(offered, false);
    assert.equal(await readOrdinaryServiceLedger(page, scope), expectedLedger);
    visits.push({ room: room.id, bed: at(room.bed), arrived, offered, ledgerSha256: sha(expectedLedger) });
  }
  const returned = await walk(backToGuest);
  await rest().waitFor({ state: afterSave ? 'hidden' : 'visible', timeout: 10000 });
  return { visits, returned, paidAvailable: await rest().isVisible() };
}
const statusIs = text => wait(text => document.querySelector('#status')?.textContent === text && text, text, 60000);
const purse = bytes => { const state = JSON.parse(JSON.parse(bytes).state); assert.equal(state.merchantOffer, undefined); return state; };
const bedside = ([x, y, z]) => [x + .5, y + .6, z + .5];

try {
  // 4. Warm: the signed pair only, through the game's own recovery path.
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }); });
  await wait(() => navigator.serviceWorker.controller?.state === 'activated', undefined, 180000);
  const { name } = describeProceduralSettlement({ id: scope.site, classification: role.settlement, biome: entry.biome });
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)], name }));
  await enterWorld();
  report.installed = true;
  report.warmOwners = await owners();
  step('exact sealed inn, paved street, desk and guest beds opened by the installed game');await stand(centre(front[0].at));await observedHealth('warm');report.segmentedVisual=await captureSegments();await writeAtomic('segmented-visual-report.json',report.segmentedVisual);if(visualOnly){report.afterVisual=await owners();assert.deepEqual(report.afterVisual,report.warmOwners);report.visualOnly=true;report.priorRoleReplayed=false;report.priorSaveReplayed=false;report.saveInvoked=false;await context.close();context=undefined;await custody.closed('warm');await new Promise(closed=>{server.close(closed);server.closeAllConnections();});report.originClosed=await fetch(origin).then(()=> 'still open',error=>error.cause?.code);assert.equal(report.originClosed,'ECONNREFUSED');assert.deepEqual(report.errors,[]);report.verified=true;}else{
  await stand(centre(front[0].at));
  report.exterior = await picture('exterior.png', target, around(target, 14, 6));
  assert.ok(report.pictures['exterior.png'].n >= 4, 'The entrance wing never finished drawing');
  await stand(steps[0]);
  report.walkedIn = await walk(walkIn);
  step('the guest walked from the paved road through the front door toward the desk');

  // 5. The innkeeper's real shift and one paid stay.
  report.shift = await wholeShift();
  report.walkedToDesk = await walk(toDesk);
  report.innkeeper = await serving();
  report.publicStance = await pose(desk);
  report.counterSha256 = await picture('counter.png', [station[0], station[1] + 1.4, station[2]]);
  await page.getByRole('button', { name: 'Rent a room', exact: true }).tap({ timeout: 30000 });
  const panel = page.getByRole('dialog', { name: role.label });
  const offers = await panel.locator('select option').evaluateAll(options => options.map(option => option.value));
  assert.deepEqual(offers, role.rooms.map(room => room.id));
  if (excluded.length) report.offers = offers;
  await panel.getByLabel('Guest room').selectOption(paid.id);
  await panel.getByRole('button', { name: 'Rent room for ' + tariff + ' coins' }).tap();
  await statusIs('Room rented. Rest at your guest bed.');
  const booked = await readOrdinaryServiceLedger(page, scope), rented = purse(booked);
  assert.deepEqual([rented.lodgingWallet, rented.lodging.funds, rented.lodging.stay.binding.room], [1000 - tariff, tariff, paid.id]);
  await writeFile(out('booked-ledger.json'), booked);
  step('the innkeeper worked a whole shift and rented the ' + paid.label.toLowerCase() + ' for ' + tariff + ' coins');
  report.walkedToOther = await walk(toOther);
  assert.ok(!await rest().isVisible());
  report.wrongRoomRefused = true;
  report.walkedToPaid = await walk(toPaid);
  if (excluded.length) {
    await rest().waitFor({ state: 'visible', timeout: 10000 });
    report.nonGuestBefore = await checkExcluded(booked, false);
    assert.equal(report.nonGuestBefore.paidAvailable, true);
    step('the paid guest walked to both non-rentable beds and neither allowed rest');
  }
  const checkBunks = async available => {
    const visits = [];
    for (const { bed, out, back } of bunks) {
      const arrived = await walk(out);
      await rest().waitFor({ state: available ? 'visible' : 'hidden', timeout: 10000 });
      assert.equal(await rest().isVisible(), available);
      visits.push({ bed, arrived, available, returned: await walk(back) });
    }
    return visits;
  };
  if (bunks.length) report.beforeRest = await checkBunks(true);
  await rest().tap({ timeout: 30000 });
  await statusIs('You rest in the ' + paid.label.toLowerCase() + '.');
  assert.ok(!await rest().isVisible());
  report.repeatRefused = true;
  if (bunks.length) report.afterRest = await checkBunks(false);
  ledger = await readOrdinaryServiceLedger(page, scope);
  const settled = purse(ledger);
  assert.deepEqual([settled.lodging, settled.lodgingWallet], [{ funds: tariff, stay: null }, 1000 - tariff]);
  report.interior = await picture('interior.png', bedside(at(paid.bed)));
  step('the guest walked on, was refused in the ' + other.label.toLowerCase() + ', and rested once in the paid room');

  // 6. The normal Settings Save, then a stopped server and a separate offline start.
  await stand(desk);
  await serving();
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  report.saved = await statusIs('World edits verified and saved');await observedHealth('saved');
  assert.deepEqual(await owners(), report.warmOwners);
  const readWorkday = () => page.evaluate(async key => (await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')).mountainV8Storage(localStorage).getItem(key), workdayKey);
  workday = await readWorkday();
  assert.ok(workday && await readOrdinaryServiceLedger(page, scope) === ledger);
  await writeFile(out('ledger.json'), ledger);
  await writeFile(out('workday.json'), workday);
  await retireSavedTab(page, origin);
  await context.close();
  context = undefined;
  await custody.closed('warm');
  step('the normal Settings Save kept the payment, the used stay and the innkeeper');
  await new Promise(closed => { server.close(closed); server.closeAllConnections(); });
  const originState = await fetch(origin).then(() => 'still open', error => error.cause?.code);
  assert.equal(originState, 'ECONNREFUSED');
  await launch('cold');
  await enterWorld();
  assert.equal(await page.evaluate(() => globalThis.savedInnWorkday), workday, 'The offline start found a different saved workday');
  assert.deepEqual(await owners(), report.warmOwners);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'The offline start recovered a different ledger');
  await stand(spot(paid.stance));
  assert.ok(!await rest().isVisible());
  if (excluded.length) {
    report.nonGuestCold = await checkExcluded(ledger, true);
    assert.equal(report.nonGuestCold.paidAvailable, false);
  }
  await stand(desk);
  const recovered = await serving();await observedHealth('cold');
  report.coldCounterSha256 = await picture('cold-counter.png', [station[0], station[1] + 1.4, station[2]]);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.cold = { originState, ledgerSha256: sha(ledger), workdaySha256: sha(workday), sameWorker: recovered.id === workerId, exactOwners: true, offline: true, glError, contextLost };
  await retireSavedTab(page, origin);
  await context.close();
  context = undefined;
  await custody.closed('cold');
  report.verified = report.jobReady = true;
  step('a separate offline start recovered the same innkeeper, payment, used stay, desk, beds and road');}
} catch (error) {
  report.failure = error.stack;
  if (page && !page.isClosed()) {
    report.failureState = await page.evaluate(() => ({ pose: window.__mythwroughtTest?.m5ObservedPose(), status: document.querySelector('#status')?.textContent })).catch(() => undefined);
    await page.screenshot({ path: out('failure.png') }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close().catch(() => {});
  if (server.listening) await new Promise(closed => { server.close(closed); server.closeAllConnections(); });
  Object.assign(report, { custody: custody.data, wallSeconds: Math.round(performance.now() - started) / 1000 });
  await writeFile(out('report.json'), JSON.stringify(report, null, 1) + '\n');
}
if(visualOnly){console.log(JSON.stringify({verified:report.verified,visualOnly:true,admitted:false,seconds:report.wallSeconds}));process.exit(0);} await writeFile(out('cold-audit.json'), JSON.stringify({ sessions: custody.data.launches[1].sessions, launcherSha256: custody.data.launcherSha256, documentHistory: await readDocumentHistory(profile, custody.data) }));

// 7. One installed site makes the job ready. Catalog admission still takes a second one.
const pins = Object.fromEntries(await Promise.all(Object.entries({ native: nativePath, pair: out('pair.json'), report: out('report.json'), bookedLedger: out('booked-ledger.json'), ledger: out('ledger.json'), workday: out('workday.json'),
  exterior: out('exterior.png'), interior: out('interior.png'), counter: out('counter.png'), coldCounter: out('cold-counter.png') }).map(async ([key, path]) => [key, sha(await readFile(path))])));
await writeFile(out('job-ready-receipt.json'), JSON.stringify({ schema: 'mythwrought.verified-registered-inn-job-site.v1', source: plot.canonicalId, version: plot.sourceVersion, contract: role.placementContractSha256, role: 'innkeeper', tariff, scope,
  pins: { ...pins, manifest: manifestSha256 }, installedFunctional: true, ordinarySitesVerified: 1, catalogSitesRequired: 2, admitted: false }, null, 2) + '\n');
console.log(JSON.stringify({ verified: true, admitted: false, seconds: report.wallSeconds, report: pins.report }));
