// Walk supported Glacierlands ice formations in the original read-only game.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { surveyGlacierArch } from '../../src/frostbound/s5-glacier-arch.mjs';
import { surveyGlacierBridge } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { surveyWhisperingStones } from '../../src/frostbound/s6-whispering-stones.mjs';
import { surveyFrozenWorldwyrm } from '../../src/frostbound/s8-frozen-worldwyrm.mjs';
import { surveyCrownOfWinter } from '../../src/frostbound/s8-crown-of-winter.mjs';
import { surveySleepingTitan } from '../../src/frostbound/s8-sleeping-titan.mjs';
import { surveyFrostfireShrine } from '../../src/frostbound/s7-frostfire-shrine.mjs';
import { surveyFrostfatherGrove } from '../../src/frostbound/s7-frostfather-grove.mjs';
import { surveyBrokenCrown } from '../../src/frostbound/s7-broken-crown.mjs';
import { surveyEverfrozenFalls } from '../../src/frostbound/s5-everfrozen-falls.mjs';
import { surveyMammothGraveyard } from '../../src/frostbound/s6-mammoth-graveyard.mjs';
import { surveyFrostboundGateway } from '../../src/frostbound/s7-frostbound-gateway.mjs';
import { surveyFrozenLeviathan } from '../../src/frostbound/s8-frozen-leviathan.mjs';
import { surveyGiantsStairway } from '../../src/frostbound/s7-giants-stairway.mjs';
import { surveyCrystalLabyrinth } from '../../src/frostbound/s7-crystal-labyrinth.mjs';
import { surveyShatteredSpire } from '../../src/frostbound/s7-shattered-spire.mjs';
import { surveyWinterKingsTomb } from '../../src/frostbound/s7-winter-kings-tomb.mjs';
import { surveyIceboundFortress } from '../../src/frostbound/s7-icebound-fortress.mjs';
import { surveyCathedralOfEternalWinter } from '../../src/frostbound/s8-cathedral-of-eternal-winter.mjs';
import { surveyHollowGlacier } from '../../src/frostbound/s8-hollow-glacier.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';

