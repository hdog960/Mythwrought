const colorInput = 'in vec3 aColor;';
const materialInput = 'in float aMat;';
const mainStart = 'void main(){';
const attributes = ['aPos', 'aUv', 'aPaletteIds'];

function hasOne(source, marker) {
  const first = source.indexOf(marker);
  return first >= 0 && first === source.lastIndexOf(marker);
}

/** Specialize the stock terrain vertex input while sharing its exact fragment shader. */
export function makeUpperSectionPaletteShaders(terrainVertex, terrainFragment) {
  if (typeof terrainVertex !== 'string' || typeof terrainFragment !== 'string' || !terrainFragment ||
      ![colorInput, materialInput, mainStart].every(marker => hasOne(terrainVertex, marker)) ||
      !terrainVertex.includes('in vec3 aPos;') || !terrainVertex.includes('in vec2 aUv;') ||
      /\b(?:aPaletteIds|uPaletteRgb|uPaletteMaterial)\b/.test(terrainVertex))
    throw Error('Unexpected upper terrain palette shader input');

  const vertex = terrainVertex.replace(colorInput, [
    'in highp uvec2 aPaletteIds;',
    'uniform highp usampler2D uPaletteRgb;',
    'uniform highp usampler2D uPaletteMaterial;',
  ].join('\n')).replace(materialInput, '').replace(mainStart, [
    mainStart,
    '  highp vec3 aColor=uintBitsToFloat(texelFetch(uPaletteRgb,ivec2(int(aPaletteIds.x),0),0).rgb);',
    '  highp float aMat=uintBitsToFloat(texelFetch(uPaletteMaterial,ivec2(int(aPaletteIds.y),0),0).r);',
    '',
  ].join('\n'));
  return Object.freeze({ vertex, fragment: terrainFragment });
}

/** Configure each newly linked palette program, including after context recovery. */
export function configureUpperSectionPaletteProgram(gl, program, { atlasUnit = 0, rgbUnit = 1, materialUnit = 2 } = {}) {
  if (!gl || typeof gl.isContextLost !== 'function' || gl.isContextLost() ||
      !gl.isProgram(program) || !gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error('Upper terrain palette program is unavailable');
  const units = [atlasUnit, rgbUnit, materialUnit];
  const maxUnits = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  if (new Set(units).size !== units.length || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2 ||
      !units.every(unit => Number.isInteger(unit) && unit >= 0 && unit < maxUnits))
    throw Error('Invalid upper terrain palette sampler units');

  const locations = attributes.map(name => gl.getAttribLocation(program, name));
  if (new Set(locations).size !== locations.length || !locations.every(location => location >= 0))
    throw Error('Missing required upper terrain palette attribute');
  const [atPos, atUv, atPaletteIds] = locations;
  const atlas = gl.getUniformLocation(program, 'uCompactPack1Samples');
  const rgb = gl.getUniformLocation(program, 'uPaletteRgb');
  const material = gl.getUniformLocation(program, 'uPaletteMaterial');
  if (rgb === null || material === null) throw Error('Missing required upper terrain palette sampler');

  const previous = gl.getParameter(gl.CURRENT_PROGRAM);
  const priorError = gl.getError();
  if (priorError !== gl.NO_ERROR || gl.isContextLost()) throw Error('Upper terrain palette program context is unhealthy');
  try {
    gl.useProgram(program);
    if (atlas !== null) gl.uniform1i(atlas, atlasUnit);
    gl.uniform1i(rgb, rgbUnit);
    gl.uniform1i(material, materialUnit);
    const error = gl.getError();
    if (error !== gl.NO_ERROR || gl.isContextLost()) throw Error('Upper terrain palette sampler setup failed (' + error + ')');
  } finally {
    gl.useProgram(previous);
  }
  return Object.freeze({ atPos, atUv, atPaletteIds, atlasUnit, rgbUnit, materialUnit });
}