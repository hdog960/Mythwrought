import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';

const seed = Number(process.env.BRASSFAN_SEED);
const output = process.env.BRASSFAN_STOCK_REPORT;
assert.ok(Number.isSafeInteger(seed) && output, 'Set BRASSFAN_SEED and BRASSFAN_STOCK_REPORT');
const compoundPath = process.env.BRASSFAN_COMPOUND;
const yardWorkdayPath = process.env.BRASSFAN_YARD_WORKDAY;
const origin = process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4331/';
const appUrl = new URL('?alpha-preview', origin).href;
const draftUrl = new URL('brassfan-disposable-preparation', origin).href;
const root = new URL('../', import.meta.url);
const directory = new URL('assets/civilization/seed' + seed + '-v55-brassfan/', root);
const evidence = new URL('docs/developer-checkpoints/evidence/2026-12-12/', root);
const [
  { review }, roomsBySeed, { openVillagePlacementStage, villagePlacementReceiptReference },
  { SELECTED_SEED_KEY, worldSlotKey },
] = await Promise.all([
  import(new URL('review.mjs', directory)),
  readFile(new URL('v855-brassfan-room-stances.json', evidence), 'utf8').then(JSON.parse),
  import(new URL('src/civilization/placement-stage.mjs', root)), import(new URL('src/seeds.mjs', root)),
]);
const rooms = roomsBySeed.find(row => row.seed === seed).rooms;
const { scope, placementSha256, pavedStageSha256 } = review;
const record = gunzipSync(await readFile(new URL('paving.json.gz', directory))).toString('utf8');
assert.equal(createHash('sha256').update(record).digest('hex'), pavedStageSha256);
const { stage } = openVillagePlacementStage(record, scope);
let compound = null;
let yardWorkday = null;
if (compoundPath) {
  assert.equal(seed, 30231);
  const bytes = await readFile(compoundPath);
  const { found, compound: draft, productionAdmitted } = JSON.parse(compoundPath.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  assert.deepEqual(found.scope, scope);
  assert.equal(productionAdmitted, false);
  assert.equal(draft.priorPavingSha256, pavedStageSha256);
  assert.equal(draft.priorRoadCells, stage.road.length);
  assert.equal(createHash('sha256').update(draft.extensionRecord).digest('hex'), draft.extensionSha256);
  const { stage: extension } = openVillagePlacementStage(draft.extensionRecord, scope);
  assert.equal(extension.extension, 'lumberyard-01');
  assert.deepEqual(extension.before, stage.staged);
  assert.deepEqual(extension.plots, draft.sourcePlots);
  assert.deepEqual(extension.plots.slice(0, -1), stage.plots);
  assert.equal(draft.originalGeometry.length, 1806);
  assert.equal(draft.cobbles.length, 28);
  compound = { ...draft, extension, reference: villagePlacementReceiptReference(scope, draft.extensionSha256, 'extension', extension.extension) };
  if (yardWorkdayPath) {
    yardWorkday = JSON.parse(await readFile(yardWorkdayPath, 'utf8'));
    const plot = extension.plots.at(-1);
    assert.deepEqual([yardWorkday.scope, yardWorkday.stage, yardWorkday.canonicalId, yardWorkday.sourceVersion, yardWorkday.origin],
      [scope, draft.extensionSha256, plot.canonicalId, plot.sourceVersion, plot.origin]);
    assert.ok(yardWorkday.traversal.every(run => run.ok));
  }
}
assert.ok(!yardWorkdayPath || yardWorkday, 'The original workday requires the authenticated compound placement');
let snow = null;
if (seed === 30231 && !compound) {
  const [{ review: snowReview }, witness, views] = await Promise.all([
    import(new URL('assets/civilization/seed30231-v55-icehook/review.mjs', root)),
    readFile(new URL('v857-icehook/native-witness.json.gz', evidence)).then(gunzipSync).then(JSON.parse),
    readFile(new URL('v857-icehook/visual-positions.json', evidence), 'utf8').then(JSON.parse),
  ]);
  assert.equal(createHash('sha256').update(witness.paving).digest('hex'), snowReview.pavedStageSha256);
  snow = { review: snowReview, views, stage: openVillagePlacementStage(witness.paving, snowReview.scope).stage };
}
const finalStage = snow?.stage ?? stage;
const source = JSON.parse(await readFile(new URL('v855-native-brassfan-approaches.json', evidence), 'utf8')).results.find(row => row.scope.seed === seed);
const receptionPath = process.env.BRASSFAN_RECEPTION_PLAN;
const reception = receptionPath ? JSON.parse(await readFile(receptionPath,'utf8')).evidence
  .find(row => row.scope.seed===seed) : null;
if(receptionPath)assert.ok(reception,'Native Brassfan reception witness is required for this seed');
const paidLodging = process.env.BRASSFAN_LODGING === '1';
if (paidLodging) assert.ok(compound && reception && yardWorkday, 'Paid lodging requires the authenticated reception and yard purse');
assert.equal(source.pavingSha256, pavedStageSha256);
const expectedPlacement = villagePlacementReceiptReference(scope, placementSha256);
const expectedPaving = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
const readWorkday = () => page.evaluate(key=>localStorage.getItem(key),
  V8_STORAGE_PREFIX+'mythwrought-civ-brassfan-innkeeper-workday-v1:'+seed);
const historical = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), save: JSON.stringify({
  schema: 1, seed: 179, edits: [[42, 64, -42, 3]],
}) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 720, height: 360 }, isMobile: true, hasTouch: true });
let page = await context.newPage();
const report = { scope, stage: 'install and cache exact Alpha candidate', errors: [], rooms: [] };
const wait = (predicate, values, timeout = 90000) => page.waitForFunction(predicate, values, { timeout, polling: 100 });
const active = async () => {
  const result = await wait(({ seed, generator }) => {
    const notice = document.querySelector('#notice');
    if (!notice.hidden && /refused|paused/.test(notice.textContent)) return notice.textContent;
    const session = window.__mythwroughtTest?.fourBiomeProfile();
    const scene = document.querySelector('#scene');
    return session?.seed === seed && session.generator === generator && notice.hidden &&
      scene.dataset.mobWriter === 'active';
  }, scope, 150000);
  assert.equal(await result.jsonValue(), true);
};
const readReceipts = (region = scope) => page.evaluate(async scope => {
  const { readReviewedSettlementReceipts } = await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({ ...scope, indexedDB, verifyCurrent: () => true });
}, region);
const readTerrain = () => page.evaluate(async ({ seed, includePack3 }) => {
  const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  return readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3 });
}, { seed, includePack3: Object.hasOwn(finalStage.staged, 'pack3') });