const root = process.cwd(), x = -97, z = 364, axis = 'z';
const gameplay = process.argv.includes('--bridge-gameplay');
const site = { x: -154, z: 332, axis: 'z', span: 9 };
const worldwyrmSite = { x: -137, z: 340, axis: 'x' };
const shrineSite = { x: 88, z: 598, turn: 1 };
const fixtures = [
  { flags: ['--bridge', '--bridge-gameplay'], mode: 'glacier-bridge', file: 's7-glacier-bridge',
    directory: 's7-bridge', survey: surveyGlacierBridge, params: [site], count: 33, alongZ: true, id: 275,
    target: formation => [site.x, formation.origin[1], site.z + Math.ceil(site.span / 2)] },
  { flags: ['--stones'], mode: 'whispering-stones', file: 's6-whispering-stones', directory: 's6-stones',
    survey: surveyWhisperingStones, params: [{ x: 155, z: 481, axis: 'x' }], count: 26, id: 276,
    target: formation => formation.cells.find(row => row[3] === 276).slice(0, 3) },
  { flags: ['--worldwyrm'], mode: 'frozen-worldwyrm', file: 's8-frozen-worldwyrm', directory: 's8-worldwyrm',
    survey: surveyFrozenWorldwyrm, params: [worldwyrmSite], count: 255, id: 276,
    target: formation => [worldwyrmSite.x + 1, formation.origin[1] + 11, worldwyrmSite.z] },
  { flags: ['--crown'], mode: 'crown-of-winter', file: 's8-crown-of-winter', directory: 's8-crown', seed: 42,
    survey: surveyCrownOfWinter, params: [{ x: 104, z: 611, turn: 2 }], count: 159, alongZ: true, id: 279, target: p => p.tip },
  { flags: ['--sleeping-titan'], mode: 'sleeping-titan', file: 's8-sleeping-titan', directory: 's8-titan', seed: 42,
    survey: surveySleepingTitan, params: [{ x: 104, z: 606, turn: 1 }], count: 676, alongZ: true, id: 279, target: p => p.crest },
  { flags: ['--frostfire'], mode: 'frostfire-shrine', file: 's7-frostfire-shrine', directory: 's7-frostfire', seed: 42,
    survey: surveyFrostfireShrine, params: [shrineSite], count: 48, alongZ: true, id: 275,
    target: p => [shrineSite.x, p.anchor[1] - 1, shrineSite.z] },
  { flags: ['--frostfather-grove'], mode: 'frostfather-grove', file: 's7-frostfather-grove', directory: 's7-grove',
    survey: surveyFrostfatherGrove, params: [-13, 23], count: 128, id: 4, target: p => p.high },
  { flags: ['--broken-crown'], mode: 'broken-crown', file: 's7-broken-crown', directory: 's7-broken-crown',
    survey: surveyBrokenCrown, params: [{ x: 1438, z: 1637, turn: 1 }], count: 56, alongZ: true, id: 279, target: p => p.tip },
  { flags: ['--everfrozen-falls'], mode: 'everfrozen-falls', file: 's5-everfrozen-falls', directory: 's5-everfrozen-falls',
    survey: surveyEverfrozenFalls, params: [{ x: -151, z: 336, turn: 2 }], count: 21, alongZ: true, id: 275, target: p => p.crest },
  { flags: ['--mammoth-graveyard'], mode: 'mammoth-graveyard', file: 's6-mammoth-graveyard', directory: 's6-mammoth-graveyard',
    survey: surveyMammothGraveyard, params: [{ x: 86, z: 599, turn: 1 }], count: 198, alongZ: true, id: 275, seed: 42,
    target: p => p.skulls[1] },
  { flags: ['--frostbound-gateway'], mode: 'frostbound-gateway', file: 's7-frostbound-gateway', directory: 's7-frostbound-gateway',
    survey: surveyFrostboundGateway, params: [{ x: -152, z: 346, turn: 1 }], count: 54, alongZ: true, id: 275, target: p => p.crest },
  { flags: ['--frozen-leviathan'], mode: 'frozen-leviathan', file: 's8-frozen-leviathan', directory: 's8-frozen-leviathan',
    survey: surveyFrozenLeviathan, params: [{ x: -138, z: 341, turn: 0 }], count: 533, id: 275, target: p => p.crest },
  { flags: ['--giants-stairway'], mode: 'giants-stairway', file: 's7-giants-stairway', directory: 's7-giants-stairway',
    survey: surveyGiantsStairway, params: [{ x: 2350, z: 1990, turn: 3 }], count: 33, alongZ: true, id: 275, target: p => p.crest },
  { flags: ['--crystal-labyrinth'], mode: 'crystal-labyrinth', file: 's7-crystal-labyrinth', directory: 's7-crystal-labyrinth',
    survey: surveyCrystalLabyrinth, params: [{ x: -137, z: 340, turn: 0 }], count: 166, id: 275, target: p => p.crest },
  { flags: ['--shattered-spire'], mode: 'shattered-spire', file: 's7-shattered-spire', directory: 's7-shattered-spire',
    survey: surveyShatteredSpire, params: [{ x: -137, z: 340, turn: 0 }], count: 117, id: 275, target: p => p.crest },
  { flags: ['--winter-kings-tomb'], mode: 'winter-kings-tomb', file: 's7-winter-kings-tomb', directory: 's7-winter-kings-tomb',
    survey: surveyWinterKingsTomb, params: [{ x: 103, z: 610, turn: 0 }], seed: 42, count: 173, id: 275, target: p => p.casket },
  { flags: ['--icebound-fortress'], mode: 'icebound-fortress', file: 's7-icebound-fortress', directory: 's7-icebound-fortress',
    survey: surveyIceboundFortress, params: [{ x: 103, z: 612, turn: 0 }], seed: 42, count: 226, id: 275, target: p => p.gates[0] },
  { flags: ['--cathedral-of-eternal-winter'], mode: 'cathedral-of-eternal-winter', file: 's8-cathedral-of-eternal-winter',
    directory: 's8-cathedral-of-eternal-winter', survey: surveyCathedralOfEternalWinter,
    params: [{ x: 104, z: 611, turn: 3 }], seed: 42, count: 174, alongZ: true, id: 275, target: p => p.crest },
  { flags: ['--hollow-glacier'], mode: 'hollow-glacier', file: 's8-hollow-glacier', directory: 's8-hollow-glacier',
    survey: surveyHollowGlacier, params: [{ x: -138, z: 341, turn: 3 }], count: 504,
    alongZ: true, id: 275, target: p => p.crest }
];
const selected = fixtures.filter(fixture => fixture.flags.some(flag => process.argv.includes(flag)));
assert.ok(selected.length <= 1, 'Choose one Frostbound formation');
const arch = { mode: 'glacier-arch', file: 's5-glacier-arch', directory: 's5-arch', survey: surveyGlacierArch,
  params: [x, z, axis], count: 44, id: 276, target: p => [x, p.origin[1] + 7, z] };
