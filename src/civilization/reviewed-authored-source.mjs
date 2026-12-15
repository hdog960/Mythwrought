import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR } from '../environment-ground.mjs';
import { authoredTerrainSlotRecord } from '../persistence.mjs';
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
const duneclasp = {
  site: 'civ:surface-v1:-88:-9:10',
  url: new URL('../../assets/civilization/negative88-authored/duneclasp.stage.json.gz', import.meta.url),
  bytes: 725306, archiveSha256: '7546e493a5ff296e8550b11fb7e927c8a489ec5f2cd2ba58ff04215d6615fc36',
  placementSha256: 'c24abcdf7426dac3b012f80c3bc0adbe1808fba26d4ae8723beb4bdfce2f109f',
  roadSha256: 'a5b492aa916bd1b30ca20ca12a2b927a702daaa43df395619265ef7773e56695',
  sha256: '93c4f8feb82fafecf2b9695737033135985a49715511ec1277d0fdce97ca8862',
  extensionPins: Object.freeze([
    Object.freeze({ extension: 'duneclasp-interior-gates', sha256: '93c7b616b1f62667b663a140e35efb26e601270942a1cc8fec907f5590173199' }),
    Object.freeze({ extension: 'duneclasp-trade-district', sha256: '93c4f8feb82fafecf2b9695737033135985a49715511ec1277d0fdce97ca8862' }),
  ]),
};
const editions = {
  1: { sites, terrainArchive },
  2: { sites: [...sites, duneclasp], terrainArchive: {
    url: new URL('../../assets/civilization/negative88-authored/terrain-runs-v2.json.gz', import.meta.url),
    bytes: 239197, archiveSha256: 'f6ade835534b2235f7bd8d89c14778a60b2ec938bc4c4793a4e80a2f01bb7f71',
  } },
};
const reviewedWorlds = new Map([[reviewedAuthoredSeed, { generator, editions }]]);

function reviewedEdition(seed, generator, version) {
  const world = reviewedWorlds.get(seed);
  return world && world.generator === generator && [1, 2].includes(version) ? world.editions[version] : null;
}

export function reviewedAuthoredReservationValue(worldSeed, worldGenerator, version = 1) {
  return reviewedEdition(worldSeed, worldGenerator, version) ?
    worldGenerator + ':authored-cities-v' + version : null;
}

export function reviewedAuthoredReservationVersion(seed, generator, reservation) {
  return typeof reservation === 'string' ?
    [1, 2].find(version => reservation === reviewedAuthoredReservationValue(seed, generator, version)) : undefined;
}

export function reviewedAuthoredReceiptPins(seed, generator, version = 1) {
  return reviewedEdition(seed, generator, version)?.sites.map(
    ({ site, placementSha256, sha256, roadSha256, extensionPins }) => ({ site, placementSha256, sha256,
      ...(roadSha256 ? { roadSha256 } : {}), ...(extensionPins ? { extensionPins } : {}) })) ?? null;
}

export function reviewedAuthoredDescriptorVersion(seed, generator, descriptor) {
  for (const version of [1, 2]) {
    const pins = reviewedAuthoredReceiptPins(seed, generator, version);
    if (pins && descriptor === authoredTerrainSlotRecord(Object.freeze({ seed, generator, version, sites: Object.freeze(pins) })))
      return version;
  }
  return null;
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

async function readSource({ site, placementSha256, sha256, roadSha256, extensionPins, ...archive }) {
  const { placement, paving, paved = paving, extensions } = await readPinnedArchive(archive);
  if (!extensionPins) return Object.freeze({ site, placement, placementSha256, record: paved, sha256,
    ...(roadSha256 ? { roadSha256 } : {}) });
  if (!Array.isArray(extensions) || extensions.length !== extensionPins.length)
    throw Error('Reviewed settlement receipt chain is incomplete');
  return Object.freeze({ site, placement, placementSha256, record: extensions.at(-1), sha256,
    paved, roadSha256, extensionPins, extensions: Object.freeze(extensions) });
}

export async function openReviewedAuthoredSource(worldSeed, worldGenerator, version = 1) {
  const edition = reviewedEdition(worldSeed, worldGenerator, version);
  if (!edition) return null;
  const sources = Object.freeze(await Promise.all(edition.sites.map(readSource)));
  const authoredTerrain = await openReviewedAuthoredTerrain({ seed: worldSeed, generator: worldGenerator, sources, version });
  if (!authoredTerrain) throw Error('Reviewed settlement terrain could not be verified');
  return Object.freeze({ authoredTerrain, sources, ...(edition.expandedConstruction === true ? { expandedConstruction: true } : {}) });
}

// Cold readback only needs the exact source terrain and original receipt pins.
// The placement writer and portable import open the original typed stages.
export async function openReviewedAuthoredReadback(seed, generator, version = 1) {
  const pins = reviewedAuthoredReceiptPins(seed, generator, version);
  if (!pins) return null;
  const edition = reviewedEdition(seed, generator, version);
  if (edition.terrainArchive) try {
    const archive = await readPinnedArchive(edition.terrainArchive);
    const { sites: packedSites } = archive;
    if (archive.version === version && archive.seed === seed && archive.generator === generator &&
        Array.isArray(packedSites) && packedSites.length === pins.length &&
        pins.every(({ site, sha256 }, i) => packedSites[i]?.site === site && packedSites[i].sha256 === sha256)) {
      const authoredTerrain = indexReviewedTerrainRuns({ seed, generator, packedSites, version });
      if (authoredTerrain) return { authoredTerrain, sources: pins,
        ...(edition.expandedConstruction === true ? { expandedConstruction: true } : {}) };
    }
  } catch { /* The original reviewed stages can still open this same slot. */ }
  return openReviewedAuthoredSource(seed, generator, version);
}
