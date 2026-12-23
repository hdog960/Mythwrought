import { MAX_CHUNK_UPLOAD_BYTES, uploadChunkIndexBuffer } from './gpu-recovery.mjs';
import {markOwnedUpperStyledResident} from './world-height-budget.mjs';
import { MAX_INDEXED_TERRAIN_VERTICES, validTerrainIndexRanges } from './indexed-terrain-geometry.mjs';

const stockInput = 'in vec3 aPos; in vec3 aColor; in vec2 aUv; in float aMat;';
const vertexEntry = 'void main(){';
const styleInput = 'in vec3 aPos; in highp uint aStyle; uniform highp sampler2D uTerrainStyles;';
const readStyle = [
  vertexEntry,
  '  int firstTexel=int(aStyle)*2;',
  '  int width=textureSize(uTerrainStyles,0).x;',
  '  vec4 colorAndU=texelFetch(uTerrainStyles,ivec2(firstTexel%width,firstTexel/width),0);',
  '  int nextTexel=firstTexel+1;',
  '  vec2 vAndMat=texelFetch(uTerrainStyles,ivec2(nextTexel%width,nextTexel/width),0).xy;',
  '  vec3 aColor=colorAndU.xyz;',
  '  vec2 aUv=vec2(colorAndU.w,vAndMat.x);',
  '  float aMat=vAndMat.y;',
].join('\n');

export function indexedTerrainStyleVertex(stockSource) {
  if (stockSource.split(stockInput).length !== 2 || stockSource.split(vertexEntry).length !== 2)
    throw new Error('Unexpected stock terrain vertex shader inputs');
  return stockSource.replace(stockInput, styleInput).replace(vertexEntry, readStyle);
}

export function validateIndexedTerrainStylePacket({ positions, indices, styleIds, texels, textureWidth, textureHeight, styleCount, geometryBytes,indexRanges }) {
  if (!(positions instanceof Float32Array) || !positions.length || positions.length % 3 ||
      !(styleIds instanceof Uint16Array) || !(indices instanceof Uint16Array) || !indices.length || indices.length % 3 ||
      !(texels instanceof Float32Array) || !Number.isSafeInteger(textureWidth) || textureWidth < 1 ||
      !Number.isSafeInteger(textureHeight) || textureHeight < 1 || !Number.isSafeInteger(styleCount) || styleCount < 1)
    throw new Error('Invalid indexed terrain style upload');
  const vertexCount = positions.length / 3;
  if ((indexRanges ? !validTerrainIndexRanges(indices,vertexCount,indexRanges) :
      vertexCount > MAX_INDEXED_TERRAIN_VERTICES || indices.some(index=>index>=vertexCount)) ||
      styleIds.length !== vertexCount || styleCount > Math.min(vertexCount,0x10000) || styleIds.some(style => style >= styleCount) ||
      textureHeight !== Math.ceil(styleCount * 2 / textureWidth) ||
      texels.length !== textureWidth * textureHeight * 4 ||
      geometryBytes !== positions.byteLength + styleIds.byteLength + indices.byteLength + texels.byteLength ||
      geometryBytes > MAX_CHUNK_UPLOAD_BYTES)
    throw new Error('Invalid indexed terrain style geometry');
  return vertexCount;
}

