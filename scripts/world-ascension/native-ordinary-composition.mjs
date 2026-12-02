// Mount regional source choices on ordinary signed seeds without fixed landmark coordinates.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { atlasCompositionPins, atlasV6CompositionPins, atlasV8CompositionPins, currentCompositionPins, expandedAtlasCompositionPins, expandedCompositionPins, newLandmarkCompositionPins, physicsCompositionPins, regionalCompositionPins,
  atlasV10CompositionPins, rosterAtlasCompositionPins, veilreachV2AtlasCompositionPins }
  from './composition-pins.mjs';
import { openCompositionReader, openCompositionSurfaces } from './composition-reader.mjs';
import { findCompositionCamera, qualifyCompositionWebGL } from './webgl-composition.mjs';
import { candidateIdentity, encodeCandidateProfile, openEditableCandidate, replayCandidateProfile } from './candidate-profile-replay.mjs';
import { findCandidateGameplayTargets, prepareCurrentFeatures } from './current-regional-features.mjs';
import { landmarkAtlasSeeds, prepareLandmarkAtlasFeatures } from './landmark-atlas-composition.mjs';

assert.ok(process.argv[2], 'Pass the directory containing the pinned worktrees');
const root = resolve(process.argv[2]);
const physicsRelease = process.argv.includes('--physics-release');
const latestContent = physicsRelease || process.argv.includes('--latest-content');
const surfaceApproachVistas = process.argv.includes('--surface-approach-vistas');
const installedCandidate = process.argv.includes('--installed-candidate');
const wildsScenery = process.argv.includes('--wilds-scenery');
const wildsTouchReplay = process.argv.includes('--wilds-touch-replay');
const caveEditReplay = process.argv.includes('--cave-edit-replay');
const strictCaveResidency = process.argv.includes('--strict-cave-residency');
const caveTransitReplay = process.argv.includes('--cave-transit-replay');
const regionalLandmarks = process.argv.includes('--regional-landmarks');
const atlasVersion = [10, 8, 6].find(version => process.argv.includes('--atlas-v' + version)) ?? 0;
const veilreachV2 = process.argv.includes('--veilreach-v2');
const landmarkAtlas = Boolean(atlasVersion) || process.argv.includes('--landmark-atlas-replay');
const expandedAtlas = Boolean(atlasVersion) || process.argv.includes('--expanded-atlas');
const newLandmarks = Boolean(atlasVersion) || process.argv.includes('--new-landmarks');
const frostboundRoster = expandedAtlas || process.argv.includes('--frostbound-roster');
const candidateGameplay = installedCandidate || wildsScenery || caveEditReplay || process.argv.includes('--candidate-gameplay');
assert.ok(!surfaceApproachVistas || latestContent, 'Surface approach vistas require the current regional features');
assert.ok(!candidateGameplay || latestContent, 'Candidate gameplay requires the current regional features');
assert.ok(!wildsScenery || physicsRelease, 'Combined Wilds scenery requires the released scenery residency contract');
assert.ok(!wildsTouchReplay || wildsScenery && installedCandidate, 'Use --wilds-scenery and --installed-candidate for touch replay');
assert.ok(!caveEditReplay || physicsRelease, 'The deep edit replay uses the Physics P1–P4 engine');
assert.ok(!strictCaveResidency || caveEditReplay, 'The 25-owner cave rehearsal includes the six-section edit replay');
assert.ok(!caveTransitReplay || strictCaveResidency, 'The cave travel rehearsal uses the 25-owner window');
assert.ok(!regionalLandmarks || physicsRelease, 'Current regional landmarks use the released Physics P1–P4 source');
assert.ok(!landmarkAtlas || physicsRelease && !regionalLandmarks && (!installedCandidate || expandedAtlas) && !wildsScenery && !caveEditReplay,
  'The signed atlas replay uses released Physics and separate landmark fixtures. Use --expanded-atlas for installed replay');
