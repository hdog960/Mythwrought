// Survey representative territories on signed seeds with the regional atlases.
import assert from 'node:assert/strict';
import { compositionFeatureCells } from './current-regional-features.mjs';
import { openCompositionReader } from './composition-reader.mjs';

const territories = new Map([
  [-743, { desert: [13, -18], frost: [10, -3, 9, 'Frozen Leviathan'], forest: [-12, -37], mountain: [-4, -2] }],
  [10301, { desert: [12, 10], frost: [18, 8, 8, 'Frostbound Gateway'], forest: [-13, -37], mountain: [-4, -1] }]
]);
const rosterFrostTerritories = new Map([
  [-743, [-26, 8, 17, 'Shattered Spire']],
  [10301, [-22, 10, 17, 'Hollow Glacier']]
]);
const templeTerritories = new Map([[-743, [13, 9]], [10301, [12, 10]]]);
const crownTerritory = [-5, -2];
const sanctuaryTerritory = [-4, -1];
const dragonspineTerritory = [-6, -2];
const colossusTerritories = new Map([[-743, [6, -9]], [10301, [4, 5]]]);
const worldscarTerritory = [8, -10];
const landformTerritories = new Map([
  [-743, [['Sandstone Arch', 'sandstoneArch', [13, 8]], ['Fallen Stone Giant', 'fallenStoneGiant', [11, 6]]]],
  [10301, [['Sandstone Arch', 'sandstoneArch', [11, 12]], ['Fallen Stone Giant', 'fallenStoneGiant', [19, 14]]]]
]);
export const landmarkAtlasSeeds = [...territories.keys()];

function surveyTerritory(world, [tx, tz], survey, options = {}) {
  let cursor = null, probes = 0;
  do {
    const result = survey(world, tx, tz, { ...options, cursor, limit: 64 });
    probes += result.probes;
    assert.ok(result.probes <= 64 && probes <= 8192);
    cursor = result.cursor;
    if (!cursor) {
      assert.equal(result.state, 'admitted', JSON.stringify({ seed: world.seed, territory: [tx, tz], probes }));
      return { ...result, probes };
    }
    assert.equal(cursor.next, probes);
  } while (cursor);
}

const groundStations = route => route.map(point => {
  if (!Array.isArray(point)) return point;
  const [x, feet, z] = point;
  return { x, feet, z };
});

function changedCells(plan, source) {
  return plan.cells.map(([x, y, z, id]) => [x, y, z, id, source.get(x, y, z)])
    .filter(([, , , id, previous]) => id !== previous);
}

