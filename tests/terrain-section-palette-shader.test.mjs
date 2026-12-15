import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { withCompactPack1Sampling } from '../src/builder-assets/manual-pack1-compact.mjs';
import { withCompactPack3RoofSampling, withCompactPack3RoofVertex } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { NONBLOCK_SCENERY_MATERIAL } from '../src/nonblock/candidate-scene.mjs';
import { STORYBOOK_MATERIAL_FRAGMENT_SHADER } from '../src/storybook-materials.mjs';
import { configureUpperSectionPaletteProgram, makeUpperSectionPaletteShaders } from '../src/terrain-section-palette-shader.mjs';
import { VEILREACH_DEEPSTONE_ART } from '../src/veilreach/native-volume-material-art.mjs';

const main = readFileSync(process.env.MYTHWROUGHT_TERRAIN_SHADER_MAIN ?? new URL('../src/main.mjs', import.meta.url), 'utf8');
const start = main.indexOf('  const VS=withCompactPack3RoofVertex([');
const end = 'const FS=withCompactPack3RoofSampling(alphaPreview?withCompactPack1Sampling(terrainFragment):terrainFragment);';
assert.ok(start >= 0 && main.indexOf(end, start) > start, 'stock terrain shader construction missing');
const construction = main.slice(start, main.indexOf(end, start) + end.length);

function stockShaders(alphaPreview = true) {
  return runInNewContext(construction + '\n({ vertex: VS, fragment: FS })', {
    alphaPreview, withCompactPack1Sampling, withCompactPack3RoofSampling, withCompactPack3RoofVertex,
    nonblockGeometry: { NONBLOCK_SCENERY_MATERIAL }, STORYBOOK_MATERIAL_FRAGMENT_SHADER, VEILREACH_DEEPSTONE_ART,
  });
}

