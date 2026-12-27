// Private installed-qualification preflight only. An unavailable stock
// canonical health owner is a capability refusal, not a health value.
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {readPreparedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR as ordinaryGenerator} from '../../src/environment-ground.mjs';

/** The standard single-shop runner opens a fresh isolated profile and exactly
 * one authenticated ordinary site's stage. Do not apply this to combined
 * settlement/clinic worlds, alternate generators, or an existing profile. */
export function singleShopHealthCapability({world,scope,stage,plot,blueprint,freshIsolatedSingleSite,installedOrdinaryHealthOwner=false}){
  const unknown=reason=>({state:'requires-live-authority-observation',reason,measured:false});
  if(!freshIsolatedSingleSite||scope.generator!==ordinaryGenerator)return unknown('not-fresh-single-v120-shop');
  const base=world?.base;
  assert(base?.generationProfile?.generator===scope.generator&&world.seed===scope.seed,'Different staged health world');
  assert(stage?.plots?.length===1&&same(stage.plots[0],plot)&&Array.isArray(stage.road)&&stage.road.length>0,'Different single-shop staged scope');
  const role=readPreparedGeneralStore(blueprint,plot.sourceVersion)?.role;
  assert(role?.canonicalId===plot.canonicalId&&role.occupation!=='healer','Unverified single-shop original');
  if(base.aetherwildsGatewaySite?.artifactEligible===true)return unknown('eligible-stock-relic-health-host');
  // The signed Garden-Court/Temperate city routes have a separate health
  // owner and must still be tested through their normal live binding. Keep
  // authored terrain and potentially reviewed special seeds out of this
  // negative proof; absence of a gateway alone is not proof of no ward.
  if(base.authoredTerrain||[-88,27193].includes(scope.seed))return unknown('reviewed-health-host-needs-live-observation');
  if(installedOrdinaryHealthOwner===true)return unknown('signed-single-shop-needs-live-durable-owner-binding');
  // This fresh profile has no clinic plot, no development-host Avalanche
  // ward and no eligible relic gateway. Stock v120 only binds canonical
  // health in one of those real owners. Legacy health is not canonical.
  return {state:'canonical-owner-unavailable',reason:'no-stock-health-host-in-fresh-single-shop',seed:scope.seed,site:scope.site,
    generator:scope.generator,source:plot.canonicalId,legacyHealthPossible:true,measured:false};
}
