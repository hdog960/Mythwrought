import { createManual14Layer } from '../builder-assets/manual14-layer.mjs';
import { prepareManual14LegacyPages } from '../builder-assets/manual14-expanded-documents.mjs';
import { openManual14ExpandedStore, prepareManual14Expansion } from '../builder-assets/manual14-expanded-store.mjs';
import { meshManual14Chunk } from '../builder-assets/manual14-mesh.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../manual-biomes/m2-runtime-bridge.mjs';
import { FourRegionWorld, fourRegionProfile } from '../manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../pack2-world.mjs';
import { createPack5ConstructionLayer } from '../pack5-integration/construction-layer.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../persistence.mjs';
import { openManual14ConstructionWorldStorage } from './manual14-construction-world-storage.mjs';
import { draftVillagePlacementStorage, readVillagePlacementSave, villagePlacementSaveKeys } from './placement-save-repair.mjs';
import { readReviewedAuthoredStage } from './reviewed-authored-terrain.mjs';
import { mountSettlementConstruction } from './settlement-materializer.mjs';

const expandedOwners = Object.freeze({ includePack3: true, includeConstructionFence: true });

function validateExpandedSections(store, layers) {
  for (const section of store.view.directory.keys()) {
    meshManual14Chunk(layers.manual14.layer, ...section.split(',').map(Number));
  }
  return layers.validateUpperFurnishings();
}

function openExpandedWorldPort(storage, authoredTerrain, image, hasWriteAuthority) {
  const { seed, generator } = authoredTerrain;
  return openManual14ConstructionWorldStorage(storage, {
    seed, generator, constructionFence: image.constructionFence[0], manual14: image.manual14, hasWriteAuthority,
  });
}

export async function openReviewedAuthoredExpandedWorld(storage, authoredTerrain) {
  const { seed, generator } = authoredTerrain;
  const image = readVillagePlacementSave(storage, seed, expandedOwners);
  const worldPort = openExpandedWorldPort(storage, authoredTerrain, image);
  if (worldPort.getItem(authoredTerrainSlotKey(seed)) !== authoredTerrainSlotRecord(authoredTerrain)) return null;
  const store = await openManual14ExpandedStore(storage, { seed, generator });
  if (store.state !== 'current') return null;
  const result = openM2World(worldPort, planM2WorldChoice(String(seed)), { authoredTerrain });
  if (result.source !== 'primary') return null;
  const layers = mountSettlementConstruction(result.world, worldPort, {
    includePack3: true, allowCompactPack1: true, expandedManual14Store: store,
  });
  const upperSections = validateExpandedSections(store, layers);
  return { world: result.world, layers, upperSections, image };
}

function mergeLegacyPages(images, scope) {
  const pages = new Map();
  for (const image of images) for (const page of prepareManual14LegacyPages(image.manual14[0], scope)) {
    const changes = pages.get(page.key) ?? [];
    for (const change of page.changes) changes.push(change);
    pages.set(page.key, changes);
  }
  return [...pages].map(([key, changes]) => ({ key, changes }));
}

async function prepareExpandedConstruction(world, authoredTerrain, images, pack5, before, isCurrent) {
  const { seed, generator } = authoredTerrain;
  const scope = { seed, generator };
  const storage = draftVillagePlacementStorage(seed, before);
  const keys = villagePlacementSaveKeys(seed, expandedOwners);
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  storage.setItem(keys.constructionFence[0], descriptor);
  const expansion = await prepareManual14Expansion(storage, { ...scope, legacyAuthoredTerrain: descriptor });
  if (!isCurrent()) return null;
  for (const name of ['fence', 'previousGood', 'primary']) {
    storage.setItem(expansion.keys[name], expansion.staged[name]);
  }
  const store = await openManual14ExpandedStore(storage, { ...scope, hasWriteAuthority: isCurrent });
  if (store.state !== 'current') return null;
  const next = await store.prepare({ sources: [], pages: mergeLegacyPages(images, scope) });
  if (!store.publish(next).ok) return null;
  const pack3 = images.flatMap(image => image.pack3?.[0] ? [image.pack3[0]] : []);
  // The first reviewed expansion can carry one authenticated Pack 3 owner unchanged.
  if (pack3.length > 1) return null;
  if (pack3.length === 1) storage.setItem(keys.pack3[0], pack3[0]);
  storage.setItem(keys.pack5[0], JSON.stringify(pack5));
  const worldPort = openExpandedWorldPort(storage, authoredTerrain,
    readVillagePlacementSave(storage, seed, expandedOwners), isCurrent);
  const layers = mountSettlementConstruction(world, worldPort, {
    includePack3: true, allowCompactPack1: true, expandedManual14Store: store,
  });
  if (pack3.length === 1 && layers.pack3.runtime.serialize() !== pack3[0]) return null;
  const upperSections = validateExpandedSections(store, layers);
  layers.pack5.save();
  if (!saveM2World(worldPort, world, { select: false }).ok || !isCurrent()) return null;
  const expandedSave = readVillagePlacementSave(storage, seed, expandedOwners);
  for (const records of Object.values(expandedSave)) Object.freeze(records);
  return { world, expandedSave: Object.freeze(expandedSave), upperSections };
}

// Construct a fresh native draft. The material owners check every cell and
// support before the caller can use the combined physical snapshots.
export async function prepareReviewedAuthoredConstruction(authoredTerrain, sources, { expandedBefore, isCurrent } = {}) {
  if (!authoredTerrain || !Array.isArray(sources) || sources.length !== authoredTerrain.sites?.length) return null;
  if (expandedBefore && (typeof isCurrent !== 'function' || !isCurrent())) return null;
  const { seed, generator, sites } = authoredTerrain;
  const bySite = new Map(sources.map(source => [source?.site, source]));
  const images = [];
  for (const { site, sha256 } of sites) {
    const source = bySite.get(site);
    const stage = await readReviewedAuthoredStage({ seed, generator, site, record: source?.record, sha256 });
    const extension = authoredTerrain.version === 2 && source?.extensionPins?.at(-1);
    if (!stage || !(extension ? stage.extension === extension.extension && sha256 === extension.sha256 : stage.road?.length) ||
        !expandedBefore && Object.hasOwn(stage.staged, 'pack3')) return null;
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
  if (expandedBefore) return prepareExpandedConstruction(world, authoredTerrain, images, {
    format: pack5Format, seed, entries: pack5,
  }, expandedBefore, isCurrent);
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
