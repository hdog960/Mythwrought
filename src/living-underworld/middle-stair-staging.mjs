// Face growth a generated stair can add to the existing depth owner windows.
// Retired owners leave before arrivals. An edit holds the resident buffers
// until all selected replacements are staged.
import { editAffectedChunks } from '../chunks.mjs';
import { depthMeshKey, LOWEST_SECTION, sectionBounds, sectionChunkRadius, sectionWindow, verticalEditSections } from '../depth.mjs';
import { chunkWindow } from '../voxel.mjs';

const windows = new Map();
const coordinates = key => key.split(',').map(Number);

function relativeWindow(section, shaft) {
  const id = section + ':' + shaft;
  if (windows.has(id)) return windows.get(id);
  const sections = sectionWindow(sectionBounds(section).minY, shaft);
  const wanted = sections.flatMap(s => chunkWindow(0, 0, sectionChunkRadius(s, sections[0]))
    .map(({ cx, cz }) => depthMeshKey(cx, cz, s)));
  const visible = new Set(wanted), editOwners = new Set(), replacements = new Map();
  for (const owner of wanted) {
    const [x, z, section = 0] = coordinates(owner);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) {
      const s = section + dy;
      if (s >= LOWEST_SECTION && s <= 0) editOwners.add(depthMeshKey(x + dx, z + dz, s));
    }
  }
  for (const owner of editOwners) {
    const [cx, cz, section = 0] = coordinates(owner);
    const { minY, maxY } = sectionBounds(section);
    for (const y of new Set([minY, maxY, Math.floor((minY + maxY) / 2)])) {
      for (const x of [0, 8, 15]) for (const z of [0, 8, 15]) {
        const keys = verticalEditSections(y).flatMap(s =>
          editAffectedChunks(cx * 16 + x, cz * 16 + z).map(p => depthMeshKey(p.cx, p.cz, s)))
          .filter(key => visible.has(key)).sort();
        if (keys.length) replacements.set(keys.join('|'), keys.map(coordinates));
      }
    }
  }
  const result = { wanted: wanted.map(coordinates), replacements: [...replacements.values()] };
  windows.set(id, result);
  return result;
}

export function measureMiddleStairStaging(rows) {
  const facesByOwner = new Map(rows.filter(row => row.faces > 0).map(row => [row.key, row.faces]));
  const centers = new Set();
  for (const row of rows) {
    if (!facesByOwner.has(row.key)) continue;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      centers.add([row.cx + dx, row.cz + dz].join(','));
    }
  }
  let residentFaces = 0, stagingFaces = 0;
  for (const center of centers) {
    const [cx, cz] = coordinates(center);
    const faces = ([x, z, s = 0]) => facesByOwner.get(depthMeshKey(cx + x, cz + z, s)) ?? 0;
    const total = keys => keys.reduce((sum, key) => sum + faces(key), 0);
    for (let active = LOWEST_SECTION; active <= 0; active++) {
      for (const shaft of active === 0 ? [false, true] : [false]) {
        const { wanted, replacements } = relativeWindow(active, shaft);
        const resident = total(wanted);
        if (!resident) continue;
        residentFaces = Math.max(residentFaces, resident);
        stagingFaces = Math.max(stagingFaces, resident);
        for (const edit of replacements) stagingFaces = Math.max(stagingFaces, resident + total(edit));
      }
    }
  }
  return { residentFaces, stagingFaces };
}
