// Read-only interlayer walk with the released game loop and depth residency candidate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function walkReleasedInterlayer({ root, planner, output, seed, cuts, route, costs, limits, ownerLimit,
  viewNames = ['lower-approach', 'upper-stair', 'lower-return'], entranceOpenings = null, flightTarget = null }) {
  root = resolve(root);
  const original = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
  const entry = '  function loadWorld(seed){', observation = '      m5ObservedPose(){';
  const center = '    const center=baseCenter+', stream = '    if(center!==lastStreamingCenter){';
  const heightPlan = 'planHeightStream(world,player,legacy)';
  const stockPlan = ['desired', 'basePlan'].map(name => `      const ${name}=${heightPlan};`)
    .find(hook => original.includes(hook));
  for (const hook of [entry, observation, center, stream, stockPlan]) {
    assert.ok(hook && original.split(hook).length === 2, `Missing or repeated interlayer hook: ${hook}`);
  }
  const bytes = JSON.stringify([...cuts]);
  const openingSource = entranceOpenings ? await readFile(new URL('./surface-entrance-residency.mjs', import.meta.url), 'utf8') : null;
  const openingHook = 'const nearShaft=player.feet<3&&surfaceOpeningNearby(world,player.x,player.z);';
  if (entranceOpenings) assert.equal(original.split(openingHook).length, 2, openingHook);
  const openingData = entranceOpenings ? JSON.stringify([...entranceOpenings]) : null;
  let code = `import { fourRegionProfile as interlayerProfile } from './manual-biomes/profile-world.mjs';
import { limitCompositionDepthWindow } from '/__interlayer/depth.mjs';
const interlayerCuts = new Set(await (await fetch('/__interlayer/cuts.json')).json());
const interlayerFixture = new URLSearchParams(location.search).has('interlayer-walk');
` + original.replace(entry, entry + `
    if(developerWorldFixtures&&interlayerFixture){
      const source=new FourRegionWorld(${seed},interlayerProfile(${seed},VEILREACH_GENERATOR));
      const get=(x,y,z)=>interlayerCuts.has([x,y,z].join(','))?0:source.get(x,y,z);
      const projection=Object.create(source,{
        get:{value:get},naturalAndLandmarkBlock:{value:get},
        upperSourceProfile:{value:source.upperSourceProfile},
        upperNaturalRevision:{value:source.upperNaturalRevision},
        upperNaturalOccupied:{value:key=>source.upperNaturalOccupied(key)},
        upperSupportedCells:{value:(...cell)=>source.upperSupportedCells(...cell)},
        set:{value(){throw Error('Interlayer witness is read-only');}},
        save:{value(){throw Error('Interlayer witness is read-only');}}
      });
      storageReadOnly=true;return new Pack2LiveWorld(projection);
    }`)
    .replace(center, '    const heightCenter=baseCenter+')
    .replace(stream, `    const cappedInterlayer=developerWorldFixtures&&interlayerFixture&&player.feet<3;
    const center=cappedInterlayer?heightCenter+'|depth-half:'+Math.floor(player.x/8)+','+Math.floor(player.z/8):heightCenter;
` + stream)
    .replace(stockPlan, stockPlan.replace(heightPlan, `cappedInterlayer?limitCompositionDepthWindow(player,legacy):${heightPlan}`))
    .replace(observation, `      interlayerCoverage(){
        const floor=runtimeMeshKey(Math.floor(player.x/16),Math.floor(player.z/16),runtimeSectionForY(Math.floor(player.feet-.02)));
        const body=(physicalBodyRegions(player)??[]).map(({key})=>key);
        return {active:[...chunks.keys()],wanted:[...wanted],required:[floor,...body],pending:pending.size};
      },
` + observation);
  if (entranceOpenings) {
    code = `import { entranceOpeningNearby } from '/__interlayer/entrance-residency.mjs';
const interlayerOpenings = new Set(${openingData});
` + code.replace(openingHook, `const nearShaft=player.feet<3&&(surfaceOpeningNearby(world,player.x,player.z)||
      developerWorldFixtures&&interlayerFixture&&entranceOpeningNearby(interlayerOpenings,player.x,player.z));`);
  }

  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
      assert.ok(file.startsWith(root + sep));
      const body = path === '/src/main.mjs' ? code : path === '/__interlayer/depth.mjs' ? planner :
        path === '/__interlayer/cuts.json' ? bytes : path === '/__interlayer/entrance-residency.mjs' && openingSource ?
          openingSource : await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  const { chromium } = createRequire(import.meta.url)('playwright');
  await mkdir(output, { recursive: true });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const page = await browser.newPage({ viewport: { width: 640, height: 300 }, serviceWorkers: 'block' });
    const errors = [], diagnostics = new Set(), views = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?interlayer-walk');
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 40000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const state = () => page.evaluate(() => {
      const api = window.__mythwroughtTest;
      return { pose: api.m5ObservedPose(), coverage: api.interlayerCoverage() };
    });
    async function capture(name, station, ahead) {
      await page.evaluate(({ x, feet, z }) => window.__mythwroughtTest.aimAt(x, feet + 1, z), ahead);
      const handle = await page.waitForFunction(({ station, ownerLimit }) => {
        const api = window.__mythwroughtTest, view = api.interlayerCoverage(), p = api.m5ObservedPose();
        return p.onGround && Math.abs(p.feet - station.feet) < .12 &&
          Math.hypot(p.x - station.x - .5, p.z - station.z - .5) < .36 && view.pending === 0 &&
          view.active.length === ownerLimit && view.required.every(key => view.active.includes(key));
      }, { station, ownerLimit }, { timeout: 45000 }).catch(async error => {
        throw new Error('Interlayer view did not settle ' + JSON.stringify({ name, errors, ...(await state()) }), { cause: error });
      });
      await handle.dispose();
      const view = await page.evaluate(() => {
        const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
        return { pose: api.m5ObservedPose(), owners: api.interlayerCoverage().active.length,
          error: canvas.getContext('webgl2').getError(), vertices: Number(canvas.dataset.renderedMeshVertices),
          worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      });
      assert.equal(view.error, 0);
      assert.ok(view.vertices > 0 && view.pose.seed === seed);
      assert.deepEqual(view.worldKeys, []);
      views.push({ name, ...view, sha256: sha(await page.screenshot({ path: resolve(output, name + '.png') })) });
    }
    async function walk(points) {
      await page.locator('#scene').focus();
      await page.keyboard.down('w');
      try {
        const { windows, ...leg } = await page.evaluate(points => new Promise((done, fail) => {
          const api = window.__mythwroughtTest, windows = new Map();
          const stats = { frames: 0, maximumOwners: 0, missingSupport: 0, missingPlannedSupport: 0 };
          let index = 1, deadline = performance.now() + 9000;
          function steer(now) {
            const p = api.m5ObservedPose(), stage = api.interlayerCoverage(), next = points[index];
            stats.frames++;
            stats.maximumOwners = Math.max(stats.maximumOwners, stage.active.length);
            stats.missingSupport += Number(stage.required.some(key => !stage.active.includes(key)));
            stats.missingPlannedSupport += Number(stage.required.some(key => !stage.wanted.includes(key)));
            windows.set(stage.wanted.join(';'), stage.wanted);
            if (p.onGround && Math.abs(p.feet - next.feet) < .10 && Math.hypot(next.x + .5 - p.x, next.z + .5 - p.z) < .16) {
              if (++index === points.length) { done({ ...stats, pose: p, windows: [...windows.values()] }); return; }
              deadline = now + 9000;
            } else if (now > deadline) {
              fail(Error('Original interlayer movement stalled ' + JSON.stringify({ index, next, p, stats })));
              return;
            }
            const target = points[index];
            api.setOrientation(Math.atan2(target.x + .5 - p.x, target.z + .5 - p.z), -.07);
            requestAnimationFrame(steer);
          }
          requestAnimationFrame(steer);
        }), points);
        const maximumFaces = Math.max(...windows.map(keys => keys.reduce((sum, key) => sum + (costs.get(key) ?? 0), 0)));
        assert.equal(leg.maximumOwners, ownerLimit);
        assert.ok(leg.frames >= points.length && maximumFaces <= limits.faceGrowth);
        assert.equal(leg.missingSupport, 0);
        assert.equal(leg.missingPlannedSupport, 0);
        return { ...leg, windows: windows.length, maximumFaces };
      } finally { await page.keyboard.up('w'); }
    }
    const first = route[0], last = route.at(-1);
    if (flightTarget) {
      await page.evaluate(({ x, feet, z }) => window.__mythwroughtTest.teleportCave(x, feet, z), last);
      await capture('entrance-ground', last, route.at(-3));
      const flight = await inspectEntranceFromFlight(page, last, flightTarget, ownerLimit, output);
      assert.deepEqual(errors, []);
      return { seed, last, flight, views, diagnostics: [...diagnostics], originalSha256: sha(original),
        projectedCutsSha256: sha(bytes), chromium: browser.version() };
    }
    await page.evaluate(({ x, feet, z }) => window.__mythwroughtTest.teleportCave(x, feet, z), first);
    await capture(viewNames[0], first, route[2]);
    const ascent = await walk(route);
    await capture(viewNames[1], last, route.at(-3));
    const descent = await walk(route.toReversed());
    await capture(viewNames[2], first, route[2]);
    assert.deepEqual(errors, []);
    return { seed, stations: route.length, first, last, ascent, descent, views, diagnostics: [...diagnostics],
      ...(openingSource ? { openingSourceSha256: sha(openingSource), approvedOpeningsSha256: sha(openingData) } : {}),
      originalSha256: sha(original), projectedCutsSha256: sha(bytes), chromium: browser.version() };
  } finally {
    await browser?.close();
    await new Promise(done => server.close(done));
  }
}

