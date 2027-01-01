import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, extname } from 'node:path';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import {
  assertPrestigeQualificationLaunch,
  armPrestigeQualification,
  verifyPrestigeQualification,
  recoverScopedSettlementFixture,
} from './helpers/civ-reviewed-offline-stage.mjs';
import {
  startColdCustody,
  retireSavedTab,
  readSessions,
  readDocumentHistory,
} from './helpers/civ-prestige-cold-custody-observed.mjs';
import { navigateSealedOffline } from './helpers/civ-private-offline-navigation.mjs';
import { awaitObservedQualificationHealth } from './helpers/civ-institution-health-readiness.mjs';
import { awaitOwnedCanvasLayout } from './helpers/civ-shop-owned-canvas-readiness.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { sourceVisualOccupancy } from './helpers/civ-prestige-visual-handoff.mjs';
import { wholeLodge, roomPhoto, checkTrips } from './helpers/civ-business2-observer.mjs';
import { preflightInstalledOrdinaryPlayerHealth } from '../tools/civilization/prestige-player-health-preflight.mjs';
// Installed only. Launch via the sealed Prestige dispatcher and current Root authorization.
import {
  visitorModel,
  planViews,
  readExact,
  bindHealth,
  hash,
  sha,
} from './helpers/civ-business2-visitor.mjs';
import { withQualificationCanvasMode } from './helpers/civ-qualification-owned-canvas-mode.mjs';
import { nativeOwnerGeometry, ownerFileOptions } from '../tools/civilization/prestige-owner-claims.mjs';
import {
  validateSchoolPublicApproach,
  schoolPublicApproachVisitorCourse,
  replaySchoolPublicApproach,
} from '../tools/civilization/school-public-approach-course.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { resolveOriginalManual14Construction } from '../src/civilization/manual14-expanded-world.mjs';
import { signedVisitorSetup, walkSignedVisitorBatches } from './helpers/civ-business2-signed-visitor-route-DOT.mjs';
import { verifyHealthNativePair } from '../tools/civilization/prestige-player-health-preflight.mjs';
import { isAbsolute } from 'node:path';

assertPrestigeQualificationLaunch();
const [
  input,
  inputPin,
  manifestPin,
  receiptFile,
  receiptPin,
  healthPlanFile,
  healthPlanPin,
  out,
  nativeFile,
] = process.argv.slice(2);
assert(process.argv.length === 11 && isAbsolute(out) && !fs.existsSync(out));
const rb = fs.readFileSync;
const a = readExact(input, inputPin),
  receipt = readExact(receiptFile, receiptPin),
  healthPlan = readExact(healthPlanFile, healthPlanPin);
const eq = assert.deepStrictEqual;
const runnerSha256 = sha(rb(new URL(import.meta.url)));
eq(a.runnerSha256, runnerSha256);
const { scope, plot, files } = a,
  load = (key) => readExact(files[key].path, files[key].sha256);
eq(nativeFile, files.native.path);
const manifestFile = resolve('nonblock-stage-assets.json'),
  manifest = readExact(manifestFile, manifestPin),
  assets = manifest.assets;
eq(sha(rb('sw-m5.js')), manifest.assets['./sw-m5.js']);
const release = /const ASSET_RELEASE='([^']+)'/.exec(rb('sw-m5.js').toString())[1];
const source = load('source'),
  contract = load('contract'),
  model = visitorModel(a, source, contract);
eq([files.source.sha256, files.contract.sha256], [a.version, a.contractSha256]);
const camera = load('camera'),
  mode = planViews(a, model, camera),
  { rows, air, summary, entrance, classification } = model;
bindHealth(a, healthPlan, manifestPin);
const pair = load('pair'),
  native = load('native'),
  { placement, paving } = pair,
  expected = [sha(placement), sha(paving)];
assert(
  Array.isArray(native.results) &&
    native.site.id === scope.site &&
    native.site.classification === classification,
);
eq(native.site.biome, source.biome);
eq(hash(native.site), a.siteSha256);
const identity = describeProceduralSettlement(native.site);
assert(identity?.name);
const pairPin = files.pair.sha256,
  nativePin = files.native.sha256;
verifyHealthNativePair({
  native,
  pair,
  scope,
  plot,
  pairSha256: pairPin,
  placementContractSha256: a.contractSha256,
});
const placed = openVillagePlacementStage(placement, scope).stage,
  stage = openVillagePlacementStage(paving, scope).stage;
