import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { reviewedAuthoredReceiptPins } from '../../src/civilization/reviewed-authored-source.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(process.env.MW_STOCK_AUTHORED_STAGE ?? resolve(import.meta.dirname, '../..'));
const marketMode = process.argv.includes('--duneclasp-workday');
const gateMode = process.argv.includes('--duneclasp-gates');
assert.ok(!(marketMode && gateMode));
const seed = -88, oldSeed = 180, cell = [-2018, 5, -286];
const references = reviewedAuthoredReceiptPins(seed, generator, 2).map(
  ({ site, sha256, placementSha256, roadSha256 = sha256, extensionPins = [] }) => {
    const scope = { site, seed, generator };
    return [villagePlacementReceiptReference(scope, placementSha256, 'placement'),
      villagePlacementReceiptReference(scope, roadSha256, 'road'),
      ...extensionPins.map(({ sha256, extension }) => villagePlacementReceiptReference(scope, sha256, 'extension', extension))];
  });
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/prepare') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Prepare stock audit</title>');
  const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : decodeURIComponent(pathname)));
  if (!path.startsWith(root + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(path);
    response.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

const timeout = 180_000;
let browser, page, phase = 'historical world and service worker';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext({ viewport: { width: 900, height: 500 }, acceptDownloads: true });
  page = await context.newPage();
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.goto(origin + '/prepare');
  const old = await page.evaluate(async ({ oldSeed, seed, generator, marketMode }) => {
    const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
    const { mountainV8Storage, setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
    const { worldSlotKey } = await import('/src/seeds.mjs');
    const { BLOCK } = await import('/src/voxel.mjs');
    if (marketMode) {
      const { RENDER_PREF } = await import('/src/render-budget.mjs');
      localStorage.setItem(RENDER_PREF, 'economy');
    }
    const storage = mountainV8Storage(localStorage);
    const { world } = await createMountainV8IsolatedWorld(String(oldSeed), { confirmed: true, generator });
    if (!world.set(0, 200, 0, BLOCK.WOOD) || !saveM2World(storage, world).ok) throw Error('Historical test edit could not save');
    if (marketMode) {
      const { reserveNewReviewedSettlement } = await import('/src/civilization/reviewed-settlement-startup.mjs');
      const fresh = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      if (!saveM2World(storage, fresh.world).ok) throw Error('The fresh authored slot could not save');
      reserveNewReviewedSettlement(storage, seed, generator);
    }
    setMountainV8Active(localStorage, true);
    const key = worldSlotKey(oldSeed);
    return { key, bytes: storage.getItem(key) };
  }, { oldSeed, seed, generator, marketMode });
  const launch = origin + '/?alpha-preview=1';
  const ready = async expected => {
    await page.waitForFunction(seed => window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed ||
      document.querySelector('#notice')?.textContent.includes('World creation refused') ||
      /^(?:World not changed|New world refused)/.test(document.querySelector('#seedMessage')?.textContent), expected,
    { timeout, polling: 200 });
    assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), expected,
      (await page.locator('#notice').textContent()) + '\n' + failures.join('\n'));
  };
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  await ready(marketMode ? seed : oldSeed);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout, polling: 250 });
  await context.setOffline(true);
  const creationStart = performance.now();
  if (!marketMode) {
    phase = 'offline world creation';
    await page.locator('#menu').click();
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').click();
    await ready(seed);
  }
  const creationMs = Math.round(performance.now() - creationStart);
  const read = () => page.evaluate(async ({ references, seed, old }) => {
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const { reviewedSettlementReservationKey } = await import('/src/civilization/placement-owner.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { authoredTerrainSlotKey } = await import('/src/persistence.mjs');
    const scoped = mountainV8Storage(localStorage);
    const { pack2, manual14, pack5, base } = readVillagePlacementSave(scoped, seed);
    const receipts = await Promise.all(references.map(chain => Promise.all(chain.map(reference =>
      readCombinedVillagePlacementReceipt({ reference, indexedDB, isCurrent: () => true })))));
    const finalBuildings = chain => JSON.parse(chain[chain.length === 2 ? 0 : chain.length - 1].receipt.outcome).placements.length;
    return { build: document.querySelector('meta[name="mythwrought-release"]').content,
      buildings: receipts.reduce((count, chain) => count + finalBuildings(chain), 0),
      receipts: receipts.map(chain => chain.map(({ receipt }) => ({ revision: receipt.revision, reference: JSON.parse(receipt.request.evidence) }))),
      descriptor: JSON.parse(scoped.getItem(authoredTerrainSlotKey(seed))), pack2: JSON.parse(pack2[0]).cells.length,
      manual14: JSON.parse(manual14[0]).entries.length, pack5: JSON.parse(pack5[0]).entries.length,
      retired: scoped.getItem(reviewedSettlementReservationKey(seed)) === null, historicalExact: scoped.getItem(old.key) === old.bytes,
      edits: JSON.parse(base[0]).edits, controller: Boolean(navigator.serviceWorker.controller), offline: !navigator.onLine };
  }, { references, seed, old });
  const pristine = await read();
  assert.deepEqual([pristine.buildings, pristine.pack2, pristine.manual14, pristine.pack5], [51, 6258, 1362, 119]);
  assert.deepEqual(pristine.receipts.map(chain => chain.map(({ revision }) => revision)), [[1, 2], [1, 2], [1, 2, 3, 4]]);
  assert.deepEqual(pristine.receipts.map(chain => chain.map(({ reference }) => JSON.stringify(reference))), references);
  assert.equal(pristine.descriptor.version, 2);
  assert.deepEqual(pristine.edits, []);
  assert.ok(pristine.historicalExact && pristine.retired && pristine.controller && pristine.offline);
  if (gateMode) {
    phase = 'original Duneclasp grouped stock gates';
    const gates = await verifyDuneclaspGates(page, ready);
    assert.deepEqual(await read(), pristine);
    assert.deepEqual(failures, []);
    process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), build: pristine.build,
      seed, generator, gates, originalReceipts: pristine.receipts, historicalSaveExact: true }, null, 2) + '\n');
  } else if (marketMode) {
    phase = 'Duneclasp grounded landmark and market workday';
    const market = await verifyDuneclaspWorkday(page, ready);
    assert.deepEqual(await read(), pristine);
    assert.deepEqual(failures, []);
    process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), build: pristine.build,
      seed, generator, market, normalColdOfflineWorld: true, historicalSaveExact: true,
      renderPreset: 'economy' }, null, 2) + '\n');
  } else {
    phase = 'stock roles and native mining controls';
    await page.waitForFunction(() => document.querySelector('#scene').dataset.mobWriter === 'active', null, { timeout });
    const roles = await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const { marketWorker, guard, awake } = game.stockDesertCityRoles();
      return { librarian: Boolean(game.stockAthenaeumLibrarian()), publican: Boolean(game.stockDesertCityPublican()?.citizen),
        households: game.stockDesertCityResidents().length, marketWorker: Boolean(marketWorker), guard: Boolean(guard), awake };
    });
    assert.ok(roles.librarian && roles.publican && roles.households === 32 && roles.marketWorker && roles.guard && roles.awake <= 8,
      JSON.stringify(roles));
    await page.evaluate(([x, y, z]) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(-2019, 6, -287);
      if (game.block(x, y, z) !== 71) throw Error('The original paving cell is absent');
      game.aimAtStagedPoint(x + .5, y + .86, z + .5);
    }, cell);
    await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key, cell.join(','), { timeout: 20000 });
    await page.locator('#dig').click();
    await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, cell, { timeout: 20000 });
    await page.locator('#menu').click();
    await page.locator('#advancedMenu summary').click();
    await page.locator('#save').click();
    assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
    phase = 'vault, mirror and portable export';
    await page.locator('#vaultBackup').click();
    await page.waitForFunction(() => document.querySelector('#vaultStatus').textContent.includes('Verified device backup for seed -88'), null, { timeout });
    await page.locator('#mirrorSync').click();
    await page.waitForFunction(() => document.querySelector('#mirrorStatus').textContent.includes('Verified mirror synced for seed -88'), null, { timeout });
    const download = page.waitForEvent('download');
    await page.locator('#export').click();
    const portable = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    assert.equal(portable.version, 2);
    assert.deepEqual(JSON.parse(portable.authoredTerrain), pristine.descriptor);
    const save = await read();
    assert.deepEqual(save.edits, pristine.edits);
    assert.equal(save.pack2, pristine.pack2 - 1);
    phase = 'disconnected cold reopen';
    const reopenStart = performance.now();
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    await ready(seed);
    const reopenMs = Math.round(performance.now() - reopenStart);
    assert.equal(response.fromServiceWorker(), true);
    assert.deepEqual(await read(), save);
    assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
    assert.deepEqual(failures, []);
    process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), seed, generator, save, roles, creationMs, reopenMs,
      normalMenuCreatedWhileOffline: true, normalMineAndSave: { removedPack2Cell: cell }, coldOfflineExact: true,
      correctVaultAndMirror: true, verifiedPortableVersion: portable.version }, null, 2) + '\n');
  }
} catch (error) {
  const state = await page?.evaluate(() => Object.fromEntries(['seed', 'notice', 'seedMessage', 'status', 'vaultStatus', 'mirrorStatus']
    .map(id => [id, document.getElementById(id)?.textContent]))).catch(() => null);
  throw Error(`Stock authored-city audit failed during ${phase}. ${JSON.stringify(state)}`, { cause: error });
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}

