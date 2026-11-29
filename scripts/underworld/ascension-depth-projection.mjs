// Run the master candidate planner with the exact released height modules.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const physicsSourceRevision = 'e237994d21538461584ce29cffd3ba770f8c71a4';
export const depthPlannerSha256 = '3226656db5cea3879579d446a8e96eb8afcdb232d64401ae2764050b365d0da6';

export async function openCandidateDepthProjection(root, planner) {
  assert.equal(createHash('sha256').update(planner).digest('hex'), depthPlannerSha256);
  const source = file => pathToFileURL(resolve(root, 'src', file)).href;
  const [{ chunkWindow }, depth, H] = await Promise.all(
    ['voxel.mjs', 'depth.mjs', 'world-height.mjs'].map(file => import(source(file))));
  const localized = planner.replace("'/src/world-height.mjs'", JSON.stringify(source('world-height.mjs')));
  const { CAVE_RESIDENT_LIMIT, limitCompositionDepthWindow } = await import(
    'data:text/javascript;base64,' + Buffer.from(localized).toString('base64'));
  return {
    limit: CAVE_RESIDENT_LIMIT,
    lowestSection: depth.LOWEST_SECTION,
    sectionBounds: depth.sectionBounds,
    owners(player, nearShaft = false) {
      const sections = depth.sectionWindow(player.feet, nearShaft);
      const stock = sections.flatMap(section => chunkWindow(player.x, player.z, depth.sectionChunkRadius(section, sections[0]))
        .map(row => ({ ...row, section })));
      return limitCompositionDepthWindow(player, stock).map(({ cx, cz, section }) => H.runtimeMeshKey(cx, cz, section));
    },
    bodyAndFloor(player) {
      const floor = H.physicalRegionAt(Math.floor(player.x), Math.floor(player.feet - .02), Math.floor(player.z));
      return [...(H.physicalBodyRegions(player) ?? []).map(({ key }) => key), floor.key];
    }
  };
}

export function auditCandidateDepthFaces(rows, projection, limits) {
  const indexed = new Map(rows.map(row => [row.key, row]));
  assert.equal(indexed.size, rows.length);
  const centers = new Map();
  for (const { cx, cz, cuts, faces } of rows) {
    if (!cuts && !faces) continue;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const center = [cx + dx, cz + dz];
      centers.set(center.join(','), center);
    }
  }
  const census = { populatedWindows: 0, overFaceLimit: 0, maximumOwners: 0, maximumCuts: 0, peak: null };
  const offsets = [.1, 4, 7.9, 8.1, 12, 15.9];
  for (const [cx, cz] of centers.values()) for (let active = projection.lowestSection; active <= 0; active++) {
    const { minY, maxY } = projection.sectionBounds(active);
    const heights = active === 0 ? [minY + .1, 2.9] : [minY + .1, maxY + .82];
    for (const shaft of active === 0 ? [false, true] : [false]) for (const feet of heights) {
      for (const dx of offsets) for (const dz of offsets) {
        const player = { x: cx * 16 + dx, feet, z: cz * 16 + dz };
        const owners = projection.owners(player, shaft);
        let faces = 0, cuts = 0;
        for (const key of owners) {
          faces += indexed.get(key)?.faces ?? 0;
          cuts += indexed.get(key)?.cuts ?? 0;
        }
        if (!faces && !cuts) continue;
        assert.ok(owners.length <= projection.limit);
        assert.ok(projection.bodyAndFloor(player).every(key => owners.includes(key)));
        census.populatedWindows++;
        census.overFaceLimit += Number(faces > limits.faceGrowth);
        census.maximumOwners = Math.max(census.maximumOwners, owners.length);
        census.maximumCuts = Math.max(census.maximumCuts, cuts);
        if (!census.peak || faces > census.peak.faces) census.peak = { player, active, shaft, faces, cuts, owners };
      }
    }
  }
  return { ...census, maximumOwnerFaces: Math.max(0, ...rows.map(row => row.faces)),
    residentBudgetPassed: census.overFaceLimit === 0 && census.maximumCuts <= limits.ownedCarves &&
      rows.every(row => row.faces <= limits.perChunkFaceGrowth) };
}
