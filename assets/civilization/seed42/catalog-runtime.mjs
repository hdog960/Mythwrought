// Generated from Mythwrought Builder adcdef7351e4c18a0129c50624cad4f7889e828b by pack-reviewed-city.mjs.

// src/building-pool/unified/placement.mjs
import { physicalCellY } from "../../../src/world-height.mjs";
var QUARTER_TURNS = [0, 1, 2, 3];
var FACINGS = ["north", "east", "south", "west"];
var integer = Number.isSafeInteger;
var nonnegative = (value) => integer(value) && value >= 0;
function oriented(x, z, width, depth, turns) {
  switch (turns) {
    case 1:
      return [depth - 1 - z, x];
    case 2:
      return [width - 1 - x, depth - 1 - z];
    case 3:
      return [z, width - 1 - x];
    default:
      return [x, z];
  }
}
function createPlacementContract(source) {
  const {
    canonicalId,
    sourceVersion,
    dimensions,
    foundations,
    entrances,
    orientations,
    setbacks,
    maxFoundationDepth,
    maxFoundationCells,
    maxSurfaceRise,
    surfaceKinds
  } = source;
  const [width, height, depth] = dimensions ?? [];
  const validLocalXZ = (x, z) => nonnegative(x) && x < width && nonnegative(z) && z < depth;
  if (!canonicalId || !sourceVersion || dimensions?.length !== 3 || ![width, height, depth].every((value) => integer(value) && value > 0) || !Array.isArray(foundations) || !foundations.length || !Array.isArray(entrances) || !entrances.length || !Array.isArray(orientations) || !orientations.length || orientations.some((value) => !QUARTER_TURNS.includes(value)) || !Array.isArray(surfaceKinds) || !surfaceKinds.length || surfaceKinds.some((value) => typeof value !== "string" || !value) || ![setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise].every(nonnegative)) {
    throw new TypeError("Invalid building placement contract");
  }
  const columns = /* @__PURE__ */ new Set();
  const supports = foundations.map(([x, z]) => {
    const key2 = `${x},${z}`;
    if (!validLocalXZ(x, z) || columns.has(key2)) throw new TypeError("Invalid foundation contact");
    columns.add(key2);
    return Object.freeze([x, z]);
  });
  const portals = entrances.map(({ at, facing, road }) => {
    const [x, y, z] = at ?? [];
    if (!validLocalXZ(x, z) || !nonnegative(y) || y >= height || !FACINGS.includes(facing) || typeof road !== "boolean") {
      throw new TypeError("Invalid entrance or road anchor");
    }
    return Object.freeze({ at: Object.freeze([x, y, z]), facing, road });
  });
  return Object.freeze({
    canonicalId,
    sourceVersion,
    dimensions: Object.freeze([width, height, depth]),
    foundations: Object.freeze(supports),
    entrances: Object.freeze(portals),
    orientations: Object.freeze([...new Set(orientations)].sort()),
    surfaceKinds: Object.freeze([...new Set(surfaceKinds)]),
    setbacks,
    maxFoundationDepth,
    maxFoundationCells,
    maxSurfaceRise
  });
}
function planBuildingPlacement(contract, { origin, turns }, world) {
  const [x, baseY, z] = origin ?? [];
  if (![x, baseY, z].every(integer) || !contract.orientations.includes(turns)) {
    throw new TypeError("Invalid placement origin or orientation");
  }
  const [width, height, depth] = contract.dimensions;
  const sideways = turns % 2 === 1;
  const [orientedWidth, orientedDepth] = sideways ? [depth, width] : [width, depth];
  const margin = contract.setbacks;
  const bounds = {
    min: [x - margin, baseY, z - margin],
    max: [x + orientedWidth + margin, baseY + height, z + orientedDepth + margin]
  };
  const reject = (reason) => ({ ok: false, reason });
  if (![...bounds.min, ...bounds.max].every(integer) || !physicalCellY(baseY) || !physicalCellY(bounds.max[1] - 1)) return reject("physical-bounds");
  if (world.isClear(bounds) !== true) return reject("clearance");
  let minHeight = Infinity;
  let maxHeight = -Infinity;
  let foundationCells = 0;
  const foundation = [];
  for (const [localX, localZ] of contract.foundations) {
    const [dx, dz] = oriented(localX, localZ, width, depth, turns);
    const cx = x + dx;
    const cz = z + dz;
    const surface = world.surfaceAt(cx, cz);
    if (!surface || !contract.surfaceKinds.includes(surface.kind) || !physicalCellY(surface.topY) || surface.bearing !== true) return reject("surface");
    const gap = baseY - surface.topY - 1;
    if (gap < 0 || gap > contract.maxFoundationDepth) return reject("foundation-depth");
    minHeight = Math.min(minHeight, surface.topY);
    maxHeight = Math.max(maxHeight, surface.topY);
    if (maxHeight - minHeight > contract.maxSurfaceRise) return reject("surface-rise");
    foundationCells += gap;
    if (foundationCells > contract.maxFoundationCells) return reject("foundation-budget");
    if (gap > 0) {
      const bottom = surface.topY + 1;
      if (world.isClear({ min: [cx, bottom, cz], max: [cx + 1, baseY, cz + 1] }) !== true) {
        return reject("foundation-clearance");
      }
      foundation.push({ x: cx, z: cz, fromY: bottom, toYExclusive: baseY });
    }
  }
  const entrances = [];
  for (const entrance of contract.entrances) {
    const [localX, localY, localZ] = entrance.at;
    const [dx, dz] = oriented(localX, localZ, width, depth, turns);
    const facing = FACINGS[(FACINGS.indexOf(entrance.facing) + turns) % 4];
    const anchor = { at: [x + dx, baseY + localY, z + dz], facing, road: entrance.road };
    if (world.canUseEntrance(anchor) !== true) return reject("entrance");
    if (anchor.road && world.canConnectRoad(anchor) !== true) return reject("road");
    entrances.push(anchor);
  }
  return {
    ok: true,
    canonicalId: contract.canonicalId,
    sourceVersion: contract.sourceVersion,
    origin: [x, baseY, z],
    turns,
    bounds,
    foundation,
    foundationCells,
    entrances
  };
}

// src/building-pool/unified/placement-source.mjs
function describePlacementSource(blueprint, allocation) {
  const baseFootprint = [];
  const foundations = [];
  const baseY = blueprint.envelope?.y ?? 0;
  function addBaseCell([x, y, z], role) {
    if (y !== baseY) return;
    const point = [x, z];
    baseFootprint.push(point);
    if (role === "foundation") foundations.push(point);
  }
  for (const group of blueprint.modules ?? []) {
    for (const cell of group.cells) addBaseCell(cell, group.role);
  }
  for (const cell of blueprint.placements ?? blueprint.voxels ?? blueprint.cells ?? []) {
    addBaseCell(cell.at ?? [cell.x, cell.y, cell.z], cell.role ?? cell.kind);
  }
  const openings = blueprint.portals ? blueprint.portals.filter((portal) => portal.from === "outside" && portal.passable !== false) : (blueprint.openings ?? []).filter((opening) => allocation === "roadmap-3b" || (opening.kind ?? opening.type) === "entrance");
  const entrances = openings.map((opening) => ({
    at: opening.at ? [...opening.at] : [opening.x, opening.y, opening.z],
    facing: opening.facing ?? null,
    width: opening.width ?? null,
    height: opening.height ?? opening.clearHeightCells ?? null,
    ...opening.id ? { id: opening.id } : {}
  }));
  return {
    baseFootprint,
    foundations,
    entrances,
    navigation: blueprint.navigation ?? blueprint.circulation ?? (blueprint.walkable ? { walkable: blueprint.walkable, portals: blueprint.portals } : null),
    clearance: blueprint.clearances ?? null,
    terrain: blueprint.worldPlacement ?? blueprint.worldRegistration ?? null
  };
}