assert.ok(!frostboundRoster || landmarkAtlas, 'The Frostbound roster replay uses the signed landmark atlas');
assert.ok(!newLandmarks || expandedAtlas, 'Use --expanded-atlas with the newest landmarks');
assert.ok(!veilreachV2 || [8, 10].includes(atlasVersion), 'Use --atlas-v8 or --atlas-v10 for Veilreach V2');
assert.ok(atlasVersion !== 10 || veilreachV2, 'Atlas v10 requires --veilreach-v2');
const pins = atlasVersion === 10 ? atlasV10CompositionPins : veilreachV2 ? veilreachV2AtlasCompositionPins :
  atlasVersion === 8 ? atlasV8CompositionPins : atlasVersion === 6 ? atlasV6CompositionPins :
  newLandmarks ? newLandmarkCompositionPins : expandedAtlas ? expandedAtlasCompositionPins :
  frostboundRoster ? rosterAtlasCompositionPins : landmarkAtlas ? atlasCompositionPins :
  regionalLandmarks ? regionalCompositionPins : physicsRelease ? physicsCompositionPins :
  latestContent ? currentCompositionPins : expandedCompositionPins;
for (const [name, head] of Object.entries(pins)) {
  const cwd = resolve(root, name), git = args => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  assert.equal(git(['rev-parse', 'HEAD']), head, name);
  assert.equal(git(['diff', '--name-only', 'HEAD']), '', name);
}
const load = (repo, file) => import(pathToFileURL(resolve(root, repo, 'src', file)).href);
const [V, P, H, { VEILREACH_GENERATOR }, { v6BiomeAt }, { Pack2LiveWorld }, { meshDepthSection }] = await Promise.all([
  'voxel.mjs', 'manual-biomes/profile-world.mjs', 'world-height.mjs', 'environment-ground.mjs',
  'manual-biomes/v6-balanced-biomes.mjs', 'pack2-world.mjs', 'depth-mesh.mjs'
].map(file => load('release-main', file)));
const [sands, frost, frostProfile, wilds, wildsProfile, peaks, cave, caveProfile, caveVoxel, caveWalk] = await Promise.all([
  load('forgotten-sands', 'manual-biomes/forgotten-sands-restored-ground.mjs'),
  load('frostbound', 'frostbound/s4-silverwood-barrens.mjs'), load('frostbound', 'manual-biomes/profile-world.mjs'),
  load('enchanted-wilds', 'manual-biomes/enchanted-wilds-family-source.mjs'), load('enchanted-wilds', 'manual-biomes/profile-world.mjs'),
  load('shattered-peaks', 'manual-biomes/shattered-peaks-strata.mjs'),
  load('underworld', 'living-underworld/cross-region-gallery.mjs'), load('underworld', 'manual-biomes/profile-world.mjs'),
  load('underworld', 'voxel.mjs'), load('underworld', 'living-underworld/retained-switchback-descent-route.mjs')
]);
const regions = { desert: [512, 0], snow: [0, 512], enchanted: [0, -512], mountain: [-512, 0] };
const browserRegions = { desert: 'sands', snow: 'frostbound', enchanted: 'wilds', mountain: 'peaks', underworld: 'underworld' };
const { BLOCK } = V, bytes = vertices => createHash('sha256').update(Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength)).digest('hex');
const webgl = process.argv.includes('--webgl');
const replay = process.argv.includes('--profile-replay');
const rehearseAdmission = candidateGameplay || process.argv.includes('--admission-rehearsal');
let caveEdits;
if (caveEditReplay) {
  const { editAffectedChunks } = await load('release-main', 'chunks.mjs');
  caveEdits = { limit: strictCaveResidency ? 25 : 27, owners: (x, y, z) => H.runtimeEditSections(y).flatMap(section =>
    editAffectedChunks(x, z).map(({ cx, cz }) => H.runtimeMeshKey(cx, cz, section))),
    ...(caveTransitReplay ? { sectionForY: H.runtimeSectionForY } : {}) };
}

function findSurface(world, current, candidate, region, [originX, originZ]) {
  function hasView(point, after) {
    return findCompositionCamera({ point, after, region: browserRegions[region] }, world, V, { ordinary: true }) !== null;
  }
  for (let dz = -180; dz <= 180; dz += 7) for (let dx = -180; dx <= 180; dx += 7) {
    const x = originX + dx, z = originZ + dz, biome = v6BiomeAt(x, z, current.seed);
    if (biome?.name !== region || biome.weight < .88) continue;
    if (region === 'mountain') {
      const top = candidate.terraceColumn(x, z)?.topY;
      if (top >= 29) {
        const id = world.get(x, top, z);
        if (id !== current.get(x, top, z) && hasView([x, top, z], id)) return [x, top, z];
      }
      continue;
    }
    const y = Math.max(...current._columnPlan(x, z).keys());
    if (!Number.isInteger(y) || y < 3) continue;
    for (let level = y + 12; level >= y - 1; level--) {
      const currentId = current.get(x, level, z), id = world.get(x, level, z);
      if (id !== BLOCK.AIR && id !== currentId && hasView([x, level, z], id)) return [x, level, z];
    }
  }
  throw Error('No admitted ordinary surface witness in ' + region + ' on seed ' + world.seed);
}