export async function prepareLandmarkAtlasFeatures(load, readerOptions, caveSource, originalProtected, V, H,
  { frostboundRoster = false, expandedAtlas = false, newLandmarks = false, atlasVersion = 0, sourceId } = {}) {
  const [desert, frost, forest, peaks, caves] = await Promise.all([
    load('forgotten-sands', 'manual-biomes/forgotten-sands-discovery-distribution.mjs'),
    load('frostbound', 'frostbound/s9-landmark-tiles.mjs'),
    load('enchanted-wilds', 'manual-biomes/enchanted-wilds-landmark-walk.mjs'),
    load('shattered-peaks', 'manual-biomes/shattered-peaks-discovery-tiles.mjs'),
    load('underworld', 'living-underworld/cross-region-gallery.mjs')
  ]);
  const { current, surfaceSources: sources } = readerOptions, region = territories.get(current.seed);
  assert.ok(region);
  const sands = surveyTerritory(sources.desert.candidate, region.desert, desert.surveyDesertDiscoveryTile, { catalog: 'monuments' });
  const [tx, tz, version, frostFamily] = frostboundRoster ? rosterFrostTerritories.get(current.seed) : region.frost;
  const winter = surveyTerritory(sources.snow.candidate, [tx, tz], frost.surveyFrostboundLandmarkTile, { version });
  const mountain = surveyTerritory(sources.mountain.candidate, region.mountain, peaks.surveyShatteredPeaksDiscoveryTile,
    { version: expandedAtlas ? 4 : 1 });
  const circle = sources.enchanted.candidate.wildsSource.landmark(...region.forest);
  assert.equal(sands.plan.name, 'Twin-Maw Sentinel');
  assert.equal(winter.family, frostFamily);
  assert.equal(circle?.name, 'Runestone Circle');
  assert.equal(mountain.family, expandedAtlas ? 'The Echoing Hall' : 'The Broken Stair');
  const portal = caves.surveyCrossRegionGallery(caveSource, { rx: -2, rz: -1, axis: 'x', level: 2, reach: 8,
    originalProtected, followBearing: true });
  assert.equal(portal?.route.length, 17);
  const sourceCells = new Set([...portal.support, ...portal.clearance]);
  for (const key of sourceCells) {
    const point = key.split(',').map(Number);
    assert.equal(current.get(...point), caveSource.get(...point), key);
  }
  const cuts = new Set(portal.cuts), { fixture: baseline } = openCompositionReader({ ...readerOptions, cuts });
  const { plan: sentinel } = sands, { formation: ice } = winter, { discovery: stair } = mountain;
  const shapes = [sentinel, ice, stair];
  let duneCells;
  if (expandedAtlas) {
    const { surveyDesertDuneRelief } = await load('forgotten-sands', 'manual-biomes/forgotten-sands-dune-relief.mjs');
    const field = surveyDesertDuneRelief(sources.desert.candidate, 510, -75, { radius: 64 });
    assert.ok(field?.cells.length > 6000);
    shapes.push({ name: 'Dune field', cells: field.cells });
    duneCells = field.cells.length;
  }
  const extraPlacements = [], extraRoutes = [], extraCounts = {}, extraGameplayShapes = [], extraGameplayCameras = [];
  if (newLandmarks) {
    const desertSource = sources.desert.candidate;
    const tile = templeTerritories.get(current.seed);
    const { plan, probes } = surveyTerritory(desertSource, tile, desert.surveyDesertDiscoveryTile, { catalog: 'buried' });
    assert.equal(plan.name, 'Lost Temple');
    const cells = changedCells(plan, desertSource);
    shapes.push({ ...plan, cells, backing: plan.roof });
    extraGameplayShapes.push({ ...plan, cells: cells.filter(([, , , id]) => id !== V.BLOCK.AIR) });
    extraGameplayCameras.push(plan.route[13]);
    extraPlacements.push({ name: plan.name, point: plan.origin, tile, probes });
    extraRoutes.push([plan.name, groundStations(plan.route)]);
    extraCounts.lostTemple = cells.length;
    if (current.seed === 10301) {
      const { family, discovery, probes } = surveyTerritory(sources.mountain.candidate, crownTerritory,
        peaks.surveyShatteredPeaksDiscoveryTile, { version: 5 });
      assert.equal(family, 'The Obsidian Crown');
      shapes.push(discovery);
      const { MOUNTAIN_V8_MATERIAL } = await load('shattered-peaks', 'manual-biomes/mountain-v8-materials.mjs');
      extraGameplayShapes.push({ ...discovery, cells: discovery.cells.filter(([, , , id]) => id === MOUNTAIN_V8_MATERIAL.slate) });
      extraGameplayCameras.push(discovery.route[9]);
      extraPlacements.push({ name: family, point: discovery.origin, tile: crownTerritory, probes });
      extraRoutes.push([family, groundStations(discovery.route)]);
      extraCounts.obsidianCrown = discovery.cells.length;
    }
  }
  if (atlasVersion >= 6) {
    for (const [name, countKey, tile] of landformTerritories.get(current.seed)) {
      const { plan, probes } = surveyTerritory(sources.desert.candidate, tile,
        desert.surveyDesertDiscoveryTile, { catalog: 'landforms' });
      assert.equal(plan.name, name);
      shapes.push(plan);
      extraPlacements.push({ name, point: plan.origin, tile, probes });
      extraRoutes.push([name, groundStations(plan.route)]);
      extraCounts[countKey] = plan.cells.length;
    }
    if (current.seed === 10301) {
      const { family, discovery, probes } = surveyTerritory(sources.mountain.candidate, sanctuaryTerritory,
        peaks.surveyShatteredPeaksDiscoveryTile, { version: 6 });
      assert.equal(family, 'The Crystal Sanctuary');
      shapes.push(discovery);
      extraPlacements.push({ name: family, point: discovery.origin, tile: sanctuaryTerritory, probes });
      extraRoutes.push([family, groundStations(discovery.route)]);
      extraCounts.crystalSanctuary = discovery.cells.length;
    }
  }
  if (atlasVersion >= 8 && current.seed === -743) {
    const mountainSource = sources.mountain.candidate;
    const vault = surveyTerritory(mountainSource, region.mountain, peaks.surveyShatteredPeaksDiscoveryTile, { version: 7 });
    const ridge = surveyTerritory(mountainSource, dragonspineTerritory, peaks.surveyShatteredPeaksDiscoveryTile, { version: 8 });
    assert.deepEqual([vault.family, ridge.family], ['The Vault of Stone', 'Dragonspine Ridge']);
    const chamberCells = changedCells(vault.discovery, mountainSource);
    shapes.push({ ...vault.discovery, cells: chamberCells, backing: vault.discovery.roof }, ridge.discovery);
    for (const [result, tile] of [[vault, region.mountain], [ridge, dragonspineTerritory]]) {
      extraPlacements.push({ name: result.family, point: result.discovery.origin, tile, probes: result.probes });
      extraRoutes.push([result.family, groundStations(result.discovery.route)]);
    }
    extraCounts.stoneVault = chamberCells.length;
    extraCounts.dragonspineRidge = ridge.discovery.cells.length;
  }
  let colossus;
  if (atlasVersion >= 10) {
    const tile = colossusTerritories.get(current.seed), source = sources.mountain.candidate;
    const result = surveyTerritory(source, tile, peaks.surveyShatteredPeaksDiscoveryTile, { version: 9 });
    assert.equal(result.family, 'The Sleeping Colossus');
    colossus = result.discovery;
    shapes.push(colossus);
    extraPlacements.push({ name: colossus.name, point: colossus.origin, tile, probes: result.probes });
    extraRoutes.push([colossus.name, groundStations(colossus.route)]);
    extraCounts.sleepingColossus = colossus.cells.length;
    if (current.seed === -743) {
      const rift = surveyTerritory(source, worldscarTerritory, peaks.surveyShatteredPeaksDiscoveryTile, { version: 10 });
      assert.equal(rift.family, 'The Worldscar');
      const plan = rift.discovery, cells = changedCells(plan, source);
      shapes.push({ ...plan, cells, backing: plan.rim });
      extraPlacements.push({ name: plan.name, point: plan.origin, tile: worldscarTerritory, probes: rift.probes });
      extraRoutes.push([plan.name, groundStations(plan.route)]);
      extraCounts.worldscar = cells.length;
    }
  }
  const geometry = compositionFeatureCells(shapes, baseline, current, V, H);
  let entrance;
  if (atlasVersion >= 10) {
    entrance = await prepareOrdinaryEntrance(load, readerOptions, originalProtected, V, cuts, geometry, sourceId);
    const { x, y, z } = entrance.proposal.mouth;
    const name = 'Natural Underworld entrance';
    extraCounts.surfaceEntranceCuts = entrance.cuts.size;
    extraCounts.surfaceEntranceStations = entrance.route.length;
    extraPlacements.push({ name, point: [x, y, z], region: [entrance.proposal.rx, entrance.proposal.rz],
      biome: entrance.proposal.biome, probes: entrance.probes });
    extraRoutes.push([name, entrance.route]);
  }
  const walk = forest.inspectWildsLandmarkWalk(sources.enchanted.candidate, circle, { centered: true });
  assert.ok(walk);
  const from = [Math.floor(walk.from.x), walk.from.feet, Math.floor(walk.from.z)];
  const [dx, dz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][circle.turn];
  const forestRoute = Array.from({ length: walk.distance + 1 }, (_, index) =>
    ({ x: from[0] + dx * index, feet: from[1], z: from[2] + dz * index }));
  const { x, feet, z } = portal.route[8], stairRoute = groundStations(stair.route), stairEntry = stairRoute[0];
  const targets = [
    ['desert', sentinel.crests[0], sentinel.routes[0][2]],
    ['snow', ice.crest, ice.route[Math.floor(ice.route.length / 2)]],
    ['enchanted', circle.cells[0].slice(0, 3), from],
    ['mountain', stair.cells[0].slice(0, 3), [stairEntry.x, stairEntry.feet, stairEntry.z]],
    ['underworld', cuts.values().next().value.split(',').map(Number), [x, feet, z]]
  ];
  return {
    cuts, targets,
    features: { ordinary: true, current: true, landmarkAtlas: true, strictCaveResidency: true,
      ...(frostboundRoster ? { frostboundRoster: true } : {}), ...(expandedAtlas ? { expandedAtlas: true } : {}),
      ...(newLandmarks ? { newLandmarks: true } : {}), ...(atlasVersion ? { atlasVersion } : {}),
      ...(entrance ? { entranceOpenings: [...entrance.openings] } : {}), cutCount: cuts.size, ...geometry },
    counts: { twinMaw: sentinel.cells.length, frost: ice.cells.length, runestoneCircle: circle.cells.length,
      [expandedAtlas ? 'echoingHall' : 'brokenStair']: stair.cells.length, chamberSourceCells: sourceCells.size,
      ...(expandedAtlas ? { duneCells } : {}), ...extraCounts },
    routes: [portal.route],
    surfaceShapes: colossus ? [sentinel, ice, circle, colossus] : newLandmarks ? extraGameplayShapes : [sentinel, ice, circle, stair],
    gameplayCameras: colossus ? [...targets.slice(0, 3).map(([, , camera]) => camera), colossus.route[4]] :
      newLandmarks ? extraGameplayCameras : targets.slice(0, 4).map(([, , camera]) => camera),
    chamber: { name: 'Cross-region gallery', cuts, routes: [portal.route] },
    regionalRoutes: [['Twin-Maw Sentinel first passage', groundStations(sentinel.routes[0])],
      ['Twin-Maw Sentinel second passage', groundStations(sentinel.routes[1])], [ice.name, groundStations(ice.route)],
      [circle.name, forestRoute], [stair.name, stairRoute], ...extraRoutes],
    placements: [
      { name: sentinel.name, point: sentinel.origin, tile: region.desert, probes: sands.probes },
      { name: ice.name, point: ice.origin, tile: [tx, tz], probes: winter.probes },
      { name: circle.name, point: circle.origin, chunk: region.forest },
      { name: stair.name, point: stair.origin, tile: region.mountain, probes: mountain.probes },
      ...extraPlacements,
      { name: 'Cross-region gallery', point: [x, feet, z], cells: cuts.size }
    ]
  };
}

