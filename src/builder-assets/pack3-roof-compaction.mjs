export const COMPACT_PACK3_ROOF_MATERIAL = 32;
const vertexFields = 9;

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
  if (!(vertices instanceof Float32Array) || !vertices.length || vertices.length / vertexFields > 65536 ||
      vertices.length % (6 * vertexFields))
    throw new TypeError('Expected complete Pack 3 roof quads');
  const corners = new Map(), faces = [], packed = [];
  const pointAt = index => Array.from(vertices.subarray(index * vertexFields, index * vertexFields + 3));
  for (let index = 0; index < vertices.length / vertexFields; index += 6) {
    const points = [0, 1, 2, 5].map(offset => pointAt(index + offset));
    const keys = points.map(point => point.join(','));
    const face = { points, keys, diagonal: corners.has(keys[0]) && !corners.has(keys[2]) ? 2 : 0 };
    if (corners.has(keys[face.diagonal])) shareFaceCorner(face, corners);
    else corners.set(keys[face.diagonal], face);
    faces.push(face);
  }
  corners.clear();
  for (const [faceIndex, face] of faces.entries()) {
    const { points, keys, diagonal } = face;
    const anchor = points[diagonal];
    const uAxis = points[3].findIndex((value, axis) => value !== points[0][axis]);
    const vAxis = points[1].findIndex((value, axis) => value !== points[0][axis]);
    if (uAxis < 0 || vAxis < 0 || uAxis === vAxis) throw new RangeError('Invalid source roof face');
    const width = points[3][uAxis] - points[0][uAxis];
    const height = points[1][vAxis] - points[0][vAxis];
    const material = COMPACT_PACK3_ROOF_MATERIAL + (uAxis + 3 * vAxis + (diagonal === 2 ? 9 : 0)) / 32;
    const destination = packed.length / vertexFields;
    const start = faceIndex * 6 * vertexFields;
    packed.push(...anchor, ...vertices.subarray(start + 3, start + 6), width, height, material);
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

export function withCompactPack3RoofSampling(fragment) {
  const start = fragment.indexOf('void main(){');
  if (start < 0 || !fragment.includes('vec2 vUv=vTextureUv;')) throw new Error('Unexpected Pack 3 terrain shader ABI');
  const inputs = '\nin vec3 vRoofEyePoint; flat in vec3 vRoofAnchor, vRoofColor; flat in vec2 vRoofFaceSize; flat in int vRoofAxes;\n';
  const main = fragment.slice(start).replace(/\bvColor\b/g, 'sourceColor').replace(/\bvMat\b/g, 'sourceMaterial')
    .replace('veilreachArtFilter(vTextureUv)', 'veilreachArtFilter(roofArtUv)')
    .replace('void main(){', `void main(){
  bool compactRoof=vMat==${COMPACT_PACK3_ROOF_MATERIAL};
  int sourceMaterial=compactRoof?3:vMat;
  vec3 sourceColor=compactRoof?vRoofColor:vColor;`)
    .replace('vec2 vUv=vTextureUv;', `vec2 vUv=vTextureUv, roofArtUv=vTextureUv;
  if(compactRoof){
    vec3 relative=vRoofEyePoint-vRoofAnchor;
    int uAxis=vRoofAxes%3, vAxis=(vRoofAxes/3)%3;
    float corner=float(vRoofAxes/9);
    roofArtUv=vec2(corner)+vec2(relative[uAxis],relative[vAxis])/vRoofFaceSize;
    // Preserve the source rasterizer's slight UV extrapolation at edges.
    vUv=roofArtUv;
  }`);
  return fragment.slice(0, start) + inputs + main;
}
