const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { originalPlacedWallGateGroups } from '../src/civilization/original-wall-gate-assemblies.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementReceiptReference,
  villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { NATIVE_WALL_GATE_PANEL as panel } from '../src/civilization/wall-gate-actuator.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [builder, manifestPath, output, option] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, MW_BUILDER_GEOMETRY_CACHE: cache } = process.env;
const preflightOnly = option === '--preflight';
assert.ok(builder && manifestPath && output && (option === undefined || preflightOnly));
if (!preflightOnly) assert.match(origin, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
const hash = raw => createHash('sha256').update(raw).digest('hex');
const readJson = async path => {
  const bytes = await readFile(path);
  return { bytes, data: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
};
const { bytes: manifestBytes, data: manifest } = await readJson(manifestPath);
assert.ok(typeof manifest.release === 'string' && manifest.release && manifest.cases.length > 0);
assert.equal(new Set(manifest.cases.map(({ id }) => id)).size, manifest.cases.length);
const { builderHead, inherited, sources } = await openPinnedBuilderSources(builder);
const originals = new Map(), sites = new Set();
const report = { release: manifest.release, builderHead, manifestSha256: hash(manifestBytes),
  scope: 'Original grounded City placements through installed stock grouped Place and cold receipt recovery',
  preflightOnly, ...(!preflightOnly && { viewport: { width: 844, height: 390 }, renderPreset: 'economy' }), cases: [] };
const write = flag => writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag });

async function prepare(input) {
  const { id, canonicalId, sourceVersion, turns, name, stage, stageSha256, gates } = input;
  assert.ok(id && name && canonicalId.startsWith('r3:city-wall:'));
  const source = sources.get(canonicalId);
  assert.equal(source?.version, sourceVersion, 'Frozen producer version differs');
  assert.ok([0, 1, 2, 3].includes(turns), 'Original turn is invalid');
  const { bytes, data } = await readJson(resolve(dirname(manifestPath), stage));
  assert.equal(hash(bytes), stageSha256, 'Native stage-pair artifact differs');
  const { placement, paving = data.paved } = data;
  assert.ok(!data.paved || data.paved === paving, 'The artifact identifies two different paving stages');
  const identity = villagePlacementStageScope(placement);
  assert.equal(settlementClassForSite(identity?.site), 'city');
  assert.ok(!sites.has(identity.site), 'Each grounded case needs an independent City site');
  assert.ok(consecutiveVillageRoadStages(placement, paving, identity), 'Expected an exact original placement and paving pair');
  const { plots } = openVillagePlacementStage(placement, identity).stage;
  const plot = plots.find(row => row.canonicalId === canonicalId);
  assert.ok(plot && plot.sourceVersion === sourceVersion && plot.turns === turns, 'Original wall is absent from the native placement');
  if (!originals.has(sourceVersion)) originals.set(sourceVersion, (await readPinnedBlueprint(inherited, source, cache)).blueprint);
  const blueprint = originals.get(sourceVersion);
  const groups = originalPlacedWallGateGroups(blueprint, plot);
  assert.equal(gates.length, groups.length, 'Each original group needs its own witness');
  const { staged } = openVillagePlacementStage(paving, identity).stage;
  const saved = JSON.parse(staged.pack2[0]);
  const rows = new Map(saved.cells.map(row => [row.slice(0, 3).join(','), row]));
  groups.forEach(({ cells, rotation }, index) => {
    const gate = gates[index];
    const group = new Set(cells.map(at => at.join(',')));
    for (const at of group) {
      const row = rows.get(at);
      assert.ok(row?.[3] === panel && row[4].open === true && row[4].rotation === rotation, 'Original stage lacks an open group panel');
    }
    const control = ({ from, aim }) => {
      assert.ok(from.length === 3 && aim.length === 3 && [...from, ...aim].every(Number.isFinite) && Number.isInteger(from[1] * 2));
      const at = aim.map(Math.floor);
      assert.ok(group.has(at.join(',')) && Math.hypot(from[0] - aim[0], from[1] + 1.55 - aim[1], from[2] - aim[2]) < 6,
        'Control must aim at a nearby original group panel');
      return at.join(',');
    };
    assert.notEqual(control(gate.close), control(gate.open), 'Reopen the group through a different leaf');
    const feet = Math.min(...cells.map(at => at[1]));
    const floors = cells.filter(at => at[1] === feet);
    const axis = floors.every(at => at[0] === floors[0][0]) ? 0 : 2;
    const side = 2 - axis, line = floors[0][axis] + .5;
    assert.equal(gate.lanes.length, floors.length, 'Every original floor lane requires a crossing');
    const covered = new Set();
    for (const [a, b] of gate.lanes) {
      assert.ok(a.length === 3 && b.length === 3 && [...a, ...b].every(Number.isFinite) &&
        Number.isInteger(a[1] * 2) && Number.isInteger(b[1] * 2));
      assert.equal(a[side], b[side], 'Original crossing must stay in the same lane');
      assert.ok(a[axis] <= line - 1.5 && b[axis] >= line + 1.5 && b[axis] - a[axis] <= 8);
      const at = [...a].map(Math.floor);
      at[axis] = floors[0][axis];
      at[1] = feet;
      assert.ok(group.has(at.join(',')) && !covered.has(at.join(',')), 'Crossing must cover a distinct original lane');
      covered.add(at.join(','));
    }
  });
  sites.add(identity.site);
  const expected = [hash(placement), hash(paving)];
  return { name, identity, placement, paving, expected, stageSha256, groups, gates,
    refs: expected.map((digest, index) => villagePlacementReceiptReference(identity, digest, index ? 'road' : 'placement')),
    includePack3: Object.hasOwn(staged, 'pack3'), expectedPack2: hash(staged.pack2[0]) };
}

