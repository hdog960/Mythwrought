// Render the same Mirrorfrost bank and native water with and without ice.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { openMirrorfrostPondWitness, surveyMirrorfrostPond } from '../../src/frostbound/s5-frozen-pond.mjs';
import { openSunkenTempleWitness, surveySunkenTemple } from '../../src/frostbound/s7-sunken-temple.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { collides, raycast } from '../../src/voxel.mjs';

const research = process.cwd(), seed = 179, center = [142, 322];
const templeMode = process.argv.includes('--sunken-temple');
const crossing = templeMode || process.argv.includes('--crossing');
const assets = '/__frostbound/';
const root = templeMode ? resolve(process.env.UNIFIED_GAME_SOURCE ?? '') : research;
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', templeMode ? 'frostbound-s7-sunken-temple' :
  crossing ? 'frostbound-s5-pond-crossing' : 'frostbound-s5-pond');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = new FrostboundSixRegionsCandidate(seed), pond = surveyMirrorfrostPond(terrain, ...center);
assert.equal(pond.ice.length, 57);
const temple = templeMode ? surveySunkenTemple(terrain, { x: center[0], z: center[1], axis: 'x' }) : null;
if (templeMode) assert.equal(temple?.cells.length, 40);
const open = iceCover => new Pack2LiveWorld(temple ? openSunkenTempleWitness(terrain, temple, { iceCover }) :
  openMirrorfrostPondWitness(terrain, pond, { iceCover }));
