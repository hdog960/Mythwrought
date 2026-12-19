import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { manual14ChunkKey, meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { capturePack3TerrainSources } from './helpers/compact-pack3-roof-parity-browser.mjs';

// node tests/civ-upper-pack4-canopy-optical-browser.mjs <pinned-builder-root> <new-report.json> [--native-only] [--sky-art]
// The installed control uses the repository's Playwright installation and a fresh context.
// Set VEILREACH_ORIGIN, CIV_PACK4_CANOPY_RELEASE, and CIV_PACK4_CANOPY_MANIFEST_SHA256 for the immutable stage.
const proofPath = '../docs/developer-checkpoints/evidence/2026-12-14/switchback-small-v1244-pack4-opaque-native.json';
const proofBytes = await readFile(new URL(proofPath, import.meta.url));
const proof = JSON.parse(proofBytes);
const [builderRoot, output, ...flags] = process.argv.slice(2);
assert.ok(builderRoot && output && flags.every(flag => ['--native-only', '--sky-art'].includes(flag)));
const rise = flags.includes('--sky-art') ? 32 : 0;
const sha = data => createHash('sha256').update(data).digest('hex');
const hashArray = array => sha(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builderRoot);
assert.equal(builderHead, proof.builderHead);
assert.equal(builderTree, proof.builderTree);
const pin = sources.get(proof.id);
assert.equal(pin.version, proof.version);
const blueprint = await inherited.inspectBlueprint(proof.id, pin.version);
assert.equal(authenticatePinnedBlueprint(blueprint, pin), proof.payload);
const { phase, sections: [section] } = proof.verified[0];
const cells = blueprint.voxels.filter(({ x, y, z, material }) =>
  /^pack[14]:/.test(material) && manual14ChunkKey([x + phase[0], y + phase[1], z + phase[2]]) === section.key)
  .map(({ x, y, z, material, orientation = 0, physicalVariant }) => ({
    at: [x + phase[0], y + phase[1], z + phase[2]], asset: material, orientation, variant: physicalVariant,
  }));
assert.equal(cells.length, section.originalCells);
assert.ok(cells.every(cell => cell.asset === 'pack4:062'));

function compileFixture(cells, coords, resolve, mesh, rise = 0) {
  const entries = cells.map(({ at, asset, orientation, variant }) => {
    const shape = resolve(asset, { orientation, variant });
    return { at, asset, shape, numericId: shape.numericId, sourcePack: shape.sourcePack,
      orientation: shape.orientation, variant: shape.variant };
  });
  const { packedOpaque, opaque, transparent } = mesh({ entries: () => entries }, ...coords);
  if (!packedOpaque || opaque.length || transparent.length) throw Error('The exact pure opaque owner did not pack');
  const { vertices, indices } = packedOpaque;
  const original = new Float32Array(indices.length * 9);
  let written = 0;
  for (const entry of entries) {
    const stock = mesh({ entries: () => [entry] }, ...coords);
    if (stock.packedOpaque || stock.transparent.length) throw Error('The source replay was not stock opaque geometry');
    original.set(stock.opaque, written);
    written += stock.opaque.length;
  }
  if (written !== original.length) throw Error('Submitted source triangle count changed');
  for (const [i, index] of indices.entries()) {
    for (let field = 0; field < 9; field++) {
      const actual = field === 8 ? 0 : vertices[index * 8 + field];
      if (!Object.is(actual, original[i * 9 + field])) throw Error('Original ordered attribute changed at vertex ' + i);
    }
  }
  // Replay both exact streams above the sky-art threshold without changing source qualification.
  if (rise) {
    for (let i = 1; i < original.length; i += 9) original[i] += rise;
    for (let i = 1; i < vertices.length; i += 8) vertices[i] += rise;
    if (vertices.some((value, index) => index % 8 === 1 && value < 35)) throw Error('Sky art replay crossed the shader height threshold');
  }
  return { original, vertices, indices };
}

const native = compileFixture(cells, section.coords, resolveManualFivePackAsset, meshManual14Chunk);
const nativeHashes = { original: hashArray(native.original), vertices: hashArray(native.vertices), indices: hashArray(native.indices) };
assert.deepEqual([native.vertices.length / 8, native.indices.length, native.vertices.byteLength + native.indices.byteLength],
  [section.vertices, section.inputs, section.bytes]);
assert.equal(nativeHashes.vertices, section.vertexSha256);
assert.equal(nativeHashes.indices, section.indexSha256);
const report = { scope: 'Exact original Small Mountain Stone Market Pack 4 canopy section optical control',
  qualificationBoundary: 'Whole market placement, installed natural residency, and physical iPhone performance remain separate.',
  source: { id: proof.id, version: proof.version, payload: proof.payload, builderHead, builderTree, nativeProof: sha(proofBytes) },
  phase, section, nativeHashes, stage: 'authenticated exact native reference', errors: [] };
if (rise) {
  const lifted = compileFixture(cells, section.coords, resolveManualFivePackAsset, meshManual14Chunk, rise);
  report.translatedSkyArt = { rise, hashes: Object.fromEntries(Object.entries(lifted).map(([key, data]) => [key, hashArray(data)])) };
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });

if (!flags.includes('--native-only')) {
  const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
    CIV_PACK4_CANOPY_RELEASE: release, CIV_PACK4_CANOPY_MANIFEST_SHA256: manifestSha256 } = process.env;
  let browser;
  try {
    assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && release && /^[0-9a-f]{64}$/.test(manifestSha256));
    const response = await fetch(new URL('nonblock-stage-assets.json', origin));
    assert.ok(response.ok);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(sha(bytes), manifestSha256);
    const { version, assets } = JSON.parse(bytes);
    const paths = ['./src/main.mjs', './src/builder-assets/manual14-mesh.mjs', './src/gpu-recovery.mjs',
      './src/builder-assets/manual-five-pack.mjs', './src/storybook-materials.mjs'];
    const stagedAssets = Object.fromEntries(paths.map(path => [path, assets[path]]));
    for (const digest of Object.values(stagedAssets)) assert.match(digest, /^[0-9a-f]{64}$/);
    report.manifest = { version, sha256: manifestSha256, assets: stagedAssets };
    const { chromium } = createRequire(import.meta.url)('playwright');
    browser = await chromium.launch({ executablePath,
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    await page.addInitScript(capturePack3TerrainSources);
    await page.addInitScript({ content: 'window.__exactCanopyFixture = ' + compileFixture.toString() });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(report.release, release);
    assert.equal(await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }), true);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 180000 });
    await context.setOffline(true);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await page.waitForFunction(() => {
      const sources = window.__pack3RoofParitySources;
      return Boolean(sources?.vertex && sources?.fragment);
    });
    report.stage = 'installed offline stock shader control';
    report.optics = await page.evaluate(replayCanopy, {
      cells, coords: section.coords, stagedAssets, nativeHashes, translatedSkyArt: report.translatedSkyArt,
    });
    assert.equal(report.optics.glError, 0);
    assert.equal(report.optics.views.length, 2);
    assert.ok(report.optics.views.every(view => view.visible > 100 && view.artPixels > 100 &&
      view.silhouette === 0 && view.maxRgbDelta <= 1), 'Exact original canopy optics exceeded the unchanged tolerances');
    assert.deepEqual(report.errors, []);
    report.stage = 'strict installed offline stock shader parity';
  } catch (error) {
    report.failure = error.message;
    throw error;
  } finally {
    await writeFile(output, JSON.stringify(report, null, 2) + '\n');
    await browser?.close();
  }
}

