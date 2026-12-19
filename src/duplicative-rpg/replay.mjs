const before = (a, b) => a.at < b.at || a.at === b.at && a.actor.id < b.actor.id;

export class ReplayQueue {
  #heap = [];
  get size() { return this.#heap.length; }
  get next() { return this.#heap[0]?.at ?? Infinity; }

  add(actor, cursor, sequence = 0) {
    if (cursor.done) return;
    const heap = this.#heap, entry = {actor, cursor, sequence, at: cursor.nextTick()};
    let i = heap.length;
    heap.push(entry);
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!before(entry, heap[parent])) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = entry;
  }

  get first() { return this.#heap[0]; }

  step() {
    const heap = this.#heap, entry = heap[0];
    const next = entry.cursor.nextTick();
    let replacement = entry;
    if (next === Infinity) {
      replacement = heap.pop();
      if (!heap.length) return;
    } else {
      entry.sequence++;
      if (entry.at === next) return;
      entry.at = next;
    }
    let i = 0;
    for (let child = 1; child < heap.length; child = i * 2 + 1) {
      if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
      if (!before(heap[child], replacement)) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = replacement;
  }
}

const SIDE = 16;
const key = (x, z) => x + ',' + z;

export class ActorSpatialIndex {
  #dimensions = new Map();
  #size = 0;
  get size() { return this.#size; }

  insert(actor) {
    let buckets = this.#dimensions.get(actor.dimension);
    if (!buckets) this.#dimensions.set(actor.dimension, buckets = new Map());
    const x = Math.floor(actor.pose.x / SIDE), z = Math.floor(actor.pose.z / SIDE);
    const k = actor.spatialBucket = key(x,z);
    let bucket = buckets.get(k);
    if (!bucket) buckets.set(k, bucket = {x, z, actors: new Map()});
    bucket.actors.set(actor.id, actor);
    this.#size++;
  }

  remove(actor) {
    const buckets = this.#dimensions.get(actor.dimension), k = actor.spatialBucket;
    const bucket = buckets?.get(k);
    if (!bucket?.actors.delete(actor.id)) return;
    this.#size--;
    if (!bucket.actors.size) buckets.delete(k);
    if (!buckets.size) this.#dimensions.delete(actor.dimension);
  }

  move(actor, dimension, pose) {
    if (actor.dimension === dimension && Math.floor(actor.pose.x / SIDE) === Math.floor(pose.x / SIDE) &&
        Math.floor(actor.pose.z / SIDE) === Math.floor(pose.z / SIDE)) {
      actor.pose = pose;
      return;
    }
    this.remove(actor);
    actor.dimension = dimension;
    actor.pose = pose;
    this.insert(actor);
  }

  *#bucketsWithin(dimension, minX, minZ, maxX, maxZ) {
    if (![minX, minZ, maxX, maxZ].every(Number.isFinite) || minX >= maxX || minZ >= maxZ)
      throw new Error('Invalid actor viewport');
    const buckets = this.#dimensions.get(dimension);
    if (!buckets) return;
    const left = Math.floor(minX / SIDE), top = Math.floor(minZ / SIDE);
    const right = Math.ceil(maxX / SIDE), bottom = Math.ceil(maxZ / SIDE);
    if ((right - left) * (bottom - top) > buckets.size) {
      // Preserve historical insertion order, while skipping buckets that cannot
      // contain any visible actor. Edge buckets still use exact pose clipping.
      for (const {x, z, actors} of buckets.values())
        if (x >= left && x < right && z >= top && z < bottom) yield actors;
      return;
    }
    for (let x = left; x < right; x++) {
      for (let z = top; z < bottom; z++) {
        const bucket = buckets.get(key(x, z));
        if (bucket) yield bucket.actors;
      }
    }
  }

  *within(dimension, minX, minZ, maxX, maxZ) {
    for (const bucket of this.#bucketsWithin(dimension, minX, minZ, maxX, maxZ)) {
      for (const actor of bucket.values()) {
        const {x, z} = actor.pose;
        if (x >= minX && x < maxX && z >= minZ && z < maxZ) yield actor;
      }
    }
  }

  visit(dimension, minX, minZ, maxX, maxZ, visit) {
    for (const bucket of this.#bucketsWithin(dimension, minX, minZ, maxX, maxZ)) {
      for (const {pose, id} of bucket.values()) {
        if (pose.x >= minX && pose.x < maxX && pose.z >= minZ && pose.z < maxZ) visit(pose, id);
      }
    }
  }
}