// src/building-pool/unified/catalog.mjs
var OWNERSHIP_SCHEMA = "mythwrought.unified-building-ownership.v1";
var SETTLEMENTS = /* @__PURE__ */ new Set(["village", "town", "city"]);
var GIT_BLOB = /^[a-f0-9]{40}$/;
var GEOMETRY_VERSION = /^[a-f0-9]{64}$/;
var CATALOG_DATA = new URL("../../../docs/building-pool/unified/", import.meta.url);
var REQUIRED_RECEIPTS = ["structural", "functional", "visual", "placement", "approval"];
function slotParts(slot) {
  const [allocation, category, biome, size, version] = slot.split("/");
  return { allocation, category, biome, size, variant: Number(version) };
}
function indexById(records, label) {
  const index = /* @__PURE__ */ new Map();
  for (const row of records) {
    if (!row.canonicalId || index.has(row.canonicalId)) {
      throw new TypeError(`Invalid or duplicate ${label} identity ${row.canonicalId}`);
    }
    index.set(row.canonicalId, row);
  }
  return index;
}
function qualify(entry, admission) {
  if (!admission) return { settlements: Object.freeze([]), placement: null };
  const settlements = new Set(admission.settlements);
  if (!entry.sourceVersion || admission.sourceVersion !== entry.sourceVersion || admission.placement?.sourceVersion !== entry.sourceVersion || admission.placement?.canonicalId !== entry.canonicalId || !entry.dimensions?.every((size, axis) => size === admission.placement.dimensions?.[axis]) || !settlements.size || [...settlements].some((kind) => !SETTLEMENTS.has(kind)) || REQUIRED_RECEIPTS.some((gate) => typeof admission.receipts?.[gate] !== "string" || !admission.receipts[gate].trim())) {
    throw new TypeError(`Admission evidence is incomplete or stale for ${entry.canonicalId}`);
  }
  return {
    settlements: Object.freeze([...settlements].sort()),
    placement: createPlacementContract(admission.placement)
  };
}
function createBuildingCatalog(ledger, {
  sources = [],
  admissions = [],
  loadSource,
  readFixtureCandidates,
  maxConcurrentLoads = 2
} = {}) {
  if (ledger.schema !== OWNERSHIP_SCHEMA || !Array.isArray(ledger.rows) || !Number.isSafeInteger(maxConcurrentLoads) || maxConcurrentLoads < 1 || sources.length && typeof loadSource !== "function") {
    throw new TypeError("Invalid building catalog input");
  }
  const sourceById = indexById(sources.map((source) => {
    if (!GIT_BLOB.test(source.sourceBlob ?? "") || !GEOMETRY_VERSION.test(source.version ?? "") || !Array.isArray(source.dimensions) || source.dimensions.length !== 3 || !source.dimensions.every((value) => Number.isSafeInteger(value) && value > 0)) {
      throw new TypeError(`Invalid geometry metadata for ${source.canonicalId}`);
    }
    return Object.freeze({
      ...source,
      dimensions: Object.freeze([...source.dimensions]),
      ...source.sourceArguments ? { sourceArguments: Object.freeze([...source.sourceArguments]) } : {}
    });
  }), "source");
  const admissionById = indexById(admissions, "admission");
  const entries = /* @__PURE__ */ new Map();
  const aliases = /* @__PURE__ */ new Map();
  const byBiome = /* @__PURE__ */ new Map();
  const active = /* @__PURE__ */ new Map();
  let fixtureCandidates;
  for (const [slot, canonicalId, predecessorBuilder, disposition, evidence, pointer, historicalIds] of ledger.rows) {
    const source = sourceById.get(canonicalId);
    const evidencePath = source?.evidencePath ?? source?.sourcePath;
    const evidenceBlob = source?.evidenceBlob ?? source?.sourceBlob;
    if (entries.has(canonicalId) || source && (source.slot !== slot || evidencePath !== pointer?.[0] || pointer[1] && evidenceBlob !== pointer[1] || !["source-reported", "provisional"].includes(disposition))) {
      throw new TypeError(`Catalog identity or source conflict at ${slot}`);
    }
    const classification = slotParts(slot);
    const entry = {
      canonicalId,
      ...classification,
      owner: ledger.owner,
      predecessorBuilder,
      disposition,
      evidence: Object.freeze([...evidence]),
      name: source?.title ?? null,
      dimensions: source?.dimensions ? Object.freeze([...source.dimensions]) : null,
      sourceVersion: source?.version ?? null
    };
    const admission = admissionById.get(canonicalId);
    if (admission && ["array", "object"].includes(source?.sourceSelection)) {
      throw new TypeError(`Eager geometry export requires a bounded adapter for ${canonicalId}`);
    }
    Object.assign(entry, qualify(entry, admission));
    entries.set(canonicalId, Object.freeze(entry));
    const sourceIds = new Set(historicalIds);
    if (source?.producerId && source.producerId !== canonicalId) sourceIds.add(source.producerId);
    for (const historicalId of sourceIds) {
      if (aliases.has(historicalId)) throw new TypeError(`Duplicate historical ID ${historicalId}`);
      aliases.set(historicalId, canonicalId);
    }
    if (!byBiome.has(entry.biome)) byBiome.set(entry.biome, []);
    byBiome.get(entry.biome).push(entry);
  }
  for (const id of [...sourceById.keys(), ...admissionById.keys()]) {
    if (!entries.has(id)) throw new TypeError(`Unknown catalog identity ${id}`);
  }
  for (const id of aliases.keys()) {
    if (entries.has(id)) throw new TypeError(`Historical ID overlaps a canonical identity ${id}`);
  }
  function get(id) {
    return entries.get(aliases.get(id) ?? id) ?? null;
  }
  function query({ biome, category, size, settlement } = {}) {
    if (settlement !== void 0 && !SETTLEMENTS.has(settlement)) {
      throw new RangeError(`Unknown settlement classification ${settlement}`);
    }
    const base = biome === void 0 ? entries.values() : byBiome.get(biome) ?? [];
    return [...base].filter((entry) => (category === void 0 || entry.category === category) && (size === void 0 || entry.size === size) && (settlement === void 0 || entry.settlements.includes(settlement)));
  }
  async function inspectBlueprint(id, version) {
    const entry = get(id);
    if (!entry?.sourceVersion || version !== void 0 && version !== entry.sourceVersion) return null;
    if (active.has(entry.canonicalId)) return active.get(entry.canonicalId);
    if (active.size >= maxConcurrentLoads) throw new RangeError("Building source load limit reached");
    const source = sourceById.get(entry.canonicalId);
    const pending = Promise.resolve().then(() => loadSource(source)).then((blueprint) => {
      if (blueprint?.id !== (source.producerId ?? entry.canonicalId)) {
        throw new TypeError(`Producer returned the wrong blueprint for ${entry.canonicalId}`);
      }
      return blueprint;
    }).finally(() => active.delete(entry.canonicalId));
    active.set(entry.canonicalId, pending);
    return pending;
  }
  async function inspectPlacementSource(id, version) {
    const entry = get(id);
    if (!entry?.sourceVersion || version !== void 0 && version !== entry.sourceVersion) return null;
    if (readFixtureCandidates && !fixtureCandidates) {
      fixtureCandidates = Promise.resolve().then(readFixtureCandidates).then((index) => {
        if (index.schema !== "mythwrought.unified-fixture-placement-candidates.v1") {
          throw new TypeError("Invalid building placement fixture index");
        }
        return indexById(index.rows, "placement fixture");
      }).catch((error) => {
        fixtureCandidates = void 0;
        throw error;
      });
    }
    const [blueprint, fixtures] = await Promise.all([
      inspectBlueprint(entry.canonicalId, entry.sourceVersion),
      fixtureCandidates
    ]);
    const fixture = fixtures?.get(entry.canonicalId);
    const matchingFixture = fixture?.sourceVersion === entry.sourceVersion ? fixture : null;
    return {
      entry,
      blueprint,
      ...describePlacementSource(blueprint, entry.allocation),
      fixture: matchingFixture ? structuredClone(matchingFixture) : null
    };
  }
  function loadBlueprint(id, { settlement, version } = {}) {
    if (!SETTLEMENTS.has(settlement)) throw new RangeError("A village, town or city classification is required");
    const entry = get(id);
    if (!entry?.settlements.includes(settlement)) return Promise.resolve(null);
    return inspectBlueprint(id, version);
  }
  function planPlacement(id, { settlement, version, origin, turns }, world) {
    if (!SETTLEMENTS.has(settlement)) throw new RangeError("A village, town or city classification is required");
    const entry = get(id);
    if (!entry?.settlements.includes(settlement) || version !== void 0 && version !== entry.sourceVersion) return null;
    return planBuildingPlacement(entry.placement, { origin, turns }, world);
  }
  return Object.freeze({ get, query, inspectBlueprint, inspectPlacementSource, loadBlueprint, planPlacement });
}

// src/building-pool/builder-b-hearths/session08-door-successors.mjs
import { isOriginalContinuousDoorJamb, isOriginalOpenStableBay, readOriginalStableDoorJamb } from "../../../src/civilization/legacy-stable-doors.mjs";

// src/building-pool/roadmap-1a/legacy-schema.mjs
var BIOMES = Object.freeze(["temperate", "desert", "snow", "enchanted-forest", "mountain"]);
var SIZES = Object.freeze(["small", "medium", "large"]);
var QUOTAS = Object.freeze({ house: 20, tavern: 5, inn: 5 });
var TARGET = BIOMES.length * SIZES.length * Object.values(QUOTAS).reduce((a, b) => a + b, 0);
var assert = (test, msg) => {
  if (!test) throw new Error(msg);
};
function blueprintId(category, biome, size, index) {
  assert(QUOTAS[category] && BIOMES.includes(biome) && SIZES.includes(size), "unknown blueprint classification");
  assert(Number.isInteger(index) && index >= 1 && index <= QUOTAS[category], "blueprint index outside category quota");
  return "r1:" + category + ":" + biome + ":" + size + ":" + String(index).padStart(3, "0");
}

