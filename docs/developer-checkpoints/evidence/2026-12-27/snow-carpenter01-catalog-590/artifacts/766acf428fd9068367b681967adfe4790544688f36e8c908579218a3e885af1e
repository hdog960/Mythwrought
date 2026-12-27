import { linkedProgram } from '../gpu-pipeline.mjs';
import { uploadChunkBuffer } from '../gpu-recovery.mjs';
import { PACK3_ROOF_INDEXED_SELECTORS, PACK3_ROOF_INSTANCE_FIELDS, PACK3_ROOF_SELECTOR_ELEMENTS, PACK3_ROOF_STRIP_SELECTORS, pack3RoofInstanceBytes } from './pack3-roof-instancing.mjs';

const fields = PACK3_ROOF_INSTANCE_FIELDS;
const stride = fields * Float32Array.BYTES_PER_ELEMENT;
const indexedCorners = new Float32Array(PACK3_ROOF_INDEXED_SELECTORS);
const stripReferences = new Uint16Array(PACK3_ROOF_SELECTOR_ELEMENTS);
const vertexSource = `#version 300 es
precision highp float;
precision highp int;
in float aCorner;
in vec3 aFirst;
in vec2 aOpposite;
in vec3 aLitColor;
in float aRoofMode;
uniform vec3 uEye,uForward,uRight,uUp;
uniform float uAspect,uTan,uVeilreachWorld;
out vec3 vColor,vSkyWorld;
out float vDistance,vRoofSky;
out vec2 vTextureUv;
void main(){
  int corner=int(aCorner);
  int mode=int(aRoofMode)%9;
  bool useU=corner>=2;
  bool useV=corner==1||corner==2;
  vec3 pos=aFirst;
  if(useU)pos[mode%3]=aOpposite.x;
  if(useV)pos[mode/3]=aOpposite.y;
  vec3 d=pos-uEye;
  float x=dot(d,uRight),y=dot(d,uUp),z=dot(d,uForward);
  gl_Position=vec4(x/(uAspect*uTan),y/uTan,1.0015*z-0.1501,z);
  vColor=aLitColor;
  vSkyWorld=pos;
  vDistance=length(d);
  vTextureUv=vec2(float(useU),float(useV));
  vRoofSky=float(uVeilreachWorld>.5&&aRoofMode>=9.0);
}`;

export function pack3RoofInstanceShaders(terrainFragment) {
  const fragmentSource = terrainFragment
    .replace('flat in int vMat;', 'const int vMat=3;')
    .replace('flat in int vVeilreachSky;', 'in float vRoofSky;\n#define vVeilreachSky int(floor(vRoofSky+0.5))\n')
    .replace('in float vPack2Alpha;', 'const float vPack2Alpha=0.0;');
  if (/\bflat\s+(in|out)\b/.test(fragmentSource) || !fragmentSource.includes('const int vMat=3;') ||
      !fragmentSource.includes('in float vRoofSky;') || !fragmentSource.includes('const float vPack2Alpha=0.0;'))
    throw Error('Instanced roof shader requires the shared material 3 and sky contract');
  return { vertexSource, fragmentSource };
}

const attributes = ['aFirst', 'aOpposite', 'aLitColor', 'aRoofMode'];
const layout = [[3, 0], [2, 12], [3, 20], [1, 32]];

export function createPack3RoofInstanceGpu(gl, { vertexSource, fragmentSource }) {
  const program = linkedProgram(gl, vertexSource, fragmentSource);
  let selector;
  try {
    selector = gl.createBuffer();
    if (!selector) throw Error('Instanced roof vertex input allocation failed');
    const atCorner = gl.getAttribLocation(program, 'aCorner');
    const instanced = attributes.map(name => gl.getAttribLocation(program, name));
    if ([atCorner, ...instanced].some(location => location < 0)) throw Error('Missing instanced roof attribute');
    gl.bindBuffer(gl.ARRAY_BUFFER, selector);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(PACK3_ROOF_STRIP_SELECTORS), gl.STATIC_DRAW);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Instanced roof vertex input setup failed');
    const uniforms = Object.fromEntries([
      'uEye', 'uForward', 'uRight', 'uUp', 'uAspect', 'uTan', 'uFog', 'uArtQuality', 'uSkyLight', 'uCaveHaze',
      'uVeilreachWorld', 'uIslandView'
    ].map(name => [name, gl.getUniformLocation(program, name)]));
    return { program, uniforms, selector, atCorner, instanced };
  } catch (error) {
    if (selector) gl.deleteBuffer(selector);
    gl.deleteProgram(program);
    throw error;
  } finally {
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
}

