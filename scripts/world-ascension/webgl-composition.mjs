import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };

export function findCompositionCamera(witness, world, { collides, raycast, BLOCK }, { ordinary = false } = {}) {
  const [x, y, z] = witness.point;
  if (witness.camera) {
    const [a, feet, b] = witness.camera;
    assert.ok(!collides(world, a + .5, feet + .01, b + .5) && collides(world, a + .5, feet - .02, b + .5), witness.region);
    const [dx, dy, dz] = [x - a, y + .5 - feet - 1.55, z - b];
    return { camera: witness.camera, orientation: [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))] };
  }
  if (!ordinary && witness.region === 'wilds' &&
      !collides(world, -140.5, 10.01, -724.5) && collides(world, -140.5, 9.98, -724.5)) {
    return { camera: [-141, 10, -725], orientation: [Math.PI / 2, -.12], recordedLandmarkApproach: true };
  }
  const offsets = [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, 2], [2, -2],
    [-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]];
  let fallback;
  for (const [dx, dz] of offsets) for (const feet of [y + 1, y, y + 2, y - 1, y - 2]) {
    const cx = x + dx + .5, cz = z + dz + .5;
    if (collides(world, cx, feet + .01, cz) || !collides(world, cx, feet - .02, cz)) continue;
    const direction = [x + .5 - cx, y + .92 - (feet + 1.55), z + .5 - cz];
    const distance = Math.hypot(...direction);
    const ray = raycast(world, [cx, feet + 1.55, cz], direction, distance + .5);
    const visible = witness.after === BLOCK.AIR ? !ray || ray.distance >= distance :
      ray?.hit.every((value, i) => value === witness.point[i]);
    const [a, b, c] = direction;
    const shot = { camera: [x + dx, feet, z + dz],
      orientation: [Math.atan2(a, c), Math.atan2(b, Math.hypot(a, c))], nativeSightline: Boolean(visible) };
    if (visible) return shot;
    fallback ??= shot;
  }
  return ordinary ? null : fallback;
}

async function sampleSettledFrames(page) {
  return page.evaluate(async () => {
    const { FrameHistory } = await import('/src/preflight.mjs');
    const history = new FrameHistory(60), canvas = document.querySelector('#scene');
    const firstFrame = Number(canvas.dataset.renderedFrames);
    for (let i = 0; i <= 60; i++) {
      const now = await new Promise(resolve => requestAnimationFrame(resolve));
      history.frame(now, !document.hidden && document.querySelector('#help').hidden);
    }
    return { ...history.stats(), renderedFrameDelta: Number(canvas.dataset.renderedFrames) - firstFrame };
  });
}

export async function surfaceApproachPlanner(release) {
  const source = await readFile(resolve(release, 'src/world-height-stream.mjs'), 'utf8');
  const marker = '  const occupied=upperOccupancy(world,key,{natural:natural||nearby||required});';
  assert.equal(source.split(marker).length, 2);
  // Rehearse only first-section geometry in the immediate approach window.
  // The unchanged planner still owns ordering, player coverage and all caps.
  const injected = source.replace(marker, `  const vista=s===1&&Math.max(Math.abs(a-cx),Math.abs(b-cz))<=1&&
    world.base?.surfaceApproachUpperOccupied?.(key)===true;
  const occupied=upperOccupancy(world,key,{natural:natural||nearby||required||vista});`);
  return { injected, sourceSha256: digest(source), injectedSha256: digest(injected) };
}

