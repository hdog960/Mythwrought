import { createManual14SavedBridge, MANUAL14_STORAGE_PREFIX } from '../builder-assets/manual14-layer.mjs';
import { createPack3LiveBridge, pack3OverlayKey } from '../builder-assets/pack3-live.mjs';
import { isAetherwildsRelicGenerator, isGeneratedDungeonGenerator, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR } from '../environment-ground.mjs';
import { createPack5ConstructionLayer } from '../pack5-integration/construction-layer.mjs';
import { loadPack5SidecarSafe, pack5SidecarKey } from '../pack5-integration/sidecar-storage.mjs';
import { Pack2LiveWorld } from '../pack2-world.mjs';
import { isPack2LiveId } from '../pack2-integration.mjs';
import { waterCell } from '../block-packs/pack-2/water.mjs';
import { markMobSourceMutation } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { candidateForRegion } from './foundation.mjs';
import { buildDungeonGeometry } from './geometry.mjs';
import { furnishDungeon } from './interior.mjs';
import { buildGraph, graphStateBinding } from './graph.mjs';
import { retractCatalog } from './retracting-stairs.mjs';
import { floodCatalog } from './final-traps.mjs';
import { mimicBridgeCatalog, platformCatalog } from './platforms-mimic-bridges.mjs';
import { deceptionCatalog } from './deceptions.mjs';

const reviewedSites = new Map([
  [180, { region: [-1,0], graphDigest: 'fd1:ea34827bc9b99ae0',
    approach: [[389,-121,123], [389,-121,124]], connection: [390,-121,124], socket: [434,-121,124], offset: [2877,-86,-2267] }],
  [-743, { region: [-1,-1], graphDigest: 'fd1:5023b94cfabe1726',
    approach: [[-112,-149,375]], connection: [-111,-149,375], socket: [-67,-149,375], offset: [2252,-82,1981] }],
]);

class ForgottenDepthsTerrain extends Pack2LiveWorld {
  #readTerrain;
  #protectedCell;
  #constructionCell;
  #floodWater = new Set();
  #platformBlocks = new Map();
  #reservedTerrainCells = new Set();

  constructor(world, readTerrain, protectedCell, constructionCell, source, layout) {
    super(world.base, world.pack2Snapshot().cells);
    this.#readTerrain = readTerrain;
    this.#protectedCell = protectedCell;
    this.#constructionCell = constructionCell;
    this.forgottenDepthsSource = source;
    this.forgottenDepthsLayout = layout;
  }

