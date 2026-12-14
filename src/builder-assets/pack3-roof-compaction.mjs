export const COMPACT_PACK3_ROOF_MATERIAL = 32;
const vertexFields = 9;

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
    const diagonal = corners.has(keys[0]) && !corners.has(keys[2]) ? 2 : 0;
    const anchor = points[diagonal];
    const uAxis = points[3].findIndex((value, axis) => value !== points[0][axis]);
    const vAxis = points[1].findIndex((value, axis) => value !== points[0][axis]);
    if (uAxis < 0 || vAxis < 0 || uAxis === vAxis) throw new RangeError('Invalid source roof face');
    const width = points[3][uAxis] - points[0][uAxis];
    const height = points[1][vAxis] - points[0][vAxis];
    const material = COMPACT_PACK3_ROOF_MATERIAL + (uAxis + 3 * vAxis + (diagonal === 2 ? 9 : 0)) / 32;
    const destination = packed.length / vertexFields;
    packed.push(...anchor, ...vertices.subarray(index * vertexFields + 3, index * vertexFields + 6), width, height, material);
    if (!corners.has(keys[diagonal])) corners.set(keys[diagonal], destination);
    faces.push({ points, keys, diagonal, anchor: destination });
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
  const inputs = '\nflat in vec3 vRoofAnchor, vRoofColor; flat in vec2 vRoofFaceSize; flat in int vRoofAxes;\n';
  const main = fragment.slice(start).replace(/\bvColor\b/g, 'sourceColor').replace(/\bvMat\b/g, 'sourceMaterial')
    .replace('void main(){', `void main(){
  bool compactRoof=vMat==${COMPACT_PACK3_ROOF_MATERIAL};
  int sourceMaterial=compactRoof?3:vMat;
  vec3 sourceColor=compactRoof?vRoofColor:vColor;`)
    .replace('vec2 vUv=vTextureUv;', `vec2 vUv=vTextureUv;
  if(compactRoof){
    vec3 relative=vSkyWorld-vRoofAnchor;
    int uAxis=vRoofAxes%3, vAxis=(vRoofAxes/3)%3;
    float corner=float(vRoofAxes/9);
    vUv=clamp(vec2(corner)+vec2(relative[uAxis],relative[vAxis])/vRoofFaceSize,vec2(0),vec2(1));
  }`);
  return fragment.slice(0, start) + inputs + main;
}