async function verifyDuneclaspGates(page, ready) {
  const gateX = [-6313, -6499], gateZ = 8310, feet = 16;
  const readImage = () => page.evaluate(async seed => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    return readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true });
  }, seed);
  const reloaded = async () => {
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(response.fromServiceWorker(), true);
    await ready(seed);
  };
  assert.equal(await page.evaluate(async seed => {
    const { V8_STORAGE_PREFIX } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { worldSlotKey } = await import('/src/seeds.mjs');
    const name = 'mythwrought-village-placement:' + V8_STORAGE_PREFIX + worldSlotKey(seed);
    return navigator.locks.request(name, { mode: 'shared', ifAvailable: true }, lock => lock === null);
  }, seed), true);
  const before = await readImage(), initial = JSON.parse(before.pack2[0]);
  await page.locator('#menu').click();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').click();
  await page.locator('#renderPreset').selectOption('economy');
  await page.locator('#closeHelp').click();
  async function stage(x, aimX, distance = 3) {
    await page.evaluate(({ x, feet, gateZ, aimX, distance }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(x, feet, gateZ + distance, { offsetX: .40 });
      game.aimAtStagedPoint(x + aimX, feet + .55, gateZ + .5);
    }, { x, feet, gateZ, aimX, distance });
  }
  async function toggle(x, opening) {
    await page.locator('#menu').click();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').click();
    await page.locator('#pack2Materials [data-block="67"]').click();
    await page.locator('#closeHelp').click();
    await stage(x, opening ? .50 : .86);
    const cell = [x, feet, gateZ].join(',');
    await page.waitForFunction(cell => window.__mythwroughtTest.m5ObservedPose().onGround &&
      document.querySelector('#scene').dataset.targetBlock === cell, cell, { timeout: 20000 });
    const saved = (opening ? 'Opened' : 'Closed') + ' city gate · saved';
    try {
      await page.locator('#place').click({ timeout: 60000 });
    } catch (error) {
      if (error.name !== 'TimeoutError' || await page.locator('#status').textContent() !== saved) throw error;
    }
    await page.waitForFunction(expected => document.querySelector('#status').textContent === expected, saved,
      { timeout: 60000 });
  }
  const verifyImage = (image, expected) => {
    const { pack2, ...unrelated } = image;
    const { pack2: baseline, ...original } = before;
    assert.deepEqual(unrelated, original);
    assert.deepEqual(JSON.parse(pack2[0]), expected);
    assert.equal(JSON.parse(pack2[1]).raw, pack2[0]);
  };
  async function cross(x, blocked) {
    await stage(x, .40);
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      document.activeElement?.blur();
      game.setOrientation(Math.PI, 0);
    });
    const observe = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      return { pose: game.m5ObservedPose(), status: document.querySelector('#status').textContent,
        targeted: document.querySelector('#scene').dataset.targetBlock };
    });
    const from = await observe();
    await page.keyboard.down('w');
    try {
      if (blocked) {
        await page.waitForFunction(z => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && pose.z < z + 1.3;
        }, gateZ, { timeout: 60000 });
        await page.evaluate(z => new Promise((resolve, reject) => {
          let frames = 0, frame;
          const timeout = setTimeout(() => {
            cancelAnimationFrame(frame);
            reject(new Error('The closed-gate render interval did not finish'));
          }, 60000);
          const sample = () => {
            const pose = window.__mythwroughtTest.m5ObservedPose();
            if (!pose.onGround || pose.z <= z + .57 || pose.z >= z + 1.3) {
              clearTimeout(timeout);
              reject(new Error('Closed gate did not retain the grounded player at the threshold'));
              return;
            }
            if (++frames === 24) {
              clearTimeout(timeout);
              resolve();
            } else frame = requestAnimationFrame(sample);
          };
          frame = requestAnimationFrame(sample);
        }), gateZ);
      } else await page.waitForFunction(z => window.__mythwroughtTest.m5ObservedPose().z < z + .12, gateZ, { timeout: 60000 });
    } catch (cause) {
      throw Error('City gate walk stopped ' + JSON.stringify({ x, blocked, from, last: await observe() }), { cause });
    } finally { await page.keyboard.up('w'); }
    const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    assert.equal(pose.creative, false);
    if (blocked) assert.ok(pose.z > gateZ + .57 && pose.z < gateZ + 1.3, JSON.stringify(pose));
    return pose;
  }
  const results = [];
  for (const x of gateX) {
    const isGroup = ([px, y, z]) => [x, x - 1].includes(px) && y >= feet && y <= feet + 2 && z === gateZ;
    const panels = initial.cells.filter(isGroup);
    assert.equal(panels.length, 6);
    assert.ok(panels.every(row => row[3] === 67 && row[4].open === true && row[4].rotation === 2));
    const closed = { ...initial, cells: initial.cells.map(row =>
      isGroup(row) ? [...row.slice(0, 4), { ...row[4], open: false }] : row) };
    process.stderr.write('Checking original gate ' + x + '\n');
    await toggle(x, false);
    verifyImage(await readImage(), closed);
    await reloaded();
    verifyImage(await readImage(), closed);
    process.stderr.write('Verified cold closed gate ' + x + '\n');
    const blocked = [await cross(x, true), await cross(x - 1, true)];
    process.stderr.write('Verified both blocked lanes ' + x + '\n');
    await toggle(x, true);
    verifyImage(await readImage(), initial);
    const open = [await cross(x, false), await cross(x - 1, false)];
    results.push({ panels: panels.map(row => row.slice(0, 3)), blocked, open, coldClosedExact: true });
  }
  await reloaded();
  verifyImage(await readImage(), initial);
  return { groups: results, originalPack2Rows: initial.cells.length, exactlyRestored: true, coldOffline: true,
    sharedWriterRefused: true, groundedStaging: true };
}