// src/building-pool/roadmap-1a/m2-originals.mjs
var FULL = Object.freeze({ kind: "full-cell", bounds: [0, 0, 0, 1, 1, 1] });
var room = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var door = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var bed = (x, z, id) => ({ x, z, room: id, asset: "pack5:082", variant: "wanderer-quilt" });
var furnish = (x, z, id, asset = "pack4:059") => ({ x, z, room: id, asset });
var DESIGNS = Object.freeze([
  {
    category: "house",
    biome: "desert",
    size: "small",
    index: 2,
    title: "Windshade Terrace Dwelling",
    w: 16,
    d: 15,
    plan: "rear-sleeping-with-transverse-service-niche",
    roof: "terrace",
    skin: "pack5:080",
    roofAsset: "pack3:024",
    segments: [[2, 7, 13, 7], [10, 8, 10, 12]],
    entry: [8, 1, "living"],
    doors: [door(6, 7, "living", "sleeping"), door(10, 10, "sleeping", "pantry")],
    rooms: [room("living", 2, 2, 13, 6), room("sleeping", 2, 8, 9, 12), room("pantry", 11, 8, 13, 12)],
    windows: [[3, 1, "north"], [13, 1, "north"], [1, 5, "west"], [14, 10, "east"], [4, 13, "south"]],
    fixtures: [furnish(4, 4, "living"), furnish(11, 4, "living", "pack4:058"), bed(3, 9, "sleeping"), furnish(12, 11, "pantry", "pack4:057")],
    posts: [3, 12],
    detail: "shade-terrace-and-front-dune-posts"
  },
  {
    category: "house",
    biome: "snow",
    size: "medium",
    index: 4,
    title: "Frostpine Cross-Hall Residence",
    w: 20,
    d: 18,
    plan: "central-spine-with-opposed-sleeping-and-cooking-wings",
    roof: "steep",
    skin: "live:wood",
    roofAsset: "pack3:025",
    segments: [[7, 2, 7, 15], [12, 2, 12, 15], [8, 10, 11, 10]],
    entry: [9, 1, "spine"],
    doors: [door(7, 5, "spine", "sleeping"), door(12, 6, "spine", "kitchen"), door(10, 10, "spine", "library")],
    rooms: [room("spine", 8, 2, 11, 9), room("sleeping", 2, 2, 6, 15), room("kitchen", 13, 2, 17, 15), room("library", 8, 11, 11, 15)],
    windows: [[3, 1, "north"], [16, 1, "north"], [1, 8, "west"], [18, 9, "east"], [10, 16, "south"]],
    fixtures: [furnish(10, 4, "spine", "pack4:064"), bed(3, 11, "sleeping"), furnish(15, 11, "kitchen", "pack4:057"), furnish(9, 13, "library", "pack5:084")],
    posts: [4, 15],
    detail: "winter-break-porch-with-high-gable"
  },
  {
    category: "house",
    biome: "mountain",
    size: "large",
    index: 2,
    title: "Stonepass Open-Court Hall",
    w: 25,
    d: 22,
    plan: "front-hall-to-sun-court-with-two-service-wings",
    roof: "courtyard",
    skin: "pack1:006",
    roofAsset: "pack3:025",
    segments: [[2, 8, 22, 8], [8, 9, 8, 19], [16, 9, 16, 19], [2, 15, 7, 15], [17, 15, 22, 15]],
    entry: [12, 1, "hearth-hall"],
    doors: [door(12, 8, "hearth-hall", "court"), door(8, 13, "court", "sleeping"), door(16, 13, "court", "kitchen"), door(5, 15, "sleeping", "study"), door(20, 15, "kitchen", "store")],
    rooms: [room("hearth-hall", 2, 2, 22, 7), room("court", 9, 9, 15, 19), room("sleeping", 2, 9, 7, 14), room("study", 2, 16, 7, 19), room("kitchen", 17, 9, 22, 14), room("store", 17, 16, 22, 19)],
    windows: [[4, 1, "north"], [21, 1, "north"], [1, 11, "west"], [23, 12, "east"], [5, 20, "south"], [20, 20, "south"]],
    fixtures: [furnish(10, 4, "hearth-hall", "pack4:064"), furnish(14, 5, "hearth-hall"), bed(3, 11, "sleeping"), furnish(5, 18, "study", "pack5:084"), furnish(20, 11, "kitchen", "pack4:057"), furnish(20, 18, "store", "pack4:057")],
    courtyard: [10, 10, 14, 16],
    posts: [6, 18],
    detail: "mountain-courtyard-and-double-flank-rooms"
  },
  {
    category: "tavern",
    biome: "temperate",
    size: "small",
    index: 2,
    title: "Copper Kettle Wayside",
    w: 16,
    d: 16,
    plan: "offset-taproom-and-rear-service-lane",
    roof: "hip",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    segments: [[2, 9, 13, 9], [9, 10, 9, 13]],
    entry: [5, 1, "taproom"],
    doors: [door(4, 9, "taproom", "kitchen"), door(9, 11, "kitchen", "store")],
    rooms: [room("taproom", 2, 2, 13, 8), room("kitchen", 2, 10, 8, 13), room("store", 10, 10, 13, 13)],
    windows: [[3, 1, "north"], [12, 1, "north"], [1, 6, "west"], [14, 7, "east"], [3, 14, "south"]],
    fixtures: [furnish(7, 3, "taproom", "pack4:059"), furnish(11, 6, "taproom", "pack4:058"), furnish(5, 11, "kitchen", "pack4:064"), furnish(11, 12, "store", "pack4:057")],
    posts: [3, 10],
    detail: "asymmetric-porch-and-hipped-alewing"
  },
  {
    category: "tavern",
    biome: "enchanted-forest",
    size: "medium",
    index: 4,
    title: "Silverleaf Lantern Gallery",
    w: 21,
    d: 20,
    plan: "parallel-gallery-with-four-cross-hall-serving-bays",
    roof: "butterfly",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    segments: [[8, 2, 8, 17], [13, 2, 13, 17], [2, 10, 7, 10], [14, 10, 18, 10]],
    entry: [10, 1, "gallery"],
    doors: [door(8, 5, "gallery", "taproom"), door(13, 6, "gallery", "seating"), door(8, 14, "gallery", "kitchen"), door(13, 15, "gallery", "store")],
    rooms: [room("gallery", 9, 2, 12, 17), room("taproom", 2, 2, 7, 9), room("seating", 14, 2, 18, 9), room("kitchen", 2, 11, 7, 17), room("store", 14, 11, 18, 17)],
    windows: [[3, 1, "north"], [17, 1, "north"], [1, 6, "west"], [19, 7, "east"], [4, 18, "south"], [17, 18, "south"]],
    fixtures: [furnish(4, 4, "taproom", "pack4:059"), furnish(16, 5, "seating", "pack4:058"), furnish(4, 14, "kitchen", "pack4:064"), furnish(16, 15, "store", "pack4:057"), furnish(10, 9, "gallery", "pack4:059")],
    posts: [6, 14],
    detail: "lantern-arcade-with-inverted-butterfly-profile"
  },
  {
    category: "inn",
    biome: "desert",
    size: "medium",
    index: 1,
    title: "Oasis Caravan Court",
    w: 23,
    d: 20,
    plan: "front-desk-to-open-court-with-four-guest-bays",
    roof: "courtyard",
    skin: "pack5:080",
    roofAsset: "pack3:024",
    segments: [[2, 6, 20, 6], [8, 7, 8, 17], [14, 7, 14, 17], [2, 13, 7, 13], [15, 13, 20, 13]],
    entry: [11, 1, "reception"],
    doors: [door(11, 6, "reception", "court"), door(8, 10, "court", "west-front"), door(14, 10, "court", "east-front"), door(5, 13, "west-front", "west-rear"), door(18, 13, "east-front", "east-rear")],
    rooms: [room("reception", 2, 2, 20, 5), room("court", 9, 7, 13, 17), room("west-front", 2, 7, 7, 12), room("east-front", 15, 7, 20, 12), room("west-rear", 2, 14, 7, 17), room("east-rear", 15, 14, 20, 17)],
    windows: [[4, 1, "north"], [18, 1, "north"], [1, 9, "west"], [21, 9, "east"], [4, 18, "south"], [18, 18, "south"]],
    fixtures: [furnish(8, 4, "reception", "pack4:059"), furnish(14, 4, "reception", "pack4:058"), bed(3, 9, "west-front"), bed(17, 9, "east-front"), bed(3, 15, "west-rear"), bed(17, 15, "east-rear")],
    courtyard: [9, 8, 13, 12],
    posts: [5, 17],
    detail: "four-wings-around-open-sand-court"
  },
  {
    category: "inn",
    biome: "snow",
    size: "small",
    index: 1,
    title: "Frostgate Hearth Lodge",
    w: 18,
    d: 17,
    plan: "front-commons-leading-into-bent-guest-corridor",
    roof: "steep",
    skin: "live:wood",
    roofAsset: "pack3:025",
    segments: [[2, 7, 15, 7], [7, 8, 7, 14], [8, 11, 15, 11], [2, 11, 6, 11]],
    entry: [9, 1, "commons"],
    doors: [door(5, 7, "commons", "hall"), door(7, 10, "hall", "guest-front"), door(4, 11, "hall", "linen"), door(12, 11, "guest-front", "guest-back")],
    rooms: [room("commons", 2, 2, 15, 6), room("hall", 2, 8, 6, 10), room("linen", 2, 12, 6, 14), room("guest-front", 8, 8, 15, 10), room("guest-back", 8, 12, 15, 14)],
    windows: [[3, 1, "north"], [14, 1, "north"], [1, 5, "west"], [16, 9, "east"], [13, 15, "south"]],
    fixtures: [furnish(7, 4, "commons", "pack4:064"), furnish(10, 4, "commons", "pack4:059"), furnish(4, 13, "linen", "pack4:057"), bed(12, 8, "guest-front"), bed(14, 12, "guest-back")],
    posts: [3, 14],
    detail: "snowbreak-porch-and-bent-guest-access"
  },
  {
    category: "inn",
    biome: "mountain",
    size: "large",
    index: 1,
    title: "Ridgewarden Resthouse",
    w: 25,
    d: 22,
    plan: "deep-central-spine-with-four-lodging-wings-and-service-hall",
    roof: "sawtooth",
    skin: "pack1:006",
    roofAsset: "pack3:025",
    segments: [[9, 2, 9, 19], [15, 2, 15, 19], [2, 11, 8, 11], [16, 11, 22, 11], [10, 7, 14, 7]],
    entry: [12, 1, "reception"],
    doors: [door(12, 7, "reception", "spine"), door(9, 5, "reception", "west-front"), door(15, 5, "reception", "east-front"), door(9, 14, "spine", "west-back"), door(15, 15, "spine", "east-back")],
    rooms: [room("reception", 10, 2, 14, 6), room("spine", 10, 8, 14, 19), room("west-front", 2, 2, 8, 10), room("east-front", 16, 2, 22, 10), room("west-back", 2, 12, 8, 19), room("east-back", 16, 12, 22, 19)],
    windows: [[4, 1, "north"], [20, 1, "north"], [1, 6, "west"], [23, 6, "east"], [1, 16, "west"], [23, 16, "east"], [4, 20, "south"], [20, 20, "south"]],
    fixtures: [furnish(11, 4, "reception", "pack4:059"), furnish(13, 4, "reception", "pack4:058"), furnish(11, 11, "spine", "pack4:064"), bed(4, 6, "west-front"), bed(19, 6, "east-front"), bed(4, 16, "west-back"), bed(19, 16, "east-back")],
    posts: [5, 19],
    detail: "ridge-sawtooth-bay-and-four-lodging-wings"
  }
]);
var M2_ORIGINAL_DESIGN_IDS = Object.freeze(DESIGNS.map((d) => blueprintId(d.category, d.biome, d.size, d.index)));

