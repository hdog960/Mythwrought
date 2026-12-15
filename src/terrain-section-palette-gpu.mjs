import { UPPER_SECTION_PALETTE_LAYOUT, upperSectionPaletteUploadInfo } from './terrain-section-palette.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from './world-height-budget.mjs';

const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

function checkGraphics(gl, action) {
  const error = gl.getError();
  if (error !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL upper palette ' + action + ' failed (' + error + ')');
}

function uploadBank(gl, texture, words, width, internal, format) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, 1, 0, format, gl.UNSIGNED_INT, words);
}

function nonnegative(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Stage a private VAO, element and vertex buffers, and two immutable integer banks.
 * The caller still owns section publication, aggregate admission and context recovery.
 */
export function uploadUpperSectionPalette(gl, mesh, {
  atPos, atUv, atPaletteIds, companionUploadBytes = 0, companionStagingBytes = 0,
} = {}) {
  const stats = upperSectionPaletteUploadInfo(mesh);
  if (!nonnegative(companionUploadBytes) || !nonnegative(companionStagingBytes))
    throw TypeError('Invalid upper terrain palette companion bytes');
  if (stats.uploadBytes + companionUploadBytes > UPPER_SECTION_BYTES)
    throw new UpperTerrainBudgetExceeded('Upper terrain palette and companion exceed the section upload budget');
  if (stats.stagingBytes + companionStagingBytes > UPPER_STAGE_BYTES)
    throw new UpperTerrainBudgetExceeded('Upper terrain palette and companion exceed the staging budget');
  if (!littleEndian || !gl || typeof gl.vertexAttribIPointer !== 'function' ||
      typeof gl.isContextLost !== 'function' || gl.isContextLost())
    throw Error('No usable WebGL2 upper palette context');

  const maxAttributes = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
  const locations = [atPos, atUv, atPaletteIds];
  if (new Set(locations).size !== locations.length ||
      !locations.every(location => nonnegative(location) && location < maxAttributes))
    throw TypeError('Invalid upper terrain palette attribute locations');
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const maxUnits = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  if (Math.max(stats.rgbEntries, stats.materialEntries) > maxTextureSize ||
      maxUnits < 2 || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2)
    throw Error('WebGL upper palette texture capacity unavailable');
  // Use the same bounded stale-error policy as the existing terrain uploads.
  let cleared = false;
  for (let attempt = 0; attempt < 8; attempt++) {
    if (gl.getError() === gl.NO_ERROR) {
      cleared = true;
      break;
    }
  }
  if (!cleared || gl.isContextLost()) throw Error('WebGL upper palette error queue did not clear before upload');

  const before = {
    vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    array: gl.getParameter(gl.ARRAY_BUFFER_BINDING),
    texture: gl.getParameter(gl.TEXTURE_BINDING_2D),
    unpackBuffer: gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING),
  };
  const unpack = [
    [gl.UNPACK_ALIGNMENT, 4],
    [gl.UNPACK_ROW_LENGTH, 0],
    [gl.UNPACK_SKIP_ROWS, 0],
    [gl.UNPACK_SKIP_PIXELS, 0],
    [gl.UNPACK_FLIP_Y_WEBGL, false],
    [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false],
  ].map(([pname, value]) => ({ pname, value, prior: gl.getParameter(pname) }));

  let vao, vertex, index, rgb, material, disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (vao) gl.deleteVertexArray(vao);
    if (vertex) gl.deleteBuffer(vertex);
    if (index) gl.deleteBuffer(index);
    if (rgb) gl.deleteTexture(rgb);
    if (material) gl.deleteTexture(material);
  }
  try {
    try {
      vao = gl.createVertexArray();
      vertex = gl.createBuffer();
      index = gl.createBuffer();
      rgb = gl.createTexture();
      material = gl.createTexture();
      if (!vao || !vertex || !index || !rgb || !material)
        throw Error('WebGL upper palette allocation unavailable');
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertex);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.rows, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.elements, gl.STATIC_DRAW);
      for (const location of locations) gl.enableVertexAttribArray(location);
      const { stride, position, uv, ids } = UPPER_SECTION_PALETTE_LAYOUT;
      gl.vertexAttribPointer(atPos, 3, gl.FLOAT, false, stride, position);
      gl.vertexAttribPointer(atUv, 2, gl.FLOAT, false, stride, uv);
      gl.vertexAttribIPointer(atPaletteIds, 2, gl.UNSIGNED_SHORT, stride, ids);
      checkGraphics(gl, 'geometry upload');

      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      for (const { pname, value } of unpack) gl.pixelStorei(pname, value);
      uploadBank(gl, rgb, mesh.rgbPalette, stats.rgbEntries, gl.RGBA32UI, gl.RGBA_INTEGER);
      uploadBank(gl, material, mesh.materialPalette, stats.materialEntries, gl.R32UI, gl.RED_INTEGER);
      checkGraphics(gl, 'dictionary upload');
    } finally {
      gl.bindVertexArray(before.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, before.array);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, before.unpackBuffer);
      for (const { pname, prior } of unpack) gl.pixelStorei(pname, prior);
      gl.bindTexture(gl.TEXTURE_2D, before.texture);
    }
    checkGraphics(gl, 'binding restoration');
  } catch (error) {
    dispose();
    throw error;
  }

  const issued = Object.freeze({
    draws: 1, vertices: stats.vertexCount, elements: stats.elementCount,
    triangles: stats.elementCount / 3, bytes: stats.uploadBytes,
  });

  // The caller's active program must use highp usampler2D banks, already set to
  // these units, and bitcast the selected RGB and full original material float.
  // Report submitted commands only. Do not poll GPU completion in the draw path.
  function draw({ rgbUnit, materialUnit }) {
    if (disposed || gl.isContextLost()) throw Error('WebGL upper palette draw owner unavailable');
    if (!nonnegative(rgbUnit) || rgbUnit >= maxUnits ||
        !nonnegative(materialUnit) || materialUnit >= maxUnits || rgbUnit === materialUnit)
      throw TypeError('Invalid upper terrain palette texture units');
    const previousVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    const previousUnit = gl.getParameter(gl.ACTIVE_TEXTURE);
    const bindings = [];
    try {
      for (const [unit, texture] of [[rgbUnit, rgb], [materialUnit, material]]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        bindings.push({ unit, texture: gl.getParameter(gl.TEXTURE_BINDING_2D), sampler: gl.getParameter(gl.SAMPLER_BINDING) });
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.bindSampler(unit, null);
      }
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, stats.elementCount, gl.UNSIGNED_SHORT, 0);
    } finally {
      gl.bindVertexArray(previousVao);
      for (const { unit, texture, sampler } of bindings) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.bindSampler(unit, sampler);
      }
      gl.activeTexture(previousUnit);
    }
    return issued;
  }

  // Keep neither source parts nor packed typed arrays alive for GPU draws.
  return Object.freeze({ stats, draw, dispose });
}