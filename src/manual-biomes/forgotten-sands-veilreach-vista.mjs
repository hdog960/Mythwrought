// Convert exact source rectangles to the released far terrain vertex format.
import { coalesceP0VisibleRanges } from './forgotten-sands-fast-vista.mjs';

const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
const forward = [0, 1, 2, 0, 2, 3], reverse = [0, 2, 1, 0, 3, 2];
const positions = [(p, a, y) => [p, y, a], (p, a, y) => [p, y, a],
  (p, a, z) => [a, p, z], (p, a, y) => [a, y, p], (p, a, y) => [a, y, p]];
const winding = [reverse, forward, reverse, forward, reverse];
const floatsPerFace = 6 * 9, bytesPerFace = floatsPerFace * Float32Array.BYTES_PER_ELEMENT;

export function composeP0VeilreachVista({ sky, packed, ranges, chunks, maxBytes, material }) {
  const near = new Set([...chunks.values()].map(({ x, z, section }) => `${x},${z},${section}`));
  const visible = coalesceP0VisibleRanges(ranges, near);
  const faces = visible.reduce((sum, range) => sum + range.count, 0);
  const bytes = faces * bytesPerFace;
  if (faces === 0 || sky.byteLength + bytes > maxBytes) return { mesh: sky, landmarkVertices: 0, landmarkBytes: 0 };
  const mesh = new Float32Array(sky.length + faces * floatsPerFace);
  mesh.set(sky);
  let vertex = sky.length;
  for (const { start, count } of visible) for (let record = start; record < start + count; record++) {
    const at = record * 9, [kind, plane, row, red, green, blue, left, right, end] = packed.subarray(at, at + 9);
    const direction = kind % 5;
    for (const index of winding[direction]) {
      const [u, v] = corners[index], a = u ? right : left, b = v ? end : row;
      const [x, y, z] = positions[direction](plane, a, b);
      mesh.set([x, y, z, red, green, blue, a, b, material], vertex);
      vertex += 9;
    }
  }
  return { mesh, landmarkVertices: faces * 6, landmarkBytes: bytes };
}