const fixture = selected[0] ?? arch;
const { seed = 179, mode, alongZ = false } = fixture;
const bridge = mode === 'glacier-bridge', stones = mode === 'whispering-stones', worldwyrm = mode === 'frozen-worldwyrm';
const crown = mode === 'crown-of-winter', titan = mode === 'sleeping-titan', frostfire = mode === 'frostfire-shrine';
const grove = mode === 'frostfather-grove', broken = mode === 'broken-crown', falls = mode === 'everfrozen-falls';
const mammoth = mode === 'mammoth-graveyard';
const gateway = mode === 'frostbound-gateway';
const leviathan = mode === 'frozen-leviathan';
const stairway = mode === 'giants-stairway';
const labyrinth = mode === 'crystal-labyrinth';
const spire = mode === 'shattered-spire';
const tomb = mode === 'winter-kings-tomb';
const fortress = mode === 'icebound-fortress';
const cathedral = mode === 'cathedral-of-eternal-winter';
const hollow = mode === 'hollow-glacier';
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'frostbound-' + (gameplay ? 's11-bridge-gameplay' : fixture.directory));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = new FrostboundSixRegionsCandidate(seed);
const formation = fixture.survey(terrain, ...fixture.params);
assert.equal(formation?.cells.length, fixture.count);
const start = formation.route[bridge ? 1 : 0], endPoint = formation.route.at(-1);
const walkAxis = alongZ ? 2 : 0;
const direction = Math.sign(endPoint[walkAxis] - start[walkAxis]);
const heading = alongZ ? direction === 1 ? 0 : Math.PI : direction * Math.PI / 2;
const targetCell = fixture.target(formation);
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8'), marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
let injected = "import { FrostboundSixRegionsCandidate } from './frostbound/s4-silverwood-barrens.mjs';\n" +
  "import { openFrostboundIceFormationWitness } from './frostbound/s5-glacier-arch.mjs';\n" +
  `import { ${fixture.survey.name} } from './frostbound/${fixture.file}.mjs';\n` +
  (frostfire ? "import { prepareFrostfireShrineEffects } from './frostbound/s7-frostfire-shrine.mjs';\n" : '') +
  "import { VoxelWorld as IceVoxelWorld } from './voxel.mjs';\n" +
  game.replace(marker, marker + `\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('${mode}')){
      const terrain=new FrostboundSixRegionsCandidate(${seed});
      const formation=${fixture.survey.name}(terrain,...${JSON.stringify(fixture.params)});
      const witness=openFrostboundIceFormationWitness(terrain,formation);
      storageReadOnly=true;
      if(${frostfire}){
        const live=new Pack2LiveWorld(witness);
        live.shrineFlames=prepareFrostfireShrineEffects(witness,formation);
        return live;
      }
      return new Pack2LiveWorld(${gameplay}?Object.create(witness,{
        get:{value:IceVoxelWorld.prototype.get},set:{value:IceVoxelWorld.prototype.set}
      }):witness);
    }`);