export function uploadIndexedTerrainStyle(gl, packet, { atPos, atStyle }, measure = null) {
  const vertexCount = validateIndexedTerrainStylePacket(packet);
  if (!Number.isInteger(atPos) || atPos < 0 || !Number.isInteger(atStyle) || atStyle < 0 || atPos === atStyle)
    throw new Error('Missing indexed terrain style attributes');
  const { positions, indices, styleIds, texels, textureWidth, textureHeight, geometryBytes } = packet;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (textureWidth > maxTextureSize || textureHeight > maxTextureSize)
    throw new Error('Indexed terrain style lookup exceeds device texture size');

  const timed = (name, run) => measure ? measure(name, run) : run();
  const requireClean = stage => {
    const error = timed('glPostGetError', () => gl.getError());
    if (gl.isContextLost() || error !== gl.NO_ERROR)
      throw new Error('Indexed terrain style ' + stage + ' failed (' + error + ')');
  };
  const previousVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  const previousArray = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const previousTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
  const previousUnpack = gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING);
  const changedUnpack = [
    [gl.UNPACK_ROW_LENGTH, 0],
    [gl.UNPACK_SKIP_PIXELS, 0],
    [gl.UNPACK_SKIP_ROWS, 0],
    [gl.UNPACK_FLIP_Y_WEBGL, false],
    [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false],
  ].map(([parameter, value]) => [parameter, value, gl.getParameter(parameter)])
    .filter(([, value, previous]) => value !== previous);
  const part = { vao: null, texture: null, positionBuffer: null, styleBuffer: null, indexBuffer: null,
    indexCount: indices.length, vertexCount, bytes: geometryBytes,
    ...(packet.indexRanges&&{indexRanges:packet.indexRanges.map(r=>({...r})),atPos,atStyle}) };

  let cleared = false;
  for (let i = 0; i < 8; i++) {
    if (timed('glPreGetError', () => gl.getError()) === gl.NO_ERROR) {
      cleared = true;
      break;
    }
  }
  if (!cleared) throw new Error('WebGL error queue did not clear before indexed terrain style upload');

  try {
    part.vao = timed('glCreateVertexArray', () => gl.createVertexArray());
    part.positionBuffer = timed('glCreateBuffer', () => gl.createBuffer());
    part.styleBuffer = timed('glCreateBuffer', () => gl.createBuffer());
    part.texture = timed('glCreateTexture', () => gl.createTexture());
    if (!part.vao || !part.positionBuffer || !part.styleBuffer || !part.texture)
      throw new Error('Indexed terrain style GPU allocation failed');

    gl.bindVertexArray(part.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, part.positionBuffer);
    timed('glBufferData', () => gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW));
    gl.enableVertexAttribArray(atPos);
    gl.vertexAttribPointer(atPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, part.styleBuffer);
    timed('glBufferData', () => gl.bufferData(gl.ARRAY_BUFFER, styleIds, gl.STATIC_DRAW));
    gl.enableVertexAttribArray(atStyle);
    gl.vertexAttribIPointer(atStyle, 1, gl.UNSIGNED_SHORT, 0, 0);
    requireClean('vertex setup');
    part.indexBuffer = uploadChunkIndexBuffer(gl, indices, measure);

    if (previousUnpack) gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    for (const [parameter, value] of changedUnpack) gl.pixelStorei(parameter, value);
    gl.bindTexture(gl.TEXTURE_2D, part.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    timed('glTexImage2D', () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, textureWidth, textureHeight,
      0, gl.RGBA, gl.FLOAT, texels));
    requireClean('lookup upload');
    return markOwnedUpperStyledResident(packet,part);
  } catch (error) {
    deleteIndexedTerrainStyle(gl, part);
    throw error;
  } finally {
    gl.bindTexture(gl.TEXTURE_2D, previousTexture);
    for (const [parameter, , previous] of changedUnpack) gl.pixelStorei(parameter, previous);
    if (previousUnpack) gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, previousUnpack);
    gl.bindVertexArray(previousVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, previousArray);
  }
}

// The caller supplies the style program and texture, and normally draws from
// stock terrain's default VAO. A different caller can supply its current VAO.
export function drawIndexedTerrainStyle(gl, part, previousVao = null) {
  const previousArray=part.indexRanges?gl.getParameter(gl.ARRAY_BUFFER_BINDING):null;
  gl.bindVertexArray(part.vao);
  try {
    if(!part.indexRanges)gl.drawElements(gl.TRIANGLES,part.indexCount,gl.UNSIGNED_SHORT,0);
    else for(const range of part.indexRanges) {
      gl.bindBuffer(gl.ARRAY_BUFFER,part.positionBuffer);
      gl.vertexAttribPointer(part.atPos,3,gl.FLOAT,false,0,range.vertexOffset*12);
      gl.bindBuffer(gl.ARRAY_BUFFER,part.styleBuffer);
      gl.vertexAttribIPointer(part.atStyle,1,gl.UNSIGNED_SHORT,0,range.vertexOffset*2);
      gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.indexOffset*2);
    }
  } finally {
    gl.bindVertexArray(previousVao);
    if(part.indexRanges)gl.bindBuffer(gl.ARRAY_BUFFER,previousArray);
  }
}

export function deleteIndexedTerrainStyle(gl, part) {
  if (part.vao) gl.deleteVertexArray(part.vao);
  if (part.texture) gl.deleteTexture(part.texture);
  for (const buffer of [part.positionBuffer, part.styleBuffer, part.indexBuffer])
    if (buffer) gl.deleteBuffer(buffer);
}
