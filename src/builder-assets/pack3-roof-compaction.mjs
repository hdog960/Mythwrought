import { TERRAIN_QUAD_FAN_INDICES, TERRAIN_RESTART_INDEX } from '../indexed-terrain-geometry.mjs';

export const COMPACT_PACK3_ROOF_MATERIAL = 32;
export const PACK3_LITERAL_ROOF_MIN_Y = 35;
const literalFaceMode = 20;
export const PACK3_LITERAL_ROOF_TAG = literalFaceMode / 32;
export const PACK3_LITERAL_ROOF_CODE_SCALE = 256;
const vertexFields = 9;

function roofQuads(vertices) {
  if (!(vertices instanceof Float32Array) || !vertices.length || vertices.length / vertexFields > 65536 ||
      vertices.length % (6 * vertexFields))
    throw new TypeError('Expected complete Pack 3 roof quads');
  const faces = [];
  const pointAt = index => Array.from(vertices.subarray(index * vertexFields, index * vertexFields + 3));
  for (let index = 0; index < vertices.length / vertexFields; index += 6) {
    const points = [0, 1, 2, 5].map(offset => pointAt(index + offset));
    const keys = points.map(point => point.join(','));
    const uAxis = points[3].findIndex((value, axis) => value !== points[0][axis]);
    const vAxis = points[1].findIndex((value, axis) => value !== points[0][axis]);
    if (uAxis < 0 || vAxis < 0 || uAxis === vAxis) throw new RangeError('Invalid source roof face');
    const first = index * vertexFields;
    faces.push({ points, keys, uAxis, vAxis, color: vertices.subarray(first + 3, first + 6) });
  }
  return faces;
}

// Give each face a distinct corner when possible. Move a chain of assigned
// diagonals to free one without changing any source triangle's winding.
function shareFaceCorner(face, owners) {
  const pending = [face], previous = new Map([[face, null]]);
  for (const candidate of pending) {
    for (const diagonal of [0, 2]) {
      const corner = candidate.keys[diagonal];
      const owner = owners.get(corner);
      if (owner) {
        if (!previous.has(owner)) {
          previous.set(owner, { face: candidate, diagonal });
          pending.push(owner);
        }
        continue;
      }
      let next = { face: candidate, diagonal };
      while (next) {
        next.face.diagonal = next.diagonal;
        owners.set(next.face.keys[next.diagonal], next.face);
        next = previous.get(next.face);
      }
      return;
    }
  }
}

/** Share roof corners while each triangle's last vertex retains its original face attributes. */
export function compactPack3Surface(vertices) {
  const corners = new Map(), faces = roofQuads(vertices), packed = [];
  for (const face of faces) {
    const { keys } = face;
    face.diagonal = corners.has(keys[0]) && !corners.has(keys[2]) ? 2 : 0;
    if (corners.has(keys[face.diagonal])) shareFaceCorner(face, corners);
    else corners.set(keys[face.diagonal], face);
  }
  corners.clear();
  for (const face of faces) {
    const { points, keys, diagonal, uAxis, vAxis, color } = face;
    const anchor = points[diagonal];
    const width = points[3][uAxis] - points[0][uAxis];
    const height = points[1][vAxis] - points[0][vAxis];
    const material = COMPACT_PACK3_ROOF_MATERIAL + (uAxis + 3 * vAxis + (diagonal === 2 ? 9 : 0)) / 32;
    const destination = packed.length / vertexFields;
    packed.push(...anchor, ...color, width, height, material);
    if (!corners.has(keys[diagonal])) corners.set(keys[diagonal], destination);
    face.anchor = destination;
  }
  const indices = new Uint16Array(vertices.length / vertexFields);
  for (const [faceIndex, { points, keys, diagonal, anchor }] of faces.entries()) {
    const indicesAt = points.map((point, index) => {
      if (index === diagonal) return anchor;
      const cached = corners.get(keys[index]);
      if (cached !== undefined) return cached;
      const destination = packed.length / vertexFields;
      corners.set(keys[index], destination);
      packed.push(...point, 0, 0, 0, 0, 0, COMPACT_PACK3_ROOF_MATERIAL);
      return destination;
    });
    // A cyclic reorder keeps the source triangle winding and uses the shared diagonal as the provoking vertex.
    const triangles = diagonal === 0 ? [1, 2, 0, 2, 3, 0] : [0, 1, 2, 3, 0, 2];
    indices.set(triangles.map(index => indicesAt[index]), faceIndex * 6);
  }
  return { vertices: new Float32Array(packed), indices };
}

// Give each face edge distinct two-bit endpoint codes, independent
// of the tile's world position. Every authored roof mask needs at most four codes.
function roofAxisCodes(faces, axis) {
  const edges = new Map();
  for (const { points, uAxis, vAxis } of faces) {
    for (const point of points) if (!edges.has(point[axis])) edges.set(point[axis], new Set());
    if (axis !== uAxis && axis !== vAxis) continue;
    const first = points[0][axis], last = points[2][axis];
    edges.get(first).add(last);
    edges.get(last).add(first);
  }
  const codes = new Map();
  const coordinates = [...edges.keys()].sort((a, b) => edges.get(b).size - edges.get(a).size || a - b);
  for (const coordinate of coordinates) {
    const used = new Set([...edges.get(coordinate)].map(neighbor => codes.get(neighbor)));
    let code = 0;
    while (used.has(code)) code++;
    if (code >= 4) throw new RangeError('Pack 3 source roof exceeds the two-bit UV code');
    codes.set(coordinate, code);
  }
  return codes;
}

