import { nativeAdmission17 } from '../aetherwilds/native-admission-seventeen.mjs';
import { BOUNDS, createAetherwildsProvider } from '../aetherwilds/provider.mjs';
import { composedVerdantArrivalAt, createComposedWorld } from '../aetherwilds/composed-world.mjs';
import { CANDIDATE_MATERIALS, createNumericReader, SYMBOLS, VERDANT_PLANTS } from '../aetherwilds/material-port.mjs';
import { EXTRA_VERDANT } from '../aetherwilds/verdant-flora.mjs';
import { ELDER_FLORA } from '../aetherwilds/regional-content.mjs';
import { ELDER_MORE, FUNGAL_FLORA } from '../aetherwilds/content-seven.mjs';
import { DREAD_FLORA, FUNGAL_MORE } from '../aetherwilds/content-eight.mjs';
import { FLORA9 } from '../aetherwilds/content-nine.mjs';
import { FLORA10 } from '../aetherwilds/content-ten.mjs';
import { createAetherwildsWindReliquary } from './aetherwilds-wind-reliquary.mjs';
import { createAetherwildsRootMaze } from './aetherwilds-root-maze.mjs';
import { createAetherwildsSporeTrial } from './aetherwilds-spore-trial.mjs';
import { createAetherwildsRegionalTrials } from './aetherwilds-regional-trials.mjs';
import { surveyedGoldenCounterweight, surveyedGoldenRooms } from './surveyed-golden-counterweight.mjs';
import { surveyedDreadmireShadow, surveyedDreadmireRooms } from './surveyed-dreadmire-shadow.mjs';
import { createAetherwildsRegionalCrossings } from './aetherwilds-regional-crossings.mjs';
import { createAetherwildsRegionalReservoirs } from './aetherwilds-regional-reservoirs.mjs';
import { createAetherwildsUndergroundCatalog } from './aetherwilds-underground-catalog.mjs';
import { createAetherwildsWorkplaces } from './aetherwilds-workplaces.mjs';
import { aetherwildsMiningFamily } from './aetherwilds-local-harvest.mjs';
import { ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED, GENERATED_AETHERWILDS_GATEWAY_SEED,
  SURVEYED_AETHERWILDS_GATEWAY_SEED, NATURAL_FRONTIER_GATEWAY } from './aetherwilds-gateway.mjs';
import { aetherwildsFloraRenewal } from './aetherwilds-flora-renewal.mjs';
import { aetherwildsSeedPlot } from './aetherwilds-seed-propagation.mjs';
import { isGeneratedReliquaryGenerator, isGeneratedSporeGenerator, WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR, WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR, usesSurveyedAetherwildsRegionalWildlife,
  usesSurveyedAetherwildsFungalTrial, WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR } from '../environment-ground.mjs';
import { prototypeSurfaceMesh } from '../shape-prototypes.mjs';
import { admitUpperGpuBatch, UPPER_SECTION_BYTES, UPPER_STAGE_BYTES } from '../world-height-budget.mjs';
import { physicalRegionAt, runtimeMeshKey, runtimeSectionBounds, runtimeSectionForY } from '../world-height.mjs';
import { BLOCK, BODY_HEIGHT, BODY_RADIUS, CHUNK_SIZE, collides } from '../voxel.mjs';

