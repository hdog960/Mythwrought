import { planBoundGateway } from '../aetherwilds/gateway.mjs';
import { isGeneratedGatewayGenerator, isSurveyedAetherwildsGenerator,
  WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR,
  WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR,WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR,
  isNaturalGatewayFrontierGenerator,
  WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR } from '../environment-ground.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { networkAirAt } from '../living-underworld/worldwide-network.mjs';
import { BLOCK, worldKey } from '../voxel.mjs';
import { createAetherwildsGatewayMaterials } from './aetherwilds-gateway-materials.mjs';

const sourcesBySeed = new Map([
  [-743, { site: Object.freeze({ x: 143, y: -27, z: 128 }), occupied: 45, artifactEligible: true }],
  [180, { site: Object.freeze({ x: 141, y: -31, z: 128 }), occupied: 49, artifactEligible: false }],
  [19, { site: Object.freeze({ x: 122, y: -27, z: 146 }), occupied: 50, artifactEligible: true }],
]);
export const GENERATED_AETHERWILDS_GATEWAY_SEED = 27193;
export const SURVEYED_AETHERWILDS_GATEWAY_SEED = -757;
export const VERDANT_AETHERWILDS_GATEWAY_SEED = 39092;
export const ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED = 38612;
export const OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED = -941;
const generatedSite = {
  site: Object.freeze({ x: 139, y: -31, z: 123 }), occupied: 279, artifactEligible: true,
  naturalThresholds: true,
};
const surveyedSite = {
  site: Object.freeze({ x: 96, y: -28, z: 155 }), occupied: 239, artifactEligible: true,
  naturalThresholds: true,
};
export const NATURAL_FRONTIER_GATEWAY = Object.freeze({
  seed: 30248, generator: WORLD_ASCENSION_NATURAL_GATEWAY_FRONTIER_GENERATOR,
  site: Object.freeze({ x: 143, y: -28, z: 114 }), occupied: 221, artifactEligible: true, naturalThresholds: true,
  arrival: Object.freeze([961, 261]), meadowHome: Object.freeze([961.5, 23, 249.5]),
});
const naturalFrontierGateways = new Map([
  [NATURAL_FRONTIER_GATEWAY.seed, NATURAL_FRONTIER_GATEWAY],
  [20, Object.freeze({
    generator: WORLD_ASCENSION_NATURAL_GATEWAY_COHORT_GENERATOR,
    site: Object.freeze({ x: -100, y: -26, z: 147 }), occupied: 246, artifactEligible: true, naturalThresholds: true,
    meadowHome: Object.freeze([1920.5, 36, -1305.5]),
  })],
]);
export const naturalFrontierGatewayForSeed = seed => naturalFrontierGateways.get(seed) ?? null;
export function naturalFrontierGateway(seed, generator) {
  const gateway = naturalFrontierGatewayForSeed(seed);
  return gateway?.generator === generator ? gateway : null;
}
const regionalGateways = new Map([
  ['verdant-gateway', Object.freeze({ seed: VERDANT_AETHERWILDS_GATEWAY_SEED,
    generator: WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
    site: Object.freeze({ x: 136, y: -26, z: 121 }), occupied: 220, artifactEligible: true, naturalThresholds: true })],
  ['alternate-verdant-gateway', Object.freeze({ seed: ALTERNATE_VERDANT_AETHERWILDS_GATEWAY_SEED,
    generator: WORLD_ASCENSION_AETHERWILDS_ALTERNATE_VERDANT_GATEWAY_GENERATOR,
    site: Object.freeze({ x: 95, y: -28, z: 150 }), occupied: 237, artifactEligible: true, naturalThresholds: true })],
  ['outer-verdant-gateway', Object.freeze({ seed: OUTER_VERDANT_AETHERWILDS_GATEWAY_SEED,
    generator: WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR,
    site: Object.freeze({ x: 137, y: -28, z: 115 }), occupied: 242, artifactEligible: true, naturalThresholds: true })],
]);
export const regionalAetherwildsGateway = edition => regionalGateways.get(edition) ?? null;
const verdantFrontierSources = new Map(['verdant-gateway', 'alternate-verdant-gateway'].map(edition => {
  const { seed, generator } = regionalGateways.get(edition);
  return [seed, generator];
}));
export function regionalAetherwildsSourceGenerator(seed, generator) {
  return generator === WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR ? verdantFrontierSources.get(seed) ?? generator : generator;
}
// These four exact descriptors come from the pinned Aetherwilds material port.
const source = [
  { id: 'aw:aetherstone', palette: ['#758798', '#b6c6cd'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:ancient-rune-masonry', palette: ['#7f91a2', '#c0d0d7'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:luminal-stone', palette: ['#8698a9', '#cadae1'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
  { id: 'aw:veil-metal', palette: ['#7e90a1', '#c5d5dc'], boxes: [[0, 0, 0, 1, 1, 1]], solid: true },
];
const catalogue = createAetherwildsGatewayMaterials(source, []);
const names = Object.freeze({
  'aw:aetherstone': 'Aetherstone',
  'aw:ancient-rune-masonry': 'Ancient rune masonry',
  'aw:luminal-stone': 'Luminal stone',
  'aw:veil-metal': 'Veil metal',
});

export function createAscensionAetherwildsGateway(world, readPrior, { includeRelicSite = false } = {}) {
  const { seed } = world;
  const generator = world.generationProfile?.generator;
  const sourceGenerator = regionalAetherwildsSourceGenerator(seed, generator);
  const regional = [...regionalGateways.values()].find(row => row.generator === sourceGenerator);
  const generatedAdmission = isNaturalGatewayFrontierGenerator(generator) ?
    naturalFrontierGateway(seed, generator) : regional ? seed === regional.seed && regional :
    isSurveyedAetherwildsGenerator(generator) ? seed === SURVEYED_AETHERWILDS_GATEWAY_SEED && surveyedSite :
      generator !== WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR && seed === GENERATED_AETHERWILDS_GATEWAY_SEED && generatedSite;
  const admission = isGeneratedGatewayGenerator(generator)
    ? !world.authoredTerrain && generatedAdmission
    : sourcesBySeed.get(seed);
  if (!admission || admission.artifactEligible && !includeRelicSite || world.edits.size !== 0) return null;
  const { site } = admission;
  let placed;
  const result = planBoundGateway({ seed, site, revision: 0, observe(origin, shape, siteId) {
    const local = new Map();
    let occupied = 0;
    for (const { x: a, y: b, z: c, material } of shape.cells) {
      const x = origin.x + a, y = origin.y + b, z = origin.z + c;
      const id = readPrior(x, y, z);
      if (id !== BLOCK.AIR) {
        if (id !== BLOCK.STONE || !networkAirAt(seed, x, y, z) || world.environmentCaves.get(x, y, z) !== undefined)
          return null;
        occupied++;
      }
      if (b === 0) {
        const support = readPrior(x, y - 1, z);
        if (support === BLOCK.AIR || !isCandidateGeologyMaterial(support)) return null;
      }
      const code = catalogue.id('aw:' + material);
      if (code === undefined) return null;
      local.set(worldKey(x, y, z), code);
    }
    if (occupied !== admission.occupied || local.size !== 353) return null;
    for (const entrance of shape.entrances) {
      const x = origin.x + entrance.x, feet = origin.y + entrance.y, z = origin.z + entrance.z;
      if (readPrior(x, feet, z) !== BLOCK.AIR || readPrior(x, feet + 1, z) !== BLOCK.AIR) return null;
      const support = readPrior(x, feet - 1, z);
      if (admission.naturalThresholds) {
        if (support === BLOCK.AIR || !isCandidateGeologyMaterial(support)) return null;
        continue;
      }
      const treadBase = readPrior(x, feet - 2, z);
      if (support !== BLOCK.AIR || !networkAirAt(seed, x, feet - 1, z) ||
          world.environmentCaves.get(x, feet - 1, z) !== undefined ||
          treadBase === BLOCK.AIR || !isCandidateGeologyMaterial(treadBase)) return null;
      local.set(worldKey(x, feet - 1, z), BLOCK.STONE);
    }
    placed = local;
    // Each admitted seed and chamber has a native surface route and a
    // scoped material witness.
    return { siteId, revision: 0, caveSourceId: 'living-underworld:initial-chamber',
      newGeneration: true, ownerApproved: true, caveReachable: true, unedited: true,
      reservationClear: true, supported: true, clearVolume: true };
  } });
  if (!result.ok || result.artifactEligible !== admission.artifactEligible) return null;
  const pedestal = Object.freeze({ x: site.x + result.shape.pedestal.x,
    y: site.y + result.shape.pedestal.y, z: site.z + result.shape.pedestal.z });
  return Object.freeze({
    get(x, y, z) {
      if (y < site.y || y > site.y + 9 || Math.abs(x - site.x) > 6 || Math.abs(z - site.z) > 8) return undefined;
      return placed.get(worldKey(x, y, z));
    },
    site: Object.freeze({ id: result.id, origin: site, pedestal, artifactEligible: result.artifactEligible }),
    material: catalogue.read,
    name(id) { return names[catalogue.read(id)?.symbol]; },
  });
}