/** Preserve source triangle order and interpolate literal UV endpoints on the GPU. */
export function compactPack3LiteralSurface(vertices, { quadFans = false } = {}) {
  const faces = roofQuads(vertices), axisCodes = [0, 1, 2].map(axis => roofAxisCodes(faces, axis));
  const corners = new Map(), faceCorners = new Map(), packed = [];
  const add = (point, color, channels) => {
    const bits = point.reduce((result, coordinate, axis) => result | (axisCodes[axis].get(coordinate) << (axis * 2)), 0);
    const material = COMPACT_PACK3_ROOF_MATERIAL + PACK3_LITERAL_ROOF_TAG + bits / PACK3_LITERAL_ROOF_CODE_SCALE;
    const destination = packed.length / vertexFields;
    packed.push(...point, ...color, ...channels, material);
    return destination;
  };
  for (const face of faces) {
    const { points, keys, uAxis, vAxis, color } = face;
    const channels = [uAxis, vAxis].map(axis => {
      const first = axisCodes[axis].get(points[0][axis]), last = axisCodes[axis].get(points[2][axis]);
      const bit = (first ^ last) & 1 ? 0 : 1;
      return axis * 4 + bit * 2 + ((first >> bit) & 1);
    });
    face.anchors = [2, 3].map(corner => {
      const key = [keys[corner], ...color, ...channels].join(',');
      if (!faceCorners.has(key)) faceCorners.set(key, add(points[corner], color, channels));
      const destination = faceCorners.get(key);
      if (!corners.has(keys[corner])) corners.set(keys[corner], destination);
      return destination;
    });
  }
  const faceIndices = quadFans ? TERRAIN_QUAD_FAN_INDICES : 6;
  const indices = new Uint16Array(faces.length * faceIndices);
  for (const [index, { points, keys, anchors }] of faces.entries()) {
    const shared = [0, 1, 2].map(corner => {
      if (!corners.has(keys[corner])) corners.set(keys[corner], add(points[corner], [0, 0, 0], [0, 0]));
      return corners.get(keys[corner]);
    });
    const face = quadFans ? [shared[0], shared[1], anchors[0], anchors[1], TERRAIN_RESTART_INDEX] :
      [shared[0], shared[1], anchors[0], shared[0], shared[2], anchors[1]];
    indices.set(face, index * faceIndices);
  }
  return { vertices: new Float32Array(packed), indices };
}

export function withCompactPack3RoofVertex(vertex) {
  const markers = ['void main(){', 'vRoofAxes=int(vPack2Alpha*32.0+.5);'];
  if (!markers.every(marker => vertex.includes(marker))) throw new Error('Unexpected Pack 3 terrain vertex shader ABI');
  return vertex.replace(markers[0], `out vec4 vRoofUvChannels[3];
vec4 roofUvChannels(int code){
  vec2 bits=vec2(ivec2(code,code>>1)&ivec2(1));
  return vec4(bits.x,1.0-bits.x,bits.y,1.0-bits.y);
}
void main(){`).replace(markers[1], `
  bool literalRoof=vMat==${COMPACT_PACK3_ROOF_MATERIAL}&&vPack2Alpha>=${PACK3_LITERAL_ROOF_TAG};
  vRoofAxes=literalRoof?${literalFaceMode}:int(vPack2Alpha*32.0+.5);
  if(literalRoof){
    int code=int((vPack2Alpha-${PACK3_LITERAL_ROOF_TAG})*${PACK3_LITERAL_ROOF_CODE_SCALE}.0);
    vRoofUvChannels[0]=roofUvChannels(code);
    vRoofUvChannels[1]=roofUvChannels(code>>2);
    vRoofUvChannels[2]=roofUvChannels(code>>4);
  }else{
    vRoofUvChannels[0]=vec4(0.0);
    vRoofUvChannels[1]=vec4(0.0);
    vRoofUvChannels[2]=vec4(0.0);
  }
`);
}

export function withCompactPack3RoofSampling(fragment) {
  const start = fragment.indexOf('void main(){');
  if (start < 0 || !fragment.includes('vec2 vUv=vTextureUv;')) throw new Error('Unexpected Pack 3 terrain shader ABI');
  const inputs = '\nin vec4 vRoofUvChannels[3]; flat in vec3 vRoofAnchor, vRoofColor; flat in vec2 vRoofFaceSize; flat in int vRoofAxes;\n';
  const main = fragment.slice(start).replace(/\bvColor\b/g, 'sourceColor').replace(/\bvMat\b/g, 'sourceMaterial')
    .replace('veilreachArtFilter(vTextureUv)', 'veilreachArtFilter(roofArtUv)')
    .replace('void main(){', `void main(){
  bool compactRoof=vMat==${COMPACT_PACK3_ROOF_MATERIAL};
  int sourceMaterial=compactRoof?3:vMat;
  vec3 sourceColor=compactRoof?vRoofColor:vColor;`)
    .replace('vec2 vUv=vTextureUv;', `vec2 vUv=vTextureUv, roofArtUv=vTextureUv;
  if(compactRoof&&vRoofAxes==${literalFaceMode}){
    ivec2 channels=ivec2(vRoofFaceSize);
    roofArtUv=vec2(vRoofUvChannels[channels.x/4][channels.x%4],vRoofUvChannels[channels.y/4][channels.y%4]);
    vUv=roofArtUv;
  }else if(compactRoof){
    vec3 relative=vSkyWorld-vRoofAnchor;
    int uAxis=vRoofAxes%3, vAxis=(vRoofAxes/3)%3;
    float corner=float(vRoofAxes/9);
    roofArtUv=vec2(corner)+vec2(relative[uAxis],relative[vAxis])/vRoofFaceSize;
    vUv=clamp(roofArtUv,vec2(0),vec2(1));
  }`);
  return fragment.slice(0, start) + inputs + main;
}