async function observeSnowBuildings(views) {
  const observed = [];
  for (const { canonicalId, title, views: [view] } of views) {
    await page.evaluate(({ stance: [x, feet, z], aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), Math.ceil(feet), Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      game.aimAtStagedPoint(...aim);
    }, view);
    await wait(({ stance: [x, feet, z], sight }) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose(), scene = document.querySelector('#scene');
      const [sx, sy, sz] = sight;
      return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .05 &&
        scene.dataset.pendingChunks === '0' && game.block(sx, sy, sz) !== 0;
    }, view);
    observed.push({ canonicalId, title, stance: view.stance, sight: view.sight });
  }
  return observed;
}

async function observeRoom(room) {
  const { standing, anchor, floor, variant, rotation } = room;
  await page.evaluate(({ standing, anchor }) => {
    window.__mythwroughtTest.teleportCave(...standing);
    window.__mythwroughtTest.aimAtStagedPoint(anchor[0] + .5, anchor[1] + .35, anchor[2] + .5);
  }, room);
  return (await wait(({ standing: [x, feet, z], anchor, floor, variant, rotation }) => {
    const game = window.__mythwroughtTest, current = game.m5ObservedPose(), scene = document.querySelector('#scene');
    const bed = game.pack5Block(...anchor);
    if (!current.onGround || current.creative || Math.abs(current.feet - feet) >= .04 ||
       Math.hypot(current.x - x - .5, current.z - z - .5) >= .09 || scene.dataset.pendingChunks !== '0' ||
       game.block(x, feet - 1, z) !== floor || bed?.symbolicId !== 'pack5:082' ||
       bed.variant !== variant || bed.rotation !== rotation) return null;
    return { pose: current, anchor: bed.anchor, variant: bed.variant, rotation: bed.rotation };
  }, { standing, anchor, floor, variant, rotation })).jsonValue();
}

