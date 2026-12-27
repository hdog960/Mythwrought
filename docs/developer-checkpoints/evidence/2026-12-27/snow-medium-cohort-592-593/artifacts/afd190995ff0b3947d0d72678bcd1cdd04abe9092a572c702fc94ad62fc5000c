import { GpuUploadRetry, stageEditedChunkBuffers } from '../gpu-recovery.mjs';
import { admitUpperGpuBatch, UPPER_GPU_OWNERS } from '../world-height-budget.mjs';
import { physicalBodyRegions, physicalMeshKey, physicalRegionAt, physicalSectionBounds } from '../world-height.mjs';
import { BODY_HEIGHT, CHUNK_SIZE } from '../voxel.mjs';

const empty = new Float32Array();
const maxRecords = 12;
const ownerBytes = ({ count, waterCount }) => (count + waterCount) * 36;
// Keep the supporting floor visible when it sits one layer below the body owner.
const supportedRegions = body => physicalBodyRegions({ ...body, feet: body.feet - .05, height: BODY_HEIGHT + .05 });
function residentHandle({ key, cx, cz, section, buffer, count, waterCount }) {
  return { key, cx, cz, section, buffer, count, waterCount };
}

export function createAetherwildsStream(gl, meshChunk, mainResidents, initial, initialBudget, pinned) {
  const owners = new Map(initial.map(owner => [owner.key, residentHandle(owner)]));
  const retry = new GpuUploadRetry();
  const dirty = new Set();
  const blocking = new Set();
  let loaded = 0, retired = 0, refreshed = 0, peakStagedBytes = initialBudget.staged;

  function contains(body) {
    return supportedRegions(body)?.every(region => owners.has(region.key) && !blocking.has(region.key)) === true;
  }
  const combined = () => new Map([...mainResidents, ...Array.from(owners.values(), owner => ['aw:' + owner.key, owner])]);
  function admitRegion(desired, occupied, now) {
    if (!retry.ready(desired.key, now)) return false;
    const plan = combined();
    const section = desired.kind === 'upper' ? desired.section + 1 : desired.section;
    const distance = owner => Math.abs(owner.cx - desired.cx) + Math.abs(owner.cz - desired.cz) +
      Math.abs(owner.section - section);
    try {
      // One source mesh per admission. An authenticated empty owner still
      // admits the swept body, without occupying a nonempty GPU slot.
      const vertices = meshChunk(desired.cx, desired.cz, section, desired.key);
      const item = { key: desired.key, section, cx: desired.cx, cz: desired.cz, vertices, water: empty };
      const retiring = [];
      const choices = [...owners.values()].filter(owner => !pinned.has(owner.key) && !occupied.has(owner.key))
        .sort((a, b) => distance(b) - distance(a));
      let remaining = owners.size;
      let nonempty = [...plan.values()].filter(owner => owner.section > 0 && ownerBytes(owner) > 0).length;
      for (const owner of choices) {
        if (remaining < maxRecords && (!vertices.length || section <= 0 || nonempty < UPPER_GPU_OWNERS)) break;
        plan.delete('aw:' + owner.key);
        retiring.push(owner);
        remaining--;
        if (owner.section > 0 && ownerBytes(owner) > 0) nonempty--;
      }
      if (remaining >= maxRecords) return false;
      const budget = admitUpperGpuBatch(plan, [{ ...item, key: 'aw:' + item.key }]);
      const [uploaded] = stageEditedChunkBuffers(gl, [item]);
      for (const owner of retiring) {
        owners.delete(owner.key);
        dirty.delete(owner.key);
        blocking.delete(owner.key);
        if (owner.buffer) gl.deleteBuffer(owner.buffer);
      }
      owners.set(item.key, residentHandle(uploaded));
      loaded++;
      retired += retiring.length;
      peakStagedBytes = Math.max(peakStagedBytes, budget.staged, vertices.byteLength);
      retry.success(item.key);
      return true;
    } catch (error) {
      retry.fail(desired.key, now, error.message);
      return false;
    }
  }
  function admit(current, next, now) {
    const motion = supportedRegions(next), feetNow = supportedRegions(current);
    if (!motion || !feetNow) return false;
    const desired = motion.find(region => !owners.has(region.key));
    return Boolean(desired &&
      admitRegion(desired, new Set([...feetNow, ...motion].map(region => region.key)), now) && contains(next));
  }
  function requestObservation(pose, cells, now) {
    const support = supportedRegions(pose);
    if (!support || !contains(pose)) return false;
    const witnesses = cells.map(cell => physicalRegionAt(...cell));
    if (witnesses.some(region => !region)) return false;
    const desired = witnesses.find(region => !owners.has(region.key));
    return !desired || admitRegion(desired, new Set([...support, ...witnesses].map(region => region.key)), now);
  }
  function approach(current, next, now) {
    if (!contains(next)) return admit(current, next, now);
    const dx = next.x - current.x, dz = next.z - current.z, distance = Math.hypot(dx, dz);
    if (distance > .015) {
      const lookahead = { x: next.x + dx / distance * 2.25, feet: next.feet, z: next.z + dz / distance * 2.25 };
      if (!contains(lookahead)) admit(next, lookahead, now);
    }
    return true;
  }
  function requestRefresh(cells, { blockMotion = false, includeFaceNeighbors = true } = {}) {
    if (!cells.length) return;
    const neighbors = new Set();
    for (const [x, y, z] of cells) {
      const region = physicalRegionAt(x, y, z);
      if (!region) continue;
      const { key, cx, cz } = region;
      if (owners.has(key)) {
        dirty.add(key);
        if (blockMotion) blocking.add(key);
      }
      if (!includeFaceNeighbors) continue;
      // The mesher reads the neighbor across each face to determine visibility.
      // Queue those owners even if the edited cell's own mesh is not resident.
      const localX = x - cx * CHUNK_SIZE;
      const localZ = z - cz * CHUNK_SIZE;
      if (localX === 0 || localX === CHUNK_SIZE - 1)
        neighbors.add(physicalMeshKey(cx + (localX === 0 ? -1 : 1), cz, region));
      if (localZ === 0 || localZ === CHUNK_SIZE - 1)
        neighbors.add(physicalMeshKey(cx, cz + (localZ === 0 ? -1 : 1), region));
      const { minY, maxY } = physicalSectionBounds(region);
      if (y === minY || y === maxY) {
        const next = physicalRegionAt(x, y + (y === minY ? -1 : 1), z);
        if (next) neighbors.add(next.key);
      }
    }
    for (const key of neighbors) if (owners.has(key)) dirty.add(key);
  }
  function preparePosition(pose, now) {
    const required = supportedRegions(pose);
    for (let remaining = required?.length ?? 0; remaining > 0 && !contains(pose); remaining--)
      admit(pose, pose, now);
    return contains(pose);
  }
  function prepareTransfer(current, destination, marker, now) {
    const source = supportedRegions(current), target = supportedRegions(destination);
    const witness = [marker.y - 1, marker.y, marker.y + 1].map(y => physicalRegionAt(marker.x, y, marker.z));
    if (!source || !target || !contains(current) ||
        witness.some(owner => !owner || !owners.has(owner.key) || blocking.has(owner.key))) return false;
    const protectedKeys = new Set([...source, ...target, ...witness].map(owner => owner.key));
    for (const owner of target) {
      if (!owners.has(owner.key) && !admitRegion(owner, protectedKeys, now)) return false;
    }
    return contains(destination);
  }
  function refresh(now) {
    // One failed physical section must not hold every other dirty section behind its retry delay.
    let key;
    for (const candidate of dirty) {
      if (retry.ready(candidate, now)) {
        key = candidate;
        break;
      }
    }
    if (!key) return;
    const owner = owners.get(key);
    if (!owner) { dirty.delete(key); return; }
    try {
      const vertices = meshChunk(owner.cx, owner.cz, owner.section, key);
      const item = { key, cx: owner.cx, cz: owner.cz, section: owner.section, vertices, water: empty };
      const budget = admitUpperGpuBatch(combined(), [{ ...item, key: 'aw:' + key }]);
      const [replacement] = stageEditedChunkBuffers(gl, [item]);
      owners.set(key, residentHandle(replacement));
      if (owner.buffer) gl.deleteBuffer(owner.buffer);
      dirty.delete(key);
      blocking.delete(key);
      refreshed++;
      peakStagedBytes = Math.max(peakStagedBytes, budget.staged, vertices.byteLength);
      retry.success(key);
    } catch (error) { retry.fail(key, now, error.message); }
  }
  function stats() {
    const resident = [...owners.values()];
    return { owners: resident.length, nonempty: resident.filter(owner => owner.count > 0).length,
      bytes: resident.reduce((total, owner) => total + ownerBytes(owner), 0),
      peakStagedBytes, loaded, retired, refreshed, keys: [...owners.keys()] };
  }
  return Object.freeze({ contains, approach, preparePosition, prepareTransfer, owners, stats, requestObservation, requestRefresh, refresh });
}