export async function qualifyCompositionWebGL({ root, pins, seed, witnesses, cuts, world, V, features, measurePerformance,
  admissionRehearsal, gameplayTargets, installedCandidate, sceneryTarget, wildsTouchRoute, captureViews = true }) {
  const release = resolve(root, 'release-main');
  const directory = features?.current ? 'world-ascension-current-' + seed + (admissionRehearsal ? '-new-world' : '') :
    admissionRehearsal ? 'world-ascension-new-world-rehearsal' : features?.ordinary ? 'world-ascension-ordinary-' + seed :
    features ? 'world-ascension-feature-composition' : 'world-ascension-composition';
  const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', directory + (features?.surfaceApproachVistas ? '-surface-vistas' : '') +
    (measurePerformance ? '-performance' : '') + (gameplayTargets ? '-gameplay' : '') + (installedCandidate ? '-installed' : '') +
    (features?.physicsRelease ? '-physics' : '') + (sceneryTarget ? '-scenery' : '') +
    (features?.strictCaveResidency ? '-cave-25' : '') + (features?.regionalLandmarks ? '-regional' : '') +
    (wildsTouchRoute ? '-touch' : '') + (features?.landmarkAtlas ? '-atlas' : '') +
    (features?.frostboundRoster ? '-frostbound-roster' : '') + (features?.expandedAtlas ? '-expanded' : '') +
    (features?.newLandmarks ? '-new-landmarks' : '') + (features?.atlasVersion ? '-v' + features.atlasVersion : ''));
  const approach = features?.surfaceApproachVistas ? await surfaceApproachPlanner(release) : null;
  const cutsJson = JSON.stringify([...cuts]), featuresJson = JSON.stringify(features ?? null);
  const fixtureNames = ['composition-reader.mjs', 'composition-browser-source.mjs'];
  if (gameplayTargets) fixtureNames.push('candidate-edit-snapshot.mjs', 'candidate-gameplay-source.mjs');
  if (sceneryTarget) fixtureNames.push('composition-scenery.mjs');
  if (features?.strictCaveResidency) fixtureNames.push('composition-depth-residency.mjs');
  const fixtures = new Map(await Promise.all(fixtureNames
    .map(async file => ['/__wa/' + file, await readFile(new URL(file, import.meta.url))])));
  if (approach) fixtures.set('/src/world-height-stream.mjs', approach.injected);
  const original = await readFile(resolve(release, 'src/main.mjs'), 'utf8');
  const marker = '  function loadWorld(seed){';
  assert.equal(original.split(marker).length, 2);
  let injected = "import { loadCompositionFixture } from '/__wa/composition-browser-source.mjs';\n" +
    original.replace(marker, marker + `\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('world-ascension-proof')){
      storageReadOnly=true;return loadCompositionFixture(${seed});
    }`);
  if (features?.strictCaveResidency) {
    const center = '    const center=baseCenter+', heightPlan = 'planHeightStream(world,player,legacy)';
    const plan = ['desired', 'basePlan'].map(name => `      const ${name}=${heightPlan};`)
      .find(hook => injected.includes(hook));
    const stream = '    if(center!==lastStreamingCenter){';
    for (const hook of [center, plan, stream]) {
      assert.ok(hook && injected.split(hook).length === 2, `Missing or repeated World Ascension stream hook: ${hook}`);
    }
    injected = "import { limitCompositionDepthWindow } from '/__wa/composition-depth-residency.mjs';\n" + injected
      .replace(center, '    const heightCenter=baseCenter+')
      .replace(stream, `    const cappedCave=world.base?.strictCaveResidency===true&&player.feet<3;
    const center=cappedCave?heightCenter+'|depth-half:'+Math.floor(player.x/8)+','+Math.floor(player.z/8):heightCenter;
` + stream)
      .replace(plan, plan.replace(heightPlan, `cappedCave?limitCompositionDepthWindow(player,legacy):${heightPlan}`));
  }
  if (features?.entranceOpenings?.length) {
    const shaft = 'surfaceOpeningNearby(world,player.x,player.z)';
    assert.equal(injected.split(shaft).length, 2, 'Expected one shallow section selection hook');
    injected = injected.replace(shaft, `(${shaft}||world.base?.surfaceEntranceNearby?.(player.x,player.z))`);
  }
  if (sceneryTarget) {
    const id = "const worldId=caveSession?.profile??world.base?.generationProfile?.generator??'legacy';";
    const layout = 'const layout=streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;';
    assert.equal(injected.split(id).length, 2);
    assert.equal(injected.split(layout).length, 2);
    injected = "import { mergeWildsScenery } from '/__wa/composition-scenery.mjs';\n" + injected
      .replace(id, id.replace('caveSession?.profile', 'world.base?.wildsSceneryWorldId??caveSession?.profile'))
      .replace(layout, `const releasedLayout=${layout.slice('const layout='.length)}
        const proposals=streamed&&caveSection===null?world.base?.wildsSceneryLayout?.(cx,cz):null;
        const layout=proposals?.length?mergeWildsScenery(world.seed,releasedLayout,proposals,nonblockGeometry.describeCandidateObject).layout:releasedLayout;`);
  }
  let rehearsal;
  if (admissionRehearsal) {
    const { prepareAdmissionRehearsal } = await import('./admission-rehearsal.mjs');
    let gameplayIdentity;
    if (gameplayTargets) {
      const { candidateIdentity } = await import('./candidate-profile-replay.mjs');
      const recipe = createHash('sha256').update(cutsJson).update(featuresJson);
      for (const [file, bytes] of fixtures) recipe.update(file).update(bytes);
      gameplayIdentity = candidateIdentity(seed, { ...pins, composition: recipe.digest('hex') }, world.base.generationProfile.generator);
    }
    rehearsal = await prepareAdmissionRehearsal({ release, pins, seed, V, source: injected, gameplayIdentity });
    injected = rehearsal.injected;
  }
  if (measurePerformance) {
    const admission = 'import {admitUpperGpuBatch,';
    assert.equal(injected.split(admission).length, 2);
    injected = injected.replace(admission, 'import {admitUpperGpuBatch as originalUpperAdmission,') + `
      function admitUpperGpuBatch(chunks,batch){
        const result=originalUpperAdmission(chunks,batch);
        if(result.staged>0)window.__waUploads?.upperAdmissions.push(result);
        return result;
      }`;
  }
  const scenes = witnesses.map(witness => {
    const camera = findCompositionCamera(witness, world, V, { ordinary: features?.ordinary });
    assert.ok(camera, 'No supported sightline for ' + witness.region);
    return { ...witness, ...camera };
  });
  let shell = 'warm', shellFiles = new Map(), originSevered = false;
  const requested = new Set(), blocked = [];
  const server = createServer(async (req, res) => {
    if (originSevered) {
      blocked.push(req.url);
      req.socket.destroy();
      return;
    }
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      const match = /^\/regions\/([a-z-]+)\/(src\/.*\.mjs)$/.exec(pathname);
      const base = match ? resolve(root, match[1]) : release;
      if (match && (!Object.hasOwn(pins, match[1]) || match[1] === 'release-main')) throw Error('Unknown regional source');
      const file = resolve(base, match ? match[2] : '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(base + sep)) throw Error('Outside the fixture checkout');
      const bytes = shell === 'released' ? await readFile(file) :
        shellFiles.get(pathname === '/' ? '/index.html' : pathname) ??
        (pathname === '/src/main.mjs' ? injected : pathname === '/__wa/cuts.json' ? cutsJson :
        pathname === '/__wa/features.json' ? featuresJson :
        fixtures.get(pathname) ?? await readFile(file));
      res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await mkdir(out, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { chromium } = createRequire(resolve(root, 'frostbound', 'package.json'))('playwright');
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const touchReplay = wildsTouchRoute ? await import('./candidate-wilds-touch-replay.mjs') : null;
    const context = await browser.newContext({
      ...(touchReplay?.wildsTouchViewport ?? { viewport: { width: 956, height: 440 } }), serviceWorkers: 'block'
    });
    if (rehearsal) await rehearsal.prepare(context);
    if (measurePerformance) await context.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype, upload = proto.bufferData;
      proto.bufferData = function (...args) {
        const capture = window.__waUploads;
        if (!capture) return Reflect.apply(upload, this, args);
        const start = performance.now();
        const result = Reflect.apply(upload, this, args);
        if (args[0] === this.ARRAY_BUFFER && args[2] === this.STATIC_DRAW && args[1] instanceof Float32Array) {
          capture.submissions.push({ bytes: args[1].byteLength, ms: performance.now() - start });
        }
        return result;
      };
    });
    const page = await context.newPage(), errors = [], diagnostics = new Set(), shots = [];
    if (installedCandidate) page.on('response', response => {
      const { hostname, pathname } = new URL(response.url());
      if (response.ok() && hostname === '127.0.0.1' && /^\/(regions|__wa)\//.test(pathname)) requested.add(pathname);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    let originalStorage;
    if (rehearsal) originalStorage = await rehearsal.start(page, url);
    else await page.goto(url + '?world-ascension-proof=1', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady,
      null, { timeout: 30000 });
    const loadedProfile = await page.evaluate(() => window.__mythwroughtTest.fourBiomeProfile());
    assert.equal(loadedProfile?.seed, seed, JSON.stringify({ loadedProfile, errors, diagnostics: [...diagnostics] }));
    assert.match(loadedProfile.generator, /veilreach/);
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    for (const scene of captureViews ? scenes : []) {
      const started = features?.landmarkAtlas ? globalThis.performance.now() : 0;
      const frame = await page.evaluate(({ camera, orientation, measurePerformance }) => {
        const api = window.__mythwroughtTest;
        const previous = Number(document.querySelector('#scene').dataset.renderedFrames ?? 0);
        if (measurePerformance) window.__waUploads = { start: performance.now(), submissions: [], upperAdmissions: [],
          beforeCadence: api.snapshot().meshCadence };
        api.teleportCave(...camera);
        api.setOrientation(...orientation);
        return previous;
      }, { ...scene, measurePerformance });
      const settled = await page.waitForFunction(({ camera: [x, , z], frame, requiredUpper }) => {
        const d = document.querySelector('#scene').dataset;
        const center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
        return (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|') ||
          d.chunkCenter?.startsWith(center + ':')) &&
          Number(d.renderedFrames) > frame + 4 && Number(d.pendingChunks) === 0 &&
          Number(d.loadedChunks) > 0 && Number(d.renderedMeshVertices) > 0 &&
          (!requiredUpper || (Number(d.upperGpuOwners) > 0 && window.__mythwroughtTest.snapshot().chunks.includes(requiredUpper)));
      }, { camera: scene.camera, frame, requiredUpper: scene.requiredUpper },
      { timeout: features?.landmarkAtlas ? 90000 : 35000 }).catch(async error => {
        const observation = await page.evaluate(() => {
          const d = document.querySelector('#scene').dataset, api = window.__mythwroughtTest;
          return { pose: api.m5ObservedPose(), center: d.chunkCenter, frames: d.renderedFrames,
            owners: d.loadedChunks, pending: d.pendingChunks, vertices: d.renderedMeshVertices, faults: api.gpuUploadFaults() };
        });
        throw Error('Composition view failed to settle ' + JSON.stringify({
          region: scene.region, camera: scene.camera, frame, observation, errors, diagnostics: [...diagnostics]
        }), { cause: error });
      });
      await settled.dispose();
      const state = await page.evaluate(point => {
        const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
        const d = canvas.dataset, gl = canvas.getContext('webgl2');
        return { id: api.block(...point), pose: api.m5ObservedPose(), owners: Number(d.loadedChunks),
          upperOwners: Number(d.upperGpuOwners ?? 0), upperBytes: Number(d.upperGpuBytes ?? 0),
          waterOwners: Number(d.waterSections), error: gl.getError(),
          worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      }, scene.point);
      if (features?.landmarkAtlas) state.settleMs = Math.round(globalThis.performance.now() - started);
      assert.equal(state.id, scene.after, scene.region);
      assert.equal(state.error, 0, scene.region);
      const cap = scene.region === 'underworld' && !features?.strictCaveResidency ? 27 : 25;
      assert.ok(state.owners <= cap, scene.region);
      assert.ok(state.upperOwners <= 8 && state.upperBytes <= 7077888, scene.region);
      if (!rehearsal) assert.deepEqual(state.worldKeys, []);
      if (scene.region === 'frostbound' && !features) assert.ok(state.waterOwners > 0);
      let performance;
      if (measurePerformance) {
        const uploads = await page.evaluate(() => {
          const { start, submissions, upperAdmissions, beforeCadence } = window.__waUploads;
          delete window.__waUploads;
          return { settleMs: window.performance.now() - start, submissions, upperAdmissions, beforeCadence,
            afterCadence: window.__mythwroughtTest.snapshot().meshCadence };
        });
        assert.ok(uploads.submissions.some(row => row.bytes > 0), scene.region);
        for (const admission of uploads.upperAdmissions) {
          assert.ok(admission.staged <= 2097152 && admission.bytes <= 7077888 && admission.owners <= 8, scene.region);
        }
        if (scene.region === 'peaks') assert.ok(uploads.upperAdmissions.length > 0);
        const frames = await sampleSettledFrames(page);
        assert.ok(frames.frames >= 50 && frames.renderedFrameDelta >= 50, scene.region);
        performance = { ...uploads, frames };
      }
      const file = scene.region + '.png', bytes = await page.screenshot({ path: resolve(out, file) });
      shots.push({ ...scene, ...state, file, screenshotSha256: digest(bytes), ...(performance ? { performance } : {}) });
    }
    let wildsTouch;
    if (touchReplay) {
      wildsTouch = await touchReplay.rehearseWildsTouch(page, wildsTouchRoute, rehearsal.gameplayKey, resolve(out, 'wilds-touch-online.png'));
      assert.equal(wildsTouch.start.online, true);
    }
    let gameplay;
    const settleTimeout = features?.landmarkAtlas ? 90000 : 30000;
    // The expanded atlas already has an independent online edit replay on both seeds.
    if (gameplayTargets && !(installedCandidate && features?.expandedAtlas)) {
      const { rehearseCandidateGameplay } = await import('./candidate-gameplay-replay.mjs');
      gameplay = await rehearseCandidateGameplay(page, rehearsal, gameplayTargets, V, seed, { settleTimeout });
    }
    let scenery;
    if (sceneryTarget) {
      const { rehearseWildsSceneryRemoval } = await import('./candidate-scenery-replay.mjs');
      scenery = await rehearseWildsSceneryRemoval(page, sceneryTarget, rehearsal.gameplayKey);
    }
    const admission = rehearsal ? await rehearsal.verify(page, originalStorage) : null;
    let installation;
    if (installedCandidate) {
      await context.close();
      const { rehearseInstalledCandidate } = await import('./installed-candidate-rehearsal.mjs');
      installation = await rehearseInstalledCandidate({ browser, url, release, requested, rehearsal, targets: gameplayTargets,
        V, seed, errors, buildFingerprint: digest(injected), sceneryTarget, settleTimeout,
        ...(wildsTouchRoute ? { wildsTouchRoute, touchScreenshot: resolve(out, 'wilds-touch-offline.png') } : {}),
        switchShell(mode, files = new Map()) { shell = mode; shellFiles = files; },
        cutOrigin() { originSevered = true; } });
      assert.ok(blocked.every(path => path === '/sw-m5.js'), JSON.stringify(blocked));
      installation.blockedOriginRequests = blocked;
    }
    assert.deepEqual(errors, []);
    const report = { seed, pins, chromium: browser.version(), profile: loadedProfile, readOnly: !(gameplay || installation?.gameplay),
      originalSha256: digest(original), injectedSha256: digest(injected), cutsSha256: digest(cutsJson),
      ...(features ? { featuresSha256: digest(featuresJson) } : {}),
      ...(approach ? { surfaceApproachPlanner: { sourceSha256: approach.sourceSha256, injectedSha256: approach.injectedSha256 } } : {}),
      ...(admission ? { admission } : {}),
      ...(gameplay ? { gameplay } : {}),
      ...(scenery ? { scenery } : {}),
      ...(wildsTouch ? { wildsTouch } : {}),
      ...(installation ? { installation } : {}),
      diagnostics: [...diagnostics], shots };
    await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    return report;
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
