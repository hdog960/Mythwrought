import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR } from '../environment-ground.mjs';
import { BLOCK } from '../voxel.mjs';
import { observeGroundedService } from './grounded-service-visit.mjs';

const altar = Object.freeze([-1957, 10, -1162]);
function cityPlacements(generator, { hillwood, street, temple, playhouse }) {
  const scope = Object.freeze({ site: 'civ:surface-v1:2026:-3:-2', seed: 2026, generator });
  return Object.freeze({
    scope,
    ...(playhouse ? { playhouse } : {}),
    hillwood: Object.freeze({ scope, digest: hillwood }),
    street: Object.freeze({ scope, digest: street }),
    temple: Object.freeze({ scope, extension: 'city-service', digest: temple,
      canonicalId: 'r2:temple:temperate:medium:03',
      sourceVersion: '16259cb8eaec4bde7cd79514cdc84834598558cb212c953bc23463051d9aad72',
      point: altar }),
  });
}
const originalCity = cityPlacements(WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, {
  hillwood: 'deccda23af1dcfb31c87411885cfec3fa8099122d45ec54337a82229c324a9e6',
  street: 'ca7e6a5c88255bd8e8983738e0dc07c87fcbf3b36984dbb13eaf889e30b38700',
  temple: 'ff6dcc3d32005e47905e3dee38d4e4f3957b4e98ab1a810994c97caa29e0096d',
});
const alphaCity = cityPlacements(WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, {
  hillwood: 'a88059e7d93cc8b67bf680ea6ea193088fb85b165ef0bce5a952f18264850ff2',
  street: 'd2fa4d484f42a89b6430e742878b0685e763a70a04ab0939d21d1decc44bd979',
  temple: '7086e6effd3fbac6aa5d54f9350de720b63b82548748c59d026974431feac78b',
  playhouse: '4e3b72190c18d001576bd9e9087c361f50cfee66ae8f3afcb638420ebe96cff6',
});
const currentAlphaCity = cityPlacements(WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, {
  hillwood: '76799106f2b5276fa9847c71f87e441dd0090979accb377b853b3a7f01483e35',
  street: '01b21915e201ba93704da9ea5c20163118471ac038d966261945ecab5ab2de32',
  temple: 'ecfdff5add865847bafab4a1b9cb1e24aba2ed0e6c3ec48081aa3b456281e54e',
  playhouse: '46f3f6fcc5709d3b494d50c652257ce84c23f4f3941bd059a93aa8159aa5ac99',
});
const placements = [originalCity, alphaCity, currentAlphaCity];
export const privateWillowchoirPlacement = originalCity.temple;

export function privateTemperateCityPlacementFor(seed, generator) {
  return placements.find(({ scope }) => scope.seed === seed && scope.generator === generator);
}

export const privateWillowchoirCourt = Object.freeze({
  id: 'civ:willowchoir-choir-court',
  point: Object.freeze([-1966, 10, -1162]),
});

export function openPrivateWillowchoirAltar(ports, placement = privateWillowchoirPlacement) {
  return openWillowchoirVisit(ports, placement, placement.point);
}

export function openPrivateWillowchoirCourt(ports, placement = privateWillowchoirPlacement) {
  return openWillowchoirVisit(ports, placement, privateWillowchoirCourt.point, privateWillowchoirCourt.id);
}

function openWillowchoirVisit({ getWorld, readPlayer, verifyLease }, placement, point, landmark) {
  const { scope, canonicalId, sourceVersion, digest } = placement;
  const pose = readPlayer();
  if (pose?.onGround !== true || Math.floor(pose.x) !== point[0] || Math.floor(pose.z) !== point[2] ||
      Math.abs(pose.feet - point[1]) > .025) return null;
  const world = getWorld();
  if (world?.seed !== scope.seed || world.base?.generationProfile?.generator !== scope.generator ||
      verifyLease() !== true) return null;
  return observeGroundedService({ getWorld, readPlayer, isCurrent: verifyLease, point, floor: BLOCK.WOOD,
    source: { canonicalId, sourceVersion, placementDigest: digest, ...(landmark ? { landmark } : {}) } });
}