// src/building-pool/builder-b-hearths/session02-houses.mjs
var R = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs = [
  {
    category: "house",
    biome: "desert",
    size: "small",
    index: 17,
    title: "Dateveil Sunken Garden House",
    w: 44,
    d: 32,
    plan: "offset arrival and shaded kitchen beside a broad garden living room and two rear sleeping chambers",
    roof: "terrace",
    skin: "pack5:080",
    roofAsset: "pack3:024",
    exteriorNotches: [[0, 0, 10, 10], [32, 20, 43, 31]],
    segments: [[24, 2, 24, 18], [12, 11, 23, 11], [25, 10, 41, 10], [2, 19, 41, 19], [15, 20, 15, 29]],
    entry: [17, 1, "arrival"],
    doors: [D(17, 11, "arrival", "living"), D(24, 6, "arrival", "kitchen"), D(33, 10, "kitchen", "store"), D(24, 15, "living", "store"), D(8, 19, "living", "bedroom"), D(20, 19, "living", "guest"), D(15, 25, "bedroom", "guest")],
    rooms: [R("arrival", 12, 2, 23, 10), R("kitchen", 25, 2, 41, 9), R("living", 2, 12, 23, 18), R("store", 25, 11, 41, 18), R("bedroom", 2, 20, 14, 29), R("guest", 16, 20, 30, 29)],
    windows: [[13, 1, "north"], [20, 1, "north"], [30, 1, "north"], [39, 1, "north"], [11, 5, "west"], [42, 6, "east"], [5, 11, "north"], [1, 15, "west"], [42, 15, "east"], [37, 19, "south"], [1, 25, "west"], [31, 26, "east"], [7, 30, "south"], [25, 30, "south"]],
    fixtures: [F(20, 5, "arrival", "pack4:059"), F(29, 5, "kitchen", "pack4:057"), F(35, 6, "kitchen", "pack4:064"), F(11, 15, "living", "pack4:059"), F(18, 15, "living", "pack4:058"), F(30, 14, "store", "pack4:057"), F(5, 23, "bedroom", "pack5:082", "wanderer-quilt"), F(22, 23, "guest", "pack5:082", "wanderer-quilt"), F(27, 27, "guest", "pack5:084")],
    courtyard: [5, 14, 8, 15],
    roofWings: [W("arrival shade", [11, 0, 24, 11], "step-front", 1), W("kitchen terrace", [25, 0, 43, 10], "edge-rise", 0), W("garden arcade", [0, 11, 24, 19], "double-hill", 1), W("store canopy", [25, 11, 43, 19], "long-gable", 0), W("west sleeping terrace", [0, 20, 15, 31], "edge-rise", 2), W("east sleeping terrace", [16, 20, 31, 31], "step-front", 0)],
    posts: [15, 37],
    detail: "Sandstone-toned stepped terraces, genuine diagonal opposing exterior recesses and a roof-open garden."
  },
  {
    category: "house",
    biome: "snow",
    size: "small",
    index: 16,
    title: "Hollybraid Three-Peak Hearthhouse",
    w: 36,
    d: 36,
    plan: "central insulated hearth hall flanked by split service wings and separate rear sleeping arms",
    roof: "steep",
    skin: "live:wood",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 7, 8], [27, 0, 35, 8], [13, 26, 21, 35]],
    segments: [[8, 9, 26, 9], [12, 10, 12, 33], [22, 10, 22, 33], [2, 18, 11, 18], [23, 18, 33, 18], [2, 25, 12, 25], [22, 25, 33, 25]],
    entry: [17, 1, "vestibule"],
    doors: [D(17, 9, "vestibule", "hearth"), D(12, 13, "hearth", "kitchen"), D(12, 21, "hearth", "pantry"), D(22, 13, "hearth", "sitting"), D(22, 21, "hearth", "study"), D(7, 18, "kitchen", "pantry"), D(28, 18, "sitting", "study"), D(7, 25, "pantry", "bedroom"), D(28, 25, "study", "guest")],
    rooms: [R("vestibule", 9, 2, 25, 8), R("hearth", 13, 10, 21, 24), R("kitchen", 2, 10, 11, 17), R("pantry", 2, 19, 11, 24), R("sitting", 23, 10, 33, 17), R("study", 23, 19, 33, 24), R("bedroom", 2, 26, 11, 33), R("guest", 23, 26, 33, 33)],
    windows: [[10, 1, "north"], [25, 1, "north"], [8, 5, "west"], [26, 5, "east"], [1, 12, "west"], [1, 22, "west"], [34, 12, "east"], [34, 22, "east"], [1, 29, "west"], [12, 30, "east"], [22, 30, "west"], [34, 29, "east"], [6, 34, "south"], [29, 34, "south"], [4, 9, "north"], [31, 9, "north"]],
    fixtures: [F(14, 5, "vestibule", "pack4:059"), F(16, 14, "hearth", "pack4:064"), F(18, 20, "hearth", "pack4:059"), F(5, 13, "kitchen", "pack4:057"), F(5, 21, "pantry", "pack4:057"), F(28, 14, "sitting", "pack4:058"), F(28, 21, "study", "pack5:084"), F(5, 29, "bedroom", "pack5:082", "wanderer-quilt"), F(27, 29, "guest", "pack5:082", "wanderer-quilt")],
    roofWings: [W("raised vestibule", [8, 0, 26, 9], "double-hill", 2), W("central hearth ridge", [13, 10, 21, 25], "long-gable", 2), W("west service wing", [0, 9, 12, 25], "edge-rise", 1), W("east sitting wing", [22, 9, 35, 25], "step-front", 1), W("west sleeping arm", [0, 26, 12, 35], "long-gable", 2), W("east sleeping arm", [22, 26, 35, 35], "double-hill", 1)],
    posts: [12, 23],
    detail: "Sheltered entry projection, two protected sleeping arms and independent steep supported roof masses; no open winter courtyard."
  }
];