async function inspectEntranceFromFlight(page, mouth, target, ownerLimit, output) {
  const jump = page.locator('#jump');
  await page.locator('#g2bFlightEnable').check();
  await jump.dblclick({ delay: 20 });
  const enabled = await page.waitForFunction(() => document.querySelector('#scene').dataset.g2bFlight === 'true');
  await enabled.dispose();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.down('e');
  try {
    const raised = await page.waitForFunction(feet => window.__mythwroughtTest.m5ObservedPose().feet >= feet + 2.4, mouth.feet,
      { timeout: 15000, polling: 'raf' });
    await raised.dispose();
  } finally { await page.keyboard.up('e'); }
  const airborne = await page.evaluate(point => {
    const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    api.aimAt(...point);
    return { pose: api.m5ObservedPose(), target: api.heightTarget(), owners: api.interlayerCoverage().active.length,
      error: canvas.getContext('webgl2').getError() };
  }, target);
  assert.ok(airborne.pose.feet > mouth.feet + 2 && !airborne.pose.onGround && airborne.owners <= ownerLimit);
  assert.deepEqual(airborne.target.hit, target);
  assert.equal(airborne.error, 0);
  const screenshot = await page.screenshot({ path: resolve(output, 'entrance-from-creative-flight.png') });
  await page.keyboard.down('q');
  try {
    const lowered = await page.waitForFunction(feet => window.__mythwroughtTest.m5ObservedPose().feet <= feet + 1, mouth.feet,
      { timeout: 15000, polling: 'raf' });
    await lowered.dispose();
  } finally { await page.keyboard.up('q'); }
  await jump.dblclick({ delay: 20 });
  const landed = await page.waitForFunction(feet => {
    const p = window.__mythwroughtTest.m5ObservedPose(), d = document.querySelector('#scene').dataset;
    return d.g2bFlight === 'false' && p.onGround && Math.abs(p.feet - feet) < .12;
  }, mouth.feet, { timeout: 15000 });
  await landed.dispose();
  const landing = await page.evaluate(() => {
    const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    return { pose: api.m5ObservedPose(), owners: api.interlayerCoverage().active.length,
      error: canvas.getContext('webgl2').getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
  });
  assert.ok(landing.owners <= ownerLimit && landing.error === 0);
  assert.deepEqual(landing.worldKeys, []);
  return { target, airborne, landing, screenshotSha256: sha(screenshot) };
}