  get(x, y, z) {
    const authored = this.#readTerrain(x, y, z);
    if (authored === undefined) return super.get(x, y, z);
    const key = worldKey(x, y, z);
    if (this.#platformBlocks.has(key)) return BLOCK.STONE;
    if (this.#floodWater.has(key) || this.edits.has(key)) return super.get(x, y, z);
    return authored;
  }

  ownsForgottenDepthsCell(x, y, z) {
    const key = worldKey(x, y, z);
    return this.#floodWater.has(key) || this.#platformBlocks.has(key) ||
      this.#reservedTerrainCells.has(key) || this.#protectedCell(x, y, z);
  }

  ownsForgottenDepthsConstructionCell(x, y, z) {
    return this.#readTerrain(x, y, z) !== undefined || this.ownsForgottenDepthsCell(x, y, z);
  }

  platformOwnership(...cell) {
    if (this.#platformBlocks.has(worldKey(...cell))) return 'generated-platform';
    return this.floodOwnership(...cell) === 'unmodified-air' ? 'unmodified-air' : null;
  }

  reserveTerrainCells(cells) {
    const keys = cells.map(cell => worldKey(...cell));
    for (const key of keys) this.#reservedTerrainCells.add(key);
    return () => { for (const key of keys) this.#reservedTerrainCells.delete(key); };
  }

  projectPlatformCells(cells) {
    const requested = new Map(cells.map(cell => [worldKey(...cell), cell]));
    for (const cell of requested.values()) {
      if (!this.platformOwnership(...cell)) throw Error('Dungeon platform overlaps an existing edit');
    }
    const changed = [
      ...[...this.#platformBlocks].filter(([key]) => !requested.has(key)).map(([, cell]) => cell),
      ...[...requested].filter(([key]) => !this.#platformBlocks.has(key)).map(([, cell]) => cell),
    ];
    this.#platformBlocks = requested;
    if (changed.length) markMobSourceMutation(this);
    return changed;
  }

  pack2Snapshot() {
    const snapshot = super.pack2Snapshot();
    snapshot.cells = snapshot.cells.filter(row => !this.#floodWater.has(worldKey(row[0], row[1], row[2])));
    return snapshot;
  }

  floodOwnership(...cell) {
    const key = worldKey(...cell);
    if (this.#floodWater.has(key)) return 'generated-flood';
    return this.get(...cell) === BLOCK.AIR && !this.edits.has(key) && !this.getPack2State(...cell) ? 'unmodified-air' : null;
  }

  projectFloodCells(cells) {
    const requested = new Map(cells.map(cell => [worldKey(...cell), cell]));
    for (const cell of requested.values()) {
      if (!this.floodOwnership(...cell)) throw Error('Dungeon flood overlaps an existing edit');
    }
    const changed = [];
    for (const key of this.#floodWater) {
      if (requested.has(key)) continue;
      const state = this.pack2Cells.get(key);
      this.pack2Cells.delete(key);
      this._updateWaterBucket(key, state, null);
      changed.push(key.split(',').map(Number));
    }
    for (const [key, cell] of requested) {
      if (this.#floodWater.has(key)) continue;
      const state = waterCell();
      this.pack2Cells.set(key, state);
      this._updateWaterBucket(key, null, state);
      changed.push(cell);
    }
    this.#floodWater = new Set(requested.keys());
    if (changed.length) markMobSourceMutation(this);
    return changed;
  }

  set(x, y, z, id, rotation = 0) {
    if (this.ownsForgottenDepthsCell(x, y, z)) return false;
    if (!this.#constructionCell(x, y, z)) return super.set(x, y, z, id, rotation);
    if (isPack2LiveId(id)) return false;
    const authored = this.#readTerrain(x, y, z), natural = this.base.naturalAndLandmarkBlock(x, y, z);
    if (id === BLOCK.AIR && authored === BLOCK.AIR) return super.set(x, y, z, natural);
    // The existing v41 save elides entries equal to the original rock.
    if (id === natural && id !== authored) return false;
    return super.set(x, y, z, id, rotation);
  }
}

function validatesConstruction(world, storage) {
  const { seed } = world, pack5 = pack5SidecarKey(seed);
  const hasPack3 = storage.getItem(pack3OverlayKey(seed)) !== null;
  const hasManual14 = storage.getItem(MANUAL14_STORAGE_PREFIX + seed) !== null;
  const hasPack5 = [pack5, pack5 + '.journal', pack5 + '.backup'].some(key => storage.getItem(key) !== null);
  if (!hasPack3 && !hasManual14 && !hasPack5) return true;

  // Use the native bounded readers to check every occupied cell and attachment.
  // A rejected Pack 5 journal may recover to an older image, so remember any
  // conflict encountered during recovery as well as the selected image.
  let overlaps = false;
  const probe = { seed, edits: world.edits,
    get: (...cell) => world.get(...cell), rotationAt: (...cell) => world.rotationAt(...cell),
    getPack2State: (...cell) => world.getPack2State(...cell),
    ownsForgottenDepthsConstructionCell(...cell) {
      const owned = world.ownsForgottenDepthsConstructionCell(...cell);
      overlaps ||= owned;
      return owned;
    },
  };
  const refuseWrite = () => { throw Error('Dungeon admission cannot change construction saves'); };
  const readOnly = { getItem: key => storage.getItem(key), setItem: refuseWrite, removeItem: refuseWrite };
  try {
    if (hasPack3 && createPack3LiveBridge(probe, readOnly).blocked) return false;
    if (hasManual14) {
      const saved = createManual14SavedBridge(probe, readOnly);
      if (saved.blocked) return false;
      probe.manual14Layer = saved.layer;
    }
    if (hasPack5) {
      const layer = createPack5ConstructionLayer(probe, { upperRebuild() {} });
      loadPack5SidecarSafe(readOnly, layer);
    }
    return !overlaps;
  } catch {
    return false;
  }
}

export function mountClosedV41Entrance(world, storage) {
  const seed = world?.seed, generated = world?.base?.generatedDungeonSite;
  const site = generated ?? reviewedSites.get(seed);
  const generator = world?.base?.generationProfile?.generator;
  if (!site || world.forgottenDepthsSource ||
      (generator !== WORLD_ASCENSION_LOWEST_STAIR_GENERATOR && !isAetherwildsRelicGenerator(generator))) return world;

  const candidate = candidateForRegion(seed, ...site.region);
  const graph = buildGraph(candidate);
  const [dx, dy, dz] = site.offset;
  const { minX, minY, minZ, maxX, maxY, maxZ } = candidate.bounds;
  const relocated = { ...candidate, x: candidate.x + dx, z: candidate.z + dz,
    bounds: { minX: minX + dx, minY: minY + dy, minZ: minZ + dz, maxX: maxX + dx, maxY: maxY + dy, maxZ: maxZ + dz } };
  const geometry = buildDungeonGeometry(relocated, graph);
  const socket = geometry.entrySocket.cell;
  if (graph.digest !== site.graphDigest || socket.some((cell, axis) => cell !== site.socket[axis]) ||
      !world.base.naturalUnderworldCutAt(...site.connection)) return world;

  const furnishing = furnishDungeon(geometry, { architectureVersion: 6 });
  const sourceVersion = generator === WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR ? 'fd-v48-generated-site-r1' :
    generated ? 'fd-v47-generated-site-r1' : 'fd-v41-relocated-candidate-r2';
  const binding = graphStateBinding(graph, {
    profile: generator, sourceVersion,
  });
  const retracts = retractCatalog(geometry, furnishing, binding);
  const floods = floodCatalog(geometry, furnishing, binding);
  const platforms = platformCatalog(geometry, furnishing, binding);
  const deceptions = deceptionCatalog(geometry, furnishing, binding);
  const ambushes = deceptions.filter(spec => spec.kind === 'ambush-door');
  const generatedMimics = isGeneratedDungeonGenerator(binding.identity.profile);
  const mimicBridges = mimicBridgeCatalog(geometry, furnishing, binding).filter(spec => generatedMimics ||
    graph.digest === 'fd1:5023b94cfabe1726' && spec.roomId === 'r1.26');
  const mimicChests = generatedMimics ? deceptions.filter(spec => spec.kind === 'mimic-chest') : [];
  const ambushesById = new Map(ambushes.map(spec => [spec.id, spec]));
  const ambushesByCell = new Map(ambushes.flatMap(spec => spec.door.map(cell => [worldKey(...cell), spec])));
  const platformsById = new Map(platforms.map(spec => [spec.id, spec]));
  const floodsById = new Map(floods.map(spec => [spec.id, spec]));
  const retractions = new Map(retracts.map(spec => [spec.id, spec]));
  let interior = furnishing.view(), opened = new Set();
  let openAlcoves = new Set();
  let collapsed = new Set(), clearedDeck = new Map(), retracted = new Set(), clearedSteps = new Map();
  const walkways = new Map(furnishing.walkways.map(spec => [spec.id, spec]));
  const gatesByCell = new Map(furnishing.gates.flatMap(gate => gate.cells.map(cell => [cell.join(','), gate])));
  const [caveX, level, row] = site.connection;
  const socketX = socket[0];
  function terrain(x, y, z) {
    if (x > caveX && x <= socketX && y >= level && y <= level + 2 &&
        Math.abs(z - row) <= (x >= socketX - 3 ? 1 : 0)) return BLOCK.AIR;
    if (clearedDeck.get(y)?.has(x + ',' + z) || clearedSteps.get(y)?.has(x + ',' + z)) return BLOCK.AIR;
    if (openAlcoves.size && openAlcoves.has(ambushesByCell.get(worldKey(x, y, z))?.id)) return BLOCK.AIR;
    return interior.materialAt(x, y, z) ?? undefined;
  }
  const mechanismCells = new Set([
    ...gatesByCell.keys(),
    ...[...furnishing.walkways, ...furnishing.falseFloors].flatMap(spec => spec.deck.map(cell => worldKey(...cell))),
    ...furnishing.pits.flatMap(spec => spec.bridge.map(cell => worldKey(...cell))),
    ...furnishing.ambushes.flatMap(spec => spec.door.map(cell => worldKey(...cell))),
  ]);
  const contains = (bounds, x, y, z) => x >= bounds.x0 && x <= bounds.x1 && y >= bounds.y0 &&
    y <= bounds.y1 && z >= bounds.z0 && z <= bounds.z1;
  function constructionCell(x, y, z) {
    return interior.edit(x, y, z, 'place') === 'delegate' && !mechanismCells.has(worldKey(x, y, z)) &&
      !geometry.stairs.some(stair => contains(stair.outer, x, y, z)) &&
      geometry.rooms.some(room => contains(room.inner, x, y, z));
  }
  function protectedCell(x, y, z) {
    // Preserve the original connector and all authored noneditable cells.
    return x > caveX && x <= socketX && y >= level - 1 && y <= level + 3 &&
      Math.abs(z - row) <= (x >= socketX - 3 ? 2 : 1) || terrain(x, y, z) !== undefined && !constructionCell(x, y, z);
  }
  for (const key of world.edits.keys()) {
    if (protectedCell(...key.split(',').map(Number))) return world;
  }
  for (const key of world.pack2Cells.keys()) {
    const cell = key.split(',').map(Number);
    if (terrain(...cell) !== undefined || protectedCell(...cell)) return world;
  }
  const entrance = geometry.rooms.find(room => room.id === graph.entrance);
  const hub = geometry.rooms.find(room => room.floor === 0 && room.role === 'hub');
  const connected = new Map(geometry.rooms.map(room => [room.id, []]));
  for (const edge of [...geometry.corridors, ...geometry.stairs]) {
    connected.get(edge.a).push(edge);
    connected.get(edge.b).push(edge);
  }
  const layout = Object.freeze({
    graph, geometry, furnishing, binding, retracts, floods, platforms, ambushes, mimicBridges, mimicChests,
    nativeApproach: Object.freeze([...site.approach, site.connection].map(cell => Object.freeze([...cell]))),
    ambushAt(cell) {
      const spec = cell && ambushesByCell.get(worldKey(...cell));
      return spec && !openAlcoves.has(spec.id) ? spec : null;
    },
    readAmbushDoor(spec, ...cell) {
      const key = worldKey(...cell);
      if (ambushesByCell.get(key) !== spec || mounted.edits.has(key)) return null;
      const block = mounted.get(...cell);
      if (openAlcoves.has(spec.id)) return block === BLOCK.AIR ? 'unmodified-air' : null;
      return block !== BLOCK.AIR && block === interior.materialAt(...cell) ? 'generated-ambush-door' : null;
    },
    projectAmbushDoors(ids) {
      const next = new Set(ids);
      if (ids.some(id => !ambushesById.has(id))) throw Error('Unknown Forgotten Depths alcove door');
      const changed = ambushes.filter(spec => openAlcoves.has(spec.id) !== next.has(spec.id));
      openAlcoves = next;
      if (changed.length) markMobSourceMutation(mounted);
      return changed.flatMap(spec => spec.door);
    },
    projectPlatforms(stations) {
      const cells = stations.flatMap(({ id, index }) => {
        const station = platformsById.get(id)?.stations[index];
        if (!station) throw Error('Unknown Forgotten Depths platform station');
        return station;
      });
      return mounted.projectPlatformCells(cells);
    },
    projectFloods(ids) {
      const cells = ids.flatMap(id => {
        const spec = floodsById.get(id);
        if (!spec) throw Error('Unknown Forgotten Depths basin');
        return spec.cells;
      });
      return mounted.projectFloodCells(cells);
    },
    readRetractingCell(spec, x, y, z) {
      if (retractions.get(spec.id) !== spec || mounted.edits.has(worldKey(x, y, z)) ||
          !spec.cells.some(([a,b,c]) => x === a && y === b && z === c)) return null;
      const block = mounted.get(x, y, z);
      if (retracted.has(spec.id)) return block === BLOCK.AIR ? 'unmodified-air' : null;
      return block !== BLOCK.AIR && block === interior.materialAt(x, y, z) ? 'generated-step' : null;
    },
    projectRetractions(ids) {
      const next = new Set(ids), cells = new Map();
      for (const id of next) {
        const spec = retractions.get(id);
        if (!spec) throw Error('Unknown Forgotten Depths retracting staircase');
        for (const [x,y,z] of spec.cells) {
          if (!cells.has(y)) cells.set(y, new Set());
          cells.get(y).add(x + ',' + z);
        }
      }
      const changed = retracts.filter(spec => retracted.has(spec.id) !== next.has(spec.id));
      if (!changed.length) return [];
      retracted = next;
      clearedSteps = cells;
      return changed.flatMap(spec => spec.cells);
    },
    readWithDoors(ids) {
      const planned = furnishing.view(ids);
      return (x, y, z) => planned.materialAt(x, y, z) ?? mounted.get(x, y, z);
    },
    walkways: furnishing.walkways,
    readWalkwayCell(spec, x, y, z) {
      if (walkways.get(spec.id) !== spec ||
          !spec.deck.some(([a, b, c]) => x === a && y === b && z === c)) return null;
      const block = mounted.get(x, y, z);
      if (collapsed.has(spec.id)) return block === BLOCK.AIR ? 'unmodified-air' : null;
      return block !== BLOCK.AIR && block === interior.materialAt(x, y, z) ? 'generated-deck' : null;
    },
    projectWalkways(ids) {
      const next = new Set(ids), cells = new Map();
      for (const id of next) {
        const spec = walkways.get(id);
        if (!spec) throw Error('Unknown Forgotten Depths walkway');
        for (const [x, y, z] of spec.deck) {
          if (!cells.has(y)) cells.set(y, new Set());
          cells.get(y).add(x + ',' + z);
        }
      }
      const changed = [...walkways.values()].filter(spec => collapsed.has(spec.id) !== next.has(spec.id));
      if (!changed.length) return [];
      collapsed = next;
      clearedDeck = cells;
      return changed.flatMap(spec => spec.deck);
    },
    gateAt(cell) {
      const gate = cell && gatesByCell.get(cell.join(','));
      return gate && !opened.has(gate.id) ? gate : null;
    },
    projectOpenDoors(ids) {
      const next = new Set(ids);
      const changed = furnishing.gates.filter(gate => opened.has(gate.id) !== next.has(gate.id));
      if (!changed.length) return [];
      interior = furnishing.view(ids);
      opened = next;
      return changed.flatMap(gate => gate.cells);
    },
    routeAt(position, from) {
      if (!position) return null;
      const { x, feet, z, onGround } = position;
      const cx = Math.floor(x), cy = Math.floor(feet + .001), cz = Math.floor(z);
      if (from === null) {
        if (onGround && cx > caveX && cx <= socketX && cz === row && Math.abs(feet - level) < .025 &&
            !collides(mounted, x, level, z) && collides(mounted, x, level - .025, z))
          return { id: null, destination: graph.entrance, cell: [cx, level, cz] };
        return null;
      }
      const edge = connected.get(from)?.find(edge => {
        if (edge.kind === 'stair') {
          const bounds = edge.outer;
          return cx >= bounds.x0 && cx <= bounds.x1 && cz >= bounds.z0 && cz <= bounds.z1 &&
            feet > edge.y + 1.1 && feet < edge.y + 12.9 && mounted.get(cx, cy, cz) === BLOCK.AIR;
        }
        const bounds = edge.inner, midX = (bounds.x0 + bounds.x1 + 1) / 2, midZ = (bounds.z0 + bounds.z1 + 1) / 2;
        return onGround && Math.abs(feet - bounds.y0) < .025 && cx >= bounds.x0 && cx <= bounds.x1 &&
          cz >= bounds.z0 && cz <= bounds.z1 && Math.abs(edge.axis === 'x' ? x - midX : z - midZ) <= .85 &&
          mounted.get(cx, cy, cz) === BLOCK.AIR;
      });
      return edge ? { id: edge.id, destination: edge.a === from ? edge.b : edge.a, cell: [cx, cy, cz] } : null;
    },
    roomAt(position) {
      if (position?.onGround !== true) return null;
      const { x, feet, z } = position;
      const plane = Math.round(feet);
      const supportedFeet = Math.abs(feet - plane) < .001 ? plane : feet;
      const cx = Math.floor(x), cy = Math.floor(supportedFeet), cz = Math.floor(z);
      const room = geometry.rooms.find(({ inner }) => cx >= inner.x0 && cx <= inner.x1 &&
        cy >= inner.y0 && cy <= inner.y1 && cz >= inner.z0 && cz <= inner.z1);
      if (!room || interior.materialAt(cx, cy, cz) !== BLOCK.AIR || collides(mounted, x, supportedFeet, z) ||
          !collides(mounted, x, supportedFeet - .025, z)) return null;
      return { id: room.id, cell: [cx, cy, cz] };
    },
  });
  const mounted = new ForgottenDepthsTerrain(world, terrain, protectedCell, constructionCell, Object.freeze({
    id: candidate.id, graph: graph.digest, entrance: Object.freeze([entrance.x, entrance.y + 1, entrance.z]),
    hub: Object.freeze([hub.x, hub.y + 1, hub.z]), socket, theme: furnishing.theme.id,
    architecture: furnishing.architectureVersion, closedGates: furnishing.gates.length,
  }), layout);
  return validatesConstruction(mounted, storage) ? mounted : world;
}
