import assert from 'node:assert/strict';

export async function rehearseCandidateDepthTravel(page, { start, finish, sections }, limit) {
  await page.evaluate(point => {
    const api = window.__mythwroughtTest;
    api.teleportCave(...point);
    api.setOrientation(Math.PI / 2, 0);
    document.activeElement?.blur();
  }, start);
  async function settled(point, allowedRise = 0) {
    const [x, feet, z] = point, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    const locator = await page.waitForFunction(({ x, feet, center, limit, allowedRise }) => {
      const pose = window.__mythwroughtTest.m5ObservedPose(), d = document.querySelector('#scene').dataset;
      const rise = pose.feet - feet;
      return d.chunkCenter?.startsWith(center + '|') && Number(d.loadedChunks) === limit && Number(d.pendingChunks) === 0 &&
        pose.onGround && rise > -.12 && rise < allowedRise + .12 && Math.abs(pose.x - x - .5) < .55;
    }, { x, feet, center, limit, allowedRise }, { timeout: 30000 }).catch(async error => {
      const state = await page.evaluate(() => {
        const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
        return { pose: api.m5ObservedPose(), center: d.chunkCenter, owners: d.loadedChunks, pending: d.pendingChunks };
      });
      throw Error('Cave arrival did not settle at ' + JSON.stringify({ point, state }), { cause: error });
    });
    await locator.dispose();
    const state = await page.evaluate(() => {
      const canvas = document.querySelector('#scene'), pose = window.__mythwroughtTest.m5ObservedPose();
      return { pose, owners: Number(canvas.dataset.loadedChunks), center: canvas.dataset.chunkCenter,
        vertices: Number(canvas.dataset.renderedMeshVertices), error: canvas.getContext('webgl2').getError() };
    });
    assert.equal(state.error, 0);
    assert.equal(state.pose.creative, false);
    assert.ok(state.vertices > 0 && Math.abs(state.pose.z - z - .5) < .05);
    return state;
  }
  const before = await settled(start);
  await page.evaluate(sections => {
    const centers = new Set();
    let frames = 0, peak = 0, floorMissing = 0, lowest = Infinity, highest = -Infinity, raf;
    function record() {
      const api = window.__mythwroughtTest, pose = api.m5ObservedPose(), snapshot = api.snapshot();
      const cx = Math.floor(pose.x / 16), cz = Math.floor(pose.z / 16);
      const d = document.querySelector('#scene').dataset;
      if (!sections.every(section => snapshot.chunks.includes([cx, cz, section].join(',')))) floorMissing++;
      peak = Math.max(peak, snapshot.chunks.length);
      lowest = Math.min(lowest, pose.feet);
      highest = Math.max(highest, pose.feet);
      centers.add(d.chunkCenter);
      frames++;
      raf = requestAnimationFrame(record);
    }
    raf = requestAnimationFrame(record);
    window.finishDepthTravel = () => {
      cancelAnimationFrame(raf);
      const halves = [...centers].map(center => center.split('|depth-half:').at(-1));
      return { frames, peak, floorMissing, lowest, highest, centers: [...centers], distinctHalfChunks: new Set(halves).size };
    };
  }, sections);
  async function cross(key, point, direction) {
    await page.keyboard.down(key);
    try {
      const arrived = await page.waitForFunction(({ x, direction }) => {
        const p = window.__mythwroughtTest.m5ObservedPose();
        return (x + .5 - p.x) * direction < .25;
      }, { x: point[0], direction }, { timeout: 90000 });
      await arrived.dispose();
    } finally {
      await page.keyboard.up(key);
    }
    // The visible cave world's scenery can provide a real supported step.
    return settled(point, direction > 0 ? 1 : 0);
  }
  const across = await cross('w', finish, 1), returned = await cross('s', start, -1);
  const streaming = await page.evaluate(() => window.finishDepthTravel());
  assert.equal(streaming.peak, limit);
  assert.equal(streaming.floorMissing, 0);
  assert.ok(streaming.frames >= 50 && streaming.distinctHalfChunks >= 5);
  assert.ok(streaming.lowest >= start[1] - .12 && streaming.highest <= start[1] + 1.12);
  return { before, across, returned, streaming };
}
