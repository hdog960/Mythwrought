import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { indexReviewedTerrainRuns, openReviewedAuthoredTerrain } from './reviewed-authored-terrain.mjs';

export const reviewedAuthoredSeed = -88;
const generator = WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR;
const sites = [
  { site: 'civ:surface-v1:-88:3:1',
    url: new URL('../../assets/civilization/negative88-authored/temperate.stage.json.gz', import.meta.url),
    bytes: 209359, archiveSha256: 'b8ebd348126e55ccb31440c4ebe29ce6b6d02ecc6e01db03dbaba3925c162f49',
    placementSha256: '9e719c2178e40fab144196538b9f7808349f72e2be13c66b465b3fd77a0d1359',
    sha256: '72ab8feac301f98f8fcee2142581fccd44ceadac4f9955c810deb2d850a38e9e' },
  { site: 'civ:surface-v1:-88:-3:-1',
    url: new URL('../../assets/civilization/negative88-authored/desert.stage.json.gz', import.meta.url),
    bytes: 271659, archiveSha256: 'f472170577830651e599ea0971a0e1f74f6cd412628be623a2d6115cf4ce698c',
    placementSha256: '753e01aa7b8224faa2cb142a6dae2b122af291f6489f9c929875a3bbd6af83a3',
    sha256: 'c5e1c787d53737fa3b6ae98b3269c8d97c28921306bdc3dab40e9a6099807d18' },
];
const terrainArchive = {
  url: new URL('../../assets/civilization/negative88-authored/terrain-runs.json.gz', import.meta.url),
  bytes: 123128, archiveSha256: '637fc7f34264bfce6e72acb431b226913e748f7e7b06d3c0e17358b93dc711e5',
};

export function reviewedAuthoredReservationValue(worldSeed, worldGenerator) {
  return worldSeed === reviewedAuthoredSeed && worldGenerator === generator ? generator + ':authored-cities-v1' : null;
}

export function reviewedAuthoredReceiptPins(seed, generator) {
  return reviewedAuthoredReservationValue(seed, generator) ?
    sites.map(({ site, placementSha256, sha256 }) => ({ site, placementSha256, sha256 })) : null;
}

async function readPinnedArchive({ url, bytes, archiveSha256 }) {
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok || !response.body) throw Error('Reviewed settlement source is unavailable');
  const archive = new Uint8Array(bytes);
  const reader = response.body.getReader();
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > bytes) throw Error('Reviewed settlement source is too large');
      archive.set(value, offset);
      offset += value.length;
    }
  } finally {
    await reader.cancel();
  }
  const digest = await crypto.subtle.digest('SHA-256', archive);
  const hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  if (offset !== bytes || hash !== archiveSha256) throw Error('Reviewed settlement archive does not match its pinned hash');
  const decoded = new Blob([archive]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(decoded).json();
}

async function readSource({ site, placementSha256, sha256, ...archive }) {
  const { placement, paved: record } = await readPinnedArchive(archive);
  return Object.freeze({ site, placement, placementSha256, record, sha256 });
}

export async function openReviewedAuthoredSource(worldSeed, worldGenerator) {
  if (!reviewedAuthoredReservationValue(worldSeed, worldGenerator)) return null;
  const sources = Object.freeze(await Promise.all(sites.map(readSource)));
  const authoredTerrain = await openReviewedAuthoredTerrain({ seed: reviewedAuthoredSeed, generator, sources });
  if (!authoredTerrain) throw Error('Reviewed settlement terrain could not be verified');
  return Object.freeze({ authoredTerrain, sources });
}

// Cold readback only needs the exact source terrain and original receipt pins.
// The placement writer and portable import still open both original stages.
export async function openReviewedAuthoredReadback(seed, generator) {
  const pins = reviewedAuthoredReceiptPins(seed, generator);
  if (!pins) return null;
  try {
    const archive = await readPinnedArchive(terrainArchive);
    const { sites: packedSites } = archive;
    if (archive.version === 1 && archive.seed === seed && archive.generator === generator &&
        Array.isArray(packedSites) && packedSites.length === pins.length &&
        pins.every(({ site, sha256 }, i) => packedSites[i]?.site === site && packedSites[i].sha256 === sha256)) {
      const authoredTerrain = indexReviewedTerrainRuns({ seed, generator, packedSites });
      if (authoredTerrain) return { authoredTerrain, sources: pins };
    }
  } catch { /* The original reviewed stages can still open this same slot. */ }
  return openReviewedAuthoredSource(seed, generator);
}
