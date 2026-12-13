import { FRONTIER_FAUNA_SEED } from './frontier-archipelago-catalog.mjs';
import { worldGeneratorForStructure } from './frontier-structure-catalog.mjs';

export const HALFLIGHT_COMMISSION_GENERATOR = worldGeneratorForStructure('halflight-cairns');
export const HALFLIGHT_COMMISSION_SOURCE = 'celestial-frontier-structure-halflight-cairns-v1';
export const FRONTIER_DEFENSE_KIND = 'frontier-defense-survived';
export const BELLFLOAT_COMMISSION_ID = 'discovery:quest:frontier-commission-let-bellfloat-settle';
const objective = (stage, kind, sourceRef, description) => Object.freeze({
  kind, sourceRef, description, target: 1, optional: false,
  id: 'discovery:objective:commission-let-bellfloat-settle-' + stage + '-1',
});

// Frozen original 433491938147a485115b0674dbfcc90d76ed3a61.
export const bellfloatCommission = Object.freeze({
  id: BELLFLOAT_COMMISSION_ID,
  version: 1,
  repeatable: false,
  category: 'wildlife-combat',
  scope: 'lantern-confluence',
  name: 'Let the Bellfloat Settle',
  description: 'Read the Bellfloat’s defensive behavior and then leave the inner bowl.',
  prerequisites: Object.freeze([]),
  stages: Object.freeze([
    Object.freeze([objective(1, 'frontier-site-visited', 'veilreach:island:lantern-basin', 'Approach by the basin surface.')]),
    Object.freeze([objective(2, FRONTIER_DEFENSE_KIND, 'frontier-astral-bellfloat',
      'Survive an authenticated territorial encounter and return safely.')]),
  ]),
});

export function hasHalflightCommission({ seed, generationProfile, upperSourceProfile, celestialFrontierArchipelago }) {
  return seed === FRONTIER_FAUNA_SEED && generationProfile?.generator === HALFLIGHT_COMMISSION_GENERATOR &&
    upperSourceProfile?.sourceVersion === HALFLIGHT_COMMISSION_SOURCE &&
    celestialFrontierArchipelago?.id === bellfloatCommission.scope;
}
