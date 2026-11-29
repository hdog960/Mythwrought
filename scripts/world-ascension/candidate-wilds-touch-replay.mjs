// Exercise the released movement pad across the same forest online and offline.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export const wildsTouchViewport = { viewport: { width: 640, height: 300 }, isMobile: true, hasTouch: true };

export function verifyWildsTouchRoute(world, source, { collides, stepPlayer, planWildsScenery, wildsRegionAt }) {
  const from = [-202, 7, -701], to = [-202, 7, -667];
  const cx = Math.floor(from[0] / 16), coverage = [];
  for (let cz = Math.floor(from[2] / 16); cz <= Math.floor(to[2] / 16); cz++) {
    const scenery = planWildsScenery(source, cx, cz, wildsRegionAt), trees = new Set();
    for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) {
      for (const plan of source.wildsSource.plans(x, z)) trees.add(plan.origin.join(','));
    }
    assert.ok(scenery.length >= 21 && trees.size >= 3);
    coverage.push({ center: [cx, cz], plannedScenery: scenery.length, trees: trees.size });
  }
  const frames = [[from, to], [to, from]].map(([[x, feet, z], end]) => {
    const direction = Math.sign(end[2] - z), body = { x: x + .5, feet, z: z + .5, yaw: 0, pitch: 0,
      vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
    assert.equal(collides(world, body.x, body.feet - .02, body.z), true);
    let ticks = 0;
    while ((end[2] + .5 - body.z) * direction > .12 && ticks < 1200) {
      const step = stepPlayer(world, body, { forward: direction }, 1 / 60);
      assert.equal(step.hitWall, false, 'Combined forest blocked the walking route');
      assert.equal(collides(world, body.x, body.feet, body.z), false);
      ticks++;
    }
    for (let settle = 0; settle < 20; settle++) stepPlayer(world, body, {}, 1 / 60);
    assert.ok(ticks < 1200 && body.onGround && Math.abs(body.feet - end[1]) < .12 && Math.abs(body.z - end[2] - .5) < .6);
    return ticks;
  });
  return { from, to, coverage, frames };
}

export async function rehearseWildsTouch(page, route, saveKey, screenshot) {
  const originalSave = await page.evaluate(key => localStorage.getItem(key), saveKey);
  await page.evaluate(from => {
    const api = window.__mythwroughtTest;
    api.teleportCave(...from);
    api.setOrientation(0, -.12);
  }, route.from);
  async function settled(point) {
    const [x, feet, z] = point, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    const result = await page.waitForFunction(({ center, feet }) => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset;
      const actor = window.__mythwroughtTest.m5ObservedPose();
      if (d.chunkCenter?.split('|')[0] !== center || Number(d.pendingChunks) !== 0 ||
          Number(d.loadedChunks) !== 25 || Number(d.nonblockInstances) < 21 ||
          !actor.onGround || Math.abs(actor.feet - feet) >= .12) return false;
      return { actor, center, renderedScenery: Number(d.nonblockInstances),
        framebuffer: [canvas.width, canvas.height], viewport: [innerWidth, innerHeight],
        online: navigator.onLine, error: canvas.getContext('webgl2').getError() };
    }, { center, feet }, { timeout: 35000 }).catch(async error => {
      const observation = await page.evaluate(() => ({ actor: window.__mythwroughtTest.m5ObservedPose(),
        canvas: { ...document.querySelector('#scene').dataset } }));
      throw new Error('Combined forest did not settle ' + JSON.stringify({ point, observation }), { cause: error });
    });
    const state = await result.jsonValue();
    await result.dispose();
    return state;
  }
  const start = await settled(route.from), states = [];
  const pad = await page.locator('#movePad').boundingBox();
  assert.ok(pad && pad.width >= 44 && pad.height >= 44);
  const x = pad.x + pad.width / 2, y = pad.y + pad.height / 2;
  const touch = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.evaluate(() => {
    window.__waForestTouch = { frames: 0, peakOwners: 0, peakUpperOwners: 0, peakUpperBytes: 0, peakScenery: 0,
      centers: new Set() };
  });
  try {
    for (const [target, direction] of [[route.to, 1], [route.from, -1]]) {
      await send('touchStart', [{ x, y, id: 1 }]);
      try {
        await send('touchMove', [{ x, y: y - direction * pad.height * .43, id: 1 }]);
        const arrived = await page.waitForFunction(({ z, direction }) => {
          const actor = window.__mythwroughtTest.m5ObservedPose(), d = document.querySelector('#scene').dataset;
          const frame = window.__waForestTouch;
          frame.frames++;
          frame.centers.add(d.chunkCenter?.split('|')[0]);
          frame.peakOwners = Math.max(frame.peakOwners, Number(d.loadedChunks));
          frame.peakUpperOwners = Math.max(frame.peakUpperOwners, Number(d.upperGpuOwners));
          frame.peakUpperBytes = Math.max(frame.peakUpperBytes, Number(d.upperGpuBytes));
          frame.peakScenery = Math.max(frame.peakScenery, Number(d.nonblockInstances));
          return (z + .5 - actor.z) * direction < .25;
        }, { z: target[2], direction }, { timeout: 85000 });
        await arrived.dispose();
      } catch (error) {
        const actor = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
        throw new Error('Combined forest movement pad stopped ' + JSON.stringify({ target, actor }), { cause: error });
      } finally {
        await send('touchEnd', []);
      }
      const state = await settled(target);
      assert.ok(Math.abs(state.actor.x - start.actor.x) < .05 && Math.abs(state.actor.z - target[2] - .5) < .6);
      assert.equal(await page.locator('#moveKnob').evaluate(knob => knob.style.transform), '');
      states.push(state);
    }
  } finally {
    await touch.detach();
  }
  const census = await page.evaluate(() => {
    const state = window.__waForestTouch;
    delete window.__waForestTouch;
    return { ...state, centers: [...state.centers] };
  });
  assert.ok(census.frames > 30 && census.peakOwners <= 25 && census.peakUpperOwners <= 8 &&
    census.peakUpperBytes <= 7077888 && census.peakScenery <= 27);
  for (const { center } of route.coverage) assert.ok(census.centers.includes(center.join(',')));
  for (const state of [start, ...states]) {
    assert.equal(state.error, 0);
    assert.equal(state.actor.creative, false);
    assert.deepEqual(state.viewport, [640, 300]);
    assert.equal(state.online, start.online);
  }
  assert.equal(await page.evaluate(key => localStorage.getItem(key), saveKey), originalSave);
  const bytes = await page.screenshot({ path: screenshot });
  return { start, end: states[0], returned: states[1], census, saveByteExact: true,
    screenshotSha256: createHash('sha256').update(bytes).digest('hex') };
}
