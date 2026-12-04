import { GpuUploadRetry, stageEditedChunkBuffers } from '../gpu-recovery.mjs';
import { admitUpperGpuBatch, UPPER_GPU_OWNERS } from '../world-height-budget.mjs';
import { physicalBodyRegions } from '../world-height.mjs';

const empty = new Float32Array();
const maxRecords = 12;
const ownerBytes = ({ count, waterCount }) => (count + waterCount) * 36;
function residentHandle({ key, cx, cz, section, buffer, count, waterCount }) {
  return { key, cx, cz, section, buffer, count, waterCount };
}

export function createAetherwildsStream(gl, terrain, mainResidents, initial, initialBudget, pinned) {
  const owners = new Map(initial.map(owner => [owner.key, residentHandle(owner)]));
  const retry = new GpuUploadRetry();
  let loaded = 0, retired = 0, peakStagedBytes = initialBudget.staged;

  function contains(body) {
    return physicalBodyRegions(body)?.every(region => owners.has(region.key)) === true;
  }
  function admit(current, next, now) {
    const motion = physicalBodyRegions(next);
    const feetNow = physicalBodyRegions(current);
    if (!motion || !feetNow) return false;
    const desired = motion.find(region => !owners.has(region.key));
    if (!desired || !retry.ready(desired.key, now)) return false;
    const occupied = new Set([...feetNow, ...motion].map(region => region.key));
    const plan = new Map([...mainResidents, ...Array.from(owners.values(), owner => ['aw:' + owner.key, owner])]);
    const section = desired.kind === 'upper' ? desired.section + 1 : desired.section;
    const distance = owner => Math.abs(owner.cx - desired.cx) + Math.abs(owner.cz - desired.cz) +
      Math.abs(owner.section - section);
    try {
      // One new source mesh per frame. An authenticated empty owner still
      // admits the swept body, without occupying a nonempty GPU slot.
      const vertices = terrain.meshChunk(desired.cx, desired.cz, section);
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
        if (owner.buffer) gl.deleteBuffer(owner.buffer);
      }
      owners.set(item.key, residentHandle(uploaded));
      loaded++;
      retired += retiring.length;
      peakStagedBytes = Math.max(peakStagedBytes, budget.staged);
      retry.success(item.key);
    } catch (error) {
      retry.fail(desired.key, now, error.message);
    }
    return contains(next);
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
  function stats() {
    const resident = [...owners.values()];
    return { owners: resident.length, nonempty: resident.filter(owner => owner.count > 0).length,
      bytes: resident.reduce((total, owner) => total + ownerBytes(owner), 0),
      peakStagedBytes, loaded, retired, keys: [...owners.keys()] };
  }
  return Object.freeze({ contains, approach, owners, stats });
}
