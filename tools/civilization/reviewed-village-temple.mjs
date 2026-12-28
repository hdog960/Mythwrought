// Re-checks one real self-service visit to a registered Village temple from its files alone. No browser, no approval, no catalog write.
//   node tools/civilization/reviewed-village-temple.mjs EVIDENCE_DIR
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { divinity } from '../../src/age-of-divinity/covenants.mjs';
import {strictTempleSource,verifyStrictTempleVisual} from './reviewed-temple-strict-visual.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { villageTempleForPlot } from '../../src/civilization/settlement-temple.mjs';
import { compileVillageTempleRoutes,verifyFastTempleRoute } from './village-temple-fast-route.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex'), hash = value => sha(JSON.stringify(value));
export const covenantName = ({ temple }) => divinity.religions.find(({ id }) => id === temple.covenant).name;
/** The role words already used for the approved Hearth and Sunveil sanctuaries. */
export const villageTempleRole = contract => 'self-service ' + covenantName(contract).replace(/^The /, '') + ' sanctuary';

/** The source itself has to say that this is a public altar and nobody's workplace. */
export function verifyVillageTempleSource(blueprint, contract) {
  assert.deepEqual([hash(blueprint), blueprint.id, blueprint.category], [contract.sourceVersion, contract.canonicalId, 'temple']);
  const [room, ...others] = blueprint.rooms.filter(({ uses }) => uses.includes('altar'));
  assert(room && !others.length, 'Expected one authored altar room');
  const { x0, x1, z0, z1 } = room.bounds, inside = ({ x, z }) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const stands = readOriginalTradeRouteTargets(blueprint).filter(inside);
  assert.deepEqual(stands.map(({ x, y, z }) => [x, y, z]), [contract.altar], 'The stand is not the one authored target of the altar room');
  const altars = blueprint.voxels.filter(cell => cell.kind === 'fixture' && inside(cell) && /altar$/.test(cell.role ?? ''));
  assert.deepEqual(altars.map(({ x, y, z }) => [x, y, z]), [contract.fitting.point], 'The fitting is not the one authored altar');
  assert(!blueprint.voxels.some(cell => cell.operational || cell.workingMechanics || cell.commerce || cell.job) &&
    !blueprint.rooms.some(({ uses }) => uses.some(use => /work|shop|staff|sale|counter/i.test(use))), 'An authored job needs its own worker');
  return { room: room.name, stand: stands[0].name, altar: altars[0].role };
}