async function verifyDuneclaspWorkday(page, ready) {
  const { course, marker, citizenId, workdayKey } = await page.evaluate(async reference => {
    const { readCinnabarMarket, readCinnabarWorkday } = await import('/src/civilization/cinnabar-citizen.mjs');
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const { receipt } = await readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
    const workday = readCinnabarWorkday(receipt);
    const { seed } = workday.placement.scope;
    return { course: workday.course, marker: readCinnabarMarket(workday), citizenId: workday.citizenId,
      workdayKey: 'mythwrought-civ-' + workday.workplace + '-workday-v1:' + seed };
  }, references[2][3]);
  const readMarker = () => page.evaluate(async ({ seed, id }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { NAVIGATION_LANDMARK_STORAGE_PREFIX } = await import('/src/navigation00/navigation-observation-catalog.mjs');
    const saved = mountainV8Storage(localStorage).getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + seed);
    return saved && JSON.parse(saved).marks.find(mark => mark.id === id) || null;
  }, { seed, id: marker.id });
  assert.equal(await readMarker(), null);
  await page.waitForFunction(() => window.__mythwroughtTest?.stockCinnabarWorker()?.registrationRevision === 1,
    null, { timeout, polling: 250 });
  const approach = (from, target) => page.evaluate(({ from, target }) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(...from.map(Math.floor));
    game.aimAtStagedPoint(target[0], target[1] + 1.55, target[2]);
  }, { from, target });
  await approach(course.at(-2), course.at(-1));
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(({ id, seed }) => Object.entries(localStorage).some(([key, value]) =>
      key.endsWith('mythwrought-navigation00-landmarks-v1-' + seed) && JSON.parse(value).marks.some(mark => mark.id === id)),
    { id: marker.id, seed }, { timeout: 30000, polling: 180 });
  } finally { await page.keyboard.up('w'); }
  const visited = await readMarker();
  assert.equal(visited.label, marker.label);
  const observation = () => page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const worker = game.stockCinnabarWorker();
    const vision = game.mobAcceptanceSnapshot(worker?.actor?.id);
    return { worker, tracked: Boolean(vision.tracked), drawn: vision.drawn, frames: vision.renderedFrames, pose: game.m5ObservedPose() };
  });
  const start = await observation();
  process.stderr.write('Registered Cinnabar worker and grounded landmark ' + JSON.stringify({ start, visited }) + '\n');
  assert.ok(start.worker?.actor?.grounded && start.tracked && start.drawn > 0);
  await approach(course.at(-4), course.at(-1));
  const moving = await page.waitForFunction(position => {
    const game = window.__mythwroughtTest;
    const worker = game.stockCinnabarWorker();
    if (!worker?.actor?.grounded || Math.hypot(worker.actor.position[0] - position[0], worker.actor.position[2] - position[2]) < 1)
      return null;
    const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(worker.actor.id);
    return tracked && drawn ? { worker, glError, contextLost } : null;
  }, start.worker.actor.position, { timeout: 45000, polling: 250 }).then(handle => handle.jsonValue()).catch(async cause => {
    throw Error('Cinnabar workday observation ' + JSON.stringify(await observation()), { cause });
  });
  assert.equal(moving.worker.id, citizenId);
  assert.equal(moving.worker.placementRevision, 4);
  assert.equal(moving.glError, 0);
  assert.equal(moving.contextLost, false);
  process.stderr.write('Stock Cinnabar worker moved along the original route ' + JSON.stringify(moving) + '\n');
  await page.locator('#menu').click();
  const saved = await page.evaluate(() => window.__mythwroughtTest.stockCinnabarWorker());
  await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  const readWorkday = () => page.evaluate(async key => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    return mountainV8Storage(localStorage).getItem(key);
  }, workdayKey);
  const savedWorkday = await readWorkday();
  assert.ok(savedWorkday, 'The original Cinnabar workday owner did not write its slot');
  const savedMovement = JSON.parse(JSON.parse(savedWorkday).payload).movement;
  process.stderr.write('Cinnabar saved route cursor ' + JSON.stringify(savedMovement) + '\n');
  const response = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(response.fromServiceWorker(), true);
  await ready(seed);
  assert.deepEqual(await readMarker(), visited);
  assert.equal(await readWorkday(), savedWorkday);
  await page.waitForFunction(() => window.__mythwroughtTest?.stockCinnabarWorker()?.registrationRevision === 1,
    null, { timeout, polling: 250 });
  const nearby = course.findLast(point => {
    const distance = Math.hypot(point[0] - savedMovement.position[0], point[2] - savedMovement.position[2]);
    return distance >= 2 && distance <= 5;
  });
  assert.ok(nearby, 'No original aisle tile near the saved worker');
  await approach(nearby, savedMovement.position);
  const restored = await page.waitForFunction(() => {
    const worker = window.__mythwroughtTest.stockCinnabarWorker();
    return worker?.restored && worker.actor?.grounded ? worker : null;
  }, null, { timeout: 60000, polling: 120 }).then(handle => handle.jsonValue()).catch(async cause => {
    throw Error('Cinnabar cold workday observation ' + JSON.stringify(await observation()), { cause });
  });
  assert.equal(restored.id, citizenId);
  assert.equal(restored.placementRevision, 4);
  assert.equal(restored.registrationRevision, saved.registrationRevision);
  assert.equal(restored.intent, saved.intent);
  assert.ok(Math.hypot(...restored.actor.position.map((value, axis) => value - savedMovement.position[axis])) < 1,
    'The original workday did not resume near its saved position');
  return { moving, saved, savedMovement, restored, walkedLandmark: visited, offlineColdLandmarkExact: true, offlineWorkdayBytesExact: true };
}