// src/building-pool/builder-b-hearths/session03-houses.mjs
var R2 = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D2 = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F2 = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W2 = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs2 = [
  {
    category: "house",
    biome: "desert",
    size: "small",
    index: 13,
    title: "Copperdate Twin-Pavilion Courthouse",
    w: 52,
    d: 28,
    plan: "two front pavilions connected by a transverse family gallery, with shaded rear sleeping and linen chambers",
    roof: "terrace",
    skin: "pack5:080",
    roofAsset: "pack3:024",
    exteriorNotches: [[20, 0, 34, 8], [0, 20, 13, 27], [42, 19, 51, 27]],
    segments: [[2, 9, 19, 9], [35, 9, 49, 9], [25, 10, 25, 18], [14, 19, 41, 19], [27, 20, 27, 25]],
    entry: [12, 1, "arrival"],
    doors: [D2(12, 9, "arrival", "gallery"), D2(43, 9, "east-kitchen", "dining"), D2(25, 14, "gallery", "dining"), D2(20, 19, "gallery", "bedroom"), D2(35, 19, "dining", "guest"), D2(27, 23, "bedroom", "guest")],
    rooms: [R2("arrival", 2, 2, 18, 8), R2("east-kitchen", 36, 2, 49, 8), R2("gallery", 2, 10, 24, 18), R2("dining", 26, 10, 49, 18), R2("bedroom", 15, 20, 26, 25), R2("guest", 28, 20, 40, 25)],
    windows: [[4, 1, "north"], [17, 1, "north"], [1, 5, "west"], [19, 5, "east"], [35, 5, "west"], [41, 1, "north"], [48, 1, "north"], [50, 5, "east"], [1, 14, "west"], [28, 9, "north"], [50, 13, "east"], [6, 19, "south"], [46, 18, "south"], [14, 23, "west"], [41, 23, "east"], [20, 26, "south"], [34, 26, "south"]],
    fixtures: [F2(7, 5, "arrival", "pack4:059"), F2(40, 5, "east-kitchen", "pack4:057"), F2(46, 8, "east-kitchen", "pack4:064"), F2(11, 13, "gallery", "pack4:059"), F2(20, 15, "gallery", "pack5:084"), F2(34, 14, "dining", "pack4:058"), F2(44, 14, "dining", "pack4:059"), F2(18, 22, "bedroom", "pack5:082", "wanderer-quilt"), F2(31, 22, "guest", "pack5:082", "wanderer-quilt"), F2(38, 24, "guest", "pack4:057")],
    courtyard: [5, 12, 8, 15],
    roofWings: [W2("west entry pavilion", [0, 0, 19, 9], "edge-rise", 1), W2("east cooking pavilion", [35, 0, 51, 9], "step-front", 2), W2("family gallery", [0, 10, 25, 19], "long-gable", 1), W2("dining gallery", [26, 10, 51, 18], "double-hill", 0), W2("sleeping west", [14, 20, 27, 27], "step-front", 1), W2("sleeping east", [28, 19, 41, 27], "edge-rise", 0)],
    posts: [6, 43],
    detail: "Two separately massed entry pavilions, deep transverse family gallery and recessed rear sleeping block."
  },
  {
    category: "house",
    biome: "snow",
    size: "small",
    index: 12,
    title: "Juniperwake Long Lantern House",
    w: 27,
    d: 52,
    plan: "narrow front arrival and kitchen, sequential covered lantern hall and family room, broad rear crossing with two private bedrooms",
    roof: "steep",
    skin: "live:wood",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 6, 14], [19, 17, 26, 29], [0, 38, 9, 51]],
    segments: [[16, 2, 16, 14], [7, 15, 25, 15], [2, 23, 18, 23], [2, 30, 25, 30], [2, 37, 25, 37], [17, 38, 17, 49]],
    entry: [12, 1, "vestibule"],
    doors: [D2(16, 7, "vestibule", "kitchen"), D2(12, 15, "vestibule", "lantern-hall"), D2(17, 15, "kitchen", "lantern-hall"), D2(10, 23, "lantern-hall", "family"), D2(12, 30, "family", "crossing"), D2(13, 37, "crossing", "bedroom"), D2(21, 37, "crossing", "guest"), D2(17, 44, "bedroom", "guest")],
    rooms: [R2("vestibule", 8, 2, 15, 14), R2("kitchen", 17, 2, 24, 14), R2("lantern-hall", 2, 16, 24, 22), R2("family", 2, 24, 17, 29), R2("crossing", 2, 31, 24, 36), R2("bedroom", 11, 38, 16, 49), R2("guest", 18, 38, 24, 49)],
    windows: [[10, 1, "north"], [23, 1, "north"], [7, 8, "west"], [25, 7, "east"], [3, 15, "north"], [1, 19, "west"], [18, 20, "east"], [1, 26, "west"], [18, 27, "east"], [22, 30, "north"], [1, 34, "west"], [25, 34, "east"], [5, 37, "south"], [10, 42, "west"], [25, 44, "east"], [13, 50, "south"], [22, 50, "south"]],
    fixtures: [F2(10, 5, "vestibule", "pack4:059"), F2(21, 6, "kitchen", "pack4:057"), F2(21, 14, "kitchen", "pack4:064"), F2(6, 19, "lantern-hall", "pack4:059"), F2(14, 19, "lantern-hall", "pack5:084"), F2(6, 29, "family", "pack4:064"), F2(15, 26, "family", "pack4:058"), F2(5, 33, "crossing", "pack4:057"), F2(12, 43, "bedroom", "pack5:082", "wanderer-quilt"), F2(21, 42, "guest", "pack5:082", "wanderer-quilt"), F2(23, 47, "guest", "pack5:084")],
    roofWings: [W2("entry ridge", [7, 0, 26, 15], "long-gable", 2), W2("lantern shelter", [0, 16, 18, 23], "double-hill", 1), W2("family ridge", [0, 24, 18, 30], "long-gable", 2), W2("rear crossing", [0, 31, 26, 37], "edge-rise", 1), W2("private west", [10, 38, 17, 51], "step-front", 2), W2("private east", [18, 38, 26, 51], "long-gable", 1)],
    posts: [9, 22],
    detail: "Long alternating sheltered wings with a protected transverse rear crossing and differentiated private rooms."
  }
];

// src/building-pool/builder-b-hearths/session04-houses.mjs
var R3 = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D3 = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F3 = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W3 = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs3 = [
  {
    category: "house",
    biome: "temperate",
    size: "medium",
    index: 17,
    title: "Willowmere Orchard Gallery Residence",
    w: 60,
    d: 39,
    plan: "paired arrival rooms leading to a long orchard gallery, dining and study with two linked rear sleeping chambers",
    roof: "hip",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    exteriorNotches: [[41, 0, 59, 10], [0, 13, 8, 21], [0, 28, 15, 38]],
    segments: [[25, 2, 25, 12], [9, 13, 40, 13], [30, 14, 30, 26], [45, 14, 45, 26], [2, 27, 57, 27], [35, 28, 35, 36]],
    entry: [18, 1, "arrival"],
    doors: [D3(25, 7, "arrival", "kitchen"), D3(18, 13, "arrival", "gallery"), D3(34, 13, "kitchen", "dining"), D3(30, 19, "gallery", "dining"), D3(45, 19, "dining", "study"), D3(21, 27, "gallery", "bedroom"), D3(40, 27, "dining", "guest"), D3(35, 33, "bedroom", "guest")],
    rooms: [R3("arrival", 2, 2, 24, 12), R3("kitchen", 26, 2, 39, 12), R3("gallery", 10, 14, 29, 26), R3("dining", 31, 14, 44, 26), R3("study", 46, 14, 57, 26), R3("bedroom", 17, 28, 34, 36), R3("guest", 36, 28, 57, 36)],
    windows: [[4, 1, "north"], [22, 1, "north"], [31, 1, "north"], [38, 1, "north"], [40, 5, "east"], [1, 6, "west"], [4, 12, "south"], [9, 17, "west"], [1, 24, "west"], [58, 18, "east"], [50, 11, "north"], [5, 27, "south"], [16, 33, "west"], [25, 37, "south"], [50, 37, "south"], [58, 33, "east"]],
    fixtures: [F3(8, 6, "arrival", "pack4:059"), F3(30, 5, "kitchen", "pack4:057"), F3(37, 12, "kitchen", "pack4:064"), F3(22, 17, "gallery", "pack4:059"), F3(26, 24, "gallery", "pack5:084", "scholar-oak-stack"), F3(38, 20, "dining", "pack4:058"), F3(51, 20, "study", "pack5:084", "starbound-scrollcase"), F3(26, 31, "bedroom", "pack5:082", "wanderer-quilt"), F3(43, 31, "guest", "pack5:082", "moonwatch-canopy"), F3(52, 34, "guest", "pack4:057")],
    courtyard: [12, 18, 17, 22],
    roofWings: [W3("arrival hip", [0, 0, 25, 13], "double-hill", 1), W3("kitchen ridge", [26, 0, 40, 13], "long-gable", 1), W3("orchard gallery", [0, 14, 30, 27], "edge-rise", 0), W3("dining ridge", [31, 14, 45, 27], "step-front", 1), W3("study pavilion", [46, 11, 59, 27], "double-hill", 2), W3("west sleeping", [16, 28, 35, 38], "long-gable", 1), W3("east sleeping", [36, 28, 59, 38], "edge-rise", 0)],
    posts: [8, 33],
    detail: "True three-sided recesses, roof-open orchard garden and separate hipped gallery and sleeping masses."
  },
  {
    category: "house",
    biome: "enchanted-forest",
    size: "medium",
    index: 18,
    title: "Moonfern Lanternroot Residence",
    w: 43,
    d: 57,
    plan: "projecting entry, eastern cooking bay, two main halls, three rear craft and reading rooms, and paired secluded sleeping chambers",
    roof: "butterfly",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    exteriorNotches: [[0, 0, 12, 14], [30, 0, 42, 7], [25, 41, 42, 56]],
    segments: [[29, 9, 29, 14], [13, 15, 40, 15], [20, 16, 20, 25], [2, 26, 40, 26], [12, 27, 12, 39], [28, 27, 28, 39], [2, 40, 40, 40], [12, 41, 12, 54]],
    entry: [21, 1, "arrival"],
    doors: [D3(29, 11, "arrival", "kitchen"), D3(17, 15, "arrival", "hall"), D3(35, 15, "kitchen", "studio"), D3(20, 20, "hall", "studio"), D3(7, 26, "hall", "reading"), D3(17, 26, "hall", "gallery"), D3(24, 26, "studio", "gallery"), D3(34, 26, "studio", "craft"), D3(7, 40, "reading", "bedroom"), D3(19, 40, "gallery", "guest"), D3(12, 48, "bedroom", "guest")],
    rooms: [R3("arrival", 14, 2, 28, 14), R3("kitchen", 30, 9, 40, 14), R3("hall", 2, 16, 19, 25), R3("studio", 21, 16, 40, 25), R3("reading", 2, 27, 11, 39), R3("gallery", 13, 27, 27, 39), R3("craft", 29, 27, 40, 39), R3("bedroom", 2, 41, 11, 54), R3("guest", 13, 41, 23, 54)],
    windows: [[16, 1, "north"], [26, 1, "north"], [13, 7, "west"], [29, 5, "east"], [35, 8, "north"], [41, 11, "east"], [5, 15, "north"], [1, 20, "west"], [41, 20, "east"], [1, 31, "west"], [41, 33, "east"], [34, 40, "south"], [1, 47, "west"], [24, 48, "east"], [7, 55, "south"], [20, 55, "south"]],
    fixtures: [F3(19, 6, "arrival", "pack4:059"), F3(34, 11, "kitchen", "pack4:057"), F3(38, 14, "kitchen", "pack4:064"), F3(7, 20, "hall", "pack4:059"), F3(30, 19, "studio", "pack4:058"), F3(6, 32, "reading", "pack5:084", "scholar-oak-stack"), F3(20, 31, "gallery", "pack4:059"), F3(32, 33, "craft", "pack4:057"), F3(5, 46, "bedroom", "pack5:082", "moonwatch-canopy"), F3(18, 46, "guest", "pack5:082", "wanderer-quilt"), F3(21, 51, "guest", "pack5:084", "starbound-scrollcase")],
    courtyard: [14, 29, 17, 34],
    roofWings: [W3("projecting entry", [13, 0, 29, 15], "long-gable", 2), W3("east kitchen", [30, 8, 42, 15], "edge-rise", 0), W3("west hall", [0, 16, 20, 26], "step-front", 1), W3("east studio", [21, 16, 42, 26], "double-hill", 2), W3("reading wing", [0, 27, 12, 40], "long-gable", 0), W3("lantern gallery", [13, 27, 28, 40], "edge-rise", 1), W3("craft wing", [29, 27, 42, 40], "step-front", 2), W3("private root wing", [0, 41, 24, 56], "double-hill", 1)],
    posts: [17, 25],
    detail: "A projecting lantern entry, offset cooking pavilion, open fern court and deeply sheltered private rear wing."
  }
];