export function verifyVillageTempleVisit({ request, summary, pair, report, blueprint, images }) {
  const asked = JSON.parse(request), native = JSON.parse(summary), { scope, placement, paving } = JSON.parse(pair), seen = JSON.parse(report);
  assert(native.ok && native.sourceUnchanged && !native.admitted && native.authority === 'detached-only' && consecutiveVillageRoadStages(placement, paving, scope));
  assert.deepEqual([native.inputSha256, native.ordinarySha256], [sha(request), sha(pair)]);
  const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage, [plot] = placed.plots;
  assert.deepEqual(placed.before, asked.before);
  assert.deepEqual(JSON.parse(asked.before.base[0]).edits, [], 'Expected an untouched world');
  assert(placed.plots.length === 1 && native.entrances.every(({ forward, reverse }) => forward && reverse));
  const contract = villageTempleForPlot(plot), at = tradePlacementTransform(blueprint, plot);
  assert(contract, 'Not a registered Village temple');
  const source = verifyVillageTempleSource(blueprint, contract), { x, z } = Object.fromEntries(['x', 'y', 'z'].map((axis, i) => [axis, at(contract.altar)[i]]));
  assert.deepEqual([seen.scope, seen.plot, seen.pairSha256, seen.summarySha256, seen.stages], [scope, plot, sha(pair), sha(summary), [sha(placement), sha(paving)]]);
  assert(seen.ok && seen.settingsSave === 'World edits verified and saved' && seen.originClosed === 'ECONNREFUSED' && !seen.settlementApproval && !seen.catalogApproval);
  assert.deepEqual([seen.errors, seen.saved, seen.cold], [[], seen.warm, seen.warm], 'The saved Village changed');
  assert.deepEqual([seen.warm.banks, seen.warm.roads, seen.warm.paving, seen.warm.altar],
    [Object.fromEntries(Object.entries(paved.staged).map(([key, value]) => [key, hash(value)])), paved.road.map(cell => cell.at.join()), paved.road.map(() => 71), true]);
  // Every authored door, both ways, on the player's own feet, then the same altar again after the cold start.
  assert.equal(seen.doors.length, blueprint.openings.filter(({ type }) => type === 'entrance').length);
  for (const [index, { door, route, inward, outward,fast,altarInward,altarOutward,initialization }] of seen.doors.entries()) {
    assert.deepEqual(door.at, native.entrances[index].door.at);
    assert(route.some(([a, , b]) => Math.floor(a) === door.at[0] && Math.floor(b) === door.at[2]), 'A route missed its authored door');
    assert.deepEqual([Math.floor(route.at(-1)[0]), Math.floor(route.at(-1)[2])], [x, z]);
    const fastMode=seen.movementPolicy==='native-full-plus-installed-representative-v1';if(fastMode){assert.equal(initialization,'test-only-separate-grounded-start');verifyFastTempleRoute(door,route,fast);}else assert(!fast&&!seen.movementPolicy);
    const trips=fastMode?[[inward,fast.segments.threshold],[outward,fast.segments.threshold.toReversed()],[altarInward,fast.segments.altar],[altarOutward,fast.segments.altar.toReversed()],...index?[]:[[seen.coldDoor,fast.segments.threshold],[seen.coldInward,fast.segments.altar]]]:[[inward,route],[outward,route.toReversed()],...index?[]:[[seen.coldInward,route]]];
    for (const [trip, points] of trips) {
      assert.deepEqual(trip.completed.map(({ point }) => point), points);
      assert(trip.completed.every(({ point, reached: r }) => r.seed === scope.seed && r.onGround && r.creative === false &&
        Math.abs(r.feet - point[1]) <= .025 && Math.hypot(r.x - point[0], r.z - point[2]) <= .18));
    }
  }
  // Self-service: the altar's own controls, one discovery, one membership, nobody employed.
  const name = covenantName(contract);
  assert.deepEqual(seen.altar, { hiddenOnRoad: true, discovered: 'Discovered ' + name, joined: 'Joined ' + name, member: 'Leave ' + name,
    coldMember: 'Leave ' + name, coldReplay: 'Inscription recorded · ' + name, workers: [], coldWorkers: [] });
  assert(seen.ledgerSha256 === seen.coldLedgerSha256 && sha(seen.ledger) === seen.ledgerSha256, 'The membership changed after the cold start');
  const { state: raw, receipts } = JSON.parse(seen.ledger), state = JSON.parse(raw), found = receipts.filter(({ request: { source: kind } }) => kind === 'divinity-discovery');
  assert.deepEqual([state.divinity.core.active, state[contract.temple.discoveryKey], state.divinityPending], [contract.temple.covenant, { known: true, revision: 1 }, null]);
  const [{ claim, request: { evidence }, outcome }] = found, visit = JSON.parse(evidence);
  assert.deepEqual([found.length, claim, JSON.parse(outcome).covenant, visit.canonicalId, visit.sourceVersion, visit.point],
    [1, contract.temple.claim, contract.temple.covenant, plot.canonicalId, plot.sourceVersion, at(contract.altar)]);
  for (const [file, pin] of Object.entries(seen.images)) assert.equal(sha(images[file]), pin, 'Changed picture ' + file);
  return { canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, role: villageTempleRole(contract), site: scope.site, origin: plot.origin, turns: plot.turns,
    source, doors: seen.doors.length, reportSha256: sha(report), admitted: false };
}

