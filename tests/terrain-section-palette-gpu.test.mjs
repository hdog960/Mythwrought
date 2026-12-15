import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeUpperSectionPalette } from '../src/terrain-section-palette.mjs';
import { uploadUpperSectionPalette } from '../src/terrain-section-palette-gpu.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES } from '../src/world-height-budget.mjs';

const locations = { atPos: 2, atUv: 3, atPaletteIds: 5 };
const units = { rgbUnit: 4, materialUnit: 6 };

function section() {
  const a = [0x80000000, 0x3f800000, 0, 0x7fc00011, 0x3e800000, 0x80000000, 0, 0x3f800000, 0x41a80000];
  const b = [0, ...a.slice(1, 8), 0x40400000];
  const c = [1, ...a.slice(1, 8), 0x41fc0000]; // 31.5 keeps a nonzero fractional material field.
  return encodeUpperSectionPalette([new Float32Array(Uint32Array.from([...a, ...b, ...c, ...a, ...c, ...b]).buffer)]);
}

class RecordingGpu {
  constructor(fault = null) {
    const symbols = (
      'MAX_VERTEX_ATTRIBS MAX_TEXTURE_SIZE MAX_COMBINED_TEXTURE_IMAGE_UNITS MAX_VERTEX_TEXTURE_IMAGE_UNITS ' +
      'VERTEX_ARRAY_BINDING ARRAY_BUFFER_BINDING TEXTURE_BINDING_2D PIXEL_UNPACK_BUFFER_BINDING ' +
      'UNPACK_ALIGNMENT UNPACK_ROW_LENGTH UNPACK_SKIP_ROWS UNPACK_SKIP_PIXELS UNPACK_FLIP_Y_WEBGL UNPACK_PREMULTIPLY_ALPHA_WEBGL ' +
      'ARRAY_BUFFER ELEMENT_ARRAY_BUFFER PIXEL_UNPACK_BUFFER STATIC_DRAW FLOAT UNSIGNED_SHORT TRIANGLES ' +
      'TEXTURE_2D TEXTURE_MIN_FILTER TEXTURE_MAG_FILTER TEXTURE_WRAP_S TEXTURE_WRAP_T NEAREST CLAMP_TO_EDGE ' +
      'RGBA32UI RGBA_INTEGER R32UI RED_INTEGER UNSIGNED_INT ACTIVE_TEXTURE SAMPLER_BINDING'
    ).split(' ');
    for (const symbol of symbols) this[symbol] = symbol;
    this.TEXTURE0 = 100;
    this.NO_ERROR = 0;
    this.OUT_OF_MEMORY = 1285;
    this.fault = fault;
    this.error = 0;
    this.lost = false;
    this.allocated = [];
    this.deleted = [];
    this.created = 0;
    this.draws = [];
    this.active = this.TEXTURE0 + 5;
    this.vao = { old: true, index: { old: true } };
    this.array = { old: true };
    this.pbo = { old: true };
    this.textures = new Map([[this.TEXTURE0 + 4, { old: true }], [this.TEXTURE0 + 5, { old: true }], [this.TEXTURE0 + 6, { old: true }]]);
    this.samplers = new Map([[4, { old: true }], [6, { old: true }]]);
    this.unpack = new Map([
      [this.UNPACK_ALIGNMENT, 8], [this.UNPACK_ROW_LENGTH, 17], [this.UNPACK_SKIP_ROWS, 3],
      [this.UNPACK_SKIP_PIXELS, 2], [this.UNPACK_FLIP_Y_WEBGL, true], [this.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true],
    ]);
    this.limits = {
      MAX_VERTEX_ATTRIBS: 12, MAX_TEXTURE_SIZE: 256,
      MAX_COMBINED_TEXTURE_IMAGE_UNITS: 8, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 8,
    };
  }

  snapshot() {
    return {
      vao: this.vao, element: this.vao.index, array: this.array, pbo: this.pbo,
      active: this.active, textures: Array.from(this.textures), samplers: Array.from(this.samplers),
      unpack: Array.from(this.unpack),
    };
  }

  isContextLost() { return this.lost; }

  getError() {
    const error = this.error;
    this.error = this.NO_ERROR;
    return error;
  }

  getParameter(pname) {
    switch (pname) {
      case this.VERTEX_ARRAY_BINDING: return this.vao;
      case this.ARRAY_BUFFER_BINDING: return this.array;
      case this.TEXTURE_BINDING_2D: return this.textures.get(this.active) ?? null;
      case this.PIXEL_UNPACK_BUFFER_BINDING: return this.pbo;
      case this.ACTIVE_TEXTURE: return this.active;
      case this.SAMPLER_BINDING: return this.samplers.get(this.active - this.TEXTURE0) ?? null;
      default: return this.limits[pname] ?? this.unpack.get(pname);
    }
  }