async function openOrdinaryWorld(seed) {
  assert.ok(P.canAdmitCombinedRandomSeed(seed));
  const current = new P.FourRegionWorld(seed, P.fourRegionProfile(seed, VEILREACH_GENERATOR));
  const caveSource = new caveProfile.FourRegionWorld(seed, caveProfile.fourRegionProfile(seed, caveProfile.M7_ENVIRONMENT_GENERATOR));
  const legacy = new caveVoxel.VoxelWorld(seed);
  const originalProtected = (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== caveVoxel.baseBlock(x, y, z, seed);
  const surfaces = openCompositionSurfaces(current, V.terrainHeight, { sands, frost, frostProfile, wilds, wildsProfile, peaks },
    { includeFixedPond: false });
  const readerOptions = { current, ...surfaces, v6BiomeAt, worldKey: V.worldKey,
    legacyCeiling: H.LEGACY_GENERATION_MAX_Y, air: BLOCK.AIR };
  if (latestContent) {
    const content = landmarkAtlas ? await prepareLandmarkAtlasFeatures(load, readerOptions, caveSource, originalProtected, V, H,
      { frostboundRoster, expandedAtlas, newLandmarks, atlasVersion, sourceId: pins['release-main'] }) :
      await prepareCurrentFeatures(load, readerOptions, caveSource, originalProtected, V, H, regionalLandmarks);
    if (surfaceApproachVistas) content.features.surfaceApproachVistas = true;
    if (physicsRelease) content.features.physicsRelease = true;
    if (strictCaveResidency) content.features.strictCaveResidency = true;
    if (wildsScenery) content.features.wildsScenery = 'mythwrought-wa-wilds-proof-' +
      createHash('sha256').update(JSON.stringify(pins)).digest('hex').slice(0, 12);
    const { fixture, conflicts } = openCompositionReader({ ...readerOptions, cuts: content.cuts, features: content.features });
    return { current, content, surfaces, fixture, conflicts, world: new Pack2LiveWorld(fixture) };
  }
  const portal = cave.surveyCrossRegionGallery(caveSource, { rx: -2, rz: -1, axis: 'x', level: 2, reach: 8,
    originalProtected, followBearing: true });
  assert.ok(portal, 'No source-safe portal on seed ' + seed);
  const sourceCells = [...portal.support, ...portal.clearance];
  for (const key of sourceCells) {
    const point = key.split(',').map(Number);
    assert.equal(current.get(...point), caveSource.get(...point), key);
  }
  const { fixture, conflicts } = openCompositionReader({ ...readerOptions, cuts: portal.cuts });
  return { current, portal, sourceCells, surfaces, fixture, conflicts, world: new Pack2LiveWorld(fixture) };
}

async function verifyProfileReplay(seed, fixture, witnesses) {
  const recipe = createHash('sha256');
  const sources = ['composition-reader.mjs', 'native-ordinary-composition.mjs', 'candidate-edit-snapshot.mjs'];
  if (latestContent) sources.push('current-regional-features.mjs');
  if (landmarkAtlas) sources.push('landmark-atlas-composition.mjs');
  for (const name of sources) {
    recipe.update(await readFile(new URL(name, import.meta.url)));
  }
  const identity = candidateIdentity(seed, { ...pins, composition: recipe.digest('hex') }, VEILREACH_GENERATOR);
  const candidate = openEditableCandidate(fixture, V.VoxelWorld);
  for (const { point, before, after } of witnesses) {
    assert.equal(candidate.get(...point), after);
    assert.ok(candidate.set(...point, before));
    assert.equal(candidate.get(...point), before);
  }
  const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', atlasVersion ? `world-ascension-atlas-v${atlasVersion}-replay` :
    newLandmarks ? 'world-ascension-new-landmark-replay' :
    expandedAtlas ? 'world-ascension-expanded-atlas-replay' : frostboundRoster ? 'world-ascension-atlas-roster-candidate-replay' :
    landmarkAtlas ? 'world-ascension-atlas-candidate-replay' :
    latestContent ? 'world-ascension-current-candidate-replay' : 'world-ascension-candidate-replay');
  await mkdir(out, { recursive: true });
  const file = resolve(out, seed + '.json'), raw = encodeCandidateProfile(identity, candidate);
  await writeFile(file, raw);
  const saved = await readFile(file, 'utf8');
  assert.equal(saved, raw);
  const cold = await openOrdinaryWorld(seed), base = JSON.stringify(cold.current.save());
  const reopened = replayCandidateProfile(saved, identity, cold.fixture, V.VoxelWorld);
  assert.equal(encodeCandidateProfile(identity, reopened), saved);
  for (const { point, before, after } of witnesses) {
    assert.equal(reopened.get(...point), before);
    assert.ok(reopened.set(...point, after));
    assert.equal(reopened.get(...point), after);
  }
  assert.equal(reopened.edits.size, 0);
  assert.equal(JSON.stringify(cold.current.save()), base);
  const damaged = JSON.stringify({ ...JSON.parse(saved), sha256: '0'.repeat(64) });
  const changed = { ...identity, sources: { ...identity.sources, composition: 'changed' } };
  assert.throws(() => replayCandidateProfile(damaged, identity, cold.fixture, V.VoxelWorld), /Damaged/);
  assert.throws(() => replayCandidateProfile(saved, changed, cold.fixture, V.VoxelWorld), /identity changed/);
  return { editCount: candidate.edits.size, savedSha256: createHash('sha256').update(saved).digest('hex'), baseUnchanged: true };
}