const descriptors = [
  ...CANDIDATE_MATERIALS, ...VERDANT_PLANTS, ...EXTRA_VERDANT,
  ...ELDER_FLORA, ...ELDER_MORE, ...FUNGAL_FLORA, ...FUNGAL_MORE, ...DREAD_FLORA,
  ...FLORA9.flat(), ...FLORA10.flat(),
];
const bySymbol = new Map(descriptors.map(material => [material.id, material]));
const toRGB = hex => [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
const opaqueCube = material => material?.solid === true && material.boxes.length === 1 &&
  material.boxes[0].every((coordinate, index) => coordinate === Number(index >= 3));
const vertexWidth = 9;
const neighbors = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const empty = new Float32Array();

export function createAetherwildsArrival(seed, { generator } = {}) {
  if (bySymbol.size !== SYMBOLS.length - 1 || !SYMBOLS.slice(1).every(symbol => bySymbol.has(symbol)))
    throw Error('Original Aetherwilds material scope is incomplete');
  const provider = createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true });
  const composed = createComposedWorld(provider, { expandedMorphology: true });
  const generatedTrial = seed === GENERATED_AETHERWILDS_GATEWAY_SEED && isGeneratedReliquaryGenerator(generator);
  const generatedSpore = generatedTrial && isGeneratedSporeGenerator(generator);
  const generatedRoot = generatedTrial && generator === WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR;
  const surveyedSpore = seed === SURVEYED_AETHERWILDS_GATEWAY_SEED && usesSurveyedAetherwildsFungalTrial(generator);
  const surveyedTrial = surveyedSpore || seed === SURVEYED_AETHERWILDS_GATEWAY_SEED && generator === WORLD_ASCENSION_AETHERWILDS_WIND_RELIQUARY_GENERATOR;
  const reliquary = seed === 19 || generatedTrial || surveyedTrial ? createAetherwildsWindReliquary(composed, {
    generated: generatedTrial || surveyedTrial, surveyed: surveyedTrial,
  }) : null;
  const rootMaze = seed === 19 || generatedRoot ? createAetherwildsRootMaze(composed, { generated: generatedRoot }) : null;
  const sporeTrial = seed === 19 || generatedSpore || surveyedSpore ? createAetherwildsSporeTrial(composed, {
    generated: generatedSpore, surveyed: surveyedSpore,
  }) : null;
  const surveyedRegional = seed === SURVEYED_AETHERWILDS_GATEWAY_SEED;
  const surveyedDreadmire = surveyedRegional && (generator === WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR ||
    usesSurveyedAetherwildsRegionalWildlife(generator));
  const surveyedGolden = surveyedRegional && generator === WORLD_ASCENSION_AETHERWILDS_GOLDEN_COUNTERWEIGHT_GENERATOR;
  const regionalTrials = seed === 19 ? createAetherwildsRegionalTrials(composed) :
    surveyedDreadmire ? createAetherwildsRegionalTrials(composed, {
      configurations: { ...surveyedGoldenCounterweight, ...surveyedDreadmireShadow },
      roomLayouts: { ...surveyedGoldenRooms, ...surveyedDreadmireRooms },
    }) : surveyedGolden ? createAetherwildsRegionalTrials(composed,
      { configurations: surveyedGoldenCounterweight, roomLayouts: surveyedGoldenRooms }) : null;
  const localRooms = (x, y, z) => regionalTrials.cell(x, y, z) ?? sporeTrial.cell(x, y, z) ?? rootMaze.cell(x, y, z);
  const regionalCrossings = seed === 19 ? createAetherwildsRegionalCrossings(composed, localRooms) : null;
  const regionalRoomCells = (x, y, z) => regionalCrossings.cell(x, y, z) ?? localRooms(x, y, z);
  const regionalReservoirs = seed === 19 ? createAetherwildsRegionalReservoirs(composed, regionalRoomCells) : null;
  const workplaces = seed === 19 ? createAetherwildsWorkplaces(composed) : null;
  const previousCell = (x, y, z) => workplaces.cell(x, y, z) ?? regionalReservoirs.cell(x, y, z) ??
    regionalRoomCells(x, y, z) ?? reliquary.cell(x, y, z);
  const undergroundCatalog = seed === 19 ? createAetherwildsUndergroundCatalog(composed, previousCell) : null;
  const source = undergroundCatalog ? { ...reliquary,
    cell: (x, y, z) => undergroundCatalog.cell(x, y, z) ?? previousCell(x, y, z) } : generatedSpore || surveyedSpore ? { ...reliquary,
    cell: (x, y, z) => regionalTrials?.cell(x, y, z) ?? rootMaze?.cell(x, y, z) ??
      sporeTrial.cell(x, y, z) ?? reliquary.cell(x, y, z) } : reliquary ?? composed;
  const mapping = Object.fromEntries(SYMBOLS.map((symbol, index) => [symbol, index ? 799 + index : BLOCK.AIR]));
  const reader = createNumericReader(source, mapping, { approved: true });
  const byId = new Map(descriptors.map(material => [mapping[material.id], material]));
  const rendered = new Map();
  const harvested = new Set(), growing = new Set(), floraRenewals = new Map(), seedPlots = new Map();
  let harvestEpoch = 0;

  function getVisual(x, y, z) {
    if (y < BOUNDS.minY || y > BOUNDS.maxY) return BLOCK.AIR;
    if (harvested.size || growing.size || seedPlots.size) {
      const key = x + ',' + y + ',' + z;
      if (harvested.has(key) || growing.has(key)) return BLOCK.AIR;
      const crop = seedPlots.get(key);
      if (crop?.mature) return mapping[crop.record.plant];
    }
    return reader.get(x, y, z);
  }
  function originalFlora(x, y, z, material) {
    return y > composed.surface(x, z).height && composed.cell(x, y, z) === material &&
      source.cell(x, y, z) === material && workplaces?.cell(x, y, z) === undefined;
  }
  const isNaturalBloom = (x, y, z) => originalFlora(x, y, z, 'aw:lantern-lily-bloom');
  const isNaturalRenewal = (x, y, z, plant) => Boolean(aetherwildsFloraRenewal(seed, [x, y, z], plant, generator)) &&
    originalFlora(x, y, z, plant);
  function hasOriginalSeedSoil(plot) {
    const [x, y, z] = plot.cell;
    const surface = composed.surface(x, z);
    return aetherwildsSeedPlot(seed, plot.cell, generator) === plot && surface.biome === 'verdant-highlands' &&
      y === surface.height + 1 && source.cell(x, y, z) === 'aw:air' && composed.cell(x, y, z) === 'aw:air' &&
      source.cell(x, y - 1, z) === plot.soil && composed.cell(x, y - 1, z) === plot.soil;
  }
  const seedPlotReady = plot => seedPlots.get(plot.cell.join(','))?.mature === true;
  const seedPlotOccupied = plot => seedPlots.has(plot.cell.join(','));
  function applySeedPropagation(records, now) {
    const changed = [];
    for (const record of records) {
      const plot = aetherwildsSeedPlot(seed, record.cell, generator);
      if (!plot || !hasOriginalSeedSoil(plot)) throw Error('Saved crop no longer matches its original soil');
      const key = record.cell.join(','), previous = seedPlots.get(key);
      if (record.readyAt === null) {
        if (previous?.mature) changed.push(record.cell);
        seedPlots.delete(key);
      } else {
        const mature = previous?.record.readyAt === record.readyAt && previous.mature || now >= record.readyAt;
        if (mature !== Boolean(previous?.mature)) changed.push(record.cell);
        seedPlots.set(key, { record, mature });
      }
    }
    if (changed.length) harvestEpoch++;
    return changed;
  }
  function refreshSeedPropagation(now) {
    const changed = [];
    for (const crop of seedPlots.values()) {
      if (crop.mature || now < crop.record.readyAt) continue;
      crop.mature = true;
      changed.push(crop.record.cell);
    }
    if (changed.length) harvestEpoch++;
    return changed;
  }
  function faceOwners([x, y, z]) {
    return [[x, y, z], ...neighbors.map(([dx, dy, dz]) => [x + dx, y + dy, z + dz])];
  }
  function updateGrowth(record, now, pose) {
    const [x, y, z] = record.cell, key = record.cell.join(',');
    const solid = bySymbol.get(record.plant).solid;
    const overlap = solid && pose && Math.abs(pose.x - x - .5) < .5 + BODY_RADIUS &&
      Math.abs(pose.z - z - .5) < .5 + BODY_RADIUS && pose.feet < y + 1 && pose.feet + BODY_HEIGHT > y;
    const hidden = now < record.readyAt || Boolean(overlap);
    if (hidden === growing.has(key)) return [];
    if (hidden) growing.add(key);
    else growing.delete(key);
    harvestEpoch++;
    return solid ? faceOwners(record.cell) : [record.cell];
  }
  function refreshFlora(now, pose) {
    const changed = [];
    for (const key of growing) {
      const record = floraRenewals.get(key);
      if (now >= record.readyAt) changed.push(...updateGrowth(record, now, pose));
    }
    return changed;
  }
  function applyFloraRenewal(record, now, pose) {
    const key = record.cell.join(','), previous = floraRenewals.get(key);
    if (previous?.count === record.count && previous.readyAt === record.readyAt) return [];
    if (!isNaturalRenewal(...record.cell, record.plant)) throw Error('Saved renewal does not match the original flora');
    floraRenewals.set(key, record);
    return updateGrowth(record, now, pose);
  }
  function isNaturalDeposit(x, y, z, material) {
    const family = aetherwildsMiningFamily(seed, [x, y, z], generator);
    return family?.material === material && family.biome === composed.surface(x, z).biome &&
      composed.cell(x, y, z) === material && source.cell(x, y, z) === material;
  }
  function applyHarvest(plants, mined = []) {
    const added = [], foliage = [], solid = [];
    const records = [...plants, ...mined.map(({ cell, material }) => ({ cell, plant: material, deposit: true }))];
    for (const { cell, plant, deposit } of records) {
      const key = cell.join(',');
      if (harvested.has(key)) continue;
      const material = byId.get(reader.get(...cell));
      if (material?.id !== plant ||
          (deposit ? !isNaturalDeposit(...cell, plant) : material.solid && !isNaturalBloom(...cell)))
        throw Error('Saved harvest does not match the original flora or mineral source');
      // The legacy harvest supplied a petal without recording a growth date.
      // Its inventory credit remains, and its original flower can begin a new cycle.
      if (!deposit && isNaturalRenewal(...cell, plant)) continue;
      added.push(cell);
      if (material.solid) solid.push(...faceOwners(cell));
      else foliage.push(cell);
    }
    for (const cell of added) harvested.add(cell.join(','));
    if (added.length) harvestEpoch++;
    return { foliage, solid };
  }
  function admitNativeHabitat(id, point, observation) {
    const x = Math.floor(point[0]), y = point[1], z = Math.floor(point[2]);
    const entrance = composed.entrance(Math.floor(x / 256), Math.floor(z / 256));
    if (Math.max(Math.abs(x - Math.floor(arrival.x)), Math.abs(z - Math.floor(arrival.z))) <= 8 ||
        entrance && x >= entrance.start - 2 && x <= entrance.end + 5 && Math.abs(z - entrance.z) <= 4) return false;
    let unchanged = true;
    const natural = { metadata: composed.metadata, surface: composed.surface,
      cell(X, Y, Z) {
        const before = composed.cell(X, Y, Z);
        if (source.cell(X, Y, Z) !== before || harvested.has(X + ',' + Y + ',' + Z)) unchanged = false;
        return before;
      },
    };
    const proof = nativeAdmission17(natural, { id, x, y, z, revision: harvestEpoch,
      observation: { ...observation, revision: harvestEpoch, natural: true, edited: false, reservationClear: true } });
    return Boolean(proof && unchanged);
  }
  const world = Object.freeze({
    seed,
    get(x, y, z) {
      const id = getVisual(x, y, z);
      return byId.get(id)?.solid === true ? id : BLOCK.AIR;
    },
  });
  const alternateVerdant = seed === ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED &&
    generator === WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR;
  const naturalFrontier = seed === NATURAL_FRONTIER_GATEWAY.seed && generator === NATURAL_FRONTIER_GATEWAY.generator;
  const arrival = naturalFrontier ? composedVerdantArrivalAt(composed, ...NATURAL_FRONTIER_GATEWAY.arrival) :
    alternateVerdant ? composedVerdantArrivalAt(composed, 492, -438) : composed.arrival();
  if (!arrival) throw Error('Surveyed Aetherwilds arrival lost its original support');
  const { x, feet, z, rod } = arrival;
  const position = physicalRegionAt(x, feet, z);
  if (!position || position.kind !== 'upper' || collides(world, x, feet + .01, z) ||
      !collides(world, x, feet - .05, z) ||
      world.get(rod.x, rod.y - 1, rod.z) === BLOCK.AIR ||
      getVisual(rod.x, rod.y, rod.z) !== BLOCK.AIR || getVisual(rod.x, rod.y + 1, rod.z) !== BLOCK.AIR)
    throw Error('Original Aetherwilds arrival has no supported body and return rod');

  function meshChunk(cx, cz, section, remainingBytes = UPPER_SECTION_BYTES, hasColumn = null) {
    if (hasColumn !== null && typeof hasColumn !== 'function') throw new TypeError('Invalid Aetherwilds column gate');
    const visibleCell = hasColumn
      ? (x, y, z) => hasColumn(x, z) ? getVisual(x, y, z) : BLOCK.AIR
      : getVisual;
    const cap = Math.min(UPPER_SECTION_BYTES, remainingBytes);
    const { minY, maxY } = runtimeSectionBounds(section);
    const firstX = cx * CHUNK_SIZE;
    const firstZ = cz * CHUNK_SIZE;
    const cells = new Map();
    function sample(x, y, z) {
      const key = x + ',' + y + ',' + z;
      if (!cells.has(key)) cells.set(key, visibleCell(x, y, z));
      return cells.get(key);
    }
    const vertices = [];
    for (let x = firstX; x < firstX + CHUNK_SIZE; x++)
      for (let z = firstZ; z < firstZ + CHUNK_SIZE; z++) {
        if (hasColumn && !hasColumn(x, z)) continue;
        for (let y = minY; y <= maxY; y++) {
          const id = sample(x, y, z);
          if (id === BLOCK.AIR) continue;
          const material = byId.get(id);
          const cube = opaqueCube(material);
          if (cube && neighbors.every(([dx, dy, dz]) => opaqueCube(byId.get(sample(x + dx, y + dy, z + dz))))) continue;
          if (!rendered.has(id)) {
            rendered.set(id, { mesh: prototypeSurfaceMesh({ prototypeOnly: true, boxes: material.boxes }),
              palette: material.palette.map(toRGB) });
          }
          const { mesh, palette } = rendered.get(id);
          for (let i = 0; i < mesh.indices.length; i += 3) {
            const normal = mesh.indices[i] * 3;
            const [nx, ny, nz] = mesh.normals.subarray(normal, normal + 3);
            if (cube && opaqueCube(byId.get(sample(x + nx, y + ny, z + nz)))) continue;
            if ((vertices.length + 3 * vertexWidth) * Float32Array.BYTES_PER_ELEMENT > cap)
              throw Error('Aetherwilds source exceeds native owner budget');
            const shade = nx ? .78 : nz ? .87 : ny > 0 ? 1 : .58;
            for (let j = i; j < i + 3; j++) {
              const index = mesh.indices[j] * 3;
              const [px, py, pz] = mesh.positions.subarray(index, index + 3);
              const tone = cube ? Number(ny <= 0) : Math.min(palette.length - 1, Math.floor(py * palette.length));
              const [r, g, b] = palette[tone];
              vertices.push(x + px, y + py, z + pz, r * shade, g * shade, b * shade,
                nx ? pz : px, ny ? pz : py, 0);
            }
          }
        }
      }
    return Float32Array.from(vertices);
  }

  function stageArrival() {
    const section = runtimeSectionForY(feet), { cx, cz } = position;
    const footprint = [[cx, cz], [cx - 1, cz], [cx, cz - 1], [cx - 1, cz - 1]];
    let remainingBytes = UPPER_STAGE_BYTES;
    const batch = footprint.map(([x, z]) => {
      const vertices = meshChunk(x, z, section, remainingBytes);
      remainingBytes -= vertices.byteLength;
      return { key: runtimeMeshKey(x, z, section), cx: x, cz: z, section, vertices, water: empty };
    });
    const budget = admitUpperGpuBatch(new Map(), batch);
    if (budget.owners !== footprint.length) throw Error('Aetherwilds native arrival owner is empty');
    return { batch, budget };
  }

  function nearCaveMouth({ x, feet, z, onGround }) {
    if (!onGround) return false;
    const i = Math.floor(x / 256), j = Math.floor(z / 256);
    if (Math.abs(x - (i * 256 + 24.5)) > 8 || Math.abs(z - (j * 256 + 32.5)) > 8) return false;
    const entrance = composed.entrance(i, j);
    return Boolean(entrance && Math.abs(feet - (entrance.from + 1)) <= 3);
  }

  const terrain = Object.freeze({ world, arrival, generator, material: id => byId.get(id), getVisual, meshChunk, stageArrival,
    applyHarvest, applyFloraRenewal, refreshFlora, isNaturalHarvest: originalFlora, isNaturalBloom, isNaturalDeposit, isNaturalRenewal,
    hasOriginalSeedSoil, seedPlotReady, seedPlotOccupied, applySeedPropagation, refreshSeedPropagation,
    hasPlantedCrop: (x, y, z) => seedPlots.get(x + ',' + y + ',' + z)?.mature === true,
    admitNativeHabitat, nearCaveMouth, harvestRevision: () => harvestEpoch,
    civicResidentCount: () => workplaces?.civicResidentCount() ?? 0,
    undergroundResidentCount: () => undergroundCatalog?.residentCount() ?? 0,
    nearbyLandmark: pose => workplaces?.nameAt(pose) ?? undergroundCatalog?.nameAt(pose) ?? regionalReservoirs?.nameAt(pose) ?? regionalCrossings?.nameAt(pose) ??
      regionalTrials?.nameAt(pose) ?? sporeTrial?.nameAt(pose) ??
      rootMaze?.nameAt(pose) ?? reliquary?.entranceName(pose) ?? null,
    observeTrial: (pose, eye, facing, resident, records) =>
      regionalReservoirs?.observe(pose, eye, facing, resident, terrain) ??
      regionalCrossings?.observe(pose, eye, facing, resident, terrain) ??
      regionalTrials?.observe(pose, eye, facing, resident, terrain, records) ??
      sporeTrial?.observe(pose, eye, facing, resident, terrain) ??
      rootMaze?.observe(pose, eye, facing, resident, terrain) ??
      reliquary?.observe(pose, eye, facing, resident, terrain) ?? null,
    trial: reliquary, rootMaze, sporeTrial, regionalTrials, regionalCrossings, regionalReservoirs,
    biomeAt: (x,z) => composed.surface(Math.floor(x),Math.floor(z)).biome,
    metadata: reader.metadata });
  return terrain;
}
