import {PHYSICAL_LAYER_COUNT, PHYSICAL_MIN_Y, physicalCellY} from '../world-height.mjs';

export const MIN_COLUMN = -2147483648;
export const MAX_COLUMN = 2147483647;
const TILE = 16;
const MAX_SCALE = 2 ** 32;
const tileKey = (x, z) => x + ',' + z;
const columnKey = (dimension, x, z) => dimension + ':' + tileKey(x, z);
export const columnCoordinate = n => Number.isInteger(n) && n >= MIN_COLUMN && n <= MAX_COLUMN;

export class ColumnIndex {
  #dimensions = new Map();
  count = 0;

  #tiles(dimension) {
    let tiles = this.#dimensions.get(dimension);
    if (!tiles) {
      tiles = {rows: new Map(), levels: new Map()};
      this.#dimensions.set(dimension, tiles);
    }
    return tiles;
  }

  add(dimension, x, z) {
    if (!dimension || !columnCoordinate(x) || !columnCoordinate(z)) throw new Error('Invalid column');
    const tiles = this.#tiles(dimension), tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    const key = tileKey(tx, tz);
    let rows = tiles.rows.get(key);
    if (!rows) tiles.rows.set(key, rows = new Uint16Array(TILE));
    const dz = z - tz * TILE, bit = 1 << (x - tx * TILE);
    if (rows[dz] & bit) return false;
    rows[dz] |= bit;
    this.#addCounts(tiles,x,z,1);
    return true;
  }

  #addCounts(tiles,x,z,count) {
    this.count += count;
    for (let scale = TILE; scale <= MAX_SCALE; scale *= 2) {
      let level = tiles.levels.get(scale);
      if (!level) tiles.levels.set(scale, level = new Map());
      const parent = tileKey(Math.floor(x / scale), Math.floor(z / scale));
      level.set(parent, (level.get(parent) ?? 0) + count);
    }
  }

  has(dimension, x, z) {
    if (!columnCoordinate(x) || !columnCoordinate(z)) return false;
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    const rows = this.#dimensions.get(dimension)?.rows.get(tileKey(tx, tz));
    return Boolean(rows?.[z - tz * TILE] & (1 << (x - tx * TILE)));
  }

  // A map pixel uses a power-of-two world-aligned square. Counts preserve the
  // coverage of partially discovered squares when zoomed out.
  coverage(dimension, x, z, scale) {
    if (!Number.isInteger(Math.log2(scale)) || scale < 1 || scale > MAX_SCALE ||
        x % scale !== 0 || z % scale !== 0) throw new Error('Invalid map square');
    const tiles = this.#dimensions.get(dimension);
    if (!tiles) return 0;
    if (scale >= TILE) return tiles.levels.get(scale)?.get(tileKey(x / scale, z / scale)) ?? 0;
    if (scale === 1) return Number(this.has(dimension, x, z));
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    const rows = tiles.rows.get(tileKey(tx, tz));
    if (!rows) return 0;
    const mask = ((1 << scale) - 1) << (x - tx * TILE);
    let count = 0;
    for (let dz = z - tz * TILE, end = dz + scale; dz < end; dz++) {
      for (let bits = rows[dz] & mask; bits; bits &= bits - 1) count++;
    }
    return count;
  }

  *tiles() {
    for (const [dimension, {rows}] of this.#dimensions)
      for (const [key, data] of rows) yield [dimension, ...key.split(',').map(Number), [...data]];
  }

  static restore(rows) {
    if (!Array.isArray(rows)) throw new Error('Invalid discovery index');
    const index = new ColumnIndex(), seen = new Set();
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 4) throw new Error('Invalid discovery tile');
      const [dimension, x, z, masks] = row;
      if (typeof dimension !== 'string' || !dimension || !Number.isInteger(x) || !Number.isInteger(z) ||
          !columnCoordinate(x * TILE) || !columnCoordinate(z * TILE) ||
          !Array.isArray(masks) || masks.length !== TILE ||
          masks.some(mask => !Number.isInteger(mask) || mask < 0 || mask >= 65536) ||
          !masks.some(Boolean)) throw new Error('Invalid discovery tile');
      const key = JSON.stringify([dimension, x, z]);
      if (seen.has(key)) throw new Error('Duplicate discovery tile');
      seen.add(key);
      let count = 0;
      for (const mask of masks)
        for (let bits = mask; bits; bits &= bits - 1) count++;
      const tiles = index.#tiles(dimension);
      tiles.rows.set(tileKey(x,z), Uint16Array.from(masks));
      index.#addCounts(tiles,x*TILE,z*TILE,count);
    }
    return index;
  }
}

export class TemporalTerrain {
  #openSource;
  #sources = new Map();
  #cache = new Map();
  #cacheLimit;
  #covered = new Map();
  #discovered;
  #physical = new ColumnIndex();

  constructor(openSource, discovered = new ColumnIndex(), {cacheColumns = 512} = {}) {
    if (typeof openSource !== 'function' || !Number.isSafeInteger(cacheColumns) || cacheColumns < 9)
      throw new Error('Invalid terrain source or cache budget');
    this.#openSource = openSource;
    this.#discovered = discovered;
    this.#cacheLimit = cacheColumns;
  }

