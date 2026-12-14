import { FRONTIER_FAUNA_SEED,worldGeneratorForArchipelago } from './frontier-archipelago-catalog.mjs';
import { worldGeneratorForStructure } from './frontier-structure-catalog.mjs';

export const HALFLIGHT_COMMISSION_GENERATOR = worldGeneratorForStructure('halflight-cairns');
export const HALFLIGHT_COMMISSION_SOURCE = 'celestial-frontier-structure-halflight-cairns-v1';
export const FRONTIER_DEFENSE_KIND = 'frontier-defense-survived';
export const BELLFLOAT_COMMISSION_ID = 'discovery:quest:frontier-commission-let-bellfloat-settle';
export const FRONTIER_SPAN_KIND = 'frontier-route-segment-completed';
const WINDFOLD_COMMISSION_GENERATOR = worldGeneratorForArchipelago('windfold-chain');
const WINDFOLD_COMMISSION_SOURCE = 'celestial-frontier-windfold-chain-v1';
const CLOUDWELL_CIRCUIT_GENERATOR = worldGeneratorForArchipelago('cloudwell-ring');
const CLOUDWELL_CIRCUIT_SOURCE = 'celestial-frontier-cloudwell-ring-v1';
const objective = (slug, stage, kind, sourceRef, description) => Object.freeze({
  kind, sourceRef, description, target: 1, optional: false,
  id: 'discovery:objective:commission-' + slug + '-' + stage + '-1',
});

// Frozen original 433491938147a485115b0674dbfcc90d76ed3a61.
export const windfoldShouldersCommission = Object.freeze({
  id: 'discovery:quest:frontier-commission-windfold-shoulders',
  version: 1,
  repeatable: false,
  category: 'discovery',
  scope: 'windfold-chain',
  name: 'Across the Two Shoulders',
  description: 'Follow the two different grades of the Windfold line.',
  prerequisites: Object.freeze([]),
  stages: Object.freeze([
    Object.freeze([objective('windfold-shoulders', 1, 'frontier-site-visited',
      'veilreach:island:windfold-verge', 'Stand on the landing verge.')]),
    Object.freeze([objective('windfold-shoulders', 2, FRONTIER_SPAN_KIND,
      'windfold-verge:paired-spurs', 'Walk the first ascent from the verge.')]),
    Object.freeze([objective('windfold-shoulders', 3, FRONTIER_SPAN_KIND,
      'paired-spurs:windfold-headland', 'Follow the exposed declining span to the headland.')]),
  ]),
});

// The four directed crossings are the frozen CF-32 Windfold Return Line.
// Source bd89a261478e4cba4106f0cbce967bd8e53ef03f, frontier-traversal.mjs.
export const windfoldReturnLine = Object.freeze({
  id: 'discovery:quest:frontier-challenge-windfold-out-and-back',
  version: 1,
  repeatable: false,
  category: 'discovery',
  scope: 'windfold-chain',
  name: 'Windfold Return Line',
  description: 'Walk the Windfold line to the headland and return by the same spans.',
  prerequisites: Object.freeze([]),
  stages: Object.freeze([
    ['windfold-verge:paired-spurs', 'Walk from Windfold Verge to Paired Spurs.'],
    ['paired-spurs:windfold-headland', 'Walk from Paired Spurs to Windfold Headland.'],
    ['windfold-headland:paired-spurs', 'Return from Windfold Headland to Paired Spurs.'],
    ['paired-spurs:windfold-verge', 'Return from Paired Spurs to Windfold Verge.'],
  ].map(([source, description], index) =>
    Object.freeze([objective('windfold-out-and-back', index + 1, FRONTIER_SPAN_KIND, source, description)]))),
});

// The four directed crossings are the frozen CF-32 Cloudwell Rim Circuit.
// Source bd89a261478e4cba4106f0cbce967bd8e53ef03f, frontier-traversal.mjs.
export const cloudwellRimCircuit = Object.freeze({
  id: 'discovery:quest:frontier-challenge-cloudwell-complete-ring',
  version: 1,
  repeatable: false,
  category: 'discovery',
  scope: 'cloudwell-ring',
  name: 'Cloudwell Rim Circuit',
  description: 'Follow the original Cloudwell spans around the rim and back to the shelf.',
  prerequisites: Object.freeze([]),
  stages: Object.freeze([
    ['cloudwell-shelf:cloudwell-terraces', 'Walk from the Cloudwell Shelf to the terraces.'],
    ['cloudwell-terraces:cloudwell-crown', 'Cross from the terraces to the crown.'],
    ['cloudwell-crown:cloudwell-hook', 'Descend from the crown to the outer hook.'],
    ['cloudwell-hook:cloudwell-shelf', 'Follow the last span back to the Cloudwell Shelf.'],
  ].map(([source, description], index) =>
    Object.freeze([objective('cloudwell-complete-ring', index + 1, FRONTIER_SPAN_KIND, source, description)]))),
});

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
    Object.freeze([objective('let-bellfloat-settle', 1, 'frontier-site-visited',
      'veilreach:island:lantern-basin', 'Approach by the basin surface.')]),
    Object.freeze([objective('let-bellfloat-settle', 2, FRONTIER_DEFENSE_KIND, 'frontier-astral-bellfloat',
      'Survive an authenticated territorial encounter and return safely.')]),
  ]),
});

export function hasWindfoldCommission({ seed, generationProfile, upperSourceProfile, celestialFrontierArchipelago }) {
  return seed === FRONTIER_FAUNA_SEED && generationProfile?.generator === WINDFOLD_COMMISSION_GENERATOR &&
    upperSourceProfile?.sourceVersion === WINDFOLD_COMMISSION_SOURCE &&
    celestialFrontierArchipelago?.id === windfoldShouldersCommission.scope;
}

export function hasCloudwellRimCircuit({ seed, generationProfile, upperSourceProfile, celestialFrontierArchipelago }) {
  return seed === FRONTIER_FAUNA_SEED && generationProfile?.generator === CLOUDWELL_CIRCUIT_GENERATOR &&
    upperSourceProfile?.sourceVersion === CLOUDWELL_CIRCUIT_SOURCE &&
    celestialFrontierArchipelago?.id === cloudwellRimCircuit.scope;
}

export function hasHalflightCommission({ seed, generationProfile, upperSourceProfile, celestialFrontierArchipelago }) {
  return seed === FRONTIER_FAUNA_SEED && generationProfile?.generator === HALFLIGHT_COMMISSION_GENERATOR &&
    upperSourceProfile?.sourceVersion === HALFLIGHT_COMMISSION_SOURCE &&
    celestialFrontierArchipelago?.id === bellfloatCommission.scope;
}
