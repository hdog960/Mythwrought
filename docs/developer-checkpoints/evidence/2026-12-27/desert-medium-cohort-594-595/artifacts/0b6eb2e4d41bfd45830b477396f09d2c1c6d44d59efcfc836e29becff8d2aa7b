import { collides } from '../voxel.mjs';
import { frontierFieldBindings, frontierFieldRecipes } from './frontier-field-recipes.mjs';
import { aerialFrontierMaterials, observeAerialFrontierMaterial, sampleAerialFrontierMaterial } from './frontier-rare-materials.mjs';
import { worldGeneratorForArchipelagoBotany } from './frontier-botany-catalog.mjs';
import { observeExpeditionIsland } from './frontier-expedition-quests.mjs';
import { WINDFOLD_FRAME_GENERATOR } from './frontier-structure-catalog.mjs';

export const frontierFieldVialRecipe = frontierFieldRecipes.find(recipe => recipe.id === 'artifice:recipe:frontier-field-vial');
export const frontierFieldVial = Object.freeze({
  id: frontierFieldVialRecipe.outputs[0].itemId, name: 'Field Vial', stackMax: 1,
});
export const lightDustMarkerRecipe = frontierFieldRecipes.find(recipe => recipe.id === 'artifice:recipe:frontier-light-dust-marker');
export const lightDustMarker = Object.freeze({
  id: lightDustMarkerRecipe.outputs[0].itemId, name: 'Light Dust Marker', stackMax: 1,
});
export const meadowDewResource = 'veilreach:resource:meadow-dawn-dew';
export const frontierAtmosphereBindings = Object.freeze(aerialFrontierMaterials.map(({ id, name, reliefs }) => {
  const slug = id.slice('veilreach:resource:'.length);
  return Object.freeze({ resourceId: id, slug, reliefs, source: 'harvest:foraging:' + slug,
    item: Object.freeze({ id: frontierFieldBindings[id], name, stackMax: 32 }) });
}));
const fieldProfiles = new Map([
  [WINDFOLD_FRAME_GENERATOR, 'windfold-chain'],
  [worldGeneratorForArchipelagoBotany('cloudwell-ring'), 'cloudwell-ring'],
  [worldGeneratorForArchipelagoBotany('lattice-sound'), 'lattice-sound'],
]);

function atmosphereSource(world) {
  const base = world.base ?? world;
  const layout = fieldProfiles.get(base.generationProfile?.generator);
  if (!layout || base.celestialFrontierArchipelago?.id !== layout || !base.celestialFrontierBotany)
    return null;
  return { profile: base.upperSourceProfile, archipelago: base.celestialFrontierArchipelago,
    get: (...cell) => base.naturalAndLandmarkBlock(...cell) };
}

export const hasFrontierFieldVial = world => Boolean(atmosphereSource(world));

export function observeLightDustSurveyPoint(world, player, residentAt) {
  const source = atmosphereSource(world);
  if (source?.archipelago.id !== 'windfold-chain') return null;
  const surveyed = observeExpeditionIsland(source, world, player, residentAt);
  if (!surveyed) return null;
  const island = surveyed.id.slice('veilreach:island:'.length);
  const title = island.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  return { id: 'light-dust-' + island, x: surveyed.point[0] + .5, z: surveyed.point[2] + .5,
    label: 'Light Dust · ' + title };
}

export function frontierAtmosphereItems(world) {
  const source = atmosphereSource(world);
  return source ? frontierAtmosphereBindings.filter(({ reliefs }) =>
    source.archipelago.islands.some(({ relief }) => reliefs.includes(relief))).map(({ item }) => item) : [];
}

export function verifyFrontierAtmosphereEvidence(world, { cell, phaseMs, sourceVersion }, resourceId) {
  const source = atmosphereSource(world);
  return Boolean(source && typeof resourceId === 'string' && sourceVersion === source.profile.sourceVersion &&
    sampleAerialFrontierMaterial(source, cell, phaseMs)?.id === resourceId);
}

export function observeFrontierAtmosphere({ world, player, tool, phaseMs, residentAt }) {
  const source = atmosphereSource(world);
  if (!source || tool !== frontierFieldVial.id || player?.onGround !== true ||
      !collides(world, player.x, player.feet - .025, player.z)) return null;
  const feet = Math.round(player.feet);
  // The collision solver may settle a grounded body just below a whole cell.
  if (Math.abs(player.feet - feet) > .025) return null;
  const cell = [Math.floor(player.x), feet, Math.floor(player.z)];
  const clock = { phaseMs: Math.floor(phaseMs) };
  const observation = observeAerialFrontierMaterial({ source, world, cell, clock, tool, mode: 'survival',
    isResident: residentAt, verifyClock: reading => reading === clock, verifyAction: action => action.cell === cell });
  return observation ? { resourceId: observation.id, cell: observation.cell,
    phaseMs: clock.phaseMs, sourceVersion: source.profile.sourceVersion } : null;
}