/** Read one finished visit folder. A large file may be kept as FILE.gz. */
export async function readVillageTempleVisit(dir) {
  const file = async name => readFile(join(dir, name)).catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    return gunzipSync(await readFile(join(dir, name + '.gz')));
  });
  const [request, summary, pair, report, source] = await Promise.all(['request.json', 'summary.json', 'ordinary-theater.json', 'report.json', 'original-source.json'].map(file));
  const images = Object.fromEntries(await Promise.all(Object.keys(JSON.parse(report).images).map(async name => [name, await file(name)])));
  return { request, summary, pair, report, source, images, visit: verifyVillageTempleVisit({ request, summary, pair, report, blueprint: JSON.parse(source), images }) };
}

/** Typed owner intake: two visits on two different worlds, each re-checked from its own files. */
export async function verifyReviewedVillageTemple({ entry, prefab, sites, artifacts, readArtifact }) {
  const contract = villageTempleForPlot(entry), pins = [];
  assert(contract && entry.role === villageTempleRole(contract) && prefab.subject.role === entry.role && hash(entry.placement) === contract.placementContractSha256);
  assert.deepEqual([entry.biome, entry.classes], [contract.canonicalId.split(':')[2], ['village']]);
  assert(sites.length === 2 && new Set(sites.map(({ scope }) => scope.seed)).size === 2, 'Two visits on two different worlds are required');
  const read = async pin => { const bytes = Buffer.from(await readArtifact(pin)); assert.equal(sha(bytes), pin); return bytes; };
  const blueprint = JSON.parse(await read(entry.sourceVersion));
  for (const { scope, evidence } of sites) {
    const files = artifacts.find(({ site }) => site === scope.site), [request, summary, pair, report] = await Promise.all(['request', 'summary', 'pair', 'report'].map(name => read(files?.[name])));
    const images = Object.fromEntries(await Promise.all(Object.entries(JSON.parse(report).images).map(async ([name, pin]) => [name, await read(pin)])));
    const visit = verifyVillageTempleVisit({ request, summary, pair, report, blueprint, images });
    const seen=JSON.parse(report);if(seen.movementPolicy){const {paving}=JSON.parse(pair);const native=JSON.parse(summary),plot=openVillagePlacementStage(JSON.parse(pair).placement,JSON.parse(pair).scope).stage.plots[0];const exact=await compileVillageTempleRoutes({paving,native,plot,contract,blueprint,fast:true});assert.equal(exact.length,seen.doors.length);for(const [i,x] of exact.entries()){const actual=seen.doors[i];assert.deepEqual([actual.door,actual.route,actual.fast.segments,actual.fast.native.inward.completed,actual.fast.native.outward.completed],[x.door,x.route,x.fast.segments,x.fast.native.inward.completed,x.fast.native.outward.completed],'Stock native route replay mismatch');}}
    assert.deepEqual([visit.canonicalId, visit.sourceVersion, visit.site, visit.origin, visit.turns], [entry.canonicalId, entry.sourceVersion, scope.site, scope.origin, scope.turns]);
    assert.deepEqual([scope.classification, scope.biome, scope.placementAuthority, scope.servicePath], ['village', entry.biome, 'ordinary', 'ordinary']);
    assert.deepEqual(['bearing', 'road', 'gameplay', 'settingsSave', 'offlineRecovery'].map(check => evidence[check].artifactSha256),
      [files.pair, files.pair, files.report, files.report, files.report]);
    pins.push(files.report, files.pair); if(entry.canonicalId===strictTempleSource)pins.push(...await verifyStrictTempleVisual({blueprint,contract,seen,pair:JSON.parse(pair),native:JSON.parse(summary),files,read,images}));
  }
  if(entry.canonicalId===strictTempleSource){const shared=['directReview','rootReservation'].map(k=>artifacts[0][k]);for(const k of ['directReview','rootReservation'])assert.equal(artifacts[0][k],artifacts[1][k]);assert.equal(new Set(pins.filter(p=>!shared.includes(p))).size,pins.length-4,'Duplicate strict site artifact');return [...new Set(pins)];}
  assert.equal(new Set(pins).size, pins.length, 'The same visit was handed in twice');
  return pins;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  console.log(JSON.stringify((await readVillageTempleVisit(resolve(process.argv[2] ?? '.'))).visit));