const accepted = native.results[0].accepted;
const winner = validateSchoolPublicApproach(accepted.publicApproachCourse, {
  scope,
  plot,
  contract,
  placement,
  paving,
  placed,
  paved: stage,
  entrance,
  classification,
});
const geometry = nativeOwnerGeometry(
  pair,
  contract,
  accepted.institutionRoad?.network?.flat() ?? accepted.institutionRoad?.course,
);
const authorityPins = ['queue', 'claims', 'owners', 'projection'];
assert(Number.isSafeInteger(a.revision) && a.revision >= 1885 && /^[a-f0-9]{40}$/.test(a.head));
eq([receipt.head, receipt.revision], [a.head, a.revision]);
eq(
  authorityPins.map((k) => receipt[k]),
  authorityPins.map((k) => files[k].sha256),
);
eq(
  [
    receipt.applied,
    receipt.actualInstalled,
    receipt.reservation.pairSha256,
    receipt.reservation.installedInputDraftSha256,
  ],
  [true, false, pairPin, inputPin],
);
assert(receipt.self.conflicts.every((e) => e.owner === a.source && e.pairSha256 === pairPin));
eq(receipt.self.hints, []);
eq(receipt.self.unresolved, []);
function current() {
  eq(sha(rb(new URL(import.meta.url))), runnerSha256);
  for (const [file, pin] of [
    [input, inputPin],
    [receiptFile, receiptPin],
    [healthPlanFile, healthPlanPin],
    [manifestFile, manifestPin],
    ...Object.values(files).map((f) => [f.path, f.sha256]),
  ]) {
    assert(isAbsolute(file) && /^[a-f0-9]{64}$/.test(pin));
    eq(sha(rb(file)), pin, 'Pinned launch input changed');
  }
  const queue = load('queue'),
    claims = load('claims');
  eq(
    [queue.registry.commit, queue.revision, claims.registry.commit, claims.queueRevision],
    [a.head, a.revision, a.head, a.revision],
  );
}
current();
const owners = ownerFileOptions([
  '--queue-revision=' + a.revision,
  '--owner-snapshot=' + files.claims.path,
  '--owner-sha256=' + files.claims.sha256,
  '--owner-pairs=' + files.owners.path,
  '--owner-pairs-sha256=' + files.owners.sha256,
]);
const healthStatic = await preflightInstalledOrdinaryPlayerHealth(healthPlan);
assert(healthStatic.ready && healthStatic.authority === false && healthStatic.actualHealth === false);
const exactCatalog = { get: id => id === a.source ? {canonicalId:a.source,sourceVersion:a.version,placement:contract,settlements:[classification]} : null, loadBlueprint: (id,intent) => id === a.source && intent.version === a.version && intent.settlement === classification ? source : null },
  resolveManual14Source = ref => resolveOriginalManual14Construction(exactCatalog,ref);
await inspectSavedVillageStage(placement, (w) => replaySchoolPublicApproach(w, winner), {
  allowCompactPack1: true, resolveManual14Source,
});
const prefix = await inspectSavedVillageStage(
  paving,
  (w) =>
    schoolPublicApproachVisitorCourse(w, winner, stage, [entrance.at, model.interior[0].map(Math.floor)], []),
  { allowCompactPack1: true, resolveManual14Source },
);
eq(prefix.at(-1), model.interior[0]);
const route = [...prefix, ...model.interior.slice(1)];
for (const room of summary.rooms) {
  room.index += prefix.length - 1;
  eq(route[room.index], room.stop);
}
const access = prefix.map(([x, y, z]) => [Math.floor(x), Math.floor(y) - 1, Math.floor(z)]);
const claim = owners.forSeed(scope.seed).review({ ...geometry, road: [...geometry.road, ...access] });
eq(claim.hints, []);
eq(claim.unresolved, []);
for (const c of claim.conflicts) {
  eq(
    [c.owner, c.version, c.pairSha256, c.origin, c.turns],
    [a.source, a.version, pairPin, plot.origin, plot.turns],
  );
  assert(receipt.self.conflicts.some((e) => e.owner === c.owner && e.pairSha256 === c.pairSha256));
}
current();
await mkdir(out);
const profile = resolve(out, 'profile'),
  report = {
    schema: 'mythwrought.business2-fresh-visitor-actual.v1',
    scope,
    plot,
    source: a.source,
    sourceVersion: a.version,
    contractSha256: a.contractSha256,
    pairPin,
    nativePin,
    roleSha256: a.roleSha256,
    claim,
    head: a.head,
    revision: a.revision,
    cameraPin: files.camera.sha256,
    manifestPin,
    inputPin,
    receiptPin,
    healthPlanPin,
    healthStatic,
    expected,
    expectedBanks: Object.fromEntries(Object.entries(stage.staged).map(([k, v]) => [k, hash(v)])),
    route,
    role: {
      kind: 'passive-public-access',
      worker: false,
      priceCoins: null,
      rooms: summary.rooms.map((x) => x.id),
      fixtures: summary.fixtures,
    },
    errors: [],
    rooms: [],
    health: [],
    network: [],
    actualInstalled: false,
    imageReviewPending: true,
    runnerSha256,
  };