  get discoveredCount() { return this.#discovered.count; }
  get materializedCount() { return this.#physical.count; }
  get cacheBytes() { return this.#cache.size * PHYSICAL_LAYER_COUNT * 2; }
  get discovery() { return [...this.#discovered.tiles()]; }
  fork() { return new TemporalTerrain(this.#openSource, this.#discovered, {cacheColumns: this.#cacheLimit}); }
  has(dimension, x, z) { return this.#physical.has(dimension, x, z); }
  coverage(dimension, x, z, scale) {
    return {
      historical: this.#discovered.coverage(dimension, x, z, scale),
      physical: this.#physical.coverage(dimension, x, z, scale)
    };
  }

  #source(dimension) {
    if (!this.#sources.has(dimension)) {
      const source = this.#openSource(dimension);
      if (typeof source?.natural !== 'function') throw new Error('Unknown terrain source: ' + dimension);
      this.#sources.set(dimension, source);
    }
    return this.#sources.get(dimension);
  }

  #sample(dimension, x, z) {
    const source = this.#source(dimension), cells = new Uint16Array(PHYSICAL_LAYER_COUNT);
    for (let i = 0; i < cells.length; i++) {
      const id = source.natural(x, i + PHYSICAL_MIN_Y, z);
      if (!Number.isInteger(id) || id < 0 || id >= 65535) throw new Error('Invalid canonical voxel');
      cells[i] = id;
    }
    return cells;
  }

  #cacheColumn(key, cells) {
    this.#cache.set(key, cells);
    if (this.#cache.size > this.#cacheLimit) this.#cache.delete(this.#cache.keys().next().value);
  }

  occupy(dimension, x, z) {
    if (typeof dimension !== 'string' || !dimension || !columnCoordinate(x - 1) ||
        !columnCoordinate(x + 1) || !columnCoordinate(z - 1) || !columnCoordinate(z + 1) ||
        !Number.isInteger(x) || !Number.isInteger(z)) throw new Error('Invalid occupied block column');
    const center = tileKey(x, z);
    let covered = this.#covered.get(dimension);
    if (!covered) this.#covered.set(dimension, covered = new Set());
    if (covered.has(center)) return [];
    const fresh = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const bx = x + dx, bz = z + dz;
        if (!this.#physical.has(dimension, bx, bz)) fresh.push([bx, bz, this.#sample(dimension, bx, bz)]);
      }
    }
    for (const [bx, bz, cells] of fresh) {
      this.#physical.add(dimension, bx, bz);
      this.#discovered.add(dimension, bx, bz);
      this.#cacheColumn(columnKey(dimension, bx, bz), cells);
    }
    covered.add(center);
    // Optimization only. Rechecking a forgotten center cannot generate it again.
    if (covered.size > 4096) covered.delete(covered.values().next().value);
    return fresh.map(([bx, bz]) => [bx, bz]);
  }

  natural(dimension, x, y, z) {
    if (!physicalCellY(y) || !this.has(dimension, x, z)) return 0;
    return this.#readNatural(dimension,x,y,z);
  }

  #readNatural(dimension,x,y,z) {
    const key = columnKey(dimension, x, z);
    const cells = this.#cache.get(key);
    // A mesh or map read outside the stencil never reaches the provider. A
    // resident-column cache miss reads only the requested canonical voxel.
    return cells ? cells[y - PHYSICAL_MIN_Y] : this.#source(dimension).natural(x, y, z);
  }

  get(dimension, x, y, z) {
    if (!physicalCellY(y) || !this.has(dimension, x, z)) return 0;
    return this.#source(dimension).edited?.(x, y, z) ?? this.#readNatural(dimension, x, y, z);
  }

  set(dimension, x, y, z, id, rotation = 0) {
    if (!physicalCellY(y) || !this.has(dimension, x, z)) return false;
    return this.#source(dimension).set?.(x, y, z, id, rotation) ?? false;
  }

  view(dimension) {
    const source = this.#source(dimension);
    return Object.freeze({
      seed: source.seed, generationProfile: source.profile,
      hasColumn: (x, z) => this.has(dimension, x, z),
      hasNaturalNonCubeShapes: source.naturalShapes === true,
      get biomeCellCount() { return source.biomeCount?.() ?? 0; },
      pack2Cells: Object.freeze({get size() { return source.overlayCells?.size ?? 0; }}),
      get: (x, y, z) => this.get(dimension, x, y, z),
      rotationAt: (x, y, z) => this.has(dimension, x, z) ? source.rotationAt?.(x, y, z) ?? 0 : 0,
      getPack2State: (x, y, z) => this.has(dimension, x, z) ? source.getPack2State?.(x, y, z) : undefined
    });
  }
}

// Enumerate accepted continuous motion in voxel coordinates. At a corner only
// the diagonally entered column is occupied. Teleports use a separate event.
export function* crossedColumns(from, to) {
  let x = Math.floor(from.x), z = Math.floor(from.z);
  const endX = Math.floor(to.x), endZ = Math.floor(to.z);
  const dx = to.x - from.x, dz = to.z - from.z;
  const stepX = Math.sign(dx), stepZ = Math.sign(dz);
  const distanceX = Math.abs(dx), distanceZ = Math.abs(dz);
  while (x !== endX || z !== endZ) {
    const nextX = x === endX ? Infinity : Math.abs(x + (stepX > 0 ? 1 : 0) - from.x) / distanceX;
    const nextZ = z === endZ ? Infinity : Math.abs(z + (stepZ > 0 ? 1 : 0) - from.z) / distanceZ;
    if (nextX <= nextZ) x += stepX;
    if (nextZ <= nextX) z += stepZ;
    yield [x, z, Math.min(nextX, nextZ)];
  }
}
