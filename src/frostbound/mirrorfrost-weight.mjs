// Inherited S4 basin and adjacent subregion weights from Frostbound 9546093f.

import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';

function unitHash(x, z, seed, salt) {
  let n = Math.imul(x ^ salt, 0x7feb352d) ^ Math.imul(z ^ seed, 0x846ca68b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function frostwoodWeight(x, z, seed) {
  const snow = v6BiomeAt(x, z, seed);
  if (snow?.name !== 'snow' || snow.weight < .8) return 0;
  const [tx, tz] = snow.center;
  const dx = x - tx - (unitHash(tx, tz, seed, 1723) - .5) * 64;
  const dz = z - tz - (unitHash(tx, tz, seed, 1907) - .5) * 64;
  const distance = Math.hypot(dx / 166, dz / 132);
  const edge = Math.max(0, Math.min(1, (1 - distance) * 2.5));
  return edge * edge * (3 - 2 * edge);
}

function smoothUnit(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function whiteExpanseWeight(x, z, seed) {
  const snow = v6BiomeAt(x, z, seed);
  if (snow?.name !== 'snow' || snow.weight < .8) return 0;
  const [tx, tz] = snow.center;
  // The sheltered inner core remains Frostwood. The broader wind-facing
  // shelf tapers across both its snow biome edge and the woodland fringe.
  const dx = x - tx + Math.sin((tz + seed * .01) / 117) * 28;
  const dz = z - tz - 146;
  const shelf = smoothUnit((1 - Math.hypot(dx / 174, dz / 104)) * 2.5);
  const clearing = smoothUnit(1 - 3 * frostwoodWeight(x, z, seed));
  return shelf * clearing * smoothUnit((snow.weight - .8) * 6);
}

export function glacierlandsWeight(x, z, seed) {
  const snow = v6BiomeAt(x, z, seed);
  if (snow?.name !== 'snow' || snow.weight < .82) return 0;
  const [tx, tz] = snow.center;
  const dx = x - tx + 147, dz = z - tz + 63;
  const shelf = Math.min(1, Math.max(0, (1 - Math.hypot(dx / 104, dz / 157)) * 2.6));
  const neighbors = Math.max(frostwoodWeight(x, z, seed), whiteExpanseWeight(x, z, seed));
  return shelf * shelf * (3 - 2 * shelf) * Math.max(0, 1 - 3 * neighbors);
}

export function mirrorfrostWeight(x, z, seed) {
  const snow = v6BiomeAt(x, z, seed);
  if (snow?.name !== 'snow' || snow.weight < .83) return 0;
  const [tx, tz] = snow.center;
  const dx = x - tx - 138, dz = z - tz + 133;
  const basin = Math.min(1, Math.max(0, (1 - Math.hypot(dx / 111, dz / 96)) * 2.7));
  if (!basin) return 0;
  const neighbor = Math.max(frostwoodWeight(x, z, seed), whiteExpanseWeight(x, z, seed), glacierlandsWeight(x, z, seed));
  return basin * basin * (3 - 2 * basin) * Math.max(0, 1 - 3 * neighbor);
}

const SILVERWOOD = { dx: 171, dz: 48, width: 111, depth: 112 };
const BARRENS = { dx: -174, dz: 118, width: 105, depth: 96 };

function outerShelfWeight(x, z, seed, { dx, dz, width, depth }) {
  const snow = v6BiomeAt(x, z, seed);
  if (snow?.name !== 'snow' || snow.weight < .82) return 0;
  const [tx, tz] = snow.center;
  const distance = Math.hypot((x - tx - dx) / width, (z - tz - dz) / depth);
  const edge = Math.min(1, Math.max(0, (1 - distance) * 2.7));
  if (!edge) return 0;
  const priority = Math.max(frostwoodWeight(x, z, seed), whiteExpanseWeight(x, z, seed),
    glacierlandsWeight(x, z, seed), mirrorfrostWeight(x, z, seed));
  return edge * edge * (3 - 2 * edge) * Math.max(0, 1 - 3 * priority);
}

export const silverwoodWeight = (x, z, seed) => outerShelfWeight(x, z, seed, SILVERWOOD);
export const blackfrostWeight = (x, z, seed) => outerShelfWeight(x, z, seed, BARRENS);
