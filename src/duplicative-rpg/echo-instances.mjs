export const INSTANCE_FLOATS = 5;
export const INSTANCES_PER_BATCH = 512;

// Shared pose buffer. Renderer consumes each submission immediately. Distance
// changes presentation only, and the spatial query never drives gameplay.
export class EchoInstances {
  #near = new Float32Array(INSTANCE_FLOATS * INSTANCES_PER_BATCH);
  #far = new Float32Array(INSTANCE_FLOATS * INSTANCES_PER_BATCH);

  collect(session, camera, submit, {near = 16, far = 72} = {}) {
    const {x, y, z, dimension} = camera;
    if (![x, y, z, near, far].every(Number.isFinite) || near < 0 || far <= near ||
        typeof submit !== 'function') throw new Error('Invalid instance collection camera');
    let close = 0, distant = 0, visible = 0;
    const near2 = near * near, far2 = far * far;
    for (const {pose} of session.echoes(dimension, x - far, z - far, x + far, z + far)) {
      const dx = pose.x - x, dy = pose.y - y, dz = pose.z - z;
      const distance = dx * dx + dy * dy + dz * dz;
      if (distance >= far2) continue;
      const detailed = distance < near2;
      const target = detailed ? this.#near : this.#far;
      const offset = (detailed ? close++ : distant++) * INSTANCE_FLOATS;
      target[offset] = dx;
      target[offset + 1] = dy;
      target[offset + 2] = dz;
      target[offset + 3] = pose.yaw;
      target[offset + 4] = pose.pitch;
      visible++;
      if (close === INSTANCES_PER_BATCH) { submit('near', this.#near, close); close = 0; }
      if (distant === INSTANCES_PER_BATCH) { submit('far', this.#far, distant); distant = 0; }
    }
    if (close) submit('near', this.#near, close);
    if (distant) submit('far', this.#far, distant);
    return visible;
  }
}