const worlds = [];
for (const seed of landmarkAtlas ? landmarkAtlasSeeds : latestContent ? [42] : [42, 10301, -743]) {
  const { current, content, portal, sourceCells, surfaces, fixture, conflicts, world } = await openOrdinaryWorld(seed);
  const save = JSON.stringify(current.save());
  const released = new Pack2LiveWorld(current);
  const points = content ? content.targets : Object.entries(regions).map(([region, center]) => [region,
    findSurface(world, current, surfaces.surfaceSources[region].candidate, region, center)]);
  if (portal) {
    const { x, feet, z } = portal.route[Math.floor(portal.route.length / 2)];
    points.push(['underworld', portal.cuts.values().next().value.split(',').map(Number), [x, feet, z]]);
  }
  const witnesses = points.map(([region, point]) => {
    const [x, y, z] = point, cx = Math.floor(x / 16), cz = Math.floor(z / 16), section = H.runtimeSectionForY(y);
    const before = released.get(...point), after = world.get(...point);
    assert.notEqual(before, after, region);
    const mesh = section < 0 ? meshDepthSection : V.meshChunk;
    const baseline = mesh(released, cx, cz, section), candidate = mesh(world, cx, cz, section);
    assert.notEqual(bytes(baseline), bytes(candidate), region);
    assert.ok(current.set(...point, BLOCK.WOOD));
    assert.equal(world.get(...point), BLOCK.WOOD);
    assert.ok(current.set(...point, before));
    assert.equal(world.get(...point), after);
    return { region, point, before, after, key: H.runtimeMeshKey(cx, cz, section), bytes: candidate.byteLength };
  });
  const transitions = [];
  for (const [region, [x, z]] of Object.entries(regions)) {
    const dx = Math.sign(x), dz = Math.sign(z);
    for (let distance = 511; distance >= 0; distance--) {
      const a = dx * distance, b = dz * distance;
      if (v6BiomeAt(a, b, seed) !== null || v6BiomeAt(a + dx, b + dz, seed)?.name !== region) continue;
      for (let offset = 0; offset < 5; offset++) {
        const p = a - offset * dx, q = b - offset * dz;
        assert.equal(v6BiomeAt(p, q, seed), null);
        for (let y = 0; y <= 19; y++) assert.equal(world.get(p, y, q), released.get(p, y, q));
      }
      transitions.push({ region, plainsEdge: [a, b], unchangedPlainsCells: 100 });
      break;
    }
  }
  assert.equal(transitions.length, 4);
  assert.equal(bytes(V.meshChunk(world, 0, 0)), bytes(V.meshChunk(released, 0, 0)));
  const routes = content?.routes ?? [portal.route];
  for (const route of routes) {
    const forward = caveWalk.traverseRetainedDescent(world, route);
    const reverse = caveWalk.traverseRetainedDescent(world, [...route].reverse());
    assert.ok(forward.ok && reverse.ok, 'Original controller must cross the cave in both directions');
  }
  assert.equal(JSON.stringify(current.save()), save);
  assert.throws(() => fixture.save(), /no durable world profile/);
  const report = { seed, witnesses, transitions, caveSourceCells: content?.counts.chamberSourceCells ?? sourceCells.length,
    caveStations: routes.reduce((length, route) => length + route.length, 0), ...(content ? { features: content.counts } : {}),
    protectedSourceConflicts: conflicts.size, releaseSaveByteExact: true };
  if (content?.placements) report.placements = content.placements;
  if (content?.regionalRoutes) {
    const { stepPlayer } = await load('release-main', 'physics.mjs');
    const controller = { collides: V.collides, stepPlayer };
    report.regionalWalks = content.regionalRoutes.map(([name, route]) => {
      const forward = caveWalk.traverseRetainedDescent(world, route, controller);
      const reverse = caveWalk.traverseRetainedDescent(world, [...route].reverse(), controller);
      assert.ok(forward.ok && reverse.ok, name + ' ' + JSON.stringify({ forward, reverse }));
      return { name, stations: route.length, forwardFrames: forward.frames, reverseFrames: reverse.frames };
    });
  }
  if (replay) report.candidateProfileReplay = await verifyProfileReplay(seed, fixture, witnesses);
  const admissionRehearsal = rehearseAdmission && (landmarkAtlas || seed === 42);
  if (webgl || admissionRehearsal) {
    const scenes = witnesses.map((witness, index) => ({ ...witness, region: browserRegions[witness.region], camera: points[index][2],
      ...(surfaceApproachVistas && witness.key.startsWith('sky:') ? { requiredUpper: witness.key } : {}) }));
    const cuts = content?.cuts ?? portal.cuts;
    let sceneryTarget, wildsTouchRoute;
    if (wildsScenery) {
      const { findWildsSceneryTarget } = await import('./candidate-scenery-replay.mjs');
      sceneryTarget = await findWildsSceneryTarget(load, world, surfaces.surfaceSources.enchanted.candidate, content.features.wildsScenery, V);
    }
    if (wildsTouchReplay) {
      const [{ verifyWildsTouchRoute }, { stepPlayer }, { planWildsScenery }] = await Promise.all([
        import('./candidate-wilds-touch-replay.mjs'), load('release-main', 'physics.mjs'),
        load('enchanted-wilds', 'manual-biomes/enchanted-wilds-scenery.mjs')
      ]);
      wildsTouchRoute = verifyWildsTouchRoute(world, surfaces.surfaceSources.enchanted.candidate,
        { collides: V.collides, stepPlayer, planWildsScenery, wildsRegionAt: wilds.wildsRegionAt });
      report.wildsTouchRoute = wildsTouchRoute;
    }
    const browser = await qualifyCompositionWebGL({ root, pins, seed, witnesses: scenes, cuts, world, V,
      features: content?.features ?? { ordinary: true, cutCount: cuts.size }, admissionRehearsal,
      gameplayTargets: candidateGameplay ? findCandidateGameplayTargets(world, V, content, caveEdits) : null,
      installedCandidate, sceneryTarget, wildsTouchRoute, captureViews: webgl || !landmarkAtlas || !candidateGameplay });
    for (const shot of browser.shots) {
      assert.ok(shot.pose.onGround && Math.abs(shot.pose.feet - shot.camera[1]) < .12, shot.region);
    }
    report.originalGame = browser.shots.map(({ region, owners, upperOwners, upperBytes, error }) =>
      ({ region, owners, upperOwners, upperBytes, error }));
    if (browser.admission) report.stockMenuRehearsal = browser.admission;
    if (browser.gameplay) report.candidateGameplay = browser.gameplay;
    if (browser.scenery) report.candidateScenery = browser.scenery;
    if (browser.wildsTouch) report.candidateWildsTouch = browser.wildsTouch;
    if (browser.installation) report.candidateInstallation = browser.installation;
  }
  worlds.push(report);
}
console.log(JSON.stringify({ pins, worlds }, null, 2));
