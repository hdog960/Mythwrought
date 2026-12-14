// Use the shader linked by the installed game, including its upper-world filter.
export function capturePack3TerrainSources() {
  const sources = window.__pack3RoofParitySources = {};
  const prototype = WebGL2RenderingContext.prototype, shaderSource = prototype.shaderSource;
  prototype.shaderSource = function (shader, source) {
    if (source.includes('flat out int vRoofAxes;') && /vRoofAnchor=(?:aPos|d);/.test(source)) sources.vertex = source;
    if (source.includes('float veilreachArtFilter(') && source.includes('bool compactRoof=')) sources.fragment = source;
    return shaderSource.call(this, shader, source);
  };
}

export async function compareCompactPack3Roof({ raw, seed, count, observedCells, assets, indexLimit, vertexLimit }) {
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const [{ createPack3RuntimeStage, meshPack3PhysicalAsset, pack3HasFullRoofUnderlay },
    { touchingRoofUnderlays, removeHiddenRoofUnderlayFaces }, { runtimeSectionForY }] = await Promise.all([
    import('/src/builder-assets/pack3-runtime.mjs'), import('/src/builder-assets/pack3-roof-contact.mjs'), import('/src/world-height.mjs'),
  ]);
  const { vertex, fragment } = window.__pack3RoofParitySources;
  if (!vertex || !fragment?.includes('veilreachArtFilter(roofArtUv)')) throw Error('The installed terrain shader lacks compact-roof art reconstruction');
  const encoder = new TextEncoder();
  const installedAssets = {};
  for (const [path, expected] of Object.entries(assets)) {
    const response = await fetch(new URL(path, location.origin));
    if (!response.ok) throw Error('Missing verified offline renderer asset ' + path);
    const actual = await digest(await response.arrayBuffer());
    if (actual !== expected) throw Error('Offline renderer asset digest differs ' + path);
    installedAssets[path] = actual;
  }

  const document = JSON.parse(raw);
  if (document.entries.length !== count || observedCells.length !== count) throw Error('The original overlay is not isolated');
  // Retain the exact stock layout inside its owner. Replay it 32 cells higher
  // in the isolated comparison to exercise upper artwork without streaming a second world.
  const rise = 32;
  const runtime = createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 },
    { worldId: document.worldId, allowIndexed: true });
  if (runtime.restore(raw) !== count) throw Error('The original verified overlay did not restore');
  const lifted = createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 },
    { worldId: document.worldId, allowIndexed: true });
  const cells = runtime.entries().map(({ at: [x, y, z], asset, yaw, authoredRoof }) => ({
    at: [x, y + rise, z], asset, orientation: yaw, ...(authoredRoof && { authoredRoof }),
  }));
  if (lifted.placeMany(cells, { allowAuthoredRoofs: true }) !== count) throw Error('The translated source layout did not mount');
  const [x, y, z] = cells[0].at, owner = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)];
  if (cells.some(({ at: [x, y, z] }) => y < 35 || Math.floor(x / 16) !== owner[0] ||
      Math.floor(z / 16) !== owner[1] || runtimeSectionForY(y) !== owner[2])) throw Error('The optical fixture crosses an upper owner');
  const compact = lifted.compactChunkMesh(...owner);
  if (!compact || compact.indices.length > indexLimit || compact.vertices.length / 9 > vertexLimit ||
      compact.vertices.byteLength + compact.indices.byteLength > vertexLimit * 36) throw Error('No compact roof within the original GPU budgets');
  const entries = lifted.entries(), masks = touchingRoofUnderlays(entries, pack3HasFullRoofUnderlay);
  const original = new Float32Array(compact.indices.length * 9);
  let written = 0;
  for (const entry of entries) {
    const mesh = meshPack3PhysicalAsset(entry.asset, entry.yaw, entry.authoredRoof).vertices;
    const source = masks.has(entry) ? removeHiddenRoofUnderlayFaces(mesh, masks.get(entry)) : mesh;
    original.set(source, written);
    for (let offset = 0; offset < source.length; offset += 9) {
      for (let axis = 0; axis < 3; axis++) original[written + offset + axis] += entry.at[axis];
    }
    written += source.length;
  }
  if (written !== original.length || !masks.size) throw Error('The original visible triangle stream differs');

  let maxUvError = 0;
  const uvTolerance = 2 ** -15;
  for (let first = 0; first < compact.indices.length; first += 3) {
    const anchor = compact.indices[first + 2] * 9;
    const encoded = (compact.vertices[anchor + 8] - 32) * 32;
    const u = encoded % 3, v = Math.floor(encoded / 3) % 3, diagonal = Math.floor(encoded / 9);
    if (!Number.isInteger(encoded) || encoded < 0 || encoded >= 18 || u === v) throw Error('Invalid compact roof descriptor');
    const vertices = [0, 1, 2].map(i => compact.indices[first + i] * 9);
    const shift = [0, 1, 2].find(shift => vertices.every((point, i) => {
      const before = (first + (i + shift) % 3) * 9;
      return [0, 1, 2].every(axis => compact.vertices[point + axis] === original[before + axis] &&
        compact.vertices[anchor + axis + 3] === original[before + axis + 3]) && original[before + 8] === 3;
    }));
    if (shift === undefined) throw Error('Compact roof changed triangle winding, position, material or color at ' + first);
    for (const [i, point] of vertices.entries()) {
      const before = (first + (i + shift) % 3) * 9;
      for (const [uv, axis] of [u, v].entries()) {
        const value = diagonal + (compact.vertices[point + axis] - compact.vertices[anchor + axis]) / compact.vertices[anchor + 6 + uv];
        maxUvError = Math.max(maxUvError, Math.abs(value - original[before + 6 + uv]));
      }
    }
  }
  if (maxUvError > uvTolerance) throw Error('Compact roof texture coordinates exceed Float32 reconstruction tolerance');

  const canvas = window.document.createElement('canvas');
  canvas.width = 620;
  canvas.height = 460;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: true, premultipliedAlpha: false });
  if (!gl) throw Error('Installed roof parity requires WebGL2');
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  for (const [name, fields, offset] of [['aPos', 3, 0], ['aColor', 3, 12], ['aUv', 2, 24], ['aMat', 1, 32]]) {
    const index = gl.getAttribLocation(program, name);
    if (index < 0) throw Error('Missing terrain vertex attribute ' + name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, fields, gl.FLOAT, false, 36, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, compact.indices, gl.STATIC_DRAW);
  const uniform = name => gl.getUniformLocation(program, name);
  const scalar = (name, value) => gl.uniform1f(uniform(name), value);
  const vector = (name, value) => gl.uniform3fv(uniform(name), value);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DITHER);
  scalar('uAspect', canvas.width / canvas.height);
  scalar('uVeilreachWorld', 1);
  scalar('uIslandView', 1);
  vector('uFog', [.13, .21, .34]);
  vector('uSkyLight', [.94, .96, 1]);
  const target = cells.reduce((sum, { at }) => sum.map((value, axis) => value + at[axis] / count), [.5, .14, .5]);
  const normalize = values => values.map(v => v / Math.hypot(...values));
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const pixel = () => new Uint8Array(canvas.width * canvas.height * 4);
  const render = (vertices, indexed, art) => {
    scalar('uArtQuality', art);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (indexed) gl.drawElements(gl.TRIANGLES, compact.indices.length, gl.UNSIGNED_SHORT, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, original.length / 9);
    const output = pixel();
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, output);
    return output;
  };
  const views = [];
  try {
    for (const [title, offset, tanHalfFov] of [['above-detail', [.75, 2, -1.1], .3], ['beneath', [-7, -10, 12], .58]]) {
      const forward = normalize(offset.map(v => -v)), right = normalize(cross([0, 1, 0], forward));
      scalar('uTan', tanHalfFov);
      vector('uEye', target.map((v, axis) => v + offset[axis]));
      vector('uForward', forward);
      vector('uRight', right);
      vector('uUp', cross(forward, right));
      const reference = render(original, false, 1), indexed = render(compact.vertices, true, 1), economy = render(original, false, 0);
      let visible = 0, silhouette = 0, changed = 0, aboveTolerance = 0, maxRgbDelta = 0, artPixels = 0;
      const firstFailures = [];
      for (let i = 0; i < reference.length; i += 4) {
        if (reference[i + 3]) visible++;
        if (reference[i + 3] !== indexed[i + 3]) silhouette++;
        const delta = Math.max(...[0, 1, 2].map(c => Math.abs(reference[i + c] - indexed[i + c])));
        if (delta) changed++;
        if (delta > 1) aboveTolerance++;
        if ((delta > 1 || reference[i + 3] !== indexed[i + 3]) && firstFailures.length < 12)
          firstFailures.push({ pixel: [i / 4 % canvas.width, Math.floor(i / 4 / canvas.width)],
            reference: [...reference.subarray(i, i + 4)], indexed: [...indexed.subarray(i, i + 4)] });
        maxRgbDelta = Math.max(maxRgbDelta, delta);
        if (reference[i + 3] && [0, 1, 2].some(c => reference[i + c] !== economy[i + c])) artPixels++;
      }
      views.push({ title, offset, tanHalfFov, visible, artPixels, silhouette, changed, aboveTolerance, maxRgbDelta, firstFailures,
        referenceSha256: await digest(reference), indexedSha256: await digest(indexed) });
    }
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return { scope: 'installed upper roof shader replay', rise, owner, observedCells: observedCells.length,
      overlaySha256: await digest(encoder.encode(raw)), installedAssets,
      shaders: { vertex: await digest(encoder.encode(vertex)), fragment: await digest(encoder.encode(fragment)) },
      renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER), glError: gl.getError(),
      attributes: { triangles: compact.indices.length / 3, packedVertices: compact.vertices.length / 9, uvTolerance, maxUvError,
        sourceSha256: await digest(original), packedSha256: await digest(compact.vertices), indicesSha256: await digest(compact.indices) },
      framebuffer: [canvas.width, canvas.height], rgbTolerance: 1, silhouetteTolerance: 0, views };
  } finally {
    gl.deleteBuffer(ibo);
    gl.deleteBuffer(vbo);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    gl.deleteShader(fs);
    gl.deleteShader(vs);
  }
}