  create(kind) {
    if (++this.created === this.fault?.allocation) return null;
    const value = { kind, id: this.created };
    this.allocated.push(value);
    return value;
  }

  delete(value) {
    assert.ok(this.allocated.includes(value), 'deleting a foreign GPU object');
    assert.ok(!this.deleted.includes(value), 'deleting an object twice');
    this.deleted.push(value);
  }

  createVertexArray() { return this.create('vao'); }
  createBuffer() { return this.create('buffer'); }
  createTexture() { return this.create('texture'); }
  deleteVertexArray(value) { this.delete(value); }
  deleteBuffer(value) { this.delete(value); }
  deleteTexture(value) { this.delete(value); }

  bindVertexArray(value) { this.vao = value; }
  bindBuffer(target, value) {
    switch (target) {
      case this.ARRAY_BUFFER: this.array = value; break;
      case this.ELEMENT_ARRAY_BUFFER: this.vao.index = value; break;
      case this.PIXEL_UNPACK_BUFFER: this.pbo = value; break;
      default: assert.fail('Unexpected buffer target');
    }
  }
  bufferData(target, data) {
    assert.ok(!this.vao.old);
    const buffer = target === this.ARRAY_BUFFER ? this.array : this.vao.index;
    buffer.data = data;
  }

  activeTexture(unit) { this.active = unit; }
  bindTexture(target, texture) {
    assert.equal(target, this.TEXTURE_2D);
    this.textures.set(this.active, texture);
  }
  bindSampler(unit, sampler) { this.samplers.set(unit, sampler); }
  pixelStorei(pname, value) { this.unpack.set(pname, value); }

  texParameteri(target, pname, value) {
    assert.equal(target, this.TEXTURE_2D);
    const texture = this.textures.get(this.active);
    texture.parameters ??= {};
    texture.parameters[pname] = value;
  }
  texImage2D(target, level, internal, width, height, border, format, type, data) {
    assert.equal(this.pbo, null);
    assert.deepEqual([...this.unpack.values()], [4, 0, 0, 0, false, false]);
    assert.deepEqual([target, level, height, border, type], [this.TEXTURE_2D, 0, 1, 0, this.UNSIGNED_INT]);
    assert.equal(data.length, width * (internal === this.RGBA32UI ? 4 : 1));
    const texture = this.textures.get(this.active);
    texture.image = { internal, width, format, data };
    if (internal === this.R32UI && this.fault?.material) this.error = this.OUT_OF_MEMORY;
    if (internal === this.R32UI && this.fault?.lost) this.lost = true;
  }

  enableVertexAttribArray(location) {
    assert.ok(!this.vao.old);
    (this.vao.enabled ??= []).push(location);
  }
  vertexAttribPointer(...args) { (this.vao.pointers ??= []).push(['float', this.array, ...args]); }
  vertexAttribIPointer(...args) { (this.vao.pointers ??= []).push(['integer', this.array, ...args]); }

  drawElements(...args) {
    assert.ok(!this.vao.old);
    assert.equal(this.samplers.get(units.rgbUnit), null);
    assert.equal(this.samplers.get(units.materialUnit), null);
    if (this.fault?.draw) throw Error('Injected draw failure');
    this.draws.push({
      args, vao: this.vao, rgb: this.textures.get(this.TEXTURE0 + units.rgbUnit),
      material: this.textures.get(this.TEXTURE0 + units.materialUnit),
    });
  }
}