async function replayCanopy({ cells, coords, stagedAssets, nativeHashes, translatedSkyArt }) {
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  if (navigator.onLine || !navigator.serviceWorker.controller) throw Error('The installed canopy is not offline');
  for (const [path, expected] of Object.entries(stagedAssets)) {
    const response = await fetch(new URL(path, location.origin));
    if (!response.ok || await digest(await response.arrayBuffer()) !== expected) throw Error('Installed renderer asset differs ' + path);
  }
  const [{ meshManual14Chunk }, { resolveManualFivePackAsset }, { uploadPackedOpaqueTerrain, drawPackedOpaqueTerrain }] =
    await Promise.all([import('/src/builder-assets/manual14-mesh.mjs'), import('/src/builder-assets/manual-five-pack.mjs'),
      import('/src/gpu-recovery.mjs')]);
  const mesh = window.__exactCanopyFixture(cells, coords, resolveManualFivePackAsset, meshManual14Chunk);
  for (const [key, data] of Object.entries(mesh)) {
    if (await digest(data) !== nativeHashes[key]) throw Error('Offline exact canopy stream differs ' + key);
  }
  const rise = translatedSkyArt?.rise ?? 0;
  if (rise) {
    const translated = window.__exactCanopyFixture(cells, coords, resolveManualFivePackAsset, meshManual14Chunk, rise);
    for (const [key, data] of Object.entries(translated)) {
      if (await digest(data) !== translatedSkyArt.hashes[key]) throw Error('Offline translated sky art stream differs ' + key);
    }
    Object.assign(mesh, translated);
  }

  const { vertex, fragment } = window.__pack3RoofParitySources;
  const canvas = Object.assign(document.createElement('canvas'), { width: 620, height: 460 });
  const gl = canvas.getContext('webgl2', { antialias: false, depth: true, premultipliedAlpha: false });
  if (!gl) throw Error('Installed canopy parity requires WebGL2');
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const shaders = [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)];
  const program = gl.createProgram();
  for (const shader of shaders) gl.attachShader(program, shader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vao = gl.createVertexArray();
  const stockBuffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, stockBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.original, gl.STATIC_DRAW);
  const attributes = Object.fromEntries(['Pos', 'Color', 'Uv', 'Mat'].map(name => ['at' + name, gl.getAttribLocation(program, 'a' + name)]));
  if (Object.values(attributes).some(index => index < 0)) throw Error('Installed terrain attributes are missing');
  for (const index of Object.values(attributes)) gl.enableVertexAttribArray(index);
  const packed = uploadPackedOpaqueTerrain(gl, mesh);
  const scalar = (name, value) => gl.uniform1f(gl.getUniformLocation(program, name), value);
  const vector = (name, value) => gl.uniform3fv(gl.getUniformLocation(program, name), value);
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
  const render = (candidate, art) => {
    scalar('uArtQuality', art);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (candidate) {
      drawPackedOpaqueTerrain(gl, packed, attributes);
      if (!gl.getVertexAttrib(attributes.atMat, gl.VERTEX_ATTRIB_ARRAY_ENABLED) ||
          gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)) throw Error('Packed draw did not restore stock vertex state');
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, stockBuffer);
      for (const [key, fields, offset] of [['atPos', 3, 0], ['atColor', 3, 12], ['atUv', 2, 24], ['atMat', 1, 32]])
        gl.vertexAttribPointer(attributes[key], fields, gl.FLOAT, false, 36, offset);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.original.length / 9);
    }
    const bytes = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    return bytes;
  };
  const normalize = vector => vector.map(value => value / Math.hypot(...vector));
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const target = cells.reduce((sum, { at }) => sum.map((value, axis) => value + at[axis] / cells.length), [.5, .5 + rise, .5]);
  const views = [];
  try {
    for (const [title, offset, tanHalfFov] of [['above-detail', [4, 8, -6], .54], ['beneath', [-7, -10, 12], .58]]) {
      const forward = normalize(offset.map(value => -value)), right = normalize(cross([0, 1, 0], forward));
      scalar('uTan', tanHalfFov);
      vector('uEye', target.map((value, axis) => value + offset[axis]));
      vector('uForward', forward);
      vector('uRight', right);
      vector('uUp', cross(forward, right));
      const reference = render(false, 1), indexed = render(true, 1), economy = render(false, 0);
      let visible = 0, silhouette = 0, maxRgbDelta = 0, artPixels = 0;
      const firstFailures = [];
      for (let i = 0; i < reference.length; i += 4) {
        if (reference[i + 3]) visible++;
        if (reference[i + 3] !== indexed[i + 3]) silhouette++;
        const delta = Math.max(...[0, 1, 2].map(channel => Math.abs(reference[i + channel] - indexed[i + channel])));
        if ((delta > 1 || reference[i + 3] !== indexed[i + 3]) && firstFailures.length < 12)
          firstFailures.push({ pixel: [i / 4 % canvas.width, Math.floor(i / 4 / canvas.width)],
            reference: [...reference.subarray(i, i + 4)], indexed: [...indexed.subarray(i, i + 4)] });
        maxRgbDelta = Math.max(maxRgbDelta, delta);
        if (reference[i + 3] && [0, 1, 2].some(channel => reference[i + channel] !== economy[i + channel])) artPixels++;
      }
      views.push({ title, offset, tanHalfFov, visible, silhouette, maxRgbDelta, artPixels, firstFailures,
        referenceSha256: await digest(reference), indexedSha256: await digest(indexed) });
    }
    const encoder = new TextEncoder();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return { target, views, framebuffer: [canvas.width, canvas.height], glError: gl.getError(),
      renderer: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      shaders: { vertex: await digest(encoder.encode(vertex)), fragment: await digest(encoder.encode(fragment)) } };
  } finally {
    for (const buffer of [stockBuffer, packed.buffer, packed.index]) gl.deleteBuffer(buffer);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
  }
}