// src/building-pool/builder-b-hearths/session05-houses.mjs
var R4 = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D4 = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F4 = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W4 = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs4 = [
  {
    category: "house",
    biome: "mountain",
    size: "large",
    index: 20,
    title: "Granitewillow Three-Ridge Manor",
    w: 70,
    d: 58,
    plan: "broad central entry ridge, separate kitchen, transverse gallery with open rock garden, east dining and craft bays, deep private sleeping ridge",
    roof: "steep",
    skin: "pack1:006",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 15, 11], [54, 0, 69, 15], [0, 39, 17, 57]],
    segments: [[35, 2, 35, 15], [2, 16, 67, 16], [34, 17, 34, 37], [50, 17, 50, 37], [2, 38, 67, 38], [43, 39, 43, 55]],
    entry: [24, 1, "arrival"],
    doors: [D4(35, 7, "arrival", "kitchen"), D4(24, 16, "arrival", "gallery"), D4(43, 16, "kitchen", "dining"), D4(34, 25, "gallery", "dining"), D4(50, 25, "dining", "craft"), D4(26, 38, "gallery", "bedroom"), D4(56, 38, "craft", "guest"), D4(43, 47, "bedroom", "guest")],
    rooms: [R4("arrival", 17, 2, 34, 15), R4("kitchen", 36, 2, 52, 15), R4("gallery", 2, 17, 33, 37), R4("dining", 35, 17, 49, 37), R4("craft", 51, 17, 67, 37), R4("bedroom", 19, 39, 42, 55), R4("guest", 44, 39, 67, 55)],
    windows: [[19, 1, "north"], [31, 1, "north"], [40, 1, "north"], [50, 1, "north"], [16, 5, "west"], [53, 5, "east"], [5, 12, "north"], [60, 16, "north"], [1, 22, "west"], [1, 33, "west"], [68, 24, "east"], [68, 34, "east"], [7, 38, "south"], [18, 45, "west"], [25, 56, "south"], [37, 56, "south"], [52, 56, "south"], [64, 56, "south"], [68, 47, "east"]],
    fixtures: [F4(20, 8, "arrival", "pack4:059"), F4(40, 8, "kitchen", "pack4:057"), F4(46, 15, "kitchen", "pack4:064"), F4(19, 22, "gallery", "pack4:059"), F4(25, 31, "gallery", "pack5:084", "scholar-oak-stack"), F4(43, 29, "dining", "pack4:058"), F4(53, 31, "craft", "pack4:057"), F4(26, 44, "bedroom", "pack5:082", "moonwatch-canopy"), F4(36, 50, "bedroom", "pack5:084", "starbound-scrollcase"), F4(52, 44, "guest", "pack5:082", "wanderer-quilt"), F4(61, 51, "guest", "pack4:059")],
    courtyard: [5, 23, 11, 29],
    roofWings: [W4("arrival stone ridge", [16, 0, 35, 16], "long-gable", 2), W4("kitchen saddle", [36, 0, 53, 16], "edge-rise", 1), W4("western gallery", [0, 12, 34, 38], "double-hill", 1), W4("dining cross ridge", [35, 17, 50, 38], "step-front", 2), W4("east craft ridge", [51, 16, 69, 38], "long-gable", 0), W4("private west", [18, 39, 43, 57], "double-hill", 2), W4("private east", [44, 39, 69, 57], "edge-rise", 1)],
    posts: [20, 47],
    detail: "Three dominant ridge masses, true notches and a rock-garden void with stone source walls."
  },
  {
    category: "house",
    biome: "enchanted-forest",
    size: "small",
    index: 15,
    title: "Thimbleglow Split-Lantern Cottage",
    w: 38,
    d: 42,
    plan: "two separate front lantern bays, offset connected living rooms and a narrow private root wing",
    roof: "butterfly",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    exteriorNotches: [[13, 0, 24, 9], [0, 26, 11, 41], [29, 15, 37, 25]],
    segments: [[2, 10, 12, 10], [25, 10, 35, 10], [19, 11, 19, 24], [2, 25, 28, 25], [20, 26, 20, 39]],
    entry: [7, 1, "arrival"],
    doors: [D4(7, 10, "arrival", "living"), D4(26, 10, "kitchen", "studio"), D4(19, 17, "living", "studio"), D4(15, 25, "living", "bedroom"), D4(25, 25, "studio", "guest"), D4(20, 34, "bedroom", "guest")],
    rooms: [R4("arrival", 2, 2, 11, 9), R4("kitchen", 26, 2, 35, 9), R4("living", 2, 11, 18, 24), R4("studio", 20, 11, 27, 24), R4("bedroom", 13, 26, 19, 39), R4("guest", 21, 26, 35, 39)],
    windows: [[4, 1, "north"], [10, 1, "north"], [12, 5, "east"], [1, 5, "west"], [25, 5, "west"], [28, 1, "north"], [34, 1, "north"], [36, 5, "east"], [18, 10, "north"], [1, 18, "west"], [28, 19, "east"], [5, 25, "south"], [32, 26, "north"], [12, 33, "west"], [36, 33, "east"], [16, 40, "south"], [30, 40, "south"]],
    fixtures: [F4(5, 5, "arrival", "pack4:059"), F4(33, 5, "kitchen", "pack4:057"), F4(33, 9, "kitchen", "pack4:064"), F4(9, 15, "living", "pack4:059"), F4(15, 19, "living", "pack5:084", "starbound-scrollcase"), F4(23, 19, "studio", "pack4:058"), F4(15, 30, "bedroom", "pack5:082", "wanderer-quilt"), F4(26, 31, "guest", "pack5:082", "moonwatch-canopy"), F4(32, 36, "guest", "pack5:084", "scholar-oak-stack")],
    roofWings: [W4("west lantern", [0, 0, 12, 10], "double-hill", 1), W4("east lantern", [25, 0, 37, 10], "long-gable", 2), W4("living canopy", [0, 11, 19, 25], "step-front", 0), W4("studio canopy", [20, 11, 37, 25], "edge-rise", 1), W4("root bedroom", [12, 26, 20, 41], "long-gable", 2), W4("guest wing", [21, 26, 37, 41], "double-hill", 0)],
    posts: [5, 31],
    detail: "Separated front lantern bays, a long side recess and deeply offset rear sleeping wing."
  }
];

