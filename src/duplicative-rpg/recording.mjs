import {assertPoseCoordinates, event, textId, tick} from './receipts.mjs';

const MAGIC = [77, 87, 68, 1];
const KIND = ['move', 'arrive', 'action', 'death'];
const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', {fatal: true});
const POSE_FIELDS = ['x', 'y', 'z', 'yaw', 'pitch'];
const receiptCache = new Map();
const VERIFIED_PREFIX = Symbol();

function decodeReceipt(text) {
  let value = receiptCache.get(text);
  if (value) return value;
  value = event({at:0,kind:'action',receipt:JSON.parse(text)}).receipt;
  if (JSON.stringify(value) !== text) throw new Error('Noncanonical action bytes');
  if (text.length <= 4096) {
    receiptCache.set(text,value);
    if (receiptCache.size > 256) receiptCache.delete(receiptCache.keys().next().value);
  }
  return value;
}

export function integrity(bytes) {
  let hash = 2166136261;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
  return hash >>> 0;
}

function putInteger(output, n) {
  while (n >= 128) {
    output.push(n % 128 + 128);
    n = Math.floor(n / 128);
  }
  output.push(n);
}

function putText(output, text) {
  const data = encoder.encode(text);
  putInteger(output, data.length);
  for (const byte of data) output.push(byte);
}

function putPose(output, pose, previous, current) {
  for (let i = 0; i < POSE_FIELDS.length; i++) {
    current.setFloat64(0, pose[POSE_FIELDS[i]], true);
    const offset = i * 8;
    let changed = 0;
    for (let b = 0; b < 8; b++)
      if (current.getUint8(b) !== previous[offset + b]) changed |= 1 << b;
    output.push(changed);
    for (let b = 0; b < 8; b++)
      if (changed & (1 << b)) output.push(previous[offset + b] = current.getUint8(b));
  }
}

export class LifetimeWriter {
  #id;
  #pieces = [];
  #pose = new Uint8Array(40);
  #poseScratch = new DataView(new ArrayBuffer(8));
  #at = 0;
  #ended = false;
  #tail = [];
  #length = MAGIC.length;
  #count = 0;

  constructor(id, {[VERIFIED_PREFIX]: prefix} = {}) {
    if (!tick(id) || id === 0) throw new Error('Invalid lifetime id');
    this.#id = id;
    if (prefix) {
      this.#pieces.push(prefix.data.subarray(MAGIC.length));
      this.#pose.set(prefix.pose);
      this.#at = prefix.last;
      this.#length = prefix.data.length;
      this.#count = prefix.count;
    }
  }

  get count() { return this.#count; }

  append(input) {
    if (this.#ended) throw new Error('Lifetime has already ended');
    const value = event(input);
    if (value.at < this.#at) throw new Error('Recording time moved backwards');
    const row = [];
    putInteger(row, value.at - this.#at);
    row.push(KIND.indexOf(value.kind));
    switch (value.kind) {
      case 'arrive':
        putText(row, value.dimension);
        putPose(row, value.pose, this.#pose, this.#poseScratch);
        break;
      case 'move': putPose(row, value.pose, this.#pose, this.#poseScratch); break;
      case 'action': putText(row, JSON.stringify(value.receipt)); break;
      case 'death': putText(row, value.cause); break;
    }
    for (const byte of row) this.#tail.push(byte);
    if (this.#tail.length >= 16384) {
      this.#pieces.push(Uint8Array.from(this.#tail));
      this.#tail = [];
    }
    this.#length += row.length;
    this.#at = value.at;
    this.#ended = value.kind === 'death';
    this.#count++;
  }

  snapshot() {
    const data = new Uint8Array(this.#length);
    data.set(MAGIC);
    let offset = MAGIC.length;
    for (const piece of this.#pieces) {
      data.set(piece, offset);
      offset += piece.length;
    }
    data.set(this.#tail, offset);
    return {id: this.#id, count: this.#count, last: this.#at, complete: this.#ended, hash: integrity(data), data};
  }
}

class LifetimeCursor {
  #data;
  #offset = MAGIC.length;
  #at = 0;
  #pending;
  #pose = new Uint8Array(40);
  #view = new DataView(this.#pose.buffer);
  #verify;

  constructor(data, verify) {
    this.#data = data;
    this.#verify = verify;
  }

  get done() { return this.#offset === this.#data.length && this.#pending === undefined; }
  poseBytes() { return this.#pose.slice(); }

  #byte() {
    if (this.#offset >= this.#data.length) throw new Error('Truncated lifetime recording');
    return this.#data[this.#offset++];
  }

  #integer() {
    let n = 0, factor = 1;
    for (let i = 0; i < 8; i++) {
      const byte = this.#byte();
      n += (byte & 127) * factor;
      if (byte < 128 && tick(n) && (i === 0 || byte > 0)) return n;
      if (byte < 128) break;
      factor *= 128;
    }
    throw new Error('Invalid lifetime integer');
  }

  #text() {
    const length = this.#integer();
    const start = this.#offset;
    if (length > this.#data.length - start) throw new Error('Truncated lifetime text');
    this.#offset += length;
    return decoder.decode(this.#data.subarray(start, this.#offset));
  }

  #readPose() {
    const data = this.#data, poseBytes = this.#pose;
    let cursor = this.#offset;
    for (let i = 0; i < POSE_FIELDS.length; i++) {
      const offset = i * 8;
      for (let changed = data[cursor++]; changed; changed &= changed - 1) {
        const byteIndex = 31 - Math.clz32(changed & -changed);
        poseBytes[offset + byteIndex] = data[cursor++];
      }
    }
    if (cursor > data.length) throw new Error('Truncated lifetime recording');
    this.#offset = cursor;
    const x = this.#view.getFloat64(0, true), y = this.#view.getFloat64(8, true), z = this.#view.getFloat64(16, true);
    const yaw = this.#view.getFloat64(24, true), pitch = this.#view.getFloat64(32, true);
    if (this.#verify) {
      // Archive validation needs the coordinates and rolling bytes, not a retained pose.
      assertPoseCoordinates(x, y, z, yaw, pitch);
      return undefined;
    }
    return Object.freeze({ x, y, z, yaw, pitch });
  }

  nextTick() {
    if (this.done) return Infinity;
    this.#pending ??= this.#at + this.#integer();
    if (!tick(this.#pending)) throw new Error('Invalid lifetime clock');
    return this.#pending;
  }

  read() {
    if (this.done) return null;
    this.#at = this.nextTick();
    this.#pending = undefined;
    const kind = KIND[this.#byte()], at = this.#at;
    switch (kind) {
      case 'move': return {at, kind, pose: this.#readPose()};
      case 'arrive': {
        const dimension = this.#text();
        if (this.#verify && !textId(dimension)) throw new Error('Invalid dimension');
        return {at, kind, dimension, pose: this.#readPose()};
      }
      case 'action':
        if (!tick(at)) throw new Error('Invalid action clock');
        return {at,kind,receipt:decodeReceipt(this.#text())};
      case 'death': {
        const row = {at, kind, cause: this.#text()};
        return this.#verify ? event(row) : row;
      }
      default: throw new Error('Unknown lifetime opcode');
    }
  }
}

export class LifetimeRecording {
  #data;
  #appendPose;

  constructor(snapshot, complete, bossOutcome, consumeSnapshot = false) {
    if (!tick(snapshot?.id) || snapshot.id === 0 || !tick(snapshot.count) || !tick(snapshot.last) ||
        snapshot.complete !== complete || !(snapshot.data instanceof Uint8Array))
      throw new Error('Invalid lifetime envelope');
    const {data} = snapshot;
    // Opt in only for the private, freshly cloned archive rows read from IndexedDB.
    const transferable = complete && consumeSnapshot && typeof structuredClone === 'function' &&
      data.buffer instanceof ArrayBuffer && data.byteOffset === 0 && data.byteLength === data.buffer.byteLength;
    if (transferable) {
      try { this.#data = structuredClone(data, {transfer: [data.buffer]}); }
      catch (error) { if (error.name !== 'DataCloneError') throw error; }
    }
    this.#data ??= new Uint8Array(data);
    if (MAGIC.some((byte, i) => this.#data[i] !== byte) || integrity(this.#data) !== snapshot.hash)
      throw new Error('Corrupted lifetime recording');
    const cursor = new LifetimeCursor(this.#data, true), best = new Map();
    let fastest = null;
    let count = 0, last = 0, dead = false;
    for (let row; (row = cursor.read());) {
      if (dead) throw new Error('Event after recorded death');
      count++;
      last = row.at;
      dead = row.kind === 'death';
      if (row.kind !== 'action') continue;
      const result = row.receipt.boss ? row.receipt : bossOutcome?.(row.receipt);
      if (!result) continue;
      const {boss, success} = result;
      best.set(boss,Math.min(best.get(boss) ?? Infinity, row.at));
      if (success) fastest = Math.min(fastest ?? Infinity,row.at);
    }
    if (count !== snapshot.count || last !== snapshot.last || dead !== complete)
      throw new Error('Incomplete lifetime recording');
    if (!complete) this.#appendPose = cursor.poseBytes();
    Object.assign(this, {id: snapshot.id, count, last, complete, hash: snapshot.hash, fastest,
      bossTimes: Object.freeze([...best].map(pair => Object.freeze(pair)))});
    Object.freeze(this);
  }

  cursor() { return new LifetimeCursor(this.#data); }
  resumeWriter() {
    if (this.complete) throw new Error('Completed lifetime is immutable');
    // The reader owns these verified bytes. The writer only adds new pieces and
    // copies the rolling pose state, so replay and subsequent saves cannot alter the prefix.
    return new LifetimeWriter(this.id, {[VERIFIED_PREFIX]: {
      data: this.#data, pose: this.#appendPose, last: this.last, count: this.count
    }});
  }
  bytes() { return {id: this.id, count: this.count, last: this.last, complete: this.complete,
    hash: this.hash, data: new Uint8Array(this.#data)}; }
  get byteLength() { return this.#data.byteLength; }
}