let browser;
await write('wx');
try {
  for (const input of manifest.cases) {
    const started = performance.now();
    const result = { id: input.id, canonicalId: input.canonicalId, sourceVersion: input.sourceVersion, turns: input.turns,
      phase: 'authenticate the exact grounded source and receipts', groups: [], errors: [] };
    report.cases.push(result);
    try {
      const fixture = await prepare(input);
      Object.assign(result, { identity: fixture.identity, stageSha256: fixture.stageSha256, references: fixture.refs });
      if (!preflightOnly) {
        if (!browser) {
          const { chromium } = __prestigeInstalledDependency;
          browser = await chromium.launch({ executablePath });
          report.chromium = browser.version();
        }
        const context = await browser.newContext({ viewport: report.viewport, isMobile: true, hasTouch: true });
        try { await operate(context, fixture, result); }
        finally { await context.close(); }
      }
      result.state = preflightOnly ? 'preflight-passed' : 'installed-passed';
    } catch (error) {
      result.state = 'failed';
      result.errors.push(error.stack ?? String(error));
      process.exitCode = 1;
    }
    result.elapsedMs = Math.round(performance.now() - started);
    await write();
  }
} finally { await browser?.close(); }

async function operate(context, fixture, result) {
  const { identity, refs, includePack3, groups, gates, expectedPack2, ...install } = fixture;
  const page = await context.newPage();
  page.on('pageerror', error => result.errors.push(error.message));
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 120000, polling: 100 }).then(handle => handle.jsonValue());
  const status = () => page.locator('#status').textContent();
  const ready = async () => {
    await wait(({ seed, generator, site }) => {
      const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator &&
        game.ordinaryVillageAcceptance(site).phase === 'reopened' && game.ordinarySettlementStatus().saveLease;
    }, identity);
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  };
  const cold = async () => {
    assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
    await ready();
    await wait(() => navigator.serviceWorker.controller && !navigator.onLine);
  };
  const image = () => page.evaluate(async ({ identity, refs, includePack3 }) => {
    const [{ readCombinedVillagePlacementReceipt }, { mountainV8Storage }, { readVillagePlacementSave }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const receipts = await Promise.all(refs.map(reference => readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true })));
    return { receipts: receipts.map(record => record?.receipt),
      save: readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, { includePack3 }) };
  }, { identity, refs, includePack3 });
  result.phase = 'verify the exact staged stock City catalog and warm its worker';
  await write();
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), manifest.release);
  assert.ok(await page.evaluate(async ({ canonicalId, sourceVersion, turns }) => {
    const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
    const { catalog } = await openOrdinaryDesertProduction();
    const entry = catalog.get(canonicalId);
    return entry?.sourceVersion === sourceVersion && entry.settlements.includes('city') &&
      entry.placement?.orientations.includes(turns) &&
      (await catalog.loadBlueprint(canonicalId, { settlement: 'city', version: sourceVersion }))?.id === canonicalId;
  }, result), 'The staged stock City catalog does not authorize the original version and turn');
  assert.equal(await page.evaluate(async () => {
    const [{ ensureM5OfflineCache }, { RENDER_PREF }] = await Promise.all([
      import('/src/manual-biomes/m5-offline-registration.mjs'), import('/src/render-budget.mjs'),
    ]);
    localStorage.setItem(RENDER_PREF, 'economy');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  result.phase = 'restore original receipts and reopen offline';
  await write();
  await context.setOffline(true);
  assert.ok(await recoverScopedSettlementFixture(page, { identity, ...install }));
  await cold();
  const before = await image();
  assert.deepEqual(before.receipts.map(receipt => receipt.request.evidence), refs);
  assert.equal(hash(before.save.pack2[0]), expectedPack2);
  const initial = JSON.parse(before.save.pack2[0]);
  const exact = async (expected, previous) => {
    const { receipts, save: { pack2, ...other } } = await image();
    const { pack2: _, ...original } = before.save;
    assert.deepEqual(receipts, before.receipts);
    assert.deepEqual(other, original);
    assert.equal(pack2[0], JSON.stringify(expected));
    assert.equal(JSON.parse(pack2[1]).raw, pack2[0]);
    assert.equal(pack2[2], previous);
    return { liveSha256: hash(pack2[0]), journalSha256: hash(pack2[1]), backupSha256: hash(pack2[2]),
      receiptsSha256: hash(JSON.stringify(receipts)) };
  };
  async function ground(from) {
    await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(feet), Math.floor(z),
      { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), from);
    await wait(([x, feet, z]) => {
      const p = window.__mythwroughtTest.m5ObservedPose();
      return p.onGround && !p.creative && Math.abs(p.feet - feet) < .045 && Math.hypot(p.x - x, p.z - z) < .14;
    }, from);
  }
  async function toggle({ from, aim }, opening) {
    await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#pack2Materials [data-block="67"]').tap();
    await page.locator('#closeHelp').tap();
    await ground(from);
    await page.evaluate(aim => window.__mythwroughtTest.aimAtStagedPoint(...aim), aim);
    await wait(key => document.querySelector('#scene').dataset.targetBlock === key, aim.map(Math.floor).join(','));
    await page.locator('#place').tap();
    const expected = (opening ? 'Opened' : 'Closed') + ' city gate \u00b7 saved';
    try { await wait(expected => document.querySelector('#status').textContent === expected, expected); }
    catch (cause) { throw Error(await status(), { cause }); }
  }
  async function blocked(from, to, cells) {
    await ground(from);
    const axis = from[0] === to[0] ? 2 : 0, line = cells[0][axis] + .5;
    await page.evaluate(({ from, to }) => {
      document.activeElement?.blur();
      window.__mythwroughtTest.setOrientation(Math.atan2(to[0] - from[0], to[2] - from[2]), 0);
    }, { from, to });
    await page.keyboard.down('w');
    try {
      return await page.evaluate(({ line, axis, direction }) => new Promise((resolve, reject) => {
        const limit = performance.now() + 60000;
        let frames = 0, anchor;
        function observe() {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          const gap = direction * (line - (axis === 0 ? pose.x : pose.z));
          if (gap < .05 || pose.creative || performance.now() > limit) {
            reject(Error('Closed group did not retain the grounded player ' + JSON.stringify(pose)));
            return;
          }
          if (!pose.onGround || gap >= 1.15) frames = 0;
          else if (frames && Math.abs(gap - anchor) < .04) frames++;
          else {
            frames = 1;
            anchor = gap;
          }
          if (frames === 24) resolve(pose);
          else requestAnimationFrame(observe);
        }
        requestAnimationFrame(observe);
      }), { line, axis, direction: Math.sign(to[axis] - from[axis]) });
    } finally { await page.keyboard.up('w'); }
  }
  for (const [index, { cells }] of groups.entries()) {
    const { close, open, lanes } = gates[index], member = new Set(cells.map(at => at.join(',')));
    const closed = { ...initial, cells: initial.cells.map(row => member.has(row.slice(0, 3).join(',')) ?
      [...row.slice(0, 4), { ...row[4], open: false }] : row) };
    const control = { panels: cells, closedLanes: [], openLanes: [] };
    result.groups.push(control);
    result.phase = 'close group ' + (index + 1) + ' using stock Place';
    await write();
    await toggle(close, false);
    control.closed = await exact(closed, before.save.pack2[0]);
    await cold();
    assert.deepEqual(await exact(closed, before.save.pack2[0]), control.closed);
    control.coldClosedExact = true;
    result.phase = 'verify both directions of every closed lane in group ' + (index + 1);
    await write();
    for (const [a, b] of lanes) control.closedLanes.push({ forward: await blocked(a, b, cells), reverse: await blocked(b, a, cells) });
    result.phase = 'open through another leaf and cross every lane of group ' + (index + 1);
    await write();
    await toggle(open, true);
    control.open = await exact(initial, JSON.stringify(closed));
    for (const [a, b] of lanes) {
      await ground(a);
      const forward = await walkStockStop(page, b);
      control.openLanes.push({ forward, reverse: await walkStockStop(page, a) });
    }
    await cold();
    assert.deepEqual(await exact(initial, JSON.stringify(closed)), control.open);
    control.coldOpenExact = true;
  }
  assert.deepEqual(result.errors, []);
  result.phase = 'complete';
}