async function enterReception(){
  const point=reception.plan.publicStance;
  const station=reception.plan.route.at(-1);
  await page.evaluate(({point,station})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(...point);
    game.aimAtStagedPoint(station[0],station[1]+1.05,station[2]);
  },{point,station});
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    return pose.onGround&&!pose.creative&&game.flightInfo().resident&&
      Math.hypot(pose.x-x-.5,pose.feet-y,pose.z-z-.5)<.08;
  },point);
}

async function observeReception(){
  report.stage='walk the original innkeeper workday and service the reception';
  await enterReception();
  const moving=await (await wait(()=>{
    const live=window.__mythwroughtTest.stockBrassfanReception();
    return live?.workday?.intent==='walk-to-brassfan-reception'&&live.workday.actor?.grounded&&live.workday;
  })).jsonValue();
  assert.equal(moving.id,reception.plan.id);
  assert.equal(moving.registrationRevision,1);
  assert.equal(moving.placementRevision,1);
  const serving=await (await wait(seed=>{
    const live=window.__mythwroughtTest.stockBrassfanReception();
    return live?.workday?.intent==='staff-brassfan-reception'&&live.workday.actor?.grounded&&
      live.access?.id==='brassfan-reception-'+seed&&live;
  },seed)).jsonValue();
  assert.deepEqual(serving.access.point,reception.plan.publicStance);
  assert.equal(serving.workday.id,moving.id);
  const capture=process.env.BRASSFAN_RECEPTION_CAPTURE;
  if(capture)await page.screenshot({path:capture});

  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  const bytes=await readWorkday();
  assert.ok(bytes);
  const saved=JSON.parse(JSON.parse(bytes).payload);
  assert.equal(saved.id,reception.plan.id);
  assert.equal(saved.placement,placementSha256);
  report.reception={moving,serving,saved,samePlacementAndPaving:true};
  return bytes;
}

function observePageErrors() {
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
}

