import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../environment-ground.mjs';
import { desertCityHomes } from './reviewed-desert-city-homes.mjs';
import { openReviewedHearthResidents } from './reviewed-hearth-residents.mjs';

const reviewedCity = {
  scope: { seed: 32231, site: 'civ:surface-v1:32231:3:4', generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR },
  placementSha256: 'f6c723403fbee69ca8b334f7cd75aaf26742994da1b0a7f48f98c56b8d9ccb41',
  pavedStageSha256: 'a019af298e60f858f1866f49454806ec9ff8774f05c1a2ec068bc86364d91e8c',
  homes: desertCityHomes,
  displayName: 'Desert City Resident',
};

export function openReviewedDesertCityResidents(ports, receipts) {
  return openReviewedHearthResidents(ports, receipts, reviewedCity);
}