test('the dedicated palette shader changes only the two terrain inputs in the actual stock sources', () => {
  for (const alphaPreview of [false, true]) {
    const stock = stockShaders(alphaPreview);
    const palette = makeUpperSectionPaletteShaders(stock.vertex, stock.fragment);
    assert.equal(palette.fragment, stock.fragment);
    assert.equal(palette.fragment.includes('uniform highp sampler2D uCompactPack1Samples;'), alphaPreview);
    assert.match(palette.vertex, /in highp uvec2 aPaletteIds;/);
    assert.match(palette.vertex, /uniform highp usampler2D uPaletteRgb;/);
    assert.match(palette.vertex, /uniform highp usampler2D uPaletteMaterial;/);
    assert.match(palette.vertex, /highp vec3 aColor=uintBitsToFloat\(texelFetch\(uPaletteRgb,ivec2\(int\(aPaletteIds\.x\),0\),0\)\.rgb\);/);
    assert.match(palette.vertex, /highp float aMat=uintBitsToFloat\(texelFetch\(uPaletteMaterial,ivec2\(int\(aPaletteIds\.y\),0\),0\)\.r\);/);
    assert.match(palette.vertex, /vMat=int\(floor\(aMat\+\.001\)\);vPack2Alpha=fract\(aMat\);/);
    const restored = palette.vertex
      .replace(/in highp uvec2 aPaletteIds;\nuniform highp usampler2D uPaletteRgb;\nuniform highp usampler2D uPaletteMaterial;/,
        'in vec3 aColor;')
      .replace('in vec2 aUv; ', 'in vec2 aUv; in float aMat;')
      .replace(/void main\(\)\{\n  highp vec3 aColor=.*\n  highp float aMat=.*\n/, 'void main(){');
    assert.equal(restored, stock.vertex);
  }
});

test('an unexpected stock input, duplicate main or colliding palette name fails closed', () => {
  const stock = stockShaders();
  for (const vertex of [
    stock.vertex.replace('in float aMat;', 'in bool aMat;'),
    stock.vertex + '\nvoid main(){ }',
    stock.vertex + '\nuniform vec2 uPaletteRgb;',
  ]) assert.throws(() => makeUpperSectionPaletteShaders(vertex, stock.fragment), /Unexpected upper terrain palette/);
});

function configMock({ atlas = true, failure, layout = [0, 4, 6] } = {}) {
  const prior = { stock: true }, fresh = { palette: true };
  let current = prior, error = 0;
  const uniforms = [], programs = [];
  const gl = {
    LINK_STATUS: 'linked',
    CURRENT_PROGRAM: 'current',
    MAX_COMBINED_TEXTURE_IMAGE_UNITS: 'combined',
    MAX_VERTEX_TEXTURE_IMAGE_UNITS: 'vertexTextures',
    NO_ERROR: 0,
    isContextLost: () => failure === 'lost',
    isProgram: program => program === fresh || program === prior,
    getProgramParameter: (program, pname) => program === fresh && pname === 'linked',
    getParameter: pname => ({ current, combined: 8, vertexTextures: 8 })[pname],
    useProgram(program) {
      current = program;
      programs.push(program);
    },
    getError() {
      const result = error;
      error = 0;
      return result;
    },
    getAttribLocation: (program, name) => {
      assert.equal(program, fresh);
      return { aPos: layout[0], aUv: layout[1], aPaletteIds: layout[2] }[name] ?? -1;
    },
    getUniformLocation: (program, name) => {
      assert.equal(program, fresh);
      return (!atlas && name === 'uCompactPack1Samples') || (failure === 'missing' && name === 'uPaletteMaterial')
        ? null : { program, name };
    },
    uniform1i(location, unit) {
      assert.equal(location.program, current);
      uniforms.push([location.name, unit]);
      if (failure === 'write') error = 1282;
    },
  };
  return { gl, prior, fresh, uniforms, programs };
}

test('fresh and replacement palette programs bind distinct integer and stock atlas samplers', () => {
  const first = configMock(), second = configMock({ atlas: false, layout: [2, 5, 7] });
  assert.deepEqual(configureUpperSectionPaletteProgram(first.gl, first.fresh), {
    atPos: 0, atUv: 4, atPaletteIds: 6, atlasUnit: 0, rgbUnit: 1, materialUnit: 2,
  });
  assert.deepEqual(first.uniforms, [['uCompactPack1Samples', 0], ['uPaletteRgb', 1], ['uPaletteMaterial', 2]]);
  assert.deepEqual(first.programs, [first.fresh, first.prior]);
  const options = { atlasUnit: 3, rgbUnit: 4, materialUnit: 5 };
  assert.throws(() => configureUpperSectionPaletteProgram(second.gl, first.fresh, options), /program is unavailable/);
  assert.deepEqual(configureUpperSectionPaletteProgram(second.gl, second.fresh, options), {
    atPos: 2, atUv: 5, atPaletteIds: 7, ...options,
  });
  assert.deepEqual(second.uniforms, [['uPaletteRgb', 4], ['uPaletteMaterial', 5]]);
  assert.deepEqual(second.programs, [second.fresh, second.prior]);
});

test('sampler collisions and missing locations fail before switching, and a setup error restores stock', () => {
  const clean = configMock();
  assert.throws(() => configureUpperSectionPaletteProgram(clean.gl, clean.fresh, { rgbUnit: 0 }),
    /Invalid upper terrain palette sampler units/);
  assert.throws(() => configureUpperSectionPaletteProgram(clean.gl, clean.fresh, { materialUnit: 8 }),
    /Invalid upper terrain palette sampler units/);
  assert.deepEqual(clean.programs, []);
  const missing = configMock({ failure: 'missing' });
  assert.throws(() => configureUpperSectionPaletteProgram(missing.gl, missing.fresh), /Missing required .* sampler/);
  assert.deepEqual(missing.programs, []);
  const collision = configMock({ layout: [1, 1, 2] });
  assert.throws(() => configureUpperSectionPaletteProgram(collision.gl, collision.fresh), /Missing required .* attribute/);
  assert.deepEqual(collision.programs, []);
  const refused = configMock({ failure: 'write' });
  assert.throws(() => configureUpperSectionPaletteProgram(refused.gl, refused.fresh), /sampler setup failed \(1282\)/);
  assert.deepEqual(refused.programs, [refused.fresh, refused.prior]);
});