async function prepareCompoundPredecessor() {
  await context.route(draftUrl, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  const setup = await context.newPage();
  await setup.goto(draftUrl);
  await setup.evaluate(async ({ seed, generator }) => {
    const [{ createMountainV8IsolatedWorld }, { mountainV8Storage }, { reviewedSettlementReservationKey }, service] =
      await Promise.all([
        import('/src/manual-biomes/mountain-v8-new-world-admission.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
        import('/src/civilization/placement-owner.mjs'), import('/src/civilization/service-placement.mjs'),
      ]);
    await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
    // Reproduce the supported historical prefix with only the Brassfan reservation.
    mountainV8Storage(localStorage).setItem(reviewedSettlementReservationKey(seed), generator);
    window.compoundPlacementService = service;
  }, scope);
  return setup;
}

async function walkCompoundPoint(point) {
  await page.evaluate(([x,,z]) => {
    document.activeElement?.blur();
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x - pose.x, z - pose.z), 0);
  }, point);
  await page.keyboard.down('w');
  try {
    const result = await page.evaluate(([x, feet, z]) => new Promise(resolve => {
      const game = window.__mythwroughtTest, start = performance.now();
      const sample = () => {
        const pose = game.m5ObservedPose(), dx = x - pose.x, dz = z - pose.z;
        const distance = Math.hypot(dx, dz);
        if (pose.onGround && !pose.creative && Math.abs(pose.feet - feet) < .05 && distance < .12 ||
            performance.now() - start > 24000) {
          document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
          resolve({ pose, distance });
          return;
        }
        if (distance > .085) game.setOrientation(Math.atan2(dx, dz), 0);
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    }), point);
    assert.ok(result.pose.onGround && !result.pose.creative && result.distance < .12 &&
      Math.abs(result.pose.feet - point[1]) < .05, JSON.stringify({ point, ...result }));
    return result.pose;
  } finally { await page.keyboard.up('w'); }
}

async function readYardLedger() {
  return page.evaluate(async scope => {
    const [{ openGameplayTransactions }, { mountainV8DatabaseFactory }, { combinedVillagePlacementScope }] = await Promise.all([
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/service-placement.mjs'),
    ]);
    const ownerScope = combinedVillagePlacementScope(scope);
    const owner = await openGameplayTransactions({ indexedDB: mountainV8DatabaseFactory(indexedDB), scope: ownerScope,
      readContext: () => ({ ...ownerScope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
      existingOnly: true, canInitialize: () => false, initialState: '{}', validateState: () => true, plan: () => null });
    if (!owner) throw Error('Missing original lumberyard ledger');
    try {
      const state = await owner.snapshot();
      if (!state.ok) throw Error('Original lumberyard ledger could not be reopened');
      return state.raw;
    } finally { owner.close(); }
  }, scope);
}

async function qualifyYardWorkday() {
  report.stage = 'verify stocked lumber from the original shaded workday';
  const { origin, route, observer, canonicalId, sourceVersion } = yardWorkday;
  const center = at => at.map((value, axis) => origin[axis] + value + (axis === 1 ? 0 : .5));
  for (const stop of route.slice(1, -2)) await walkCompoundPoint(center(stop));
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.waitFor({ state: 'hidden' });
  const reached = await walkCompoundPoint(center(observer));
  const worker = await (await wait(() => {
    const row = window.__mythwroughtTest.stockDesertLumberyardWorker();
    return row?.actor?.grounded && row.intent === 'sort-sawn-stock' && row.completedCycles > 0 && row;
  }, null, 150000)).jsonValue();
  assert.deepEqual([worker.registrationRevision, worker.placementRevision], [1, 3]);
  await trade.tap();
  const dialog = page.getByRole('dialog', { name: 'Trade at Desert Lumberyard' });
  const offer = dialog.getByRole('article').filter({ hasText: 'Buy Splitwood Slat' });
  await offer.getByRole('button', { name: 'Review offer' }).tap();
  await dialog.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Confirm trade' }).tap();
  await dialog.getByText('Trade confirmed.', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap();
  const raw = await readYardLedger();
  const ledger = JSON.parse(raw), { merchantOffer, merchantAccount, inventory } = JSON.parse(ledger.state);
  const itemId = 'artifice:material:splitwood-slat';
  const delivery = ledger.receipts.find(row => row.request.source === 'civ:commerce:restock');
  const supply = JSON.parse(delivery.outcome);
  assert.deepEqual([merchantOffer.placementReference, merchantOffer.terms.merchantId, merchantOffer.terms.placementVersion,
    inventory.stock[itemId], merchantAccount.wallet, merchantAccount.funds],
    [compound.reference, canonicalId, sourceVersion, 1, 880, 1120]);
  assert.deepEqual([supply.itemId, supply.merchantId, supply.quantity, merchantAccount.stock],
    [itemId, canonicalId, supply.cycle, supply.cycle - 1]);
  assert.ok(supply.cycle > 0 && supply.cycle <= worker.completedCycles);
  return { reached, neighborRefused: true, worker, delivery, merchantAccount, inventory, exactLedger: raw };
}

async function qualifyLodging(verifySave) {
  const cold = async raw => {
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    await active();
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await verifySave();
    assert.equal(await readYardLedger(), raw);
  };
  report.stage = 'rent an original Brassfan room from the shared lumberyard purse';
  const before = JSON.parse(await readYardLedger());
  assert.equal(JSON.parse(before.state).merchantAccount.wallet, 880);
  await enterReception();
  await page.getByRole('button', { name: 'Rent a room', exact: true }).tap({ timeout: 240000 });
  const dialog = page.getByRole('dialog', { name: 'Brassfan Caravan Court Inn', exact: true });
  const choice = dialog.getByLabel('Guest room');
  assert.deepEqual(await choice.locator('option').allTextContents(),
    ['West guest room', 'Middle guest room', 'East guest room']);
  await choice.selectOption('west-guest');
  await dialog.getByRole('button', { name: 'Rent room for 120 coins', exact: true }).tap();
  const status = label => wait(text => document.querySelector('#status').textContent === text, label);
  await status('Room rented. Rest at your guest bed.');
  const saved = await readYardLedger();
  const paid = JSON.parse(saved);
  const checkIn = paid.receipts.at(-1);
  assert.deepEqual(paid.receipts, [...before.receipts, checkIn]);
  assert.equal(checkIn.request.source, 'civ:lodging:check-in');
  const [inn] = stage.plots;
  assert.deepEqual(JSON.parse(checkIn.outcome), {
    kind: 'lodging-check-in', canonicalId: inn.canonicalId, room: 'west-guest',
    currencyRef: 'adventure:coin', units: 120, stayRevision: checkIn.revision,
  });
  const binding = { placementReference: expectedPlacement, canonicalId: inn.canonicalId,
    sourceVersion: inn.sourceVersion, room: 'west-guest' };
  const paidState = JSON.parse(paid.state);
  assert.equal(paidState.merchantAccount.wallet, 760);
  assert.deepEqual(paidState.lodging, { funds: 120, stay: { binding, revision: checkIn.revision } });
  report.lodging = { checkIn, walletBefore: 880, walletAfter: 760 };
  report.stage = 'verify the cold paid entitlement at its original guest bed';
  await cold(saved);
  const rest = page.getByRole('button', { name: 'Rest in rented room', exact: true });
  const west = rooms.find(room => room.room === 'west-guest');
  await observeRoom(rooms.find(room => room.room === 'middle-guest'));
  assert.equal(await rest.isVisible(), false);
  await observeRoom(west);
  await rest.tap();
  await status('You rest in the west guest room.');
  const final = await readYardLedger();
  const spent = JSON.parse(final);
  const restReceipt = spent.receipts.at(-1);
  assert.deepEqual(spent.receipts, [...paid.receipts, restReceipt]);
  assert.equal(restReceipt.request.source, 'civ:lodging:rest');
  assert.deepEqual(JSON.parse(restReceipt.outcome), { kind: 'lodging-rest', canonicalId: inn.canonicalId,
    room: 'west-guest', stayRevision: checkIn.revision });
  const settled = JSON.parse(spent.state);
  assert.deepEqual(settled.lodging, { funds: 120, stay: null });
  assert.equal(settled.merchantAccount.wallet, 760);
  await cold(final);
  await observeRoom(west);
  assert.equal(await rest.isVisible(), false);
  Object.assign(report.lodging, { restReceipt, wrongRoomRefused: true, repeatRefused: true, exactOfflineLedger: true });
}

async function qualifyCompound(setup, receipts) {
  report.stage = 'apply the verified extension to the isolated Brassfan-only predecessor';
  await page.close();
  const result = await setup.evaluate(({ scope, record, placementReference, pavingReference, extensionReference }) =>
    window.compoundPlacementService.placeCombinedReviewedExtension({
      scope, record, placementReference, pavingReference, extensionReference, storage: localStorage, indexedDB,
      verifyWriteAuthority: candidate => candidate.seed === scope.seed && candidate.site === scope.site &&
        candidate.generator === scope.generator,
    }), { scope, record: compound.extensionRecord, placementReference: expectedPlacement,
      pavingReference: expectedPaving, extensionReference: compound.reference });
  assert.ok(result.ok, JSON.stringify(result));
  assert.equal(result.receipt.revision, 3);
  await setup.close();
  page = await context.newPage();
  observePageErrors();
  assert.ok((await page.goto(appUrl, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  const verifySave = async () => {
    assert.deepEqual(await readReceipts(), receipts);
    assert.deepEqual(await readTerrain(), compound.extension.staged);
    const record = await page.evaluate(async reference => {
      const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
      return readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
    }, compound.reference);
    assert.ok(record?.ok && record.replayed);
    assert.deepEqual(record.receipt, result.receipt);
  };
  await verifySave();
  report.stage = 'walk from the original cobbled road to the exact original lumberyard courtyard';
  const route = compound.fullRoute;
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(feet), Math.floor(z)), route[0]);
  await wait(([x,feet,z]) => {
    const game = window.__mythwroughtTest, p = game.m5ObservedPose();
    return p.onGround && !p.creative && game.flightInfo().resident && Math.hypot(x-p.x,feet-p.feet,z-p.z) < .05;
  }, route[0], 18000);
  const visited = [];
  const capture = async (suffix, aim) => {
    const base = process.env.BRASSFAN_COMPOUND_CAPTURE;
    if (!base) return null;
    const frames = await page.evaluate(aim => {
      window.__mythwroughtTest.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, aim);
    await wait(frames => Number(document.querySelector('#scene').dataset.renderedFrames) > frames + 4, frames);
    const filename = base + '-' + suffix + '.png';
    const bytes = await page.screenshot({ path: filename });
    return { suffix, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
  };
  let approach = null;
  for (let index = 1; index < route.length; index++) {
    const point = route[index], prior = route[index - 1], next = route[index + 1];
    const level = next && prior[1] === point[1] && next[1] === point[1];
    if (index !== compound.approachIndex && level &&
        [0,2].every(axis => point[axis] - prior[axis] === next[axis] - point[axis])) continue;
    visited.push({ point, pose: await walkCompoundPoint(point) });
    if (index === compound.approachIndex) approach = await capture('approach', [-2617.5, 16, 1168.5]);
  }
  const courtyard = await capture('courtyard', [-2617.5, 16, 1156.5]);
  const verifyBuilt = () => page.evaluate(({ originalGeometry, priorRoad, newRoad }) => {
    const game = window.__mythwroughtTest;
    const originalCells = originalGeometry.filter(({ at, id, asset, orientation }) => game.block(...at) === id &&
      (orientation === undefined || (game.manual14Block(...at)?.asset === asset &&
        game.manual14Block(...at)?.orientation === orientation))).length;
    const cobbles = roads => roads.filter(({ at, state }) => game.block(...at) === state.id).length;
    const { glError, contextLost } = game.mobAcceptanceSnapshot();
    return { originalCells, priorCobbles: cobbles(priorRoad), newCobbles: cobbles(newRoad), glError, contextLost };
  }, { originalGeometry: compound.originalGeometry, priorRoad: stage.road, newRoad: compound.cobbles });
  const expected = { originalCells: 1806, priorCobbles: 44, newCobbles: 28, glError: 0, contextLost: false };
  assert.deepEqual(await verifyBuilt(), expected);
  const yard = yardWorkday && await qualifyYardWorkday();
  report.stage = 'cold reopen the extension and historical rooms with the origin disconnected';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  await verifySave();
  assert.deepEqual(await verifyBuilt(), expected);
  if (yard) {
    assert.equal(await readYardLedger(), yard.exactLedger);
    const { exactLedger, ...service } = yard;
    report.yard = { ...service, ledgerSha256: createHash('sha256').update(exactLedger).digest('hex'), exactColdCommerce: true };
  }
  if (paidLodging) await qualifyLodging(verifySave);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  return { ...expected, walkedNativePositions: route.length, visited, captures: [approach, courtyard],
    placementAndPavingExact: true, extensionReceipt: result.receipt, coldSaveExact: true, productionAdmitted: false };
}

observePageErrors();
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, save);
  }, historical);
  await page.goto(appUrl);
  await wait(() => Boolean(window.__mythwroughtTest));
  const supported = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  });
  assert.equal(supported, true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const setup = compound ? await prepareCompoundPredecessor() : null;
  await context.setOffline(true);
  report.stage = 'start an ordinary new seed with the origin disconnected';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const receipts = await readReceipts();
  assert.deepEqual(receipts.scope, scope);
  assert.deepEqual([receipts.placement.revision, receipts.paving.revision], [1, 2]);
  assert.equal(receipts.placement.request.evidence, expectedPlacement);
  assert.equal(receipts.paving.request.evidence, expectedPaving);
  assert.equal(receipts.paving.outcome, expectedPaving);
  assert.deepEqual(await readTerrain(), finalStage.staged);
  const paved = await page.evaluate(road => road.filter(row => window.__mythwroughtTest.block(...row.at) === row.state.id).length, stage.road);
  assert.equal(paved, stage.road.length);
  report.paved = paved;
  let snowReceipts;
  if (snow) {
    report.stage = 'verify the Snow village and retained Brassfan receipt';
    const { review: snowReview, views } = snow;
    snowReceipts = await readReceipts(snowReview.scope);
    assert.deepEqual(snowReceipts.scope, snowReview.scope);
    assert.deepEqual([snowReceipts.placement.revision, snowReceipts.paving.revision], [1, 2]);
    assert.equal(snowReceipts.placement.request.evidence,
      villagePlacementReceiptReference(snowReview.scope, snowReview.placementSha256));
    assert.equal(snowReceipts.paving.outcome, villagePlacementReceiptReference(snowReview.scope, snowReview.pavedStageSha256, 'road'));
    const cobbles = await page.evaluate(road => road.filter(row => window.__mythwroughtTest.block(...row.at) === row.state.id).length,
      finalStage.road);
    assert.equal(cobbles, finalStage.road.length);
    report.snow = { scope: snowReview.scope, cobbles, buildings: await observeSnowBuildings(views) };
  }

  report.stage = 'verify every original guest bed from grounded Survival';
  for (const room of rooms) report.rooms.push({ id: room.room, ...await observeRoom(room) });
  const workday = reception && !paidLodging ? await observeReception() : null;

  if (setup) report.compound = await qualifyCompound(setup, receipts);
  else {
    report.stage = 'reopen exact construction, roads and rooms offline';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await active();
    assert.deepEqual(await readReceipts(), receipts);
    assert.deepEqual(await readTerrain(), finalStage.staged);
  }
  if (snow) assert.deepEqual(await readReceipts(snow.review.scope), snowReceipts);
  if(workday){
    assert.equal(await readWorkday(),workday);
    await enterReception();
    const restored=await (await wait(()=>{
      const live=window.__mythwroughtTest.stockBrassfanReception();
      return live?.workday?.restored&&live.workday.actor?.grounded&&live.workday;
    })).jsonValue();
    assert.equal(restored.id,reception.plan.id);
    report.reception.restored=restored;
    report.reception.exactColdWorkday=true;
  }
  for (const room of rooms) assert.equal((await observeRoom(room)).variant, room.variant);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, exactOfflineRecovery: true,
    placementSha256, pavedStageSha256, nativeApproachPositions: source.road.length, oldSavePreserved: true });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose() })).catch(() => null);
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