const frozen = open(true), thawed = open(false);
const banks = temple?.swimBanks ?? [[139, 8, 319], [151, 8, 319]];
const nativeCrossing = crossing ? await verifyPondPhysics() : null;
const target = [center[0], pond.iceY, center[1]];
let camera, orientation;
if (temple) {
  camera = banks[0];
  const [dx, dy, dz] = temple.crest.map((coordinate, axis) => coordinate - camera[axis] - (axis === 1 ? 1.05 : 0));
  orientation = [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))];
} else for (const [x, y, z] of pond.shore) {
  const feet = y + 1;
  if (![frozen, thawed].every(world =>
    !collides(world, x + .5, feet + .01, z + .5) && collides(world, x + .5, feet - .02, z + .5))) continue;
  const eye = [x + .5, feet + 1.55, z + .5], aim = [target[0] + .5, target[1] + .98, target[2] + .5];
  const [dx, dy, dz] = aim.map((value, axis) => value - eye[axis]);
  if (Math.hypot(dx, dz) < 3 || !raycast(frozen, eye, [dx, dy, dz], 7)?.hit.every((value, i) => value === target[i])) continue;
  camera = [x, feet, z];
  orientation = [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))];
  break;
}
assert.ok(camera, 'No natural bank camera');
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8'), anchor = '  function loadWorld(seed){';
assert.equal(game.split(anchor).length, 2);
let injected = "import { FrostboundSixRegionsCandidate } from './frostbound/s4-silverwood-barrens.mjs';\n" +
  "import { openMirrorfrostPondWitness, surveyMirrorfrostPond } from './frostbound/s5-frozen-pond.mjs';\n" +
  game.replace(anchor, anchor + `\n    const pondMode=developerWorldFixtures&&new URLSearchParams(location.search).get('mirrorfrost-pond');
    if(pondMode){
      const terrain=new FrostboundSixRegionsCandidate(${seed});
      const pond=surveyMirrorfrostPond(terrain,${center.join(',')});
      storageReadOnly=true;
      return new Pack2LiveWorld(openMirrorfrostPondWitness(terrain,pond,{iceCover:pondMode==='frozen'}));
    }`);
if (temple) {
  const observation = '      m5ObservedPose(){';
  assert.equal(game.split(observation).length, 2);
  injected = `import { FrostboundSixRegionsCandidate } from '${assets}src/frostbound/s4-silverwood-barrens.mjs';
import { openSunkenTempleWitness, surveySunkenTemple } from '${assets}src/frostbound/s7-sunken-temple.mjs';
import { fourRegionProfile as templeProfile } from '/src/manual-biomes/profile-world.mjs';
import { waterImmersion as templeImmersion } from '/src/physics.mjs';
` + game.replace(anchor, anchor + `\n    const pondMode=developerWorldFixtures&&new URLSearchParams(location.search).get('mirrorfrost-pond');
    if(pondMode){
      const terrain=new FrostboundSixRegionsCandidate(${seed});
      const plan=surveySunkenTemple(terrain,{x:${center[0]},z:${center[1]},axis:'x'});
      const donor=openSunkenTempleWitness(terrain,plan,{iceCover:pondMode==='frozen'});
      const base=new FourRegionWorld(${seed},templeProfile(${seed},VEILREACH_GENERATOR));
      const read=method=>(...point)=>donor[method](...point);
      const world=Object.create(base,{
        get:{value:read('get')},naturalAndLandmarkBlock:{value:read('naturalAndLandmarkBlock')},
        environmentWaterState:{value:read('environmentWaterState')},
        environmentOasisWaterEntries:{value:read('environmentOasisWaterEntries')},
        upperSourceProfile:{value:base.upperSourceProfile},upperNaturalRevision:{value:donor.upperNaturalRevision},
        upperNaturalOccupied:{value:read('upperNaturalOccupied')},upperSupportedCells:{value:(...point)=>base.upperSupportedCells(...point)},
        set:{value(){throw Error('Sunken Temple witness is read-only');}},
        save:{value(){throw Error('Sunken Temple witness is read-only');}}
      });
      storageReadOnly=true;return new Pack2LiveWorld(world);
    }`).replace(observation, '      templeImmersion(){return templeImmersion(world,player);},\n' + observation);
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const donor = temple && path.startsWith(assets), base = donor ? research : root;
    const file = resolve(base, donor ? path.slice(assets.length) : '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(base + sep)) throw Error('Outside fixture checkout');
    const bytes = path === '/src/main.mjs' ? injected : await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [], diagnostics = new Set();
  let crossingProof, swimProof;
  for (const mode of ['thawed', 'frozen']) {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?mirrorfrost-pond=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const fence = await page.evaluate(({ camera, orientation }) => {
      const api = window.__mythwroughtTest;
      const frame = Number(document.querySelector('#scene').dataset.renderedFrames);
      api.teleportCave(...camera);
      api.setOrientation(...orientation);
      return frame;
    }, { camera, orientation });
    const settled = await page.waitForFunction(({ camera: [x, , z], fence }) => {
      const d = document.querySelector('#scene').dataset;
      const center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      return (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|')) &&
        Number(d.renderedFrames) > fence + 4 && Number(d.loadedChunks) === 25 && Number(d.pendingChunks) === 0 &&
        Number(d.waterSections) === 4;
    }, { camera, fence }, { timeout: temple ? 90000 : 30000 }).catch(async error => {
      const scene = await page.evaluate(() => {
        const d = document.querySelector('#scene').dataset, api = window.__mythwroughtTest;
        return { pose: api.m5ObservedPose(), center: d.chunkCenter, owners: d.loadedChunks,
          pending: d.pendingChunks, water: d.waterSections, frames: d.renderedFrames };
      });
      throw new Error('Mirrorfrost ' + mode + ' view did not settle ' + JSON.stringify({ scene, errors }), { cause: error });
    });
    await settled.dispose();
    const state = await page.evaluate(({ target }) => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
      const [x, y, z] = target;
      return { pose: api.m5ObservedPose(), block: api.block(x, y, z), under: api.block(x, y - 1, z),
        label: document.querySelector('#targetInfo').textContent, waterSections: Number(canvas.dataset.waterSections),
        owners: Number(canvas.dataset.loadedChunks), error: canvas.getContext('webgl2').getError(),
        worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    }, { target });
    assert.equal(state.pose.seed, seed);
    assert.equal(state.error, 0);
    assert.equal(state.under, 76);
    assert.equal(state.block, mode === 'frozen' ? 275 : 0);
    assert.deepEqual(state.worldKeys, []);
    if (mode === 'frozen' && !temple) assert.match(state.label, /CLEAR LAKE ICE/i);
    if (temple) {
      state.templeCrest = await page.evaluate(point => window.__mythwroughtTest.block(...point), temple.crest);
      assert.equal(state.templeCrest, 275);
    }
    const file = mode + '.png';
    const screenshot = await page.screenshot({ path: resolve(out, file) });
    rows.push({ mode, file, sha256: digest(screenshot), ...state });
    if (crossing && mode === 'frozen') crossingProof = await crossIce(page);
    if (temple && mode === 'thawed') swimProof = await swimTemple(page);
    await context.close();
  }
  assert.notEqual(rows[0].sha256, rows[1].sha256);
  assert.deepEqual(errors, []);
  const report = { chromium: browser.version(), originalSha256: digest(game), injectedSha256: digest(injected),
    seed, target, camera, readOnly: true, diagnostics: [...diagnostics], rows,
    ...(crossing ? { nativeCrossing, crossing: crossingProof } : {}),
    ...(temple ? { temple: { crest: temple.crest, cells: temple.cells.length, bankSteps: temple.bankSteps, swim: swimProof } } : {}) };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function verifyPondPhysics() {
  const release = 'e237994d21538461584ce29cffd3ba770f8c71a4';
  const source = process.env.UNIFIED_GAME_SOURCE;
  assert.ok(source, 'Pass the pinned Physics P1–P4 source in UNIFIED_GAME_SOURCE');
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim(), release);
  const { stepPlayer, waterImmersion } = await import(pathToFileURL(resolve(source, 'src/physics.mjs')).href);
  const steps = new Set(temple?.bankSteps.map(point => point.join(',')) ?? []);
  for (const point of pond.water) {
    if (steps.has(point.join(','))) {
      assert.equal(thawed.getPack2State(...point), null);
      assert.equal(thawed.get(...point), terrain.get(...point));
    } else assert.deepEqual(frozen.getPack2State(...point), thawed.getPack2State(...point));
  }
  const immersion = waterImmersion(thawed, { x: center[0] + .5, feet: pond.iceY - 1, z: center[1] + .5 });
  assert.ok(immersion > .5);
  const frames = [banks, [...banks].reverse()].map(([start, end]) => {
    const direction = Math.sign(end[0] - start[0]);
    const player = { x: start[0] + .5, feet: start[1], z: start[2] + .5, yaw: direction * Math.PI / 2,
      vX: 0, vY: 0, vZ: 0, onGround: true };
    let steps = 0;
    while ((end[0] + .5 - player.x) * direction > .12 && steps < 250) {
      assert.equal(stepPlayer(frozen, player, { forward: 1 }, 1 / 60).hitWall, false);
      assert.ok(Math.abs(player.feet - end[1]) < .12);
      assert.equal(waterImmersion(frozen, player), 0);
      steps++;
    }
    assert.ok(steps < 250 && player.onGround);
    return steps;
  });
  const nativeSwim = temple ? [banks, banks.toReversed()].map(([start, end]) => {
    const direction = Math.sign(end[0] - start[0]);
    const actor = { x: start[0] + .5, feet: start[1], z: start[2] + .5, yaw: direction * Math.PI / 2,
      pitch: 0, vX: 0, vY: 0, vZ: 0, onGround: true };
    let frames = 0, maximum = 0;
    while (((end[0] + .5 - actor.x) * direction >= .12 || !actor.onGround) && frames < 480) {
      actor.pitch = (end[0] + .5 - actor.x) * direction < 2.5 ? -.45 : 0;
      assert.equal(stepPlayer(thawed, actor, { forward: 1 }, 1 / 60).hitWall, false);
      maximum = Math.max(maximum, waterImmersion(thawed, actor));
      frames++;
    }
    assert.ok(maximum > .5 && frames < 480 && actor.onGround && Math.abs(actor.feet - end[1]) < .12);
    assert.equal(waterImmersion(thawed, actor), 0);
    return { start, end, frames, maximum };
  }) : null;
  return { release, banks, frames, originalWaterStates: pond.water.length, thawedBodyImmersion: immersion,
    ...(temple ? { bankSteps: temple.bankSteps, thawedWaterStates: pond.water.length - steps.size, swim: nativeSwim } : {}) };
}

async function swimTemple(page) {
  const legs = [];
  await page.evaluate(from => window.__mythwroughtTest.teleportCave(...from), banks[0]);
  await page.locator('#scene').focus();
  for (const [start, end] of [banks, banks.toReversed()]) {
    const direction = Math.sign(end[0] - start[0]);
    await page.evaluate(direction => {
      window.__mythwroughtTest.setOrientation(direction * Math.PI / 2, 0);
      window.__templeTravel = { frames: 0, maximum: 0, owners: 0 };
    }, direction);
    await page.keyboard.down('w');
    try {
      const ready = await page.waitForFunction(({ direction, end }) => {
        const api = window.__mythwroughtTest, canvas = document.querySelector('#scene'), d = canvas.dataset;
        const p = api.m5ObservedPose(), wet = api.templeImmersion(), remaining = (end[0] + .5 - p.x) * direction;
        const sample = window.__templeTravel;
        sample.maximum = Math.max(sample.maximum, wet);
        sample.owners = Math.max(sample.owners, Number(d.loadedChunks));
        sample.frames++;
        if (remaining < .19 && p.onGround && !p.creative && Math.abs(p.feet - end[1]) < .12 && wet === 0) {
          return { ...sample, pose: p, error: canvas.getContext('webgl2').getError() };
        }
        api.setOrientation(direction * Math.PI / 2, remaining < 2.5 ? -.45 : 0);
        return false;
      }, { direction, end }, { timeout: 120000 }).catch(async error => {
        const state = await page.evaluate(() => {
          const api = window.__mythwroughtTest;
          return { pose: api.m5ObservedPose(), wet: api.templeImmersion(), samples: window.__templeTravel };
        });
        throw new Error('Original temple swim stalled ' + JSON.stringify({ start, end, state }), { cause: error });
      });
      const leg = await ready.jsonValue();
      await ready.dispose();
      assert.ok(leg.maximum > .5 && leg.owners === 25 && leg.error === 0);
      legs.push(leg);
    } finally { await page.keyboard.up('w'); }
  }
  return legs;
}

async function crossIce(page) {
  await page.evaluate(from => {
    const api = window.__mythwroughtTest;
    api.teleportCave(...from);
    api.setOrientation(Math.PI / 2, 0);
    document.activeElement?.blur();
  }, banks[0]);
  async function grounded(point) {
    const ready = await page.waitForFunction(([x, feet, z]) => {
      const p = window.__mythwroughtTest.m5ObservedPose(), d = document.querySelector('#scene').dataset;
      return p.onGround && !p.creative && Math.abs(p.x - x - .5) < .45 && Math.abs(p.feet - feet) < .12 &&
        Math.abs(p.z - z - .5) < .05 && Number(d.pendingChunks) === 0 && Number(d.loadedChunks) === 25;
    }, point, { timeout: 30000 });
    await ready.dispose();
    return page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  }
  const start = await grounded(banks[0]);
  async function walk(key, point, direction) {
    await page.keyboard.down(key);
    try {
      const arrived = await page.waitForFunction(({ x, direction }) =>
        (x + .5 - window.__mythwroughtTest.m5ObservedPose().x) * direction < .23,
        { x: point[0], direction }, { timeout: 75000 });
      await arrived.dispose();
    } finally {
      await page.keyboard.up(key);
    }
    return grounded(point);
  }
  const middle = await walk('w', [145, 8, 319], 1);
  const surface = await page.evaluate(() => {
    const api = window.__mythwroughtTest, p = api.m5ObservedPose(), canvas = document.querySelector('#scene');
    return { cap: api.block(Math.floor(p.x), 7, Math.floor(p.z)),
      water: api.block(Math.floor(p.x), 6, Math.floor(p.z)), error: canvas.getContext('webgl2').getError() };
  });
  assert.deepEqual(surface, { cap: 275, water: 76, error: 0 });
  const screenshot = await page.screenshot({ path: resolve(out, 'over-physical-ice.png') });
  const end = await walk('w', banks[1], 1), returned = await walk('s', banks[0], -1);
  return { start, middle, end, returned, surface, screenshotSha256: digest(screenshot) };
}
