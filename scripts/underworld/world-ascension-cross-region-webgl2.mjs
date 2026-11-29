// Real keyboard and renderer checks for source-protected underground routes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { baseBlock, VoxelWorld } from '../../src/voxel.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { surveyCrossRegionGallery } from '../../src/living-underworld/cross-region-gallery.mjs';
import { surveySupportedNetworkChamber } from '../../src/living-underworld/supported-network-chamber.mjs';
import { surveyChamberCrystalDiscovery } from '../../src/living-underworld/chamber-crystal-discovery.mjs';
import { constructRetainedRoofGalleryCohort, GALLERY_CONSTRUCTION_LIMITS as limits }
  from '../../src/living-underworld/physical-gallery-construction.mjs';
import { actualGallerySectionCosts, engineWantedSections } from '../../src/living-underworld/gallery-streaming-working-set.mjs';

const editMode = process.argv.includes('--swept-gallery-edit');
const strictDepth = process.argv.includes('--strict-cave-residency');
assert.ok(!strictDepth || editMode, 'Use --swept-gallery-edit with --strict-cave-residency');
const depthSource = strictDepth ? process.env.ASCENSION_SOURCE : null;
assert.ok(!strictDepth || depthSource, 'Set ASCENSION_SOURCE to the World Ascension master checkpoint');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const release = editMode ? 'e237994d21538461584ce29cffd3ba770f8c71a4' : 'aff36c2a71f1b84ca3a77bede78ba0998c1cd6e7';
const root = resolve(process.env.UNIFIED_GAME_SOURCE ?? '');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const atmosphereMode = process.argv.includes('--atmosphere');
const crystalMode = process.argv.includes('--crystals');
const wideMode = process.argv.includes('--wide');
const retainedRoof = process.argv.includes('--retained-roof'), compactMode = process.argv.includes('--swept-gallery');
const roofMode = retainedRoof || compactMode || editMode;
assert.ok([atmosphereMode, crystalMode, wideMode, retainedRoof, compactMode, editMode,
  process.argv.includes('--chamber')].filter(Boolean).length <= 1,
  'Choose one Underworld fixture');
