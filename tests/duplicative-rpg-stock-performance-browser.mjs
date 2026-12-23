import assert from 'node:assert/strict';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_PERF_PROFILE: profile, DUPLICATIVE_PERF_WITNESS: witnessPath,
  DUPLICATIVE_PERF_WORKSPACE: directory, DUPLICATIVE_PERF_REPORT: output,
  DUPLICATIVE_PERF_COUNTS: requested } = process.env;
assert.ok(origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && profile && witnessPath && directory && output);
const counts = [10, 100, 500, 1000, 5000, 10000];
const selected = requested ? requested.split(',').map(Number) : counts;
assert.ok(selected.length > 0 && selected.every(value => counts.includes(value)) && new Set(selected).size === selected.length);
const witness = JSON.parse(await readFile(witnessPath));
assert.equal(witness.stage, 'stock mode creation, installed cold reload and original save preservation verified');
assert.equal(witness.mode, 'duplicative-rpg');
assert.equal(witness.reopened.temporal.statistics.historicalLives, 0);

const { chromium } = createRequire(import.meta.url)('playwright');
const report = { scope: 'Installed stock Alpha with generated historical workloads on Linux Chromium', release: witness.release,
  seed: witness.seed, cases: [] };
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
await mkdir(directory, { recursive: true });