const path = { rows, air, route, summary, drawing: mode.drawing },
  png = async (name, locator = null) =>
    sha(
      locator
        ? await locator.screenshot({ path: resolve(out, name) })
        : await page.screenshot({ path: resolve(out, name) }),
    ),
  json = async (name, data) =>
    writeFile(resolve(out, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const { chromium, executablePath } = ordinaryTheaterBrowserDependency({
  requireFromLauncher: createRequire(import.meta.url),
});
const mime = {
    '.html': 'text/html',
    '.mjs': 'text/javascript',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.webmanifest': 'application/manifest+json',
    '.gz': 'application/gzip',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  },
  server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/preboot')
        return res
          .writeHead(200, { 'content-type': 'text/html' })
          .end('<!doctype html><title>Isolated stock fixture</title>');
      const key = '.' + path;
      assert(Object.hasOwn(assets, key));
      const bytes = await readFile(path === '/' ? 'index.html' : key);
      assert.equal(sha(bytes), assets[key]);
      res
        .writeHead(200, {
          'content-type': path === '/' ? 'text/html' : (mime[extname(key)] ?? 'application/octet-stream'),
          'cache-control': 'no-store',
        })
        .end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
const origin = 'http://127.0.0.1:' + server.address().port,
  stop = () =>
    new Promise((ok) => {
      server.close(ok);
      server.closeAllConnections();
    });
let context, page, custody;
async function health(label, seat = null) {
  const read = () =>
    page.evaluate(() => {
      const t = window.__mythwroughtTest,
        s = document.querySelector('#scene');
      return {
        mob: t.mobStatus(),
        writer: s?.dataset.mobWriter ?? null,
        lease: t.ordinarySettlementStatus().saveLease,
        qualification: t.prestigeQualificationEcologyStatus(),
        pose: t.m5ObservedPose(),
        resident: t.flightInfo().resident,
        faults: t.gpuUploadFaults(),
      };
    });
  const result = await awaitObservedQualificationHealth({
    scope,
    read,
    record: (x) => json('health-' + label + '.json', x),
    seat,
    requireCanonicalHealth: true,
  });
  report.health.push({ label, ...result.measurement });
  return result;
}
async function launch(label) {
  current();
  context = await chromium.launchPersistentContext(profile, {
    executablePath,
    headless: true,
    viewport: mode.viewport,
    isMobile: true,
    hasTouch: true,
    args: (process.env.CHROMIUM_ARGS ?? '').split(/\s+/).filter(Boolean),
  });
  page = context.pages()[0] ?? (await context.newPage());
  await armPrestigeQualification(page, origin, scope, expected);
  page.on('pageerror', (e) => report.errors.push(e.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  page.on('dialog', (d) => d.accept());
  page.setDefaultTimeout(120000);
  await custody.begin(page, label);
}
async function boot(label) {
  const result = await navigateSealedOffline({ context, page, custody, origin, htmlSha256: assets['./'] });
  report.network.push({ label, ...result });
  await page.waitForFunction((s) => {
    const t = window.__mythwroughtTest,
      p = t?.fourBiomeProfile();
    return p?.seed === s.seed && p.generator === s.generator && t.ordinarySettlementStatus().saveLease;
  }, scope);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  (report.qualification ??= []).push(await verifyPrestigeQualification(page, scope, expected));
  await health(label + '-boot');
}
const bankOptions = { includePack3:Object.hasOwn(stage.staged,'pack3'), includeConstructionFence:Object.hasOwn(stage.staged,'constructionFence') };
async function inspect() {
  const result = await page.evaluate(
    async ({ scope, rows, air, fixtures, bankOptions }) => {
      const [
        { inspectCombinedVillagePlacement },
        { mountainV8Storage },
        { readVillagePlacementSave },
        { settlementStageDigest: sha },
        { readOrdinarySettlementIndex, verifyOrdinarySettlementLocation },
      ] = await Promise.all([
        import('/src/civilization/service-placement.mjs'),
        import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
        import('/src/civilization/placement-save-repair.mjs'),
        import('/src/civilization/combined-settlement-region.mjs'),
        import('/src/civilization/ordinary-settlement-index.mjs'),
      ]);
      const t = window.__mythwroughtTest,
        storage = mountainV8Storage(localStorage),
        isCurrent = (s) => {
          const p = t.fourBiomeProfile();
          return (
            p?.seed === scope.seed &&
            p.generator === scope.generator &&
            (!s || (s.seed === p.seed && s.generator === p.generator && (!s.site || s.site === scope.site)))
          );
        },
        journal = await inspectCombinedVillagePlacement({
          indexedDB,
          identity: scope,
          isCurrent,
          includePaving: true,
        }),
        image = readVillagePlacementSave(storage, scope.seed, bankOptions),
        row = readOrdinarySettlementIndex(storage, scope.seed, scope.generator)?.sites.find(
          (r) => r.scope.site === scope.site,
        );
      if (
        !row ||
        !(await verifyOrdinarySettlementLocation(indexedDB, row, isCurrent, async () => {
          const { openOrdinaryDesertProduction } = await import(
            '/src/civilization/ordinary-desert-production.mjs'
          );
          return (await openOrdinaryDesertProduction()).catalog;
        }))
      )
        throw Error('Ordinary exact owner not restored');
      return {
        revisions: [journal.receipt?.revision, journal.paving?.revision, journal.revision],
        expected: [journal.placementSha256, journal.pavedStageSha256],
        name: row.name,
        roads: row.roads,
        banks: Object.fromEntries(
          await Promise.all(Object.entries(image).map(async ([k, v]) => [k, await sha(JSON.stringify(v))])),
        ),
        ids: rows.map((r) => {
          if (r.manual) {
            const c = t.manual14Block(...r.at);
            return c?.asset === r.asset && c?.orientation === r.orientation ? c.numericId : null;
          }
          if (r.asset.startsWith('pack3:')) {
            const c = t.pack3Block(...r.at);
            return c?.asset === r.asset && c?.yaw === r.orientation ? c.id : null;
          }
          if (r.asset.startsWith('pack2:')) {
            const c = t.prestigePack2Cell(...r.at);
            return c?.rotation === r.orientation && c.id === t.block(...r.at) ? c.id : null;
          }
          return t.block(...r.at);
        }),
        openings: air.map((p) => t.block(...p)),
        fixtureIds: fixtures.map((f) => {
          if (f.asset.startsWith('live:')) return [t.block(...f.point), f.asset];
          const cell = t.manual14Block(...f.point);
          return [cell?.numericId, cell?.asset];
        }),
        faults: t.gpuUploadFaults(),
        passive: t.ordinaryVillageAcceptance(scope.site),
        lease: t.ordinarySettlementStatus().saveLease,
      };
    },
    { scope, rows, air: air, fixtures: summary.fixtures, bankOptions },
  );
  const occupancy = sourceVisualOccupancy(rows, result.ids);
  assert(occupancy.ok && occupancy.count === source.placements.length);
  assert.deepEqual(
    result.openings,
    air.map(() => 0),
  );
  assert.deepEqual(
    result.fixtureIds,
    summary.fixtures.map((f) => [f.id, f.asset]),
  );
  assert.deepEqual(result.faults, []);
  assert.equal(result.lease, true);
  assert.deepEqual(result.revisions, [1, 2, 2]);
  assert.deepEqual(result.expected, expected);
  assert.deepEqual(result.banks, report.expectedBanks);
  assert.deepEqual(
    result.roads,
    stage.road.map((c) => c.at.join(',')),
  );
  assert.equal(result.name, identity.name);
  assert.equal(result.passive.site.site, scope.site);
  assert.deepEqual(result.passive.citizens, []);
  assert.equal(result.passive.tradeAvailable, false);
  const { ids, passive, ...rest } = result;
  return {
    ...rest,
    occupancy,
    idsSha256: hash(ids),
    passive: { site: passive.site.site, citizens: passive.citizens, tradeAvailable: passive.tradeAvailable },
  };
}
async function stand(point, label) {
  const setup = signedVisitorSetup(point);
  await page.evaluate((p) => window.__mythwroughtTest.teleportCave(...p), setup.teleport);
  await health(label, setup.healthSeat);
  return setup.healthSeat;
}
async function walk(points) {
  return walkSignedVisitorBatches(points, (batch,remaining)=>walkStockStopBatch(page,batch,0,remaining,true));
}
try {
  custody = await startColdCustody(profile, origin);
  report.browserCustody = custody.data;
  await launch('warm');
  custody.observeNavigation(origin + '/preboot');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' });
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  report.worker = await page.evaluate(async (release) => {
    const cache = await caches.open('mythwrought-m5-shell-' + release),
      port = new MessageChannel(),
      answer = new Promise((ok) => {
        port.port1.onmessage = (e) => ok(e.data);
      });
    navigator.serviceWorker.controller.postMessage('mythwrought-worker-release', [port.port2]);
    return { release: await answer, count: (await cache.keys()).length };
  }, release);
  assert.deepEqual(report.worker, { release, count: Object.keys(assets).length - 2 });
  assert(
    await recoverScopedSettlementFixture(page, {
      identity: scope,
      placement,
      paving,
      expected,
      name: identity.name,
    }),
  );
  await boot('warm');
  report.before = await inspect();
  report.whole = await withQualificationCanvasMode(page, mode.drawing, async () => {
    await awaitOwnedCanvasLayout(page, mode.drawing, { record: (x) => json('canvas-layout.json', x) });
    return wholeLodge(page, out, path, camera, health);
  });
  assert.equal(report.whole.length, camera.views.length);
  assert.deepEqual(await inspect(), report.before);
  report.routeSetup = {
    seat: await stand(route[0], 'route-start'),
    scope: 'standard exact signed start setup, not walked evidence',
  };
  // Actual signed public road start, aimed at the registered entrance at player height.
  report.front = await roomPhoto(page,out,{id:'signed-public-entry-front',target:entrance.at},route[0],'front');
  await health('front');
  const chunks = [];
  let from = 0;
  for (const [i, room] of summary.rooms.entries()) {
    const to = room.index + 1;
    const x = await walk(route.slice(from, to));
    chunks.push(x);
    from = to;
    report.rooms.push(await roomPhoto(page, out, room, route[room.index], i));
    await health('room-' + i);
  }
  assert.equal(from, route.length);
  report.inward = {
    completed: chunks.flatMap((x) => x.completed),
    blocked: chunks.find((x) => x.blocked)?.blocked ?? null,
    chunks,
  };
  report.inside = await png('inside.png');
  report.outward = await walk(route.toReversed());
  checkTrips(report, route);
  await health('return');
  report.returned = await png('returned.png');
  await page.locator('#menu').tap();
  if ((await page.locator('#advancedMenu').getAttribute('open')) === null)
    await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  report.settingsSave = 'World edits verified and saved';
  report.saveImage = await png('settings-save.png');
  report.saved = await inspect();
  assert.deepEqual(report.saved, report.before);
  await health('saved');
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed('warm');
  await stop();
  await assert.rejects(
    fetch(origin, { signal: AbortSignal.timeout(4000) }),
    (e) => e.cause?.code === 'ECONNREFUSED',
  );
  report.originClosed = 'ECONNREFUSED';
  await launch('cold');
  await boot('cold');
  report.cold = await inspect();
  assert.deepEqual(report.cold, report.saved);
  const coldWholeOut = resolve(out, 'cold-whole'); await mkdir(coldWholeOut);
  report.coldWhole = await withQualificationCanvasMode(page, mode.drawing, async () => {
    await awaitOwnedCanvasLayout(page, mode.drawing, {record: x => json('cold-canvas-layout.json', x)});
    return wholeLodge(page, coldWholeOut, path, camera, (label,seat) => health('cold-'+label,seat));
  });
  assert.equal(report.coldWhole.length, camera.views.length);
  assert.deepEqual(await inspect(), report.saved);
  report.coldFrontSetup = await stand(route[0], 'cold-front-setup');
  report.coldFront = await roomPhoto(page,out,{id:'signed-public-entry-front',target:entrance.at},route[0],'cold-front');
  await health('cold-front');
  const room = summary.rooms.at(-1);
  report.coldSetup = {
    seat: await stand(route[room.index], 'cold-room-setup'),
    scope: 'exact signed grounded camera setup after restore; no route credit',
  };
  report.coldRoom = await roomPhoto(page, out, room, route[room.index], 'cold');
  await health('cold-room');
  assert.deepEqual(await inspect(), report.saved);
  await context.close();
  context = null;
  await custody.closed('cold');
  await json('cold-custody.json', {
    sessions: await readSessions(profile),
    documentHistory: await readDocumentHistory(profile, report.browserCustody),
  });
  assert.deepEqual(report.errors, []);
  current();
  report.ok = true;
  report.actualInstalled = true;
  report.catalogCredit = 0;
} catch (e) {
  report.ok = false;
  report.error = String(e);
  if (page && !page.isClosed()) await png('failure.png').catch(() => {});
  throw e;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await json('report.json', report);
}