const chamberMode = atmosphereMode || crystalMode || wideMode || process.argv.includes('--chamber');
const seed = chamberMode ? 42 : 179;
const source = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
const legacy = new VoxelWorld(seed);
const originalProtected = (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== baseBlock(x, y, z, seed);
const chamberAt = layer => surveySupportedNetworkChamber(source, { rx: -1, rz: -1, layer, originalProtected,
  size: wideMode ? 'wide' : 'standard' });
const discovery = crystalMode ? surveyChamberCrystalDiscovery(source, { rx: -1, rz: -1, layer: 3, originalProtected }) : null;
if (crystalMode) assert.equal(discovery?.cells.length, 40);
let roof;
let editCohort;
if (roofMode) {
  const sites = editMode ? [30, 32, 28].map(index => ({ rx: -15, rz: 0, index })) :
    [{ rx: -9, rz: -6, index: 21 }, { rx: -3, rz: -9, index: 6 }, { rx: -6, rz: 3, index: 4 }];
  if (compactMode) sites.push({ rx: -9, rz: -6, index: 30 });
  const built = constructRetainedRoofGalleryCohort(seed, sites, { clearance: compactMode || editMode ? 'swept-body' : 'retained-roof',
    inspectCandidate: value => { roof = value; } });
  assert.ok(built.completeCohort && built.budget.faceGrowth === (editMode ? 2962 : compactMode ? 3054 : 3412));
  if (editMode) {
    const { ownedCarves, faceGrowth, maxChunkFaces } = built.budget;
    editCohort = { ownedCarves, faceGrowth, maxChunkFaces };
  }
}
const proposal = roofMode ? roof : chamberMode ? discovery?.chamber ?? chamberAt(3) :
  surveyCrossRegionGallery(source, { rx: -3, rz: -9, level: 0, axis: 'x', reach: 16, originalProtected });
if (editMode) assert.equal(proposal?.cuts.size, editCohort.ownedCarves);
else assert.equal(proposal?.cuts.size, compactMode ? 1085 : roofMode ? 1923 : wideMode ? 6935 : chamberMode ? 2642 : 297);
const shallow = atmosphereMode ? chamberAt(0) : null;
if (atmosphereMode) assert.equal(shallow?.cuts.size, 2642);
const load = file => import(pathToFileURL(resolve(root, 'src', file)).href);
const [P, { VEILREACH_GENERATOR }] = await Promise.all(['manual-biomes/profile-world.mjs', 'environment-ground.mjs'].map(load));
const depthAsset = '/__portal/composition-depth-residency.mjs';
const depthPlanner = strictDepth ? await readFile(resolve(depthSource,
  'scripts/world-ascension/composition-depth-residency.mjs'), 'utf8') : null;
const depthProjection = strictDepth ? await loadDepthProjection() : null;
const depthLimit = depthProjection?.limit ?? 27;
const cappedRoutes = strictDepth ? [[30, 5, 14], [32, 69, 80], [28, 47, 58]].map(([index, first, last]) => {
  const { route } = roof.routes.find(row => row.index === index);
  return { index, from: route[first], to: route[last] };
}) : [];
const depthCensus = strictDepth ? {
  plannerSha256: digest(depthPlanner), windows: 0, maximumOwners: 0, maximumResidentFaces: 0
} : null;
const current = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
const editPoint = [-3712, -180, 144], editCamera = [-3712, -183, 144];
const editOwners = ['-232,9,-12', '-233,9,-12', '-232,8,-12', '-232,9,-11', '-233,9,-11', '-232,8,-11'];
const editMaterial = 8;
if (editMode) {
  assert.equal(current.get(...editPoint), editMaterial);
  assert.equal(proposal.cuts.has(editPoint.join(',')), false);
  assert.equal(proposal.support.has(editPoint.join(',')), false);
  assert.ok(roof.routes.some(({ route }) => route.some(({ x, feet, z }) =>
    x === editCamera[0] && feet === editCamera[1] && z === editCamera[2])));
  const section = (await load('depth.mjs')).sectionForY(editCamera[1]);
  const wanted = depthProjection ? depthProjection.owners({ x: editCamera[0] + .5, feet: editCamera[1], z: editCamera[2] + .5 }) :
    engineWantedSections(Math.floor(editCamera[0] / 16), Math.floor(editCamera[2] / 16), section);
  assert.ok(editOwners.every(key => wanted.includes(key)));
  const stagedCuts = new Set([...proposal.cuts, editPoint.join(',')]);
  const costs = actualGallerySectionCosts(proposal.cuts, (...point) => current.get(...point));
  const staged = actualGallerySectionCosts(stagedCuts, (...point) => current.get(...point));
  const sum = (rows, keys, field) => rows.filter(({ key }) => keys.includes(key)).reduce((n, row) => n + row[field], 0);
  const residentFaces = sum(costs, wanted, 'faces'), stagedFaces = sum(staged, editOwners, 'faces');
  const residentCuts = sum(costs, wanted, 'cuts'), stagedOwnedCuts = sum(staged, editOwners, 'cuts');
  assert.ok(residentFaces + stagedFaces <= limits.faceGrowth && residentCuts + stagedOwnedCuts <= limits.ownedCarves);
  assert.ok([...costs, ...staged].every(({ faces }) => faces <= limits.perChunkFaceGrowth));
  editCohort = { ...editCohort, residentFaces, stagedFaces, residentCuts, stagedOwnedCuts };
  if (depthProjection) {
    for (const { route } of roof.routes) for (const { x, feet, z } of route) {
      const player = { x: x + .5, feet, z: z + .5 }, keys = depthProjection.owners(player);
      const required = depthProjection.bodyAndFloor(player);
      assert.ok(required.every(key => keys.includes(key)));
      depthCensus.windows++;
      depthCensus.maximumOwners = Math.max(depthCensus.maximumOwners, keys.length);
      depthCensus.maximumResidentFaces = Math.max(depthCensus.maximumResidentFaces, sum(costs, keys, 'faces'));
    }
    assert.ok(depthCensus.maximumOwners <= depthLimit && depthCensus.maximumResidentFaces <= limits.faceGrowth);
  }
}
const checked = chamberMode ? [proposal, ...(shallow ? [shallow] : [])].flatMap(({ clearance, deck }) =>
  [...clearance, ...deck.flatMap(({ x, feet, z, headroom }) => [[x, feet - 1, z], [x, feet + headroom, z]])]) :
  [...proposal.support, ...proposal.clearance].map(key => key.split(',').map(Number));
for (const point of checked) {
  assert.equal(current.get(...point), source.get(...point), point.join(','));
}
const route = roofMode ? roof.routes[0].route : chamberMode ? proposal.routes[0] : proposal.route;
const { x, feet, z } = route[0], start = [x, feet, z];
const landmark = chamberMode ? proposal.hub : proposal.portal;
const cuts = JSON.stringify([...proposal.cuts, ...(shallow?.cuts ?? [])]);
const crystals = JSON.stringify(discovery?.cells.map(([x, y, z, id]) => [[x, y, z].join(','), id]) ?? []);
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8'), marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
let injected = "import { fourRegionProfile as portalProfile } from './manual-biomes/profile-world.mjs';\n" +
  "const verifiedPortalCuts=new Set(await (await fetch('/__portal/cuts.json')).json());\n" +
  `const discoveryCrystals=new Map(${crystals});\n` +
  game.replace(marker, marker + `\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('portal-walk')){
      const source=new FourRegionWorld(${seed},portalProfile(${seed},VEILREACH_GENERATOR));
      const discovery=new URLSearchParams(location.search).get('portal-walk')==='depth-crystals';
      const get=(x,y,z)=>{const key=[x,y,z].join(',');return (discovery?discoveryCrystals.get(key):undefined)??
        (verifiedPortalCuts.has(key)?0:source.get(x,y,z));};
      const witness=Object.create(source,{
        get:{value:get},naturalAndLandmarkBlock:{value:get},
        upperSourceProfile:{value:source.upperSourceProfile},
        upperNaturalRevision:{value:source.upperNaturalRevision},
        upperNaturalOccupied:{value:key=>source.upperNaturalOccupied(key)},
        upperSupportedCells:{value:(...cell)=>source.upperSupportedCells(...cell)},
        save:{value(){throw Error('Portal witness is read-only');}}
      });
      storageReadOnly=true;return new Pack2LiveWorld(witness);
    }`);
const atmosphereAsset = '/__portal/depth-atmosphere.mjs';
let atmosphereSource;
if (editMode) {
  function hook(before, after) {
    assert.equal(injected.split(before).length, 2, before);
    injected = injected.replace(before, after);
  }
  hook(marker, `  const portalEdit=developerWorldFixtures&&new URLSearchParams(location.search).get('portal-walk')==='swept-edit';
  let activePortalReads=null,lastPortalReads=null;
` + marker);
  hook("const key=[x,y,z].join(',');return (discovery?", `const key=[x,y,z].join(',');
        if(activePortalReads){activePortalReads.calls++;activePortalReads.cells.add(key);}
        return (discovery?`);
  hook('        save:{value(){throw Error(\'Portal witness is read-only\');}}', `
        set:{value(x,y,z,id,rotation){
          return portalEdit&&[x,y,z].join(',')===${JSON.stringify(editPoint.join(','))}&&
            (id===0||id===${editMaterial})&&source.set(x,y,z,id,rotation);
        }},
        save:{value(){throw Error('Portal witness is read-only');}}`);
  hook('storageReadOnly=true;return new Pack2LiveWorld(witness);', 'storageReadOnly=!portalEdit;return new Pack2LiveWorld(witness);');
  hook('  function saveOriginal(){', '  function saveOriginal(){\n    if(portalEdit){changed=false;return false;}');
  const refresh = '  function refreshEditedMeshesOriginal(x,z,y=0,affectedCells=null){';
  hook(refresh, `  function refreshEditedMeshesOriginal(x,z,y=0,affectedCells=null){
    if(!portalEdit)return refreshPortalMeshes(x,z,y,affectedCells);
    activePortalReads={calls:0,cells:new Set()};
    try{return refreshPortalMeshes(x,z,y,affectedCells);}
    finally{
      lastPortalReads={calls:activePortalReads.calls,unique:activePortalReads.cells.size};
      activePortalReads=null;
    }
  }
  function refreshPortalMeshes(x,z,y=0,affectedCells=null){`);
  const pose = '      m5ObservedPose(){';
  hook(pose, `      portalEditReads(){return {...lastPortalReads,edits:world.edits.size};},
      async portalOwnerDigests(keys){
        const binding=gl.getParameter(gl.COPY_READ_BUFFER_BINDING), copies=[];
        try{
          for(const key of keys){
            const {buffer,count}=chunks.get(key);
            const bytes=new Uint8Array(count*9*4);
            if(bytes.length){
              gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);
              gl.getBufferSubData(gl.COPY_READ_BUFFER,0,bytes);
            }
            copies.push({key,count,bytes});
          }
          if(gl.getError()!==gl.NO_ERROR)throw Error('Gallery GPU readback failed');
        }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,binding);}
        return Promise.all(copies.map(async ({key,count,bytes})=>{
          const hash=await crypto.subtle.digest('SHA-256',bytes);
          return {key,count,sha256:Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')};
        }));
      },
` + pose);
}
if (strictDepth) {
  const center = '    const center=baseCenter+';
  const stream = '    if(center!==lastStreamingCenter){';
  const plan = '      const desired=planHeightStream(world,player,legacy);';
  const pose = '      m5ObservedPose(){';
  for (const marker of [center, stream, plan, pose]) assert.equal(injected.split(marker).length, 2);
  injected = `import { limitCompositionDepthWindow } from '${depthAsset}';\n` + injected
    .replace(center, '    const heightCenter=baseCenter+')
    .replace(stream, `    const cappedPortal=portalEdit&&player.feet<3;
    const center=cappedPortal?heightCenter+'|depth-half:'+Math.floor(player.x/8)+','+Math.floor(player.z/8):heightCenter;
` + stream)
    .replace(plan, '      const desired=cappedPortal?limitCompositionDepthWindow(player,legacy):planHeightStream(world,player,legacy);')
    .replace(pose, `      portalDepthCoverage(){
        const body=physicalBodyRegions(player)??[];
        const floor=runtimeMeshKey(Math.floor(player.x/16),Math.floor(player.z/16),runtimeSectionForY(Math.floor(player.feet-.02)));
        return {count:chunks.size,body:body.length>0&&body.every(({key})=>chunks.has(key)),floor:chunks.has(floor),
          half:Math.floor(player.x/8)+','+Math.floor(player.z/8)};
      },
` + pose);
}
if (atmosphereMode) {
  atmosphereSource = (await readFile(new URL('../../src/living-underworld/depth-atmosphere.mjs', import.meta.url), 'utf8'))
    .replace("'./worldwide-network.mjs'", "'/__portal/worldwide-network.mjs'");
  injected = `import { sampleUnderworldAtmosphere } from '${atmosphereAsset}';\n` + injected;
  function hook(before, after) {
    assert.equal(injected.split(before).length, 2, before);
    injected = injected.replace(before, after);
  }
  hook(marker, "  const depthColorFixture=developerWorldFixtures&&new URLSearchParams(location.search).get('portal-walk');\n" + marker);
  hook('const atmosphere=sampleSkyAtmosphere(sampleSkyClock(skyClock,now));',
    'const atmosphere=sampleSkyAtmosphere(depthColorFixture?SKY_DAY_MS/2:sampleSkyClock(skyClock,now));');
  hook('const caveFog=[.053,.068,.088];',
    "const caveMood=depthColorFixture==='depth-candidate'?sampleUnderworldAtmosphere(player.feet):null;\n" +
    '      const caveFog=caveMood?.fog??[.053,.068,.088];');
  hook('skyLight:atmosphere.light,[.76,.81,.91]));', 'skyLight:atmosphere.light,caveMood?.light??[.76,.81,.91]));');
}
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('Outside fixture checkout');
    let bytes;
    if (path === '/src/main.mjs') bytes = injected;
    else if (path === '/__portal/cuts.json') bytes = cuts;
    else if (path === depthAsset && strictDepth) bytes = depthPlanner;
    else if (path === atmosphereAsset && atmosphereMode) bytes = atmosphereSource;
    else if (path === '/__portal/worldwide-network.mjs' && atmosphereMode) {
      bytes = await readFile(new URL('../../src/living-underworld/worldwide-network.mjs', import.meta.url));
    } else bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', crystalMode ? 'underworld-crystal-discovery' :
  atmosphereMode ? 'underworld-depth-atmosphere' :
  wideMode ? 'underworld-wide-chamber' : editMode ? 'underworld-swept-gallery-edit' + (strictDepth ? '-25' : '') :
    compactMode ? 'underworld-swept-gallery' : roofMode ? 'underworld-retained-roof' :
    chamberMode ? 'underworld-network-chamber' : 'underworld-region-portal');
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const viewport = atmosphereMode || wideMode || roofMode ? { width: 640, height: 300 } : { width: 956, height: 440 };
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  if (atmosphereMode) await context.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype, names = new WeakMap();
    const locate = gl.getUniformLocation, write = gl.uniform3fv;
    window.__underworldUniforms = {};
    gl.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location && (name === 'uFog' || name === 'uSkyLight')) names.set(location, name);
      return location;
    };
    gl.uniform3fv = function (location, values, ...rest) {
      const name = names.get(location);
      if (name) window.__underworldUniforms[name] = Array.from(values);
      return write.call(this, location, values, ...rest);
    };
  });
  const page = await context.newPage(), errors = [], diagnostics = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
  });
  async function open(mode) {
    await page.goto('http://127.0.0.1:' + server.address().port + '/?portal-walk=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
  }
  const positionAt = at => page.evaluate(at => {
    const api = window.__mythwroughtTest;
    api.teleportCave(...at);
    api.setOrientation(Math.PI / 2, 0);
  }, at);
  const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const shots = [];
  async function capture(file) {
    const position = await pose();
    assert.equal(position.seed, seed);
    const settled = await page.waitForFunction(({ x, feet, z, depthLimit }) => {
      const d = document.querySelector('#scene').dataset;
      const center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      const current = window.__mythwroughtTest.m5ObservedPose();
      return (d.chunkCenter === center || d.chunkCenter?.startsWith(center + '|')) &&
        Number(d.loadedChunks) === (feet < 0 ? depthLimit : 25) && Number(d.pendingChunks) === 0 &&
        Number(d.renderedMeshVertices) > 0 && current.onGround;
    }, { ...position, depthLimit }, { timeout: 30000 });
    await settled.dispose();
    const state = await page.evaluate(() => {
      const canvas = document.querySelector('#scene');
      return { center: canvas.dataset.chunkCenter, owners: Number(canvas.dataset.loadedChunks),
        ...window.__underworldUniforms, backdrop: canvas.dataset.skyBackdrop,
        error: canvas.getContext('webgl2').getError(),
        worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    });
    assert.equal(state.error, 0);
    assert.deepEqual(state.worldKeys, []);
    const screenshot = await page.screenshot({ path: resolve(out, file) });
    shots.push({ file, sha256: digest(screenshot), position, ...state });
  }
  async function walk(key, target) {
    await page.keyboard.down(key);
    try {
      const result = await page.waitForFunction(({ key, target }) => {
        const p = window.__mythwroughtTest.m5ObservedPose();
        return p.onGround && (key === 'w' ? p.x >= target : p.x <= target);
      }, { key, target }, { timeout: wideMode ? 75000 : 20000, polling: 'raf' });
      await result.dispose();
    } finally {
      await page.keyboard.up(key);
    }
    return pose();
  }
  async function sampleEditBatch(expected) {
    const ready = await page.waitForFunction(batches => window.__mythwroughtTest.snapshot().editMeshBatches === batches,
      expected, { timeout: 10000 });
    await ready.dispose();
    const result = await page.evaluate(() => {
      const api = window.__mythwroughtTest, canvas = document.querySelector('#scene');
      return { keys: api.snapshot().lastEditMeshKeys, reads: api.portalEditReads(),
        vertices: Number(canvas.dataset.renderedMeshVertices), owners: Number(canvas.dataset.loadedChunks),
        error: canvas.getContext('webgl2').getError() };
    });
    assert.deepEqual([...result.keys].sort(), [...editOwners].sort());
    assert.ok(result.reads.calls <= limits.originalNaturalReads && result.reads.unique > 0);
    assert.equal(result.owners, depthLimit);
    assert.equal(result.error, 0);
    return result;
  }
  async function walkCappedGallery({ index, from, to }) {
    await positionAt([from.x, from.feet, from.z]);
    const axis = from.x === to.x ? 'z' : 'x';
    const lateral = axis === 'x' ? 'z' : 'x';
    const yaw = Math.atan2(to.x - from.x, to.z - from.z);
    await page.evaluate(yaw => window.__mythwroughtTest.setOrientation(yaw, 0), yaw);
    await capture('gallery-' + index + '-capped-walk.png');
    await page.locator('#scene').focus();
    const legs = [];
    for (const [start, end] of [[from, to], [to, from]]) {
      const sign = Math.sign(end[axis] - start[axis]);
      const actorBefore = await pose();
      assert.ok(actorBefore.onGround && Math.abs(actorBefore[axis] - start[axis] - .5) < .75);
      await page.evaluate(yaw => {
        window.__mythwroughtTest.setOrientation(yaw, 0);
        window.__portalTravel = { frames: 0, maximumOwners: 0, missingSupport: 0, windows: new Set() };
      }, Math.atan2(end.x - start.x, end.z - start.z));
      await page.keyboard.down('w');
      let result;
      try {
        const arrival = await page.waitForFunction(({ end, axis, lateral, sign }) => {
          const api = window.__mythwroughtTest, actor = api.m5ObservedPose();
          const coverage = api.portalDepthCoverage(), samples = window.__portalTravel;
          samples.frames++;
          samples.maximumOwners = Math.max(samples.maximumOwners, coverage.count);
          samples.missingSupport += Number(!coverage.body || !coverage.floor);
          samples.windows.add(coverage.half);
          if (!actor.onGround || Math.abs(actor[lateral] - end[lateral] - .5) > .12 ||
              Math.abs(actor.feet - end.feet) > .12 || (end[axis] + .5 - actor[axis]) * sign > .14) return false;
          const gl = document.querySelector('#scene').getContext('webgl2');
          return { ...samples, windows: [...samples.windows], actor, error: gl.getError() };
        }, { end, axis, lateral, sign }, { timeout: 45000 });
        result = await arrival.jsonValue();
        await arrival.dispose();
      } catch (error) {
        const controls = await page.evaluate(() => ({ focus: document.activeElement?.id, hidden: document.hidden,
          coverage: window.__mythwroughtTest.portalDepthCoverage() }));
        throw new Error('Gallery ' + index + ' stopped at ' + JSON.stringify({ actor: await pose(), controls }), { cause: error });
      } finally {
        await page.keyboard.up('w');
      }
      assert.ok(result.frames > 1 && result.windows.length >= 2 && result.maximumOwners === depthLimit);
      assert.equal(result.missingSupport, 0);
      assert.equal(result.error, 0);
      legs.push(result);
    }
    return { index, from, to, legs };
  }
  let galleryEdit;
  if (editMode) {
    await open('swept-edit');
    await positionAt(editCamera);
    await page.evaluate(point => window.__mythwroughtTest.aimAt(...point), editPoint);
    await capture('before.png');
    const worldBlock = () => page.evaluate(point => window.__mythwroughtTest.block(...point), editPoint);
    function waitForTarget(field) {
      return page.waitForFunction(({ field, key }) => document.querySelector('#scene').dataset[field] === key,
        { field, key: editPoint.join(',') }, { timeout: 20000 });
    }
    const ownerDigests = () => page.evaluate(keys => window.__mythwroughtTest.portalOwnerDigests(keys), editOwners);
    const baseline = await page.evaluate(() => ({ batches: window.__mythwroughtTest.snapshot().editMeshBatches,
      vertices: Number(document.querySelector('#scene').dataset.renderedMeshVertices) }));
    baseline.gpu = await ownerDigests();
    const target = await waitForTarget('targetBlock');
    await target.dispose();
    assert.equal(await worldBlock(), editMaterial);
    await page.locator('#dig').click();
    assert.equal(await worldBlock(), 0);
    await capture('mined.png');
    const mined = await sampleEditBatch(baseline.batches + 1);
    mined.gpu = await ownerDigests();
    assert.equal(mined.reads.edits, 1);
    assert.notEqual(mined.vertices, baseline.vertices);
    assert.notDeepEqual(mined.gpu, baseline.gpu);
    await page.locator('#menu').click();
    await page.locator('#advancedMenu > summary').click();
    await page.locator('[data-block="8"]').click();
    await page.locator('#closeHelp').click();
    const placement = await waitForTarget('targetPlace');
    await placement.dispose();
    await page.locator('#place').click();
    assert.equal(await worldBlock(), editMaterial);
    await capture('restored.png');
    const restored = await sampleEditBatch(baseline.batches + 2);
    restored.gpu = await ownerDigests();
    assert.equal(restored.reads.edits, 0);
    assert.equal(restored.vertices, baseline.vertices);
    assert.deepEqual(restored.gpu, baseline.gpu);
    const walks = [];
    for (const route of cappedRoutes) walks.push(await walkCappedGallery(route));
    assert.equal(await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes('-world-')).length), 0);
    galleryEdit = { point: editPoint, camera: editCamera, id: editMaterial, faceAndCarveBudget: editCohort, baseline, mined, restored,
      ...(strictDepth ? { depthCensus, walks } : {}) };
  } else if (roofMode) {
    await open('retained-roof');
    for (const { index, route } of roof.routes) {
      for (const [label, at] of [['approach', 5], ['bend', Math.floor(route.length / 2)], ['exit', route.length - 7]]) {
        const station = route[at], aim = route[at + 4];
        await positionAt([station.x, station.feet, station.z]);
        await page.evaluate(({ x, feet, z }) => window.__mythwroughtTest.aimAt(x, feet + 1, z), aim);
        await capture('gallery-' + index + '-' + label + '.png');
        const reads = await page.evaluate(({ x, feet, z }) => {
          const api = window.__mythwroughtTest;
          return [api.block(x, feet - 1, z), api.block(x, feet, z), api.block(x, feet + 1, z)];
        }, station);
        assert.deepEqual(reads, [current.get(station.x, station.feet - 1, station.z), 0, 0]);
        shots.at(-1).supportAndHeadroom = reads;
      }
    }
  } else if (crystalMode) {
    const target = discovery.cells.reduce((best, row) => row[1] > best[1] ? row : best).slice(0, 3);
    const camera = [landmark.x, proposal.feet, landmark.z];
    for (const mode of ['depth-control', 'depth-crystals']) {
      await open(mode);
      await positionAt(camera);
      await page.evaluate(target => window.__mythwroughtTest.aimAt(...target), target);
      await capture(mode + '.png');
      const id = await page.evaluate(target => window.__mythwroughtTest.block(...target), target);
      assert.equal(id, mode === 'depth-control' ? 0 : 5);
      shots.at(-1).crystalId = id;
    }
    assert.notEqual(shots[0].sha256, shots[1].sha256);
  } else if (atmosphereMode) {
    const { findSafeSpawn } = await load('physics.mjs');
    const spawn = findSafeSpawn(current, 0, 0), startShallow = shallow.routes[0][0];
    const cameras = [['shallow', [startShallow.x, startShallow.feet, startShallow.z]], ['deep', start],
      ['surface', [Math.floor(spawn.x), Math.round(spawn.feet), Math.floor(spawn.z)]]];
    for (const mode of ['depth-control', 'depth-candidate']) {
      await open(mode);
      for (const [name, at] of cameras) {
        await positionAt(at);
        await capture(mode + '-' + name + '.png');
      }
    }
    for (const [index, [name]] of cameras.entries()) {
      const control = shots[index], candidate = shots[index + cameras.length];
      assert.equal(candidate.backdrop, name === 'surface' ? 'outdoor' : 'deep-cave');
      for (const field of ['uFog', 'uSkyLight']) {
        assert.equal(candidate[field]?.length, 3);
        if (name === 'surface') assert.deepEqual(candidate[field], control[field]);
        else assert.notDeepEqual(candidate[field], control[field]);
      }
    }
    assert.notDeepEqual(shots[3].uFog, shots[4].uFog);
  } else {
    await open('1');
    await positionAt(start);
    const before = await pose();
    await capture('start.png');
    const far = await walk('w', before.x + route.length - 1.6);
    await capture('across.png');
    const returned = await walk('s', before.x + .45);
    await capture('returned.png');
    assert.ok(far.x > landmark.x && returned.x < landmark.x);
    assert.ok(Math.abs(far.feet - before.feet) < .12 && Math.abs(returned.feet - before.feet) < .12);
  }
  assert.deepEqual(errors, []);
  const report = { release, seed, chromium: browser.version(), ...(roofMode ? { galleries: roof.routes.map(row =>
    ({ region: [row.rx, row.rz], index: row.index, stations: row.route.length })) } : chamberMode ? { chamber: landmark } : { portal: landmark }),
    ...(editMode ? { galleryEdit } : {}),
    ...(wideMode ? { floorCells: proposal.deck.length, routeStations: route.length } : {}),
    ...(crystalMode ? { crystalCells: discovery.cells.length } : {}),
    verifiedSourceCells: checked.length, cuts: proposal.cuts.size + (shallow?.cuts.size ?? 0), diagnostics: [...diagnostics],
    originalSha256: digest(game), injectedSha256: digest(injected), cutsSha256: digest(cuts), shots };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

async function loadDepthProjection() {
  assert.equal(digest(depthPlanner), '3226656db5cea3879579d446a8e96eb8afcdb232d64401ae2764050b365d0da6');
  const [{ chunkWindow }, { sectionWindow, sectionChunkRadius }, H] =
    await Promise.all(['voxel.mjs', 'depth.mjs', 'world-height.mjs'].map(load));
  const localized = depthPlanner.replace("'/src/world-height.mjs'", JSON.stringify(pathToFileURL(resolve(root, 'src/world-height.mjs')).href));
  const { CAVE_RESIDENT_LIMIT, limitCompositionDepthWindow } = await import(
    'data:text/javascript;base64,' + Buffer.from(localized).toString('base64'));
  return {
    limit: CAVE_RESIDENT_LIMIT,
    owners(player) {
      const sections = sectionWindow(player.feet, false);
      const stock = sections.flatMap(section => chunkWindow(player.x, player.z, sectionChunkRadius(section, sections[0]))
        .map(row => ({ ...row, section })));
      return limitCompositionDepthWindow(player, stock).map(({ cx, cz, section }) => H.runtimeMeshKey(cx, cz, section));
    },
    bodyAndFloor(player) {
      const floor = H.physicalRegionAt(Math.floor(player.x), Math.floor(player.feet - .02), Math.floor(player.z));
      return [...(H.physicalBodyRegions(player) ?? []).map(({ key }) => key), floor.key];
    }
  };
}
