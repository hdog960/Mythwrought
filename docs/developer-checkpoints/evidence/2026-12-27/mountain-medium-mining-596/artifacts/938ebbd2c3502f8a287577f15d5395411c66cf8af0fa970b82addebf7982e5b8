import { candidateMesh, SNOW_ORGANIC_CANDIDATES } from '../auto-block-catalog/biome130/snow-organics.mjs';
import { candidateFamilies } from '../nonblock/candidate-families.mjs';

export const FROST_BOUGH_SCENE = 'frostbound:s3:snow-laden-bough';
const source = SNOW_ORGANIC_CANDIDATES.find(({ ordinal }) => ordinal === 29);
const cap = Math.max(...source.boxes.map(box => box[4]));
const palette = source.colors.map(color => [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255));
const boxMaterials = [0, 1, 2, 3, 1];

const family = Object.freeze({
  lane: '24', attachment: 'ceiling', palette,
  mesh({ variant }) {
    const { vertices, indices } = candidateMesh(source, variant);
    const positions = new Float32Array(indices.length * 3);
    for (const [index, vertex] of indices.entries()) {
      const offset = vertex * 3;
      positions.set([vertices[offset] - .5, vertices[offset + 1] - cap, vertices[offset + 2] - .5], index * 3);
    }
    const triangleCount = indices.length / 3;
    const materials = Uint8Array.from({ length: triangleCount }, (_, triangle) => boxMaterials[Math.floor(triangle / 12)]);
    return { positions, materials, triangleCount };
  }
});

export function registerFrostboundBough() {
  const current = candidateFamilies.get(FROST_BOUGH_SCENE);
  if (current === family) return;
  if (current) throw Error('Frostbound snow-laden bough scenery identity is already reserved');
  candidateFamilies.set(FROST_BOUGH_SCENE, family);
}