if (frostfire) {
  const draw = 'const effects=nonblockStage?.effects??worldEffects;';
  assert.equal(injected.split(draw).length, 2);
  injected = injected.replace(draw, 'const effects=world.shrineFlames??nonblockStage?.effects??worldEffects;');
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('Outside fixture checkout');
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
  const viewport = alongZ || worldwyrm || grove || leviathan || labyrinth || spire || tomb || fortress ?
    { width: 640, height: 300 } : { width: 844, height: 390 };
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage(), errors = [], diagnostics = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
  });
  await page.goto('http://127.0.0.1:' + server.address().port + '/?' + mode + '=1');
  await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  const fence = await page.evaluate(({ start, heading, pitch }) => {
    const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    const frame = Number(canvas.dataset.renderedFrames ?? 0);
    api.teleportCave(...start);
    api.setOrientation(heading, pitch);
    return frame;
  }, { start, heading, pitch: bridge ? -.20 : worldwyrm ? .38 : alongZ ? .28 : .09 });
  const ready = await page.waitForFunction(({ start: [x, , z], fence }) => {
    const d = document.querySelector('#scene').dataset, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
    return (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|')) &&
      Number(d.renderedFrames) > fence + 4 && Number(d.pendingChunks) === 0 && Number(d.loadedChunks) === 25;
  }, { start, fence }, { timeout: hollow ? 90000 : 30000 }).catch(async error => {
    const scene = await page.evaluate(() => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      return { pose: api.m5ObservedPose(), center: d.chunkCenter, owners: d.loadedChunks, pending: d.pendingChunks,
        frames: d.renderedFrames };
    });
    throw new Error('Frostbound approach did not settle ' + JSON.stringify({ mode, scene, errors }), { cause: error });
  });
  await ready.dispose();
  const startView = await page.screenshot({ path: resolve(out, 'approach.png') });
  const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const before = await pose();
  assert.equal(before.seed, seed);
  async function walk(key, target, feet, returning = false) {
    await page.keyboard.down(key);
    try {
      const result = await page.waitForFunction(({ target, feet, returning, alongZ, direction }) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        const along = alongZ ? pose.z : pose.x;
        return (alongZ || pose.onGround && Math.abs(pose.feet - feet) < .12) && (along - target) * direction * (returning ? -1 : 1) >= 0;
      }, { target, feet, returning, alongZ, direction }, {
        timeout: hollow ? 120000 : alongZ || worldwyrm || grove || leviathan || spire || tomb || fortress ? 75000 : 20000, polling: 'raf'
      });
      await result.dispose();
    } catch (error) {
      throw new Error('Glacier walk stopped at ' + JSON.stringify(await pose()) +
        ' while approaching ' + target + ' at feet ' + feet, { cause: error });
    } finally {
      await page.keyboard.up(key);
    }
    if (alongZ) {
      const landed = await page.waitForFunction(feet => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.abs(pose.feet - feet) < .12;
      }, feet, { timeout: 10000 });
      await landed.dispose();
    }
    return pose();
  }
  let deckSha256;
  if (bridge) {
    await walk('w', targetCell[2] + .4, formation.origin[1] + 1);
    deckSha256 = digest(await page.screenshot({ path: resolve(out, 'deck.png') }));
  }
  let end, returned, labyrinthProof;
  if (labyrinth) {
    async function walkLabyrinth(route) {
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.down('w');
      try {
        const summary = await page.evaluate(route => new Promise((done, fail) => {
          const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
          let index = 1, frames = 0, maximumOwners = 0, deadline = performance.now() + 8000;
          function steer(now) {
            const p = api.m5ObservedPose(), [x, feet, z] = route[index];
            frames++;
            maximumOwners = Math.max(maximumOwners, Number(d.loadedChunks));
            if (Math.hypot(x + .5 - p.x, z + .5 - p.z) < .17 && p.onGround && Math.abs(p.feet - feet) < .12) {
              if (++index === route.length) { done({ pose: p, frames, maximumOwners }); return; }
              deadline = now + 8000;
            } else if (now > deadline) {
              fail(Error('Original labyrinth walk stalled ' + JSON.stringify({ index, at: [x, feet, z], p })));
              return;
            }
            const [a, , b] = route[index];
            api.setOrientation(Math.atan2(a + .5 - p.x, b + .5 - p.z), -.07);
            requestAnimationFrame(steer);
          }
          requestAnimationFrame(steer);
        }), route);
        assert.ok(summary.pose.onGround && !summary.pose.creative && summary.frames >= route.length);
        assert.equal(summary.maximumOwners, 25);
        return summary;
      } finally { await page.keyboard.up('w'); }
    }
    const outbound = await walkLabyrinth(formation.route);
    const inbound = await walkLabyrinth(formation.route.toReversed());
    end = outbound.pose;
    returned = inbound.pose;
    const camera = formation.route[0];
    await page.evaluate(({ camera, target }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...target);
    }, { camera, target: targetCell });
    const selected = await page.waitForFunction(key => {
      const d = document.querySelector('#scene').dataset;
      return d.targetBlock === key && d.loadedChunks === '25' && d.pendingChunks === '0';
    }, targetCell.join(','), { timeout: 35000 });
    await selected.dispose();
    const gate = digest(await page.screenshot({ path: resolve(out, 'crystal-gate.png') }));
    const middle = formation.route[19];
    await page.evaluate(({ middle, ahead }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...middle);
      api.aimAt(ahead[0], ahead[1] + 1, ahead[2]);
    }, { middle, ahead: formation.route[16] });
    const inside = await page.waitForFunction(() => {
      const d = document.querySelector('#scene').dataset;
      return window.__mythwroughtTest.m5ObservedPose().onGround && d.loadedChunks === '25' && d.pendingChunks === '0';
    }, null, { timeout: 35000 });
    await inside.dispose();
    labyrinthProof = { stations: formation.route.length, outbound, inbound, camera, middle, gate,
      interior: digest(await page.screenshot({ path: resolve(out, 'interior.png') })) };
  } else {
    end = await walk('w', alongZ ? endPoint[2] + .5 - .1 * direction :
      stones || worldwyrm || grove || leviathan || spire || tomb || fortress ? endPoint[0] + .36 : before.x + 8.6, endPoint[1]);
    returned = await walk('s', alongZ ? before.z - .02 * direction : before.x + .35, start[1], true);
  }
  assert.ok(Math.abs(end.feet - endPoint[1]) < .12 && Math.abs(returned.feet - start[1]) < .12);
  const state = await page.evaluate(point => {
    const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    return { targetId: api.block(...point), owners: Number(canvas.dataset.loadedChunks),
      upperOwners: Number(canvas.dataset.upperGpuOwners), upperBytes: Number(canvas.dataset.upperGpuBytes),
      chunks: api.snapshot().chunks,
      error: canvas.getContext('webgl2').getError(),
      worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
  }, targetCell);
  assert.equal(state.targetId, fixture.id);
  assert.equal(state.error, 0);
  assert.ok(state.owners <= 25);
  if (worldwyrm || crown || titan || grove || leviathan || spire || cathedral || hollow) {
    const [x, y, z] = targetCell, key = runtimeMeshKey(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y));
    assert.ok(state.chunks.includes(key) && state.upperOwners > 0 && state.upperOwners <= 8);
    assert.ok(state.upperBytes > 0 && state.upperBytes <= 7077888);
  }
  assert.deepEqual(state.worldKeys, []);
  let cathedralProof, hollowProof;
  if (cathedral || hollow) {
    const camera = formation.route[cathedral ? 9 : 10], roof = cathedral ? formation.nave : formation.ceiling;
    const fence = await page.evaluate(({ camera, nave }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(nave[0], nave[1], nave[2] - 1);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { camera, nave: roof });
    const ready = await page.waitForFunction(frame => {
      const d = document.querySelector('#scene').dataset;
      return Number(d.renderedFrames) > frame + 3 && d.loadedChunks === '25' && d.pendingChunks === '0' &&
        window.__mythwroughtTest.m5ObservedPose().onGround;
    }, fence, { timeout: 45000 });
    await ready.dispose();
    const nave = await page.evaluate(({ camera: [x, feet, z], roof, crest }) => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
      return { air: [0, 1, 2].map(dy => api.block(x, feet + dy, z)), roof: api.block(...roof), crest: api.block(...crest),
        owners: Number(canvas.dataset.loadedChunks), error: canvas.getContext('webgl2').getError() };
    }, { camera, roof, crest: formation.crest });
    assert.deepEqual(nave, { air: [0, 0, 0], roof: 276, crest: 275, owners: 25, error: 0 });
    const shot = await page.screenshot({ path: resolve(out, cathedral ? 'nave.png' : 'ice-hall.png') });
    if (cathedral) cathedralProof = { camera, spire: formation.crest, nave, sha256: digest(shot) };
    else hollowProof = { camera, crest: formation.crest, ceiling: roof, hall: nave, sha256: digest(shot) };
  }
  let fortressProof;
  if (fortress) {
    const camera = formation.route[8];
    const fence = await page.evaluate(({ camera, target }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...target);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { camera, target: formation.gates[1] });
    const ready = await page.waitForFunction(frame => {
      const d = document.querySelector('#scene').dataset;
      return Number(d.renderedFrames) > frame + 3 && d.loadedChunks === '25' && d.pendingChunks === '0' &&
        window.__mythwroughtTest.m5ObservedPose().onGround;
    }, fence, { timeout: 45000 });
    await ready.dispose();
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)),
      [...formation.gates, ...formation.crests]);
    assert.deepEqual(ids, [275, 275, 275, 275, 275, 275]);
    assert.equal(await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError()), 0);
    fortressProof = { camera, gates: formation.gates, towers: formation.crests, ids,
      sha256: digest(await page.screenshot({ path: resolve(out, 'courtyard.png') })) };
  }
  let tombProof;
  if (tomb) {
    const camera = formation.route[7];
    await page.evaluate(({ camera, casket }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...casket);
    }, { camera, casket: formation.casket });
    const selected = await page.waitForFunction(key => {
      const d = document.querySelector('#scene').dataset;
      return window.__mythwroughtTest.m5ObservedPose().onGround && d.targetBlock === key &&
        d.loadedChunks === '25' && d.pendingChunks === '0';
    }, formation.casket.join(','), { timeout: 45000 });
    await selected.dispose();
    const covered = await page.evaluate(({ camera: [x, feet, z], roof }) => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
      return { air: [0, 1, 2].map(dy => api.block(x, feet + dy, z)), roof: api.block(...roof),
        error: canvas.getContext('webgl2').getError() };
    }, { camera, roof: formation.crest });
    assert.deepEqual(covered, { air: [0, 0, 0], roof: 275, error: 0 });
    tombProof = { camera, casket: formation.casket, crest: formation.crest, ...covered,
      sha256: digest(await page.screenshot({ path: resolve(out, 'tomb-interior.png') })) };
  }
  let spireProof;
  if (spire) {
    const camera = formation.route[1], [x, floor, z] = formation.origin;
    const frame = await page.evaluate(({ camera, aim }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { camera, aim: [x, floor + 8, z] });
    const settled = await page.waitForFunction(frame => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      return api.m5ObservedPose().onGround && Number(d.renderedFrames) > frame + 3 && d.loadedChunks === '25' && d.pendingChunks === '0';
    }, frame, { timeout: 45000 });
    await settled.dispose();
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), formation.tips);
    assert.deepEqual(ids, [275, 275]);
    assert.equal(await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError()), 0);
    spireProof = { camera, tips: formation.tips, ids, sha256: digest(await page.screenshot({ path: resolve(out, 'spire.png') })) };
  }
  let stairwayProof;
  if (stairway) {
    const camera = formation.route[13];
    await page.evaluate(({ camera, target }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...target);
    }, { camera, target: targetCell });
    const settled = await page.waitForFunction(key => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      return api.m5ObservedPose().onGround && d.targetBlock === key && d.loadedChunks === '25' && d.pendingChunks === '0';
    }, targetCell.join(','), { timeout: 45000 });
    await settled.dispose();
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), formation.crests);
    assert.deepEqual(ids, [275, 275]);
    assert.equal(await page.evaluate(() => document.querySelector('#scene').getContext('webgl2').getError()), 0);
    stairwayProof = { camera, ids, rise: formation.rise, treads: formation.addedTreads,
      sha256: digest(await page.screenshot({ path: resolve(out, 'upper-stairway.png') })) };
  }
  let leviathanProof;
  if (leviathan) {
    const camera = formation.route[10], [x, floor, z] = formation.origin;
    const frame = await page.evaluate(({ camera, aim }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { camera, aim: [x, floor + 6, z] });
    const ready = await page.waitForFunction(frame => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      return api.m5ObservedPose().onGround && Number(d.renderedFrames) > frame + 3 && Number(d.pendingChunks) === 0;
    }, frame, { timeout: 30000 });
    await ready.dispose();
    const file = 'leviathan-side.png';
    leviathanProof = { camera, file, sha256: digest(await page.screenshot({ path: resolve(out, file) })) };
  }
  let gatewayProof;
  if (gateway) {
    const camera = formation.route[2], [x, floor, z] = formation.origin, lintel = [x, floor + 5, z];
    await page.evaluate(({ camera, lintel }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...lintel);
    }, { camera, lintel });
    const drawn = await page.waitForFunction(point => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      return api.m5ObservedPose().onGround && d.targetBlock === point.join(',') &&
        Number(d.loadedChunks) === 25 && Number(d.pendingChunks) === 0;
    }, lintel, { timeout: 15000 });
    await drawn.dispose();
    const file = 'gateway-lintel.png';
    gatewayProof = { camera, lintel, file, sha256: digest(await page.screenshot({ path: resolve(out, file) })) };
  }
  let groveProof;
  if (grove) {
    const trunks = formation.evergreens.map(([x, y, z]) => [x, y + 1, z]);
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), trunks);
    assert.deepEqual(ids, [370, 370]);
    await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAt(x, y - 23, z), targetCell);
    groveProof = { trunks, ids, head: targetCell, sha256: digest(await page.screenshot({ path: resolve(out, 'grove.png') })) };
  }
  let brokenProof;
  if (broken) {
    const rimCells = formation.clusterSizes.map((_, index) => {
      const start = index ? formation.clusterSizes[0] : 0;
      return formation.cells.slice(start, start + formation.clusterSizes[index])
        .reduce((tip, cell) => cell[1] > tip[1] ? cell : tip).slice(0, 3);
    });
    const ids = await page.evaluate(points => points.map(point => window.__mythwroughtTest.block(...point)), rimCells);
    assert.deepEqual(ids, [279, 279]);
    brokenProof = { rimCells, ids, views: [] };
    for (const [index, cell] of rimCells.entries()) {
      await page.evaluate(point => window.__mythwroughtTest.aimAt(...point), cell);
      const name = 'rim-' + index + '.png';
      brokenProof.views.push({ file: name, sha256: digest(await page.screenshot({ path: resolve(out, name) })) });
    }
  }
  let fallsProof;
  if (falls) {
    const camera = formation.route[Math.floor(formation.route.length / 2)];
    await page.evaluate(({ camera, crest }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...crest);
    }, { camera, crest: formation.crest });
    const hit = await page.waitForFunction(crest => {
      const data = document.querySelector('#scene').dataset;
      return window.__mythwroughtTest.m5ObservedPose().onGround && data.targetBlock === crest.join(',');
    }, formation.crest, { timeout: 15000 });
    await hit.dispose();
    const file = 'frozen-curtain.png';
    fallsProof = { camera, drop: formation.drop, backing: formation.backing.length, file,
      sha256: digest(await page.screenshot({ path: resolve(out, file) })) };
  }
  let mammothProof;
  if (mammoth) {
    const ids = await page.evaluate(skulls => skulls.map(point => window.__mythwroughtTest.block(...point)), formation.skulls);
    assert.deepEqual(ids, [275, 275, 275]);
    const views = [];
    for (const [index, skull] of formation.skulls.entries()) {
      const camera = formation.route.reduce((closest, point) =>
        Math.abs(point[2] - skull[2]) < Math.abs(closest[2] - skull[2]) ? point : closest);
      const first = await page.evaluate(({ camera, skull }) => {
        const api = window.__mythwroughtTest;
        api.teleportCave(...camera);
        api.aimAt(...skull);
        return Number(document.querySelector('#scene').dataset.renderedFrames);
      }, { camera, skull });
      const settled = await page.waitForFunction(first => {
        const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
        return api.m5ObservedPose().onGround && Number(d.renderedFrames) > first + 3 && Number(d.pendingChunks) === 0;
      }, first, { timeout: 30000 });
      await settled.dispose();
      const file = 'mammoth-' + (index + 1) + '.png';
      views.push({ camera, file, sha256: digest(await page.screenshot({ path: resolve(out, file) })) });
    }
    mammothProof = { skulls: formation.skulls, ids, views };
  }
  let shrineProof;
  if (frostfire) {
    const camera = formation.route[4];
    await page.evaluate(({ camera, anchor }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...anchor);
    }, { camera, anchor: formation.anchor });
    const lit = await page.waitForFunction(() => {
      const d = document.querySelector('#scene').dataset;
      return d.pendingChunks === '0' && d.nonblockEffects === '2' && Number(d.nonblockEffectVertices) > 0;
    }, null, { timeout: 20000 });
    await lit.dispose();
    shrineProof = await page.evaluate(() => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset;
      return { effects: Number(d.nonblockEffects), vertices: Number(d.nonblockEffectVertices),
        onGround: window.__mythwroughtTest.m5ObservedPose().onGround, error: canvas.getContext('webgl2').getError() };
    });
    assert.ok(shrineProof.onGround && shrineProof.error === 0 && shrineProof.vertices <= 96);
    shrineProof.sha256 = digest(await page.screenshot({ path: resolve(out, 'frostfire.png') }));
  }
  let titanProfileSha256;
  if (titan) {
    await page.evaluate(({ camera, target }) => {
      const api = window.__mythwroughtTest;
      api.teleportCave(...camera);
      api.aimAt(...target);
    }, { camera: formation.route[9], target: formation.crest });
    const profileReady = await page.waitForFunction(() => document.querySelector('#scene').dataset.pendingChunks === '0');
    await profileReady.dispose();
    titanProfileSha256 = digest(await page.screenshot({ path: resolve(out, 'titan-profile.png') }));
  }
  let edits;
  if (gameplay) {
    const camera = [-154, 11, 335], cell = [-154, 10, 333], bank = [-154, 10, 332];
    async function aimAt(point) {
      await page.evaluate(point => window.__mythwroughtTest.aimAt(...point), point);
      const result = await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
        point.join(','), { timeout: 10000 });
      await result.dispose();
    }
    const stage = () => page.evaluate(cell => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene'), d = canvas.dataset;
      return { id: api.block(...cell), below: api.block(cell[0], cell[1] - 1, cell[2]),
        owners: Number(d.loadedChunks), batches: Number(d.meshEditBatches), vertices: Number(d.renderedMeshVertices),
        changedOwners: d.lastEditedChunks.split(';').filter(Boolean), error: canvas.getContext('webgl2').getError(),
        worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    }, cell);
    async function changed(id, prior) {
      const result = await page.waitForFunction(({ cell, id, batches }) => window.__mythwroughtTest.block(...cell) === id &&
        Number(document.querySelector('#scene').dataset.meshEditBatches) > batches,
      { cell, id, batches: prior.batches }, { timeout: 15000 });
      await result.dispose();
      const next = await stage();
      assert.equal(next.owners, 25);
      assert.equal(next.error, 0);
      assert.equal(next.below, 0);
      assert.ok(next.changedOwners.includes('-10,20'));
      assert.deepEqual(next.worldKeys, []);
      return next;
    }
    await page.evaluate(camera => window.__mythwroughtTest.teleportCave(...camera), camera);
    await aimAt(cell);
    const intact = await stage();
    assert.equal(intact.id, 275);
    await page.locator('#dig').click();
    const mined = await changed(0, intact);
    assert.notEqual(mined.vertices, intact.vertices);
    await aimAt(bank);
    assert.equal(await page.locator('#scene').getAttribute('data-target-place'), cell.join(','));
    await page.locator('#place').click();
    const placed = await changed(3, mined);
    await page.evaluate(cell => window.__mythwroughtTest.placeFixture(...cell, 275), cell);
    const restored = await changed(275, placed);
    assert.equal(restored.vertices, intact.vertices);
    edits = { camera, cell, intact, mined, placed, restored };
  }
  assert.deepEqual(errors, []);
  const report = { seed, mode, chromium: browser.version(), originalSha256: digest(game), injectedSha256: digest(injected),
    diagnostics: [...diagnostics], before, end, returned, targetCell, ...state, approachSha256: digest(startView), deckSha256,
    titanProfileSha256, shrineProof, groveProof, brokenProof, fallsProof, mammothProof, gatewayProof, leviathanProof,
    stairwayProof, labyrinthProof, spireProof, tombProof, fortressProof, cathedralProof, hollowProof, edits };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
