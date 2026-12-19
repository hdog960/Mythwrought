import { createHash } from 'node:crypto';
import {
  MANUAL14_VERTICES_PER_CHUNK, Manual14ChunkBudgetExceeded, manual14ChunkKey,
  meshManual14Chunk, validateManual14ChunkBudgets,
} from '../../src/builder-assets/manual14-mesh.mjs';
import { MANUAL14_MAX_CELLS, MANUAL14_EXPANDED_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { housePositions, resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { physicalCellY } from '../../src/world-height.mjs';

const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const manual = row => /^pack[14]:/.test(row.asset);
const xyz = point => Array.isArray(point) && point.length === 3 && point.every(Number.isSafeInteger);
const coord = point => point.join(',');
const phase = n => ((n % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
const put = (sections, key, value) => {
  if (!sections.has(key)) sections.set(key, []);
  sections.get(key).push(value);
};
const sectionLimits = Object.freeze({
  storedVertices: MANUAL14_VERTICES_PER_CHUNK,
  packedOpaqueOrderedInputs: 24000,
  ownerBytes: MANUAL14_VERTICES_PER_CHUNK * 9 * Float32Array.BYTES_PER_ELEMENT,
});

/**
 * Source of truth remains stock section validation, including compact masonry,
 * index paths, opacity restrictions, cap and byte checks. Single-instance raw
 * geometry supplies attribution only (never decides admission).
 */
export function measureManual14Section({ section, authored, retained, allowCompactPack1, costMemo = new Map() }) {
  const [cx, cz, cy] = section.split(',').map(Number);
  const groups = new Map();
  for (const [owner, rows] of [['authored', authored], ['retained', retained]]) {
    for (const row of rows) {
      if (manual14ChunkKey(row.at) !== section) throw Error('Different physical Manual 1/4 section');
      // Build diagnostic raw costs with the same stock source geometry and ABI.
      const source = [row.asset, row.numericId, row.orientation, row.variant ?? null].join('|');
      if (!costMemo.has(source)) {
        const parts = meshManual14Chunk({ entries: () => [row] }, cx, cz, cy);
        if (parts.indexedOpaque || parts.packedOpaque) throw Error('Unexpected single-object opaque packing');
        costMemo.set(source, [parts.opaque.length / 9, parts.transparent.length / 9]);
      }
      const [opaque, alpha] = costMemo.get(source);
      const group = groups.get(source) ?? {
        asset: row.asset, numericId: row.numericId, orientation: row.orientation, variant: row.variant ?? null,
        authored: 0, retained: 0, rawOrderedOpaque: 0, rawOrderedAlpha: 0,
      };
      group[owner]++;
      group.rawOrderedOpaque += opaque;
      group.rawOrderedAlpha += alpha;
      groups.set(source, group);
    }
  }
  const ordered = [...groups.values()].sort((a, b) =>
    b.rawOrderedOpaque + b.rawOrderedAlpha - a.rawOrderedOpaque - a.rawOrderedAlpha ||
    a.numericId - b.numericId || a.orientation - b.orientation || String(a.variant).localeCompare(String(b.variant)));
  const rawOrderedOpaque = ordered.reduce((sum, next) => sum + next.rawOrderedOpaque, 0);
  const rawOrderedAlpha = ordered.reduce((sum, next) => sum + next.rawOrderedAlpha, 0);
  let stockVertices = null, nativeRefusal = null;
  try {
    stockVertices = validateManual14ChunkBudgets([...retained, ...authored], { allowCompactPack1 }).busiestVertices;
  } catch (error) {
    if (!(error instanceof Manual14ChunkBudgetExceeded) || error.sectionKey !== section) throw error;
    nativeRefusal = error.message;
  }
  return { section, authoredCells: authored.length, retainedCells: retained.length,
    rawOrderedOpaque, rawOrderedAlpha, rawOrderedBytes: (rawOrderedOpaque + rawOrderedAlpha) * 36,
    dominantFixture: ordered[0] ?? null, fixtures: ordered, stockVertices, nativeRefusal };
}

/**
 * Tools-only budget advisory. Caller supplies the stock hardened catalog
 * overlay builder and a real mounted native Manual 1/4 owner. Protection calls
 * must be read-only, current and fail closed: false is the only known-free
 * reservation answer. Alternate samples are VIRTUAL PHASES at fixed Y and
 * turn, using the retained world as an accounting model. Never forward these
 * offsets as a relocation, a supported porch/road, or a site-placement grant.
 */
export function screenRetainedManual14Phases({
  world, blueprint, contract, canonicalId, sourceVersion, buildHearthsDoorSuccessor,
  exactPose, phaseOffsets = [], reservedAt, isCurrent,
}) {
  const refuse = state => ({ ok: false, state, advisoryOnly: true, terrainChecked: false, grantsPlacementAuthority: false });
  const layer = world?.manual14Layer;
  if (!Array.isArray(phaseOffsets)) return refuse('invalid-native-owner-advisory-input');
  const offsets = [[0, 0], ...phaseOffsets];
  if (!layer || layer.world !== world || typeof layer.entriesInSection !== 'function' ||
      typeof layer.get !== 'function' || typeof layer.allowCompactPack1 !== 'boolean' ||
      typeof isCurrent !== 'function' || typeof reservedAt !== 'function' ||
      typeof buildHearthsDoorSuccessor !== 'function' || !xyz(exactPose?.origin) ||
      ![0, 1, 2, 3].includes(exactPose.turns) || offsets.length > 9 ||
      !offsets.every(pair => Array.isArray(pair) && pair.length === 2 &&
        pair.every(n => Number.isSafeInteger(n) && Math.abs(n) <= 3)) ||
      new Set(offsets.map(coord)).size !== offsets.length) return refuse('invalid-native-owner-advisory-input');
  if (blueprint?.id !== canonicalId || digest(blueprint) !== sourceVersion ||
      contract?.canonicalId !== canonicalId || contract.sourceVersion !== sourceVersion ||
      !contract.orientations?.includes(exactPose.turns) || contract.entrances?.[0]?.facing !== 'north') return refuse('unverified-original-or-turn');
  const tick = createMobSourceRevision(world), first = tick(), revision = layer.upperRevision;
  const current = () => isCurrent() === true && world.manual14Layer === layer &&
    layer.upperRevision === revision && tick() === first;
  if (!current()) return refuse('stale-native-owner');
  const overlay = buildHearthsDoorSuccessor(blueprint);
  if (!overlay?.original || digest(overlay.original) !== sourceVersion || !Array.isArray(overlay.staticPlacements))
    return refuse('unverified-receiving-overlay');
  const authored = overlay.staticPlacements.filter(manual);
  if (authored.length > MANUAL14_EXPANDED_MAX_CELLS || !authored.every(row => xyz(row.at)) ||
      new Set(authored.map(row => coord(row.at))).size !== authored.length) return refuse('unverified-manual14-source-rows');
  const results = [], residentSections = new Map(), costs = new Map();
  for (const [dx, dz] of offsets) {
    if (!current()) return refuse('stale-native-owner');
    const pose = { origin: [exactPose.origin[0] + dx, exactPose.origin[1], exactPose.origin[2] + dz], turns: exactPose.turns };
    const facing = ['north', 'east', 'south', 'west'][pose.turns];
    const { at } = housePositions(overlay, { ...pose, entrances: [{ facing }] });
    const groups = new Map();
    const collision = { existingManual14: 0, reservedOrUnknown: 0, outOfHeight: 0 };
    for (const cell of authored) {
      const point = at(cell.at);
      if (!point.every(Number.isSafeInteger) || !physicalCellY(point[1])) { collision.outOfHeight++; continue; }
      if (layer.get(point)) { collision.existingManual14++; continue; }
      if (reservedAt(...point) !== false) collision.reservedOrUnknown++;
      const original = resolveHearthCell(cell);
      const orientation = (original.orientation + pose.turns) % 4;
      const shape = pose.turns === 0 ? original : resolveHearthCell({ ...cell, orientation });
      const row = { at: point, asset: cell.asset, numericId: shape.numericId, sourcePack: shape.sourcePack,
        orientation, variant: shape.variant, shape };
      put(groups, manual14ChunkKey(point), row);
    }
    const measured = [];
    for (const [key, authoredRows] of groups) {
      if (!residentSections.has(key)) {
        const native = layer.entriesInSection(...key.split(',').map(Number));
        if (!Array.isArray(native) || !native.every(row => manual(row) && manual14ChunkKey(row.at) === key) ||
            new Set(native.map(row => coord(row.at))).size !== native.length) return refuse('unverified-native-owner-rows');
        residentSections.set(key, native);
      }
      const retained = residentSections.get(key);
      if (retained.length + authoredRows.length > MANUAL14_MAX_CELLS) return refuse('unsupported-native-section-row-count');
      measured.push(measureManual14Section({ section: key, authored: authoredRows, retained,
        allowCompactPack1: layer.allowCompactPack1, costMemo: costs }));
    }
    const budgetFits = collision.existingManual14 || collision.outOfHeight ? null :
      measured.every(section => !section.nativeRefusal);
    const ownershipClear = Object.values(collision).every(count => count === 0);
    results.push({ basis: dx || dz ? 'virtual-phase-not-relocation' : 'exact-owner-budget-model',
      delta: [dx, dz], residues: [phase(pose.origin[0]), phase(pose.origin[2])], fixedY: pose.origin[1], turns: pose.turns,
      budgetFits, ownershipClear, worthNativePreflight: budgetFits === true && ownershipClear,
      authoredCells: authored.length, collision, sections: measured });
  }
  if (!current()) return refuse('stale-native-owner');
  const ownerPins = [...residentSections.entries()].map(([key, rows]) => ({
    section: key, count: rows.length, sha256: digest(rows.map(({ at, asset, numericId, orientation, variant }) =>
      ({ at, asset, numericId, orientation, variant }))),
  }));
  return { ok: true, state: 'manual14-section-advisory', advisoryOnly: true, terrainChecked: false,
    grantsPlacementAuthority: false, canonicalId, sourceVersion, scope: { seed: world.seed,
      generator: world.base?.generationProfile?.generator },
    limits: sectionLimits, allowCompactPack1: layer.allowCompactPack1, residentSections: ownerPins, phases: results };
}
