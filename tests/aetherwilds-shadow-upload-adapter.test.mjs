import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stageEditedChunkBuffers } from '../src/gpu-recovery.mjs';
import { installShadowUploadObserver, originalShadowUploadPlan } from './helpers/aetherwilds-shadow-upload-fault.mjs';

test('the installed Shadow observer targets exact original packed buffers and forwards native uploads', () => {
  const original = JSON.parse(readFileSync(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v580-dreadmire-shadow-native.json', import.meta.url)));
  const plan = originalShadowUploadPlan(original, 'mythwrought-world-ascension-v121');
  assert.deepEqual(plan.targets.map(({ length, sha256 }) => [length, sha256]), [
    [147096, '85b9989e438bc7a86496960da2e961b61a349cf3bc843a141683cca1040537b0'],
    [88128, 'fcaec7a910c279c684f6abd45bbc0f54480801070fb8cd911fa2f4cc99785ef3'],
  ]);
  const [faulted, healthy] = plan.targets.map(target =>
    new Float32Array(Uint8Array.from(Buffer.from(target.bytes, 'base64')).buffer));
  class NativeUploadPort {
    NO_ERROR = 0;
    OUT_OF_MEMORY = 1285;
    ARRAY_BUFFER = 34962;
    ARRAY_BUFFER_BINDING = 34964;
    STATIC_DRAW = 35044;
    writes = [];
    createBuffer() { return {}; }
    bindBuffer(_target, buffer) { this.bound = buffer; }
    bufferData(_target, vertices) { this.writes.push(vertices); }
    getParameter() { return this.bound; }
    getError() { return this.NO_ERROR; }
    deleteBuffer() {}
    isContextLost() { return false; }
  }
  const { bufferData, getError, deleteBuffer } = NativeUploadPort.prototype;
  const gl = new NativeUploadPort();
  const submit = vertices => stageEditedChunkBuffers(gl, [{ section: -3, vertices, water: new Float32Array() }]);
  globalThis.WebGL2RenderingContext = NativeUploadPort;
  installShadowUploadObserver(plan);
  const probe = globalThis.__mythwroughtShadowUpload;
  try {
    gl.canvas = { id: 'another-canvas' };
    submit(faulted);
    gl.canvas = { id: 'scene' };
    const different = faulted.slice();
    different[0] += 1;
    submit(different);
    assert.deepEqual(probe.snapshot(), []);
    assert.throws(() => submit(faulted), /WebGL edit batch upload error 1285/);
    assert.equal(gl.writes.at(-1), faulted);
    const failed = probe.snapshot();
    assert.deepEqual(failed.map(row => row.event), ['upload', 'result', 'deleted']);
    assert.deepEqual([failed[1].actual, failed[1].code, failed[1].injected], [0, 1285, true]);
    assert.equal(failed[2].buffer, failed[1].buffer);
    submit(healthy);
    assert.equal(gl.writes.at(-1), healthy);
    assert.deepEqual([probe.snapshot().at(-1).key, probe.snapshot().at(-1).code], [plan.healthy, 0]);
    probe.release();
    submit(faulted);
    assert.deepEqual([probe.snapshot().at(-1).key, probe.snapshot().at(-1).code], [plan.faulted, 0]);
  } finally {
    probe.restore();
    delete globalThis.WebGL2RenderingContext;
  }
  assert.deepEqual([NativeUploadPort.prototype.bufferData, NativeUploadPort.prototype.getError,
    NativeUploadPort.prototype.deleteBuffer], [bufferData, getError, deleteBuffer]);
});
