import { createManual14Layer } from '../builder-assets/manual14-layer.mjs';
import { FourRegionWorld, fourRegionProfile } from '../manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../pack2-world.mjs';
import { createPack5ConstructionLayer } from '../pack5-integration/construction-layer.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';

// Construct a fresh native draft. The material owners check every cell and
// support before the caller can use the combined physical snapshots.
export async function prepareReviewedAuthoredConstruction(authoredTerrain, sources) {
  if (!authoredTerrain || !Array.isArray(sources) || sources.length !== authoredTerrain.sites?.length) return null;
  const { seed, generator, sites } = authoredTerrain;
  const bySite = new Map(sources.map(source => [source?.site, source]));
  const images = [];
  for (const { site, sha256 } of sites) {
    const source = bySite.get(site);
    const stage = await readReviewedAuthoredStage({ seed, generator, site, record: source?.record, sha256 });
    const extension = authoredTerrain.version === 2 && source?.extensionPins?.at(-1);
    if (!stage || !(extension ? stage.extension === extension.extension && sha256 === extension.sha256 : stage.road?.length) ||
        Object.hasOwn(stage.staged, 'pack3')) return null;
    images.push(stage.staged);
  }
  const pack2 = [], manual = [], pack5 = [];
  let manualFormat, pack5Format;
  for (const image of images) {
    const doors = JSON.parse(image.pack2[0]);
    const details = JSON.parse(image.manual14[0]);
    const furniture = JSON.parse(image.pack5[0]);
    if (doors?.kind !== 'mythwrought-pack2-overlay' || doors.version !== 1 || doors.seed !== seed ||
        details?.seed !== seed || furniture?.seed !== seed) return null;
    manualFormat ??= details.format;
    pack5Format ??= furniture.format;
    if (details.format !== manualFormat || furniture.format !== pack5Format) return null;
    for (const row of doors.cells) pack2.push(row);
    for (const row of details.entries) manual.push(row);
    for (const row of furniture.entries) pack5.push(row);
  }
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator), { authoredTerrain });
  const world = new Pack2LiveWorld(base, pack2);
  const manual14 = createManual14Layer(world);
  manual14.restore({ format: manualFormat, seed, entries: manual });
  world.manual14Layer = manual14;
  world.manual14Collision = manual14.collision;
  const furnishings = createPack5ConstructionLayer(world);
  furnishings.restore({ format: pack5Format, seed, entries: pack5 });
  world.pack5Layer = furnishings;
  world.pack5Collision = furnishings.collidesPack5;
  return { world, manual14: manual14.snapshot(), pack5: furnishings.snapshot() };
}
