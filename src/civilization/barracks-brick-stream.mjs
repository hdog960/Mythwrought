// The ordinary pager charges 54,432 bytes per dense brick. Two authenticated
// ground walls can use the exact instanced brick shader already used overhead.
// Keep the same draw distance and one shared page, byte and instance budget.
import {barracksBrickPacket} from './barracks-brick-packet.mjs';
import {createPack5GpuStream, PACK5_DRAW_DISTANCE, PACK5_DRAW_INSTANCE_BUDGET,
  PACK5_GPU_MAX_PAGES, PACK5_GPU_RESIDENT_BYTES} from '../pack5-integration/terrain-buffer.mjs';
import {deleteExactBrickRoof, drawExactBrickRoof, uploadExactBrickRoof} from '../pack5-integration/exact-brick-roof-gpu.mjs';

export function createBarracksBrickStream(gl, layer, select, shader) {
  let page = null, signature = '', remainder = null, reserved = new Set();
  let lastDrawWitness=null;
  let waiting = false, drawn = false, uploads = 0, total = 0, peak = 0, failures = 0;
  const discard = lost => {
    if (remainder) lost ? remainder.invalidate() : remainder.dispose();
    if (page && !lost) deleteExactBrickRoof(gl, page);
    page = remainder = null;
    signature = '';
    reserved.clear();
    drawn = waiting = false; lastDrawWitness=null;
  };
  function refresh(eye, now = Date.now()) {
    if (!Array.isArray(eye) || eye.length !== 3 || !eye.every(Number.isFinite) || !Number.isFinite(now))
      throw Error('Invalid barracks view');
    const distance = r => r.anchor.reduce((n,x,i) => n + (x + .5 - eye[i]) ** 2, 0);
    const selected = layer.list().filter(r => r.anchor[1]<20 && distance(r)<=PACK5_DRAW_DISTANCE**2 && select(r));
    const keys = selected.map(r => r.anchor.join(','));
    const next = keys.join('|');
    if (remainder && signature === next) {
      waiting = false;
      return remainder.refresh(eye, now);
    }
    // Free the prior geometry before reserving even a single replacement byte.
    discard(false);
    const packet = barracksBrickPacket(selected);
    if (packet) {
      try {
        page = uploadExactBrickRoof(gl, shader(), packet);
        signature = next;
        reserved = new Set(keys);
        uploads++;
        total += page.bytes;
        peak = Math.max(peak, page.bytes);
      } catch {
        // Keep normal paging available on a failed upload. Never reuse a stale wall.
        failures++;
      }
    }
    remainder = createPack5GpuStream(gl, layer, {
      includeRecord:r => r.anchor[1]<20 && !reserved.has(r.anchor.join(',')),
      maxBytes:PACK5_GPU_RESIDENT_BYTES - (page?.bytes ?? 0),
      maxPages:PACK5_GPU_MAX_PAGES - Number(!!page),
      maxInstances:PACK5_DRAW_INSTANCE_BUDGET - reserved.size,
    });
    // Defer the regular pager after an upload to maintain one page per refresh.
    if (page) { waiting = true; return true; }
    return remainder.refresh(eye, now);
  }
  function stats() {
    const r = remainder?.stats();
    if (!r) return {instances:0,bytes:0,vertices:0,drawCalls:0,pendingPages:1,budgetExcluded:0};
    return {...r, hasBuffer:r.hasBuffer || !!page, bytes:r.bytes + (page?.bytes ?? 0),
      vertices:r.vertices + (page?.vertexCount ?? 0), instances:r.instances + reserved.size,
      pages:r.pages + Number(!!page), pendingPages:r.pendingPages + Number(waiting),
      visibleCandidates:r.visibleCandidates + reserved.size, drawCalls:r.drawCalls + Number(drawn),
      maxResidentBytes:PACK5_GPU_RESIDENT_BYTES, maxPages:PACK5_GPU_MAX_PAGES,
      brickInstancedAnchors:reserved.size,brickInstancedDrawn:drawn,brickInstancedBytes:page?.bytes??0,
      uploads:r.uploads + uploads, totalUploadedBytes:r.totalUploadedBytes + total,
      uploadFailures:r.uploadFailures + failures, maxUploadedPageBytes:Math.max(peak,r.maxUploadedPageBytes)};
  }
  return Object.freeze({refresh,stats,dispose:()=>discard(false),invalidate:()=>discard(true),
    draw(attributes, terrain, uniforms) {
      drawn = false;lastDrawWitness=null;
      const n = remainder?.draw(attributes) ?? 0;
      const witness=attributes.captureWitness?remainder?.drawWitness()??[]:null;
      if (!page) {lastDrawWitness=witness;return n;}
      drawExactBrickRoof(gl,shader(),page,terrain,uniforms);
      drawn = true;
      if(witness){if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Exact brick draw witness refused');lastDrawWitness=[...witness,...[...reserved].map(key=>key+'/pack5:080/0/hearth-running-bond')];}
      return n + page.vertexCount;
    },drawWitness(){return lastDrawWitness?[...lastDrawWitness]:null;}});
}
