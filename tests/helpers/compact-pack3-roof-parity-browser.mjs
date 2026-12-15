// Use the shader linked by the installed game, including its upper-world filter.
export function capturePack3TerrainSources() {
  const sources = window.__pack3RoofParitySources = {};
  const prototype = WebGL2RenderingContext.prototype, shaderSource = prototype.shaderSource;
  prototype.shaderSource = function (shader, source) {
    if (source.includes('flat out int vRoofAxes;') && /vRoofAnchor=(?:aPos|d);/.test(source)) sources.vertex = source;
    if (source.includes('float veilreachArtFilter(') && source.includes('bool compactRoof=')) sources.fragment = source;
    if (source.includes('in float aRoofMode;')) sources.instanceVertex = source;
    if (source.includes('in float vRoofSky;') && source.includes('const int vMat=3;')) sources.instanceFragment = source;
    return shaderSource.call(this, shader, source);
  };
}

export async function compareCompactPack3Roof({ raw, seed, count, observedCells, assets, indexLimit, vertexLimit,
  expectedVisibleVertices, contactUnderlay, probeBaseline, replayRise = 32, ordinaryIndexed = false, skyArt = true, instanced, instanceBounds }) {
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const [{ createPack3RuntimeStage, meshPack3PhysicalAsset, pack3HasFullRoofUnderlay },
    { touchingRoofUnderlays, removeHiddenRoofUnderlayFaces }, { runtimeSectionForY },
    { COMPACT_PACK3_ROOF_MATERIAL, PACK3_LITERAL_ROOF_TAG, PACK3_LITERAL_ROOF_CODE_SCALE }] = await Promise.all([
    import('/src/builder-assets/pack3-runtime.mjs'), import('/src/builder-assets/pack3-roof-contact.mjs'), import('/src/world-height.mjs'),
    import('/src/builder-assets/pack3-roof-compaction.mjs'),
  ]);
  const { vertex, fragment, instanceVertex, instanceFragment } = window.__pack3RoofParitySources;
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
  // Retain the exact stock layout. Lower fixtures move into one upper owner;
  // an already upper live fixture can replay at its original elevation.
  const rise = replayRise;
  const options = { worldId: document.worldId, allowIndexed: true, allowRoofInstancing: Boolean(instanced) };
  const runtime = createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 },
    options);
  if (runtime.restore(raw) !== count) throw Error('The original verified overlay did not restore');
  const lifted = createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 },
    options);
  const cells = runtime.entries().map(({ at: [x, y, z], asset, yaw, authoredRoof }) => ({
    at: [x, y + rise, z], asset, orientation: yaw, ...(authoredRoof && { authoredRoof }),
  }));
  if (lifted.placeMany(cells, { allowAuthoredRoofs: true }) !== count) throw Error('The translated source layout did not mount');
  const [x, y, z] = cells[0].at, owner = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)];
  if (cells.some(({ at: [x, y, z] }) => (y >= 35) !== skyArt || Math.floor(x / 16) !== owner[0] ||
      Math.floor(z / 16) !== owner[1] || runtimeSectionForY(y) !== owner[2])) throw Error('The optical fixture crosses its owner or declared art elevation');
  const compact = lifted.compactChunkMesh(...owner);
  let packed = compact;
  if (ordinaryIndexed) {
    if (compact || !lifted.chunkNeedsIndex(...owner) || contactUnderlay) throw Error('The expected ordinary indexed roof path did not match');
    const { indexTerrainTriangles } = await import('/src/indexed-terrain-geometry.mjs');
    packed = indexTerrainTriangles([lifted.chunkMesh(...owner, { maxVertices: indexLimit })]);
  }
  if (!packed) throw Error('No indexed roof within the original GPU budgets');
  const instancePort = instanced && await import('/src/builder-assets/pack3-roof-instance-gpu.mjs');
  const transformed = instanced ? packed.roofInstances.length / 9 * 5 : 0;
  const packedBytes = packed.vertices.byteLength + packed.indices.byteLength +
    (instanced ? packed.roofInstances.byteLength + 20 : 0);
  if (packed.indices.length + transformed > indexLimit || packed.vertices.length / 9 + transformed > vertexLimit ||
      packedBytes + (instanced ? packed.indices.byteLength : 0) > vertexLimit * 36)
    throw Error('The packed roof exceeds the original physical limits');
  if (instanced ? packed.indices.length + transformed !== instanced.physicalInputs :
      packed.indices.length !== expectedVisibleVertices) throw Error('The indexed roof differs from its pinned physical input count');
  const entries = lifted.entries(), masks = contactUnderlay ? touchingRoofUnderlays(entries, pack3HasFullRoofUnderlay) : new Map();
  const original = new Float32Array(expectedVisibleVertices * 9);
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
  if (written !== original.length || contactUnderlay && !masks.size) throw Error('The original visible triangle stream differs');
  if (instanced && (await digest(original) !== instanced.sourceAttributes || await digest(packed.vertices) !== instanced.prefixVertexSha256 ||
      await digest(packed.indices) !== instanced.prefixIndexSha256 || await digest(packed.roofInstances) !== instanced.instancesSha256))
    throw Error('The installed literal prefix or original instance data differs from the authenticated native source');

  let maxUvError = 0;
  let literalTriangles = 0;
  const uvTolerance = 2 ** -15;
  const originalBits = ordinaryIndexed ? new Uint32Array(original.buffer) : null;
  const packedBits = ordinaryIndexed ? new Uint32Array(packed.vertices.buffer, packed.vertices.byteOffset, packed.vertices.length) : null;
  for (let first = 0; first < packed.indices.length; first += 3) {
    if (ordinaryIndexed) {
      for (let vertex = 0; vertex < 3; vertex++) for (let field = 0; field < 9; field++) {
        if (originalBits[(first + vertex) * 9 + field] !== packedBits[packed.indices[first + vertex] * 9 + field])
          throw Error('Ordinary terrain indexing changed an original ordered triangle attribute at ' + first);
      }
      continue;
    }
    const anchor = packed.indices[first + 2] * 9;
    const tag = packed.vertices[anchor + 8] - COMPACT_PACK3_ROOF_MATERIAL;
    const literal = tag >= PACK3_LITERAL_ROOF_TAG;
    if (literal) literalTriangles++;
    const encoded = tag * 32;
    const u = encoded % 3, v = Math.floor(encoded / 3) % 3, diagonal = Math.floor(encoded / 9);
    if (!literal && (!Number.isInteger(encoded) || encoded < 0 || encoded >= 18 || u === v))
      throw Error('Invalid compact roof descriptor');
    const vertices = [0, 1, 2].map(i => packed.indices[first + i] * 9);
    const shift = (literal ? [0] : [0, 1, 2]).find(shift => vertices.every((point, i) => {
      const before = (first + (i + shift) % 3) * 9;
      return [0, 1, 2].every(axis => packed.vertices[point + axis] === original[before + axis] &&
        packed.vertices[anchor + axis + 3] === original[before + axis + 3]) && original[before + 8] === 3;
    }));
    if (shift === undefined) throw Error('Compact roof changed triangle winding, position, material or color at ' + first);
    for (const [i, point] of vertices.entries()) {
      const before = (first + (i + shift) % 3) * 9;
      for (const [uv, axis] of [u, v].entries()) {
        let value;
        if (literal) {
          const channel = packed.vertices[anchor + 6 + uv];
          const bits = (packed.vertices[point + 8] - COMPACT_PACK3_ROOF_MATERIAL - PACK3_LITERAL_ROOF_TAG) * PACK3_LITERAL_ROOF_CODE_SCALE;
          if (!Number.isInteger(channel) || channel < 0 || channel >= 12 || !Number.isInteger(bits) || bits < 0 || bits >= 64)
            throw Error('Invalid literal roof descriptor');
          value = ((bits >> (channel >> 1)) & 1) ^ (channel & 1);
        } else {
          value = diagonal + (packed.vertices[point + axis] - packed.vertices[anchor + axis]) / packed.vertices[anchor + 6 + uv];
        }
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
  const roofGpu = instanced && instancePort.createPack3RoofInstanceGpu(gl, { vertexSource: instanceVertex, fragmentSource: instanceFragment });
  const roofPart = instanced && instancePort.uploadPack3RoofInstances(gl, roofGpu, packed.roofInstances, packed.indices.byteLength);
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
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, packed.indices, gl.STATIC_DRAW);
  const scalar = (name, value, active = program) => gl.uniform1f(gl.getUniformLocation(active, name), value);
  const vector = (name, value, active = program) => gl.uniform3fv(gl.getUniformLocation(active, name), value);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DITHER);
  const setWorld = active => {
    scalar('uAspect', canvas.width / canvas.height, active);
    scalar('uVeilreachWorld', 1, active);
    scalar('uIslandView', 1, active);
    vector('uFog', [.13, .21, .34], active);
    vector('uSkyLight', [.94, .96, 1], active);
  };
  setWorld(program);
  const target = cells.reduce((sum, { at }) => sum.map((value, axis) => value + at[axis] / count), [.5, .14, .5]);
  const normalize = values => values.map(v => v / Math.hypot(...values));
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const pixel = () => new Uint8Array(canvas.width * canvas.height * 4);
  let roofView;
  const draw = (vertices, indexed) => {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (indexed) {
      gl.drawElements(gl.TRIANGLES, packed.indices.length, gl.UNSIGNED_SHORT, 0);
      if (instanced) instancePort.drawPack3RoofInstances(gl, roofGpu, roofPart, program, () => {
        setWorld(roofGpu.program);
        setView(roofView.offset, roofView.tanHalfFov, roofGpu.program, roofView.focus);
        scalar('uArtQuality', 1, roofGpu.program);
      });
    } else gl.drawArrays(gl.TRIANGLES, 0, original.length / 9);
  };
  const render = (vertices, indexed, art) => {
    scalar('uArtQuality', art);
    draw(vertices, indexed);
    const output = pixel();
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, output);
    return output;
  };
  const setView = (offset, tanHalfFov, active, focus = target) => {
    const forward = normalize(offset.map(v => -v)), right = normalize(cross([0, 1, 0], forward));
    scalar('uTan', tanHalfFov, active);
    vector('uEye', focus.map((v, axis) => v + offset[axis]), active);
    vector('uForward', forward, active);
    vector('uRight', right, active);
    vector('uUp', cross(forward, right), active);
  };

  // A separate diagnostic link retains the full stock color path at mode zero.
  // Capture float bits from the same program only if that control matches the strict draw.
  function probeDetail({ offset, tanHalfFov }, reference, indexed) {
    const coordinates = [[394, 228], [354, 404]];
    const fields = {
      u: 'vUv.x', v: 'vUv.y', footprintU: 'fwidth(roofArtUv).x', footprintV: 'fwidth(roofArtUv).y',
      near: 'near', distance: 'vDistance', red: 'sourceColor.r', green: 'sourceColor.g', blue: 'sourceColor.b',
      lastVertex: 'float(vRoofParityLastVertex)',
    };
    const switchCases = Object.entries(fields).map(([, expression], index) =>
      `case ${index + 1}: value=${expression}; break;`).join('\n');
    const declarations = 'uniform int uRoofParityProbe; flat in int vRoofParityLastVertex;\n';
    const injected = fragment.replace('void main(){', declarations + 'void main(){')
      .replace(/float near=[^;]+;/, near => near + `
        if(uRoofParityProbe!=0){
          float value=0.0;
          switch(uRoofParityProbe){ ${switchCases} }
          uint bits=floatBitsToUint(value);
          outColor=vec4(uvec4(bits,bits>>8u,bits>>16u,bits>>24u)&uvec4(255u))/255.0;
          return;
        }`);
    if (!injected.includes('switch(uRoofParityProbe)')) throw Error('Cannot locate the installed roof art calculation');
    const probeVertex = vertex.replace('void main(){',
      'flat out int vRoofParityLastVertex;\nvoid main(){ vRoofParityLastVertex=gl_VertexID;');
    const vertexShader = compile(gl.VERTEX_SHADER, probeVertex), fragmentShader = compile(gl.FRAGMENT_SHADER, injected);
    const diagnostic = gl.createProgram();
    try {
      gl.attachShader(diagnostic, vertexShader);
      gl.attachShader(diagnostic, fragmentShader);
      for (const name of ['aPos', 'aColor', 'aUv', 'aMat'])
        gl.bindAttribLocation(diagnostic, gl.getAttribLocation(program, name), name);
      gl.linkProgram(diagnostic);
      if (!gl.getProgramParameter(diagnostic, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(diagnostic));
      gl.useProgram(diagnostic);
      setWorld(diagnostic);
      setView(offset, tanHalfFov, diagnostic);
      scalar('uArtQuality', 1, diagnostic);
      // Retain both pixels' full 2×2 helper quads while limiting extra fragment work.
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(352, 226, 46, 182);
      const mode = gl.getUniformLocation(diagnostic, 'uRoofParityProbe');
      const bytes = new Uint8Array(4), buffer = new DataView(bytes.buffer);
      const read = ([x, y]) => {
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        return [...bytes];
      };
      const measure = (vertices, useIndex, strict) => {
        const samples = coordinates.map(pixel => ({ pixel, values: {} }));
        gl.uniform1i(mode, 0);
        draw(vertices, useIndex);
        for (const { pixel: [x, y] } of samples) {
          const start = (y * canvas.width + x) * 4;
          if (read([x, y]).some((channel, c) => channel !== strict[start + c]))
            throw Error('Diagnostic link did not reproduce strict RGB at ' + x + ',' + y);
        }
        for (const [index, field] of Object.keys(fields).entries()) {
          gl.uniform1i(mode, index + 1);
          draw(vertices, useIndex);
          for (const { pixel, values } of samples) {
            read(pixel);
            values[field] = buffer.getFloat32(0, true);
            if (!Number.isFinite(values[field])) throw Error('Non-finite roof probe ' + field);
          }
        }
        for (const { values } of samples) {
          values.pigmentHashCells = [[14, 14], [11, 13], [4, 5]].map(([u, v]) =>
            [Math.floor(Math.fround(values.u * u)), Math.floor(Math.fround(values.v * v))]);
          values.triangles = useIndex ? [] : [Math.floor(values.lastVertex / 3)];
          if (useIndex) for (let index = 2; index < packed.indices.length; index += 3)
            if (packed.indices[index] === values.lastVertex) values.triangles.push(Math.floor(index / 3));
        }
        return samples;
      };
      return { scope: 'GPU diagnostic at two fixed above-detail pixels', controlMatchesStrict: true,
        reference: measure(original, false, reference), indexed: measure(packed.vertices, true, indexed) };
    } finally {
      gl.disable(gl.SCISSOR_TEST);
      gl.useProgram(program);
      gl.deleteProgram(diagnostic);
      gl.deleteShader(fragmentShader);
      gl.deleteShader(vertexShader);
    }
  }
  const views = [];
  const overlaySha256 = await digest(encoder.encode(raw));
  let detail;
  let diagnostic;
  try {
    const compareViews = [['above-detail', [.75, 2, -1.1], .3, target], ['beneath', [-7, -10, 12], .58, target]];
    if (instanced) {
      const suffix = instanceBounds.slice(0, 3).map((low, axis) => (low + instanceBounds[axis + 3]) * .5);
      compareViews.push(['suffix-above-detail', [1.15, 1.8, -.85], .3, suffix], ['suffix-beneath', [-1.4, -1.75, 1.3], .58, suffix]);
    }
    for (const [title, offset, tanHalfFov, focus] of compareViews) {
      setView(offset, tanHalfFov, program, focus);
      roofView = { offset, tanHalfFov, focus };
      const reference = render(original, false, 1), indexed = render(packed.vertices, true, 1), economy = render(original, false, 0);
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
      if (probeBaseline && title === 'above-detail') detail = { offset, tanHalfFov, reference, indexed };
    }
    const glError = gl.getError();
    if (probeBaseline) {
      try {
        if (glError || overlaySha256 !== probeBaseline.overlaySha256 ||
            views.some((view, i) => ['referenceSha256', 'indexedSha256'].some(key => view[key] !== probeBaseline.views[i][key])))
          throw Error('Strict reference and indexed views did not reproduce the pinned first result');
        diagnostic = probeDetail(detail, detail.reference, detail.indexed);
        diagnostic.glError = gl.getError();
      } catch (error) {
        diagnostic = { failure: error.message };
      }
    }
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return { scope: 'installed upper roof shader replay', rise, owner, observedCells: observedCells.length,
      contactUnderlay, visibleInputs: packed.indices.length + transformed,
      overlaySha256, installedAssets,
      shaders: { vertex: await digest(encoder.encode(vertex)), fragment: await digest(encoder.encode(fragment)),
        ...(instanced && { instanceVertex: await digest(encoder.encode(instanceVertex)), instanceFragment: await digest(encoder.encode(instanceFragment)) }) },
      renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      varyingVectors: gl.getParameter(gl.MAX_VARYING_VECTORS), glError,
      attributes: { triangles: original.length / 27, packedVertices: packed.vertices.length / 9 + transformed, literalTriangles,
        packedBytes, uvTolerance, maxUvError, ...(instanced && { instanceVertices: transformed, instanceQuads: roofPart.count }),
        sourceSha256: await digest(original), packedSha256: await digest(packed.vertices), indicesSha256: await digest(packed.indices) },
      framebuffer: [canvas.width, canvas.height], rgbTolerance: 1, silhouetteTolerance: 0, views, ...(diagnostic && { diagnostic }) };
  } finally {
    if (roofPart) {
      instancePort.deletePack3RoofInstances(gl, roofPart);
      gl.deleteBuffer(roofGpu.selector);
      gl.deleteProgram(roofGpu.program);
    }
    gl.deleteBuffer(ibo);
    gl.deleteBuffer(vbo);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    gl.deleteShader(fs);
    gl.deleteShader(vs);
  }
}
