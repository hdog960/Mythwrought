import assert from 'node:assert/strict';
import { cp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_BACKLOG_BASE_PROFILE: baseProfile, DUPLICATIVE_BACKLOG_PROFILE: profile,
  DUPLICATIVE_BACKLOG_WITNESS: witnessPath, DUPLICATIVE_BACKLOG_REPORT: output } = process.env;
assert.ok(baseProfile && profile && witnessPath && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const witness = JSON.parse(await readFile(witnessPath));
assert.equal(witness.stage, 'stock mode creation, installed cold reload and original save preservation verified');
assert.equal(witness.mode, 'duplicative-rpg');
assert.equal(witness.reopened.temporal.statistics.historicalLives, 0);
const { original, revision } = witness.reopened.temporal;
const count = 1536, at = 80000, slot = 'frontier-tool', itemId = 'artifice:tool:bound-wedge';
const report = { stage: 'install generated concurrent historical actions in a disposable stock world', release: witness.release,
  seed: original.seed, count, at, errors: [] };
await cp(baseProfile, profile, { recursive: true, force: false, errorOnExist: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(profile, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(other => other !== page).map(other => other.close()));
page.on('pageerror', error => report.errors.push(error.message));
page.setDefaultTimeout(240000);
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (fn, data) => page.waitForFunction(fn, data, { timeout: 240000, polling: 120 }).then(handle => handle.jsonValue());
try {
  await page.goto(origin + 'nonblock-stage-assets.json', { waitUntil: 'domcontentloaded' });
  report.archive = await page.evaluate(async ({ original, revision, count, at, slot, itemId }) => {
    const [{ LifetimeWriter }, { openCheckpointStore }, { MODE, SAVE_SCHEMA }] = await Promise.all([
      import('/src/duplicative-rpg/recording.mjs'), import('/src/duplicative-rpg/checkpoint-store.mjs'),
      import('/src/duplicative-rpg/session.mjs'),
    ]);
    const recordings = [];
    for (let id = 1; id <= count; id++) {
      const writer = new LifetimeWriter(id);
      for (let action = 0; action < 64; action++) {
        writer.append({ at, kind: 'action', receipt: { domain: 'equip', operation: 'frontier-tool-selection',
          equipment: [[slot, action % 2 ? { itemId } : null]] } });
      }
      writer.append({ at: 2000000, kind: 'death', cause: 'benchmark' });
      recordings.push(writer.snapshot());
    }
    const state = { mode: MODE, schema: SAVE_SCHEMA, identity: original, clock: 0, lives: count, discovery: [],
      active: new LifetimeWriter(count + 1).snapshot() };
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
    try {
      const before = await store.load(String(original.seed));
      if (before?.revision !== revision || before.state.lives !== 0) throw Error('Unexpected stock benchmark input');
      return { revision: await store.commit(String(original.seed), { checkpoint: () => ({ state, recordings }) }, revision),
        actions: count * 64 };
    } finally { store.close(); }
  }, { original, revision, count, at, slot, itemId });
  report.stage = 'start stock gameplay and press the Save control during an incomplete historical tick';
  await saveReport();
  await context.setOffline(true);
  assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), witness.release);
  await wait(count => window.__mythwroughtTest?.duplicativeStatus()?.statistics.activeHistoricalLives === count, count);
  await page.evaluate(({ at, count, slot }) => {
    const game = window.__mythwroughtTest;
    const watch = () => {
      const state = game.duplicativeStatus();
      if (!state.replayBacklog || state.statistics.currentTime !== at || game.duplicativeActor(count).equipment[slot]) {
        requestAnimationFrame(watch);
        return;
      }
      window.__backlogSaveObservation = { state, pendingActor: game.duplicativeActor(count) };
      document.querySelector('#menu').click();
      document.querySelector('#advancedMenu').open = true;
      document.querySelector('#save').click();
    };
    requestAnimationFrame(watch);
  }, { at, count, slot });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  report.pending = await page.evaluate(() => window.__backlogSaveObservation);
  assert.equal(report.pending.state.replayBacklog, true);
  assert.deepEqual(report.pending.pendingActor.equipment, {});
  const observe = ({ count, at, slot, revision }) => {
    const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
    const historical = game?.duplicativeActor(count), live = game?.duplicativeActor(count + 1);
    return state?.revision === revision && state.statistics.currentTime === at && historical?.equipment[slot] && live &&
      { state, historical, live, offline: !navigator.onLine };
  };
  const params = { count, at, slot, revision: report.archive.revision + 1 };
  report.saved = await wait(observe, params);
  await saveReport();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.recovered = await wait(observe, params);
  for (const proof of [report.saved, report.recovered]) {
    assert.deepEqual(proof.historical.equipment, { [slot]: { itemId } });
    assert.deepEqual(proof.live.equipment, {});
    assert.equal(proof.state.statistics.historicalLives, count);
    assert.deepEqual(proof.state.player, report.pending.state.player);
    assert.ok(proof.offline);
  }
  assert.deepEqual(report.errors, []);
  report.stage = 'saved the complete reached historical tick without moving the current actor and recovered it offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await saveReport();
  await context.close();
}
