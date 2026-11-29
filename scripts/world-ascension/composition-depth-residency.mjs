// The original cave streamer still owns loading, eviction, edits and uploads.
import { physicalBodyRegions, runtimeMeshKey, runtimeSectionForY } from '/src/world-height.mjs';

export const CAVE_RESIDENT_LIMIT = 25;

export function limitCompositionDepthWindow(player, legacy) {
  if (legacy.length <= CAVE_RESIDENT_LIMIT) return legacy;
  const { x, feet, z } = player;
  const cx = Math.floor(x / 16), cz = Math.floor(z / 16), active = runtimeSectionForY(feet);
  const halfX = Math.floor(x / 8) * 8 + 4, halfZ = Math.floor(z / 8) * 8 + 4;
  const body = new Set((physicalBodyRegions(player) ?? []).map(row => row.key));
  const ranked = legacy.map(row => {
    const horizontal = Math.abs(row.cx - cx) + Math.abs(row.cz - cz);
    const ring = Math.max(Math.abs(row.cx - cx), Math.abs(row.cz - cz));
    const required = body.has(runtimeMeshKey(row.cx, row.cz, row.section));
    const tier = required ? 0 : horizontal === 0 || row.section === active && ring <= 1 ? 1 :
      horizontal === 1 ? 2 : ring === 1 ? 3 : 4;
    const distance = (row.cx * 16 + 8 - halfX) ** 2 + (row.cz * 16 + 8 - halfZ) ** 2;
    return { row, tier, distance, vertical: Math.abs(row.section - active) };
  });
  ranked.sort((a, b) => a.tier - b.tier || a.distance - b.distance || a.vertical - b.vertical ||
    a.row.section - b.row.section || a.row.cz - b.row.cz || a.row.cx - b.row.cx);
  return ranked.slice(0, CAVE_RESIDENT_LIMIT).map(({ row }) => row);
}