for (const count of selected) {
  const path = resolve(directory, 'lives-' + count);
  await cp(profile, path, { recursive: true, errorOnExist: true, force: false });
  const context = await chromium.launchPersistentContext(path, { executablePath,
    viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const result = { count, stage: 'prepare a disposable copy of the verified stock world', errors: [] };
  report.cases.push(result);
  await saveReport();
  let page;
  try {
    const existing = context.pages();
    page = await context.newPage();
    await Promise.all(existing.map(tab => tab.close()));
    page.setDefaultTimeout(300000);
    page.on('pageerror', error => result.errors.push(error.message));
    await page.goto(origin + 'nonblock-stage-assets.json', { waitUntil: 'domcontentloaded' });
    result.archive = await page.evaluate(async ({ original, count, revision }) => {
      const [{ LifetimeWriter }, { openCheckpointStore }, { MODE, SAVE_SCHEMA }] = await Promise.all([
        import('/src/duplicative-rpg/recording.mjs'), import('/src/duplicative-rpg/checkpoint-store.mjs'),
        import('/src/duplicative-rpg/session.mjs'),
      ]);
      const recordings = [];
      let bytes = 0, events = 0;
      for (let id = 1; id <= count; id++) {
        const writer = new LifetimeWriter(id), lane = id % 8 - 4;
        const spawn = original.spawn;
        for (let step = 1; step <= 60; step++) {
          const at = step * 20000 + (id % 41) * 200;
          writer.append({ at, kind: 'move', pose: { ...spawn, x: spawn.x + lane * step / 60, z: spawn.z + step / 5 } });
          if (step % 10 === 0) writer.append({ at, kind: 'action', receipt: {
            domain: 'equip', operation: 'frontier-tool-selection', equipment: [['frontier-tool',
              step % 20 === 0 ? null : { itemId: 'artifice:tool:bound-wedge' }]],
          } });
        }
        writer.append({ at: 1300000 + (id % 41) * 200, kind: 'death', cause: 'benchmark' });
        const recording = writer.snapshot();
        bytes += recording.data.length;
        events += recording.count;
        recordings.push(recording);
      }
      const state = { mode: MODE, schema: SAVE_SCHEMA, identity: original, clock: 0, lives: count, discovery: [],
        active: new LifetimeWriter(count + 1).snapshot() };
      const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
      try {
        const saved = await store.load(String(original.seed));
        if (saved.revision !== revision || saved.state.lives !== 0) throw Error('The input profile already contains a workload');
        const next = await store.commit(String(original.seed), { checkpoint: () => ({ state, recordings }) }, revision);
        return { revision: next, bytes, events };
      } finally { store.close(); }
    }, { original: witness.reopened.temporal.original, count, revision: witness.reopened.temporal.revision });
    assert.equal(result.archive.events, count * 67);
    result.stage = 'run the installed replay offline';
    await saveReport();
    await page.addInitScript(() => {
      const log = [];
      window.__stockReplayBenchmark = log;
      function frame(now) {
        const state = window.__mythwroughtTest?.duplicativeStatus();
        if (state) {
          const scene = document.querySelector('#scene');
          log.push({ now, time: state.statistics.currentTime, active: state.statistics.activeHistoricalLives,
            backlog: state.replayBacklog ?? null,
            actors: Number(scene.dataset.mobActors ?? 0), heap: performance.memory?.usedJSHeapSize ?? null });
          if (state.statistics.currentTime >= 1400000 && !state.statistics.activeHistoricalLives) return;
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    await context.setOffline(true);
    const bootStarted = performance.now();
    assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), witness.release);
    const boot = await page.waitForFunction(seed => {
      if (window.__mythwroughtTest?.duplicativeStatus()?.original.seed === seed) return { ready: true };
      const notice = document.querySelector('#notice');
      if (!notice?.hidden && notice?.textContent.startsWith('World creation refused:'))
        return { ready: false, notice: notice.textContent };
      return null;
    }, witness.seed, { timeout: 240000, polling: 100 }).then(handle => handle.jsonValue());
    assert.equal(boot.ready, true, boot.notice);
    result.offlineBootMilliseconds = performance.now() - bootStarted;
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    const ready = await page.waitForFunction(() => {
      const temporal = window.__mythwroughtTest?.duplicativeStatus();
      return temporal?.statistics.currentTime >= 1400000 && temporal.statistics.activeHistoricalLives === 0 &&
        { offline: !navigator.onLine, revision: temporal.revision, statistics: temporal.statistics };
    }, null, { timeout: 300000, polling: 100 }).then(handle => handle.jsonValue());
    assert.equal(ready.revision, result.archive.revision);
    assert.equal(ready.statistics.historicalLives, count);
    assert.ok(ready.offline);
    const frames = await page.evaluate(() => window.__stockReplayBenchmark);
    const durations = frames.slice(1).map((frame, index) => frame.now - frames[index].now).sort((a, b) => a - b);
    assert.ok(durations.length && frames[0].active === count);
    const firstMotion = frames.findIndex(frame => frame.time > frames[0].time);
    assert.ok(firstMotion > 0);
    const playing = frames.slice(firstMotion - 1);
    const playingDurations = playing.slice(1).map((frame, index) => frame.now - playing[index].now).sort((a, b) => a - b);
    result.replay = { frames: durations.length, wallMilliseconds: frames.at(-1).now - frames[0].now,
      canonicalMilliseconds: (frames.at(-1).time - frames[0].time) / 1000,
      p95FrameMilliseconds: durations[Math.ceil(durations.length * .95) - 1], maxFrameMilliseconds: durations.at(-1),
      playingMilliseconds: playing.at(-1).now - playing[0].now,
      playingP95FrameMilliseconds: playingDurations[Math.ceil(playingDurations.length * .95) - 1],
      backlogFrames: playing[0].backlog === null ? null : playing.filter(frame => frame.backlog).length,
      peakVisibleActors: Math.max(...frames.map(frame => frame.actors)),
      peakSampledJsHeap: frames.some(frame => frame.heap !== null) ? Math.max(...frames.map(frame => frame.heap ?? 0)) : null,
      materializedColumns: ready.statistics.materializedColumns };
    assert.deepEqual(result.errors, []);
    result.stage = 'all historical lives completed playback in the stock installation';
  } catch (error) {
    result.failure = error.message;
    if (page) result.diagnostic = await page.evaluate(() => ({
      status: document.querySelector('#status')?.textContent,
      notice: document.querySelector('#notice')?.textContent,
      temporal: window.__mythwroughtTest?.duplicativeStatus(), lastFrame: window.__stockReplayBenchmark?.at(-1),
    })).catch(() => null);
  } finally {
    await saveReport();
    await context.close();
  }
}
assert.ok(report.cases.every(result => !result.failure), 'One or more installed replay cohorts need follow-up');