async function prepareOrdinaryEntrance(load, readerOptions, originalProtected, V, cuts, geometry, sourceId) {
  const { surveyUnderworldEntrance } = await load('underworld', 'living-underworld/ordinary-surface-entrance.mjs');
  const { stepPlayer } = await load('release-main', 'physics.mjs');
  const { current, v6BiomeAt } = readerOptions;
  const { fixture } = openCompositionReader({ ...readerOptions, cuts, features: geometry });
  const authoredLandmarks = new Set(geometry.cells.map(([key]) => key));
  const source = {
    naturalAt: (...point) => fixture.get(...point),
    authoredAt: (...point) => current.environmentCaves.get(...point),
    editedAt: (...point) => current.edits.has(V.worldKey(...point)),
    protectedAt: (...point) => originalProtected(...point) || authoredLandmarks.has(V.worldKey(...point))
  };
  const options = { source, sourceId, biomeAt: (x, z, seed) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    controller: { collides: V.collides, stepPlayer }, getPack2State: (...point) => fixture.environmentWaterState(...point) };
  let cursor = null, result, probes = 0;
  do {
    result = surveyUnderworldEntrance(current.seed, 0, 0, { ...options, cursor, limit: 8 });
    probes += result.probes;
    cursor = result.cursor;
  } while (cursor);
  assert.equal(result.state, 'admitted', `Signed atlas seed ${current.seed} needs a source-safe entrance`);
  for (const key of result.plan.cuts) {
    assert.ok(!cuts.has(key));
    cuts.add(key);
  }
  return { ...result.plan, probes };
}