export function drawPack3RoofInstances(gl, gpu, part, terrainProgram, setUniforms) {
  gl.useProgram(gpu.program);
  gl.bindVertexArray(part.vao);
  try {
    if (setUniforms) setUniforms(gpu.uniforms);
    if (part.stripIndex) {
      gl.drawElementsInstanced(gl.TRIANGLE_STRIP, stripReferences.length, gl.UNSIGNED_SHORT, 0, part.count);
    } else {
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, PACK3_ROOF_STRIP_SELECTORS.length, part.count);
    }
  } finally {
    gl.bindVertexArray(null);
    gl.useProgram(terrainProgram);
  }
}

export function uploadPack3RoofInstances(gl, gpu, instances, indexBytes, measure, indexedStrip = false) {
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let offset = 0; offset < instances.length; offset += fields) {
    const mode = instances[offset + 8] % 9;
    const u = mode % 3, v = Math.floor(mode / 3);
    for (let axis = 0; axis < 3; axis++) {
      const first = instances[offset + axis];
      const opposite = axis === u ? instances[offset + 3] : axis === v ? instances[offset + 4] : first;
      bounds[axis] = Math.min(bounds[axis], first, opposite);
      bounds[axis + 3] = Math.max(bounds[axis + 3], first, opposite);
    }
  }
  const buffer = uploadChunkBuffer(gl, instances, measure);
  let vao, cornerBuffer, stripIndex;
  try {
    vao = gl.createVertexArray();
    if (!vao) throw Error('Instanced roof VAO allocation failed');
    gl.bindVertexArray(vao);
    if (indexedStrip === true) {
      cornerBuffer = gl.createBuffer();
      if (!cornerBuffer) throw Error('Indexed roof corner allocation failed');
      stripIndex = gl.createBuffer();
      if (!stripIndex) throw Error('Indexed roof strip allocation failed');
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, indexedCorners, gl.STATIC_DRAW);
      // The element binding belongs to this candidate VAO.
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, stripIndex);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, stripReferences, gl.STATIC_DRAW);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.selector);
    }
    gl.enableVertexAttribArray(gpu.atCorner);
    gl.vertexAttribPointer(gpu.atCorner, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [index, location] of gpu.instanced.entries()) {
      const [size, offset] = layout[index];
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(location, 1);
    }
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Instanced roof VAO setup failed');
    const count = instances.length / fields;
    if (stripIndex) {
      return { buffer, vao, bounds, count, cornerBuffer, stripIndex,
        inputCount: count * stripReferences.length, vertexCount: count * indexedCorners.length,
        bytes: pack3RoofInstanceBytes(instances, true) + indexBytes };
    }
    return { buffer, vao, bounds, count, vertexCount: count * PACK3_ROOF_STRIP_SELECTORS.length,
      bytes: pack3RoofInstanceBytes(instances) + indexBytes };
  } catch (error) {
    if (vao) gl.deleteVertexArray(vao);
    if (stripIndex) gl.deleteBuffer(stripIndex);
    if (cornerBuffer) gl.deleteBuffer(cornerBuffer);
    gl.deleteBuffer(buffer);
    throw error;
  } finally {
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
}

export function deletePack3RoofInstances(gl, part) {
  gl.deleteVertexArray(part.vao);
  if (part.stripIndex) {
    gl.deleteBuffer(part.stripIndex);
    gl.deleteBuffer(part.cornerBuffer);
  }
  gl.deleteBuffer(part.buffer);
}