// src/building-pool/builder-b-hearths/session06-buildings.mjs
var R5 = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D5 = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F5 = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W5 = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs5 = [
  {
    category: "inn",
    biome: "mountain",
    size: "medium",
    index: 5,
    title: "Craglantern Four-Guest Wayfarers Inn",
    w: 65,
    d: 48,
    plan: "offset arrival and public dining hall with service kitchen, central map gallery and four separately entered guest chambers",
    roof: "steep",
    skin: "pack1:006",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 12, 12], [48, 0, 64, 8], [0, 34, 18, 47]],
    segments: [[33, 2, 33, 13], [2, 14, 62, 14], [21, 15, 21, 32], [44, 15, 44, 32], [2, 33, 62, 33], [28, 34, 28, 45], [38, 34, 38, 45], [48, 34, 48, 45]],
    entry: [22, 1, "reception"],
    doors: [D5(33, 6, "reception", "dining"), D5(22, 14, "reception", "gallery"), D5(39, 14, "dining", "gallery"), D5(21, 22, "kitchen", "gallery"), D5(44, 22, "gallery", "lounge"), D5(24, 33, "gallery", "guest-west"), D5(34, 33, "gallery", "guest-midwest"), D5(41, 33, "gallery", "guest-mideast"), D5(54, 33, "lounge", "guest-east"), D5(28, 40, "guest-west", "guest-midwest"), D5(38, 40, "guest-midwest", "guest-mideast"), D5(48, 40, "guest-mideast", "guest-east")],
    rooms: [R5("reception", 14, 2, 32, 13), R5("dining", 34, 2, 46, 13), R5("kitchen", 2, 15, 20, 32), R5("gallery", 22, 15, 43, 32), R5("lounge", 45, 15, 62, 32), R5("guest-west", 20, 34, 27, 45), R5("guest-midwest", 29, 34, 37, 45), R5("guest-mideast", 39, 34, 47, 45), R5("guest-east", 49, 34, 62, 45)],
    windows: [[17, 1, "north"], [30, 1, "north"], [36, 1, "north"], [44, 1, "north"], [13, 6, "west"], [47, 5, "east"], [55, 9, "north"], [1, 20, "west"], [1, 28, "west"], [63, 19, "east"], [63, 29, "east"], [7, 33, "south"], [19, 40, "west"], [24, 46, "south"], [33, 46, "south"], [43, 46, "south"], [56, 46, "south"], [63, 40, "east"]],
    fixtures: [F5(18, 6, "reception", "pack4:059"), F5(28, 10, "reception", "pack4:057"), F5(39, 6, "dining", "pack4:058"), F5(43, 11, "dining", "pack4:059"), F5(8, 23, "kitchen", "pack4:057"), F5(12, 32, "kitchen", "pack4:064"), F5(28, 19, "gallery", "pack5:084", "scholar-oak-stack"), F5(37, 28, "gallery", "pack4:059"), F5(53, 22, "lounge", "pack4:058"), F5(57, 29, "lounge", "pack5:084", "starbound-scrollcase"), F5(22, 38, "guest-west", "pack5:082", "wanderer-quilt"), F5(31, 38, "guest-midwest", "pack5:082", "moonwatch-canopy"), F5(41, 38, "guest-mideast", "pack5:082", "wanderer-quilt"), F5(52, 38, "guest-east", "pack5:082", "moonwatch-canopy")],
    courtyard: [26, 23, 31, 27],
    roofWings: [W5("reception ridge", [13, 0, 33, 14], "long-gable", 2), W5("dining bay", [34, 0, 47, 14], "double-hill", 1), W5("kitchen canopy", [0, 13, 21, 33], "edge-rise", 0), W5("map gallery", [22, 15, 44, 33], "step-front", 1), W5("lounge ridge", [45, 9, 64, 33], "long-gable", 2), W5("guest west", [19, 34, 28, 47], "double-hill", 1), W5("guest midwest", [29, 34, 38, 47], "step-front", 0), W5("guest mideast", [39, 34, 48, 47], "edge-rise", 2), W5("guest east", [49, 34, 64, 47], "long-gable", 1)],
    posts: [18, 40],
    detail: "Four separate guest rooms, public dining, map court and separately massed ridge wings."
  },
  {
    category: "house",
    biome: "temperate",
    size: "medium",
    index: 13,
    title: "Alderbrook Crescent Hearth Residence",
    w: 47,
    d: 56,
    plan: "narrow central entry with side pantry, transverse living court, two separate workrooms, and secluded rear bedrooms",
    roof: "hip",
    skin: "pack2:013",
    roofAsset: "pack3:023",
    exteriorNotches: [[0, 0, 15, 15], [32, 0, 46, 19], [0, 37, 9, 55]],
    segments: [[26, 2, 26, 15], [16, 16, 31, 16], [19, 17, 19, 35], [32, 20, 32, 35], [2, 36, 44, 36], [23, 37, 23, 53]],
    entry: [21, 1, "arrival"],
    doors: [D5(26, 8, "arrival", "pantry"), D5(21, 16, "arrival", "living"), D5(29, 16, "pantry", "living"), D5(19, 26, "study", "living"), D5(32, 28, "living", "workroom"), D5(15, 36, "study", "bedroom"), D5(28, 36, "living", "guest"), D5(23, 43, "bedroom", "guest")],
    rooms: [R5("arrival", 17, 2, 25, 15), R5("pantry", 27, 2, 30, 15), R5("study", 2, 17, 18, 35), R5("living", 20, 17, 31, 35), R5("workroom", 33, 21, 44, 35), R5("bedroom", 11, 37, 22, 53), R5("guest", 24, 37, 44, 53)],
    windows: [[18, 1, "north"], [24, 1, "north"], [28, 1, "north"], [16, 7, "west"], [31, 8, "east"], [6, 16, "north"], [1, 24, "west"], [1, 32, "west"], [38, 20, "north"], [45, 26, "east"], [45, 33, "east"], [5, 36, "south"], [10, 44, "west"], [45, 43, "east"], [45, 48, "east"], [16, 54, "south"], [29, 54, "south"]],
    fixtures: [F5(20, 5, "arrival", "pack4:059"), F5(29, 10, "pantry", "pack4:057"), F5(8, 25, "study", "pack5:084", "scholar-oak-stack"), F5(13, 30, "study", "pack4:059"), F5(24, 23, "living", "pack4:058"), F5(29, 35, "living", "pack4:064"), F5(39, 27, "workroom", "pack4:057"), F5(15, 42, "bedroom", "pack5:082", "moonwatch-canopy"), F5(19, 49, "bedroom", "pack5:084", "starbound-scrollcase"), F5(27, 42, "guest", "pack5:082", "wanderer-quilt")],
    courtyard: [5, 20, 9, 23],
    roofWings: [W5("arrival ridge", [16, 0, 26, 16], "long-gable", 2), W5("pantry hood", [27, 0, 31, 16], "edge-rise", 0), W5("study bay", [0, 16, 19, 36], "double-hill", 1), W5("living ridge", [20, 17, 32, 36], "step-front", 2), W5("workroom ridge", [33, 20, 46, 36], "long-gable", 1), W5("west private", [10, 37, 23, 55], "double-hill", 0), W5("east private", [24, 37, 46, 55], "edge-rise", 1)],
    posts: [19, 29],
    detail: "Deep crescent notches, narrow entry and shaded garden at the study, offset rear private rooms."
  }
];

// src/building-pool/builder-b-hearths/session07-houses.mjs
var R6 = (id, x0, z0, x1, z1) => ({ id, min: [x0, 1, z0], max: [x1 + 1, 4, z1 + 1] });
var D6 = (x, z, from, to) => ({ at: [x, 1, z], from, to });
var F6 = (x, z, room2, asset, variant) => ({ x, z, room: room2, asset, ...variant ? { variant } : {} });
var W6 = (name, rect, style, raise) => ({ name, rect, style, raise });
var specs6 = [
  {
    category: "house",
    biome: "mountain",
    size: "medium",
    index: 17,
    title: "Ironfern Split-Terrace Residence",
    w: 58,
    d: 44,
    plan: "long central arrival gallery with opposing north and south side wings, sheltered stone court and secluded rear bedrooms",
    roof: "steep",
    skin: "pack1:006",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 16, 12], [45, 0, 57, 21], [0, 31, 11, 43]],
    segments: [[29, 2, 29, 13], [17, 14, 43, 14], [20, 15, 20, 29], [37, 15, 37, 29], [2, 30, 55, 30], [34, 31, 34, 41]],
    entry: [23, 1, "arrival"],
    doors: [D6(29, 8, "arrival", "pantry"), D6(23, 14, "arrival", "gallery"), D6(33, 14, "pantry", "gallery"), D6(20, 22, "study", "gallery"), D6(37, 24, "gallery", "workroom"), D6(26, 30, "gallery", "bedroom"), D6(43, 30, "workroom", "guest"), D6(34, 36, "bedroom", "guest")],
    rooms: [R6("arrival", 18, 2, 28, 13), R6("pantry", 30, 2, 43, 13), R6("study", 2, 15, 19, 29), R6("gallery", 21, 15, 36, 29), R6("workroom", 38, 22, 55, 29), R6("bedroom", 13, 31, 33, 41), R6("guest", 35, 31, 55, 41)],
    windows: [[21, 1, "north"], [26, 1, "north"], [33, 1, "north"], [41, 1, "north"], [17, 6, "west"], [44, 7, "east"], [1, 19, "west"], [1, 26, "west"], [50, 22, "north"], [56, 25, "east"], [5, 30, "south"], [12, 36, "west"], [22, 42, "south"], [31, 42, "south"], [42, 42, "south"], [52, 42, "south"], [56, 36, "east"]],
    fixtures: [F6(22, 6, "arrival", "pack4:059"), F6(35, 7, "pantry", "pack4:057"), F6(7, 21, "study", "pack5:084", "scholar-oak-stack"), F6(15, 25, "study", "pack4:059"), F6(29, 29, "gallery", "pack4:064"), F6(45, 25, "workroom", "pack4:058"), F6(18, 35, "bedroom", "pack5:082", "moonwatch-canopy"), F6(28, 38, "bedroom", "pack5:084", "starbound-scrollcase"), F6(44, 35, "guest", "pack5:082", "wanderer-quilt"), F6(50, 39, "guest", "pack4:057")],
    courtyard: [23, 18, 26, 22],
    roofWings: [W6("arrival", [17, 0, 29, 14], "long-gable", 2), W6("pantry", [30, 0, 44, 14], "edge-rise", 0), W6("study", [0, 13, 20, 30], "double-hill", 1), W6("gallery", [21, 15, 37, 30], "step-front", 2), W6("workroom", [38, 22, 57, 30], "long-gable", 1), W6("west sleeping", [12, 31, 34, 43], "double-hill", 2), W6("east sleeping", [35, 31, 57, 43], "edge-rise", 0)],
    posts: [20, 39],
    detail: "High stone entrance ridge and asymmetric terraces around a sheltered open court."
  },
  {
    category: "house",
    biome: "snow",
    size: "medium",
    index: 19,
    title: "Snowbriar Offset Hearth Lodge",
    w: 36,
    d: 65,
    plan: "front hearth wing, narrow offset service passage and elongated rear family wing with two private sleeping rooms",
    roof: "steep",
    skin: "live:wood",
    roofAsset: "pack3:025",
    exteriorNotches: [[0, 0, 8, 18], [26, 17, 35, 39], [0, 47, 12, 64]],
    segments: [[20, 2, 20, 16], [9, 17, 25, 17], [14, 18, 14, 38], [2, 39, 25, 39], [2, 46, 33, 46], [24, 47, 24, 62]],
    entry: [15, 1, "arrival"],
    doors: [D6(20, 8, "arrival", "kitchen"), D6(15, 17, "arrival", "hall"), D6(23, 17, "kitchen", "hall"), D6(14, 27, "study", "hall"), D6(20, 39, "hall", "family"), D6(18, 46, "family", "bedroom"), D6(29, 46, "family", "guest"), D6(24, 54, "bedroom", "guest")],
    rooms: [R6("arrival", 10, 2, 19, 16), R6("kitchen", 21, 2, 33, 16), R6("study", 2, 20, 13, 38), R6("hall", 15, 18, 24, 38), R6("family", 2, 40, 33, 45), R6("bedroom", 14, 47, 23, 62), R6("guest", 25, 47, 33, 62)],
    windows: [[11, 1, "north"], [18, 1, "north"], [24, 1, "north"], [31, 1, "north"], [9, 10, "west"], [34, 10, "east"], [4, 19, "north"], [1, 25, "west"], [1, 35, "west"], [25, 26, "east"], [30, 40, "north"], [1, 43, "west"], [34, 43, "east"], [6, 46, "south"], [13, 54, "west"], [34, 56, "east"], [18, 63, "south"], [30, 63, "south"]],
    fixtures: [F6(13, 7, "arrival", "pack4:059"), F6(25, 7, "kitchen", "pack4:057"), F6(27, 15, "kitchen", "pack4:064"), F6(6, 27, "study", "pack5:084", "scholar-oak-stack"), F6(10, 34, "study", "pack4:059"), F6(20, 25, "hall", "pack4:058"), F6(17, 43, "family", "pack4:059"), F6(17, 51, "bedroom", "pack5:082", "wanderer-quilt"), F6(21, 58, "bedroom", "pack5:084", "starbound-scrollcase"), F6(29, 52, "guest", "pack5:082", "moonwatch-canopy")],
    roofWings: [W6("front hearth", [9, 0, 20, 17], "long-gable", 2), W6("kitchen", [21, 0, 35, 16], "double-hill", 1), W6("study", [0, 19, 14, 39], "edge-rise", 1), W6("hall", [15, 18, 25, 39], "long-gable", 2), W6("family crosswing", [0, 40, 35, 46], "step-front", 0), W6("private west", [13, 47, 24, 64], "double-hill", 2), W6("private east", [25, 47, 35, 64], "long-gable", 1)],
    posts: [12, 30],
    detail: "Long winter shelter with a deep side recess and sheltered transverse family wing."
  }
];

// src/building-pool/builder-b-hearths/session08-door-successors.mjs
import { resolvePack2BuilderAsset } from "../../../src/builder-assets/pack2.mjs";
import { BODY_RADIUS, BODY_HEIGHT } from "../../../src/voxel.mjs";
var key = (a) => a.join(",");
var directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
var inside = (r, x, z) => r && x >= r.min[0] && x < r.max[0] && z >= r.min[2] && z < r.max[2];
var overlap = (a, b) => [0, 1, 2].every((i) => Math.min(a[i + 3], b[i + 3]) > Math.max(a[i], b[i]));
var translate = (b, p) => b.map((v, i) => v + p[i % 3]);
var body = (x, feet, z) => [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
var full = Object.freeze([0, 0, 0, 1, 1, 1]);
var descriptorCache = /* @__PURE__ */ new Map();
function panel(yaw, open) {
  const k = yaw + ":" + open;
  if (!descriptorCache.has(k)) descriptorCache.set(k, resolvePack2BuilderAsset("pack2:020", yaw, { open }));
  return descriptorCache.get(k);
}
function hearthsDoorBoxes(door2, open) {
  if (typeof open !== "boolean") throw Error("Invalid paired door state");
  const shape = panel(door2.yaw, open);
  return door2.cells.flatMap((p) => shape.shape.boxes.map((b) => translate(b, p)));
}
function hearthsDoorCrossing(door2, offset = door2.openOffset) {
  if (!Number.isFinite(offset) || Math.abs(offset) > 0.5 - BODY_RADIUS) throw Error("Invalid crossing offset");
  const [x, y, z] = door2.portalAt, [dx, dz] = door2.axis;
  return body(x + 0.5 + Math.abs(dz) * offset, y, z + 0.5 + Math.abs(dx) * offset);
}
function hearthsDoorCrossingSweep(door2, offset = door2.openOffset) {
  const a = hearthsDoorCrossing(door2, offset), [dx, dz] = door2.axis;
  return [a[0] - Math.abs(dx), a[1], a[2] - Math.abs(dz), a[3] + Math.abs(dx), a[4], a[5] + Math.abs(dz)];
}
function originalInternalPortalAxis(portal, leaf, placements, walk, rooms) {
  if (portal.from === "outside" || portal.passable !== true || portal.opening !== "hinged-leaf" || !leaf) return null;
  const [x, y, z] = portal.at;
  const [leafX, leafY, leafZ] = leaf.at;
  const wallX = leafX - x, wallZ = leafZ - z;
  if (leafY !== y || Math.abs(wallX) + Math.abs(wallZ) !== 1) return null;
  const supported = (px, pz) => walk.has(key([px, y, pz])) &&
    !placements.has(key([px, y, pz])) && !placements.has(key([px, y + 1, pz])) &&
    ["foundation", "floor"].includes(placements.get(key([px, y - 1, pz]))?.role);
  const candidates = directions.filter(([dx, dz]) => dx * wallX + dz * wallZ === 0 &&
    supported(x - dx, z - dz) && supported(x + dx, z + dz) &&
    (inside(rooms.get(portal.from), x - dx, z - dz) || inside(rooms.get(portal.to), x + dx, z + dz)));
  return candidates.length === 1 ? candidates[0] : null;
}
function buildHearthsDoorSuccessor(original) {
  const map = new Map(original.placements.map((p) => [key(p.at), p])), walk = new Set(original.walkable.map(key)), rooms = new Map(original.rooms.map((r) => [r.id, r]));
  const doors = [], restored = [], claimed = /* @__PURE__ */ new Set();
  for (const portal of original.portals) {
    const [x, y, z] = portal.at;
    const authoredAxis = directions.find(([dx2, dz2]) => {
      const a = [x - dx2, z - dz2], b = [x + dx2, z + dz2];
      return (portal.from === "outside" ? a[0] === x && a[1] === 0 : inside(rooms.get(portal.from), ...a)) && inside(rooms.get(portal.to), ...b) && walk.has(key([a[0], y, a[1]])) && walk.has(key([b[0], y, b[1]]));
    });
    const leaves = original.placements.filter((p) => p.role === "door" && p.mount?.[0] === x && p.mount?.[1] === z);
    const axis = authoredAxis ?? originalInternalPortalAxis(portal, leaves.length === 1 && leaves[0], map, walk, rooms);
    if (!axis) throw Error("No authentic portal approach " + original.id + " " + key(portal.at));
    if (isOriginalOpenStableBay(original, portal, leaves, map)) continue;
    if (leaves.length !== 1) throw Error("Missing unique historical stowed leaf");
    const old = leaves[0], jamb = readOriginalStableDoorJamb(original, portal, old, map);
    const solidStoneJamb = jamb?.asset === "live:stone" && jamb.occupancy?.kind === "full-cell";
    if (!jamb || !["wall", "partition"].includes(jamb.role) || !solidStoneJamb && !["live:wood", "pack1:006", "pack2:013", "pack5:080"].includes(jamb.asset) && !isOriginalContinuousDoorJamb(original, portal, jamb, old, map)) throw Error("Unknown historical jamb material " + original.id + " " + key(old.at));
    const cells = [[x, y, z], [x, y + 1, z]];
    if (cells.some((c) => map.has(key(c)) || claimed.has(key(c)))) throw Error("Portal overlay occupancy conflict");
    cells.forEach((c) => claimed.add(key(c)));
    const [dx, dz] = axis;
    const yawOptions = dx !== 0 ? [1, 3] : [0, 2];
    const oldSide = dx !== 0 ? old.at[2] - z : old.at[0] - x;
    const yaw = oldSide > 0 ? yawOptions[1] : yawOptions[0];
    const openOffset = yaw === 0 || yaw === 1 ? 0.1 : -0.1;
    const door2 = { id: original.id + "#portal:" + key(portal.at), portalAt: [...portal.at], axis: [...axis], cells, yaw, openOffset, asset: "pack2:020", initialOpen: true, sourceStowedAt: [...old.at], from: portal.from, to: portal.to,
      ...(authoredAxis ? {} : { axisFromAuthoredFloor: true }) };
    restored.push({ ...jamb, at: [...old.at] });
    doors.push(door2);
  }
  const restore = new Map(restored.map((p) => [key(p.at), p]));
  const staticPlacements = original.placements.map((p) => restore.get(key(p.at)) ?? p);
  const obstacles = new Set(staticPlacements.map((p) => key(p.at)));
  for (const r of original.footprintReservations ?? []) for (const p of r.extraCells) obstacles.add(key(p));
  for (const d of doors) {
    const sweep = hearthsDoorCrossingSweep(d);
    if (hearthsDoorBoxes(d, true).some((b) => overlap(b, sweep))) throw Error("Open producer geometry blocks crossing " + d.id);
    if (!hearthsDoorBoxes(d, false).some((b) => overlap(b, sweep))) throw Error("Closed producer geometry does not block crossing " + d.id);
    for (let x = Math.floor(sweep[0]); x < Math.ceil(sweep[3]); x++) for (let y = Math.floor(sweep[1]); y < Math.ceil(sweep[4]); y++) for (let z = Math.floor(sweep[2]); z < Math.ceil(sweep[5]); z++) if (obstacles.has(key([x, y, z])) && overlap(sweep, translate(full, [x, y, z]))) throw Error("Static approach obstructed " + d.id + " " + key([x, y, z]));
  }
  return { id: original.id, original, staticPlacements, doors, restoredJambs: restored, quotaDelta: 0, worldPlacement: false, liveIntegration: false, sourceKind: "hearths-paired-door-overlay-v1" };
}
export {
  buildHearthsDoorSuccessor,
  createBuildingCatalog
};
