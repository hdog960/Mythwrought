import assert from 'node:assert/strict';

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (x, z) => x + ',' + z;

function selectPavedRoute(road) {
  const nodes = new Map(road.map(({ at: [x, y, z] }) => [key(x, z), [x, y + 1, z]]));
  function explore(origin) {
    const queue = [origin], previous = new Map([[origin, null]]);
    for (const point of queue) {
      const [x, feet, z] = point;
      for (const [dx, dz] of directions) {
        const neighbor = nodes.get(key(x + dx, z + dz));
        if (!neighbor || previous.has(neighbor) || neighbor[1] !== feet) continue;
        previous.set(neighbor, point);
        queue.push(neighbor);
      }
    }
    return { previous, last: queue.at(-1) };
  }
  const visited = new Set();
  let longest = [];
  for (const origin of nodes.values()) {
    if (visited.has(origin)) continue;
    const { previous, last } = explore(origin);
    for (const point of previous.keys()) visited.add(point);
    const through = explore(last);
    const route = [];
    for (let point = through.last; point; point = through.previous.get(point)) route.push(point);
    if (route.length > longest.length) longest = route;
  }
  return longest;
}

function moveTargets(route) {
  const targets = [];
  let direction, lastStop = 0;
  for (let index = 1; index < route.length; index++) {
    const next = key(route[index][0] - route[index - 1][0], route[index][2] - route[index - 1][2]);
    if (direction && (next !== direction || index - lastStop > 24)) {
      targets.push(route[index - 1]);
      lastStop = index - 1;
    }
    direction = next;
  }
  targets.push(route.at(-1));
  return targets;
}

/** A stock movement and rendering sample, using connected original road cells from the saved region. */
export async function measurePavedRoad(page, road) {
  const route = selectPavedRoute(road);
  assert.ok(route.length >= 16, 'The approved stage needs a continuous 16-position level paved route.');
  await page.bringToFront();
  await page.evaluate(start => window.__mythwroughtTest.teleportCave(...start), route[0]);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  await page.evaluate(() => {
    const sample = { frames: [], chunks: new Set(), maxOwners: 0, maxPending: 0, initialHeap: performance.memory?.usedJSHeapSize };
    sample.peakHeap = sample.initialHeap;
    let previous;
    const scene = document.querySelector('#scene');
    function record(now) {
      if (previous !== undefined) sample.frames.push(now - previous);
      previous = now;
      const { x, z } = window.__mythwroughtTest.m5ObservedPose();
      sample.chunks.add(Math.floor(x / 16) + ',' + Math.floor(z / 16));
      sample.maxOwners = Math.max(sample.maxOwners, Number(scene.dataset.loadedChunks));
      sample.maxPending = Math.max(sample.maxPending, Number(scene.dataset.pendingChunks));
      if (sample.peakHeap !== undefined) sample.peakHeap = Math.max(sample.peakHeap, performance.memory.usedJSHeapSize);
      sample.next = requestAnimationFrame(record);
    }
    window.civRoadFrames = sample;
    sample.next = requestAnimationFrame(record);
  });
  for (const target of moveTargets(route)) {
    await page.evaluate(([x, feet, z]) =>
      window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5), target);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(([x, feet, z]) => {
        const game = window.__mythwroughtTest;
        const pose = game.m5ObservedPose();
        if (pose.onGround && Math.abs(pose.feet - feet) < .12 && Math.hypot(pose.x - x - .5, pose.z - z - .5) < .32) return true;
        game.aimAtStagedPoint(x + .5, feet + 1.55, z + .5);
        return false;
      }, target, { timeout: 20000 });
    } catch (error) {
      const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
      throw Error('Stock movement missed the paved target ' + JSON.stringify({ target, pose }), { cause: error });
    } finally { await page.keyboard.up('w'); }
  }
  const measured = await page.evaluate(() => {
    const sample = window.civRoadFrames;
    cancelAnimationFrame(sample.next);
    delete window.civRoadFrames;
    const frames = sample.frames.toSorted((a, b) => a - b);
    const percentile = fraction => frames[Math.ceil(frames.length * fraction) - 1];
    const scene = document.querySelector('#scene');
    const graphics = scene.getContext('webgl2');
    return { samples: frames.length, p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99),
      maxMs: frames.at(-1), traversedChunks: [...sample.chunks], maxLoadedOwners: sample.maxOwners,
      maxPendingOwners: sample.maxPending, initialJsHeapBytes: sample.initialHeap, peakJsHeapBytes: sample.peakHeap,
      finalJsHeapBytes: performance.memory?.usedJSHeapSize, contextLost: graphics.isContextLost(), glError: graphics.getError() };
  });
  assert.ok(measured.samples > 0 && measured.traversedChunks.length > 1);
  assert.equal(measured.contextLost, false);
  assert.equal(measured.glError, 0);
  return { from: route[0], to: route.at(-1), pavedPositions: route.length, ...measured };
}