test('the palette upload and draw preserve fields, topology, exact bytes and the previous stock bindings', () => {
  const gl = new RecordingGpu(), before = gl.snapshot(), mesh = section();
  const handle = uploadUpperSectionPalette(gl, mesh, locations);
  assert.deepEqual(gl.snapshot(), before);
  assert.equal(handle.stats, mesh.stats);
  assert.deepEqual(handle.draw(units), { draws: 1, vertices: 3, elements: 6, triangles: 2, bytes: 112 });
  assert.deepEqual(gl.snapshot(), before);
  const [{ args, vao, rgb, material }] = gl.draws;
  assert.deepEqual(args, [gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0]);
  assert.equal(vao.index.data, mesh.elements);
  assert.deepEqual([...vao.index.data], [0, 1, 2, 0, 2, 1]);
  assert.deepEqual(vao.enabled, [2, 3, 5]);
  assert.deepEqual(vao.pointers.map(([kind, buffer, ...pointer]) => {
    assert.equal(buffer.data, mesh.rows);
    return [kind, ...pointer];
  }), [
    ['float', 2, 3, gl.FLOAT, false, 24, 0],
    ['float', 3, 2, gl.FLOAT, false, 24, 12],
    ['integer', 5, 2, gl.UNSIGNED_SHORT, 24, 20],
  ]);
  for (const bank of [rgb, material]) {
    assert.deepEqual(bank.parameters, {
      TEXTURE_MIN_FILTER: gl.NEAREST, TEXTURE_MAG_FILTER: gl.NEAREST,
      TEXTURE_WRAP_S: gl.CLAMP_TO_EDGE, TEXTURE_WRAP_T: gl.CLAMP_TO_EDGE,
    });
  }
  assert.deepEqual(rgb.image, { internal: gl.RGBA32UI, width: 1, format: gl.RGBA_INTEGER, data: mesh.rgbPalette });
  assert.deepEqual([...rgb.image.data], [0x7fc00011, 0x3e800000, 0x80000000, 0]);
  assert.deepEqual(material.image, { internal: gl.R32UI, width: 3, format: gl.RED_INTEGER, data: mesh.materialPalette });
  assert.deepEqual([...material.image.data], [0x41a80000, 0x40400000, 0x41fc0000]);
  handle.dispose();
  handle.dispose();
  assert.deepEqual(new Set(gl.deleted), new Set(gl.allocated));
  assert.throws(() => handle.draw(units), /owner unavailable/);
  assert.deepEqual(gl.snapshot(), before);
});

test('a partial allocation, dictionary OOM or lost context retires only candidate objects', () => {
  for (const [fault, failure] of [
    [{ allocation: 5 }, /allocation unavailable/],
    [{ material: true }, /dictionary upload failed \(1285\)/],
    [{ lost: true }, /dictionary upload failed/],
  ]) {
    const gl = new RecordingGpu(fault), before = gl.snapshot();
    assert.throws(() => uploadUpperSectionPalette(gl, section(), locations), failure);
    assert.ok(gl.allocated.length >= 4);
    assert.deepEqual(new Set(gl.deleted), new Set(gl.allocated));
    assert.deepEqual(gl.snapshot(), before);
  }
});

test('unproven packets, malformed indices and companion byte deficits stop before GL allocation', () => {
  const gl = new RecordingGpu(), mesh = section(), before = gl.snapshot();
  const companionUploadBytes = UPPER_SECTION_BYTES - mesh.stats.uploadBytes;
  const companionStagingBytes = UPPER_STAGE_BYTES - mesh.stats.stagingBytes;
  assert.throws(() => uploadUpperSectionPalette(gl, { ...mesh }, locations), /Invalid direct/);
  assert.throws(() => uploadUpperSectionPalette(gl, mesh, { ...locations, atUv: locations.atPos }), /attribute locations/);
  assert.throws(() => uploadUpperSectionPalette(gl, mesh, { ...locations, companionUploadBytes: companionUploadBytes + 1 }),
    /section upload budget/);
  assert.throws(() => uploadUpperSectionPalette(gl, mesh, { ...locations, companionStagingBytes: companionStagingBytes + 1 }),
    /staging budget/);
  mesh.elements[0] = mesh.stats.vertexCount;
  assert.throws(() => uploadUpperSectionPalette(gl, mesh, locations), /invalid element/);
  assert.equal(gl.created, 0);
  assert.deepEqual(gl.snapshot(), before);
  mesh.elements[0] = 0;
  uploadUpperSectionPalette(gl, mesh, { ...locations, companionUploadBytes, companionStagingBytes }).dispose();
});

test('a draw refusal preserves the previous live renderer bindings for retry', () => {
  const gl = new RecordingGpu({ draw: true }), before = gl.snapshot();
  const handle = uploadUpperSectionPalette(gl, section(), locations);
  assert.throws(() => handle.draw({ ...units, materialUnit: units.rgbUnit }), /texture units/);
  assert.throws(() => handle.draw(units), /Injected draw failure/);
  assert.deepEqual(gl.draws, []);
  assert.deepEqual(gl.snapshot(), before);
  assert.deepEqual(gl.deleted, []);
  gl.fault = null;
  assert.equal(handle.draw(units).draws, 1);
  assert.deepEqual(gl.snapshot(), before);
  handle.dispose();
});