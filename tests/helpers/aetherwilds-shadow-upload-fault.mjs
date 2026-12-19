import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BLOCK, BODY_HEIGHT, collides } from '../../src/voxel.mjs';
import { physicalBodyRegions } from '../../src/world-height.mjs';
import { createAetherwildsArrival } from '../../src/world-ascension/aetherwilds-arrival.mjs';

export function originalShadowUploadPlan(original, generator) {
  const faulted = '-95,67,-3', healthy = '-95,67,-2';
  const warmPose = [-1512.5, -35, 1079.5];
  assert.deepEqual([original.seed, generator, original.site], [-757, 'mythwrought-world-ascension-v121',
    'aw:underground25:entry-trial:3009692879:-1565:-39:1080:3']);
  const terrain = createAetherwildsArrival(original.seed, { generator });
  const trial = terrain.regionalTrials.trials.shadow;
  assert.equal(trial.definition.site, original.site);
  trial.openTrial();
  const [x, feet, z] = warmPose;
  assert.ok(!collides(terrain.world, x, feet + .01, z) && collides(terrain.world, x, feet - .05, z));
  assert.deepEqual(physicalBodyRegions({ x, feet: feet - .05, z, height: BODY_HEIGHT + .05 }).map(owner => owner.key),
    [healthy, faulted]);
  assert.notEqual(terrain.world.get(...original.galleryGate), BLOCK.AIR);

  function meshBytes(key) {
    const vertices = terrain.meshChunk(...key.split(',').map(Number));
    return Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength);
  }
  const previous = new Map([faulted, healthy].map(key => [key, meshBytes(key)]));
  assert.equal(trial.openGallery(original.activations.at(-1).state, 5).length, original.changed[0]);
  assert.equal(terrain.world.get(...original.galleryGate), BLOCK.AIR);
  const targets = [faulted, healthy].map(key => {
    const bytes = meshBytes(key);
    assert.ok(bytes.length > 0 && !bytes.equals(previous.get(key)));
    return { key, bytes: bytes.toString('base64'), length: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex') };
  });
  return { faulted, healthy, warmPose, targets };
}

// Serialized by Playwright into the page. The existing renderer receives the
// original typed bytes through real WebGL2 before one numeric result is injected.
export function installShadowUploadObserver({ faulted, targets }) {
  const name = '__mythwroughtShadowUpload';
  const prototype = WebGL2RenderingContext.prototype;
  if (globalThis[name]) throw Error('Shadow upload observer is already installed');
  const { bufferData, getError, deleteBuffer } = prototype;
  const expected = targets.map(target => ({ key: target.key, bytes: Uint8Array.from(atob(target.bytes), c => c.charCodeAt(0)) }));
  const events = [], pending = new WeakMap(), staged = new WeakMap();
  let blockFaulted = true, sequence = 0;
  prototype.bufferData = function(...args) {
    const result = bufferData.apply(this, args);
    const [target, data, usage] = args;
    if (this.canvas?.id !== 'scene' || target !== this.ARRAY_BUFFER || usage !== this.STATIC_DRAW ||
        !(data instanceof Float32Array)) return result;
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const match = expected.find(row => row.bytes.length === bytes.length && row.bytes.every((value, index) => value === bytes[index]));
    if (!match) return result;
    const buffer = this.getParameter(this.ARRAY_BUFFER_BINDING);
    if (!buffer) throw Error('Matched Shadow upload has no staged buffer');
    const row = { key: match.key, buffer: ++sequence, bytes: bytes.length };
    staged.set(buffer, row);
    pending.set(this, row);
    events.push({ ...row, event: 'upload', time: performance.now() });
    return result;
  };
  prototype.getError = function() {
    const actual = getError.call(this);
    const row = pending.get(this);
    if (!row) return actual;
    pending.delete(this);
    const injected = actual === this.NO_ERROR && blockFaulted && row.key === faulted;
    const code = injected ? this.OUT_OF_MEMORY : actual;
    events.push({ ...row, event: 'result', code, actual, injected, time: performance.now() });
    return code;
  };
  prototype.deleteBuffer = function(buffer) {
    const result = deleteBuffer.call(this, buffer);
    const row = buffer && staged.get(buffer);
    if (row) events.push({ ...row, event: 'deleted', time: performance.now() });
    return result;
  };
  globalThis[name] = Object.freeze({
    release() { blockFaulted = false; },
    snapshot() { return events.slice(); },
    restore() {
      Object.assign(prototype, { bufferData, getError, deleteBuffer });
      delete globalThis[name];
    },
  });
}
