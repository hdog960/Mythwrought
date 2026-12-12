import { collides } from '../voxel.mjs';
import { frontierFieldBindings, frontierFieldRecipes } from './frontier-field-recipes.mjs';
import { observeAerialFrontierMaterial, sampleAerialFrontierMaterial } from './frontier-rare-materials.mjs';
import { WINDFOLD_FRAME_GENERATOR } from './frontier-structure-catalog.mjs';

export const frontierFieldVialRecipe = frontierFieldRecipes.find(recipe => recipe.id === 'artifice:recipe:frontier-field-vial');
export const frontierFieldVial = Object.freeze({
  id: frontierFieldVialRecipe.outputs[0].itemId, name: 'Field Vial', stackMax: 1,
});
export const meadowDewResource = 'veilreach:resource:meadow-dawn-dew';
export const meadowDawnDew = Object.freeze({ id: frontierFieldBindings[meadowDewResource], name: 'Meadow Dawn Dew', stackMax: 32 });

function dewSource(world) {
  const base = world.base ?? world;
  if (base.generationProfile?.generator !== WINDFOLD_FRAME_GENERATOR || base.celestialFrontierArchipelago?.id !== 'windfold-chain')
    return null;
  return { profile: base.upperSourceProfile, archipelago: base.celestialFrontierArchipelago,
    get: (...cell) => base.naturalAndLandmarkBlock(...cell) };
}

export const hasFrontierFieldVial = world => Boolean(dewSource(world));

export function verifyFrontierDewEvidence(world, { cell, phaseMs, sourceVersion }) {
  const source = dewSource(world);
  return Boolean(source && sourceVersion === source.profile.sourceVersion &&
    sampleAerialFrontierMaterial(source, cell, phaseMs)?.id === meadowDewResource);
}

export function observeFrontierDew({ world, player, tool, phaseMs, residentAt }) {
  const source = dewSource(world);
  if (!source || tool !== frontierFieldVial.id || player?.onGround !== true ||
      !collides(world, player.x, player.feet - .025, player.z)) return null;
  const cell = [player.x, player.feet, player.z].map(Math.floor);
  const clock = { phaseMs: Math.floor(phaseMs) };
  const observation = observeAerialFrontierMaterial({ source, world, cell, clock, tool, mode: 'survival',
    isResident: residentAt, verifyClock: reading => reading === clock, verifyAction: action => action.cell === cell });
  return observation?.id === meadowDewResource ?
    { cell: observation.cell, phaseMs: clock.phaseMs, sourceVersion: source.profile.sourceVersion } : null;
}
