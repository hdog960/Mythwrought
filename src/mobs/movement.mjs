import { GRAVITY } from '../physics.mjs';

const PRECISION = .0001;
const RISE_SAMPLE = .05;

function bodyClear(world, mob, position, riderHeight) {
  const status = world.volume(position, mob.species.body);
  if (status !== 'clear' || !riderHeight) return status;
  const [x, y, z] = position;
  return world.volume([x, y + mob.species.body.height, z], { radius: .24, height: riderHeight });
}

function attemptAxis(world, mob, axis, displacement, riderHeight) {
  if (!displacement) return;
  const start = mob.position;
  const next = [...start];
  next[axis] += displacement;
  const collision = bodyClear(world, mob, next, riderHeight);
  if (collision === 'clear') {
    mob.position = next;
    return;
  }
  if (axis !== 1 && collision === 'solid' && mob.grounded) {
    const maxRise = mob.species.movement.stepHeight;
    // Keep the original choices first, then test the gaps between samples.
    // A small ledge can fit within the grounded tolerance at a midpoint only.
    for (const firstRise of [Math.min(RISE_SAMPLE, maxRise), RISE_SAMPLE / 2]) {
      for (let rise = firstRise; rise > 0 && rise <= maxRise; rise = Math.min(maxRise, rise + RISE_SAMPLE)) {
        const raised = [start[0], start[1] + rise, start[2]];
        if (bodyClear(world, mob, raised, riderHeight) !== 'clear') break;
        const raisedDestination = [...next];
        raisedDestination[1] += rise;
        if (bodyClear(world, mob, raisedDestination, riderHeight) === 'clear' &&
            world.grounded(raisedDestination, mob.species.body)) {
          mob.position = raisedDestination;
          return;
        }
        if (rise >= maxRise) break;
      }
    }
  }
  let low = 0;
  let high = 1;
  for (let i = 0; i < 10 && (high - low) * Math.abs(displacement) > PRECISION; i++) {
    const midpoint = (low + high) / 2;
    const point = [...start];
    point[axis] += displacement * midpoint;
    if (bodyClear(world, mob, point, riderHeight) === 'clear') low = midpoint;
    else high = midpoint;
  }
  const clipped = [...start];
  clipped[axis] += displacement * low;
  mob.position = clipped;
  mob.velocity[axis] = 0;
}

export function moveBody(world, mob, heading, dt, controls) {
  const [dx, dz] = heading;
  const requested = controls?.mode;
  const vertical = Number.isFinite(controls?.vertical) ? Math.max(-1, Math.min(1, controls.vertical)) : 0;
  const [x, y, z] = mob.position;
  const torso = y + Math.min(.18, mob.species.body.height * .3);
  const medium = requested === 'swim' ? world.medium?.([x, torso, z]) : null;
  const flying = requested === 'fly' && supportsMovement(mob.species, 'fly');
  const swimming = requested === 'swim' && supportsMovement(mob.species, 'swim') && medium === 'water';
  const spatial = flying || swimming;
  const magnitude = Math.hypot(dx, dz, spatial ? vertical : 0);
  const pace = Number.isFinite(controls?.pace) ? Math.max(0, Math.min(1.65, controls.pace)) : 1;
  const speed = mob.species.movement.speed * pace * (swimming ? .87 : 1);
  mob.motionMode = flying ? 'fly' : swimming ? 'swim' : 'walk';
  const riderHeight = supportsMovement(mob.species, 'walk') && mob.species.riding.eligible &&
    Number.isFinite(controls?.riderHeight) && controls.riderHeight >= .12 && controls.riderHeight <= 3.5
    ? controls.riderHeight : 0;
  const scale = Number.isFinite(magnitude) ? speed / Math.max(1, magnitude) : 0;
  if (magnitude > 0 && scale) mob.yaw = Math.atan2(dx, dz);
  mob.grounded = world.grounded(mob.position, mob.species.body);
  mob.velocity[0] = dx * scale;
  mob.velocity[2] = dz * scale;
  mob.velocity[1] = Math.max(-10, (mob.grounded ? 0 : mob.velocity[1]) - GRAVITY * dt);
  if (spatial) mob.velocity[1] = vertical * scale;
  if (!spatial && mob.grounded && controls?.jump && supportsMovement(mob.species, 'jump')) {
    const strength = typeof controls.jump === 'number' ? Math.max(.2, Math.min(1, controls.jump)) : 1;
    mob.velocity[1] = 5.2 * strength;
    mob.grounded = false;
  }
  if (!spatial && controls?.climb === true && supportsMovement(mob.species, 'climb') &&
      magnitude > 0 && world.environment?.(mob.position).climbable === true) {
    const [x, y, z] = mob.position;
    const probe = [x + dx / magnitude * .18, y, z + dz / magnitude * .18];
    if (world.volume(probe, mob.species.body) === 'solid') {
      mob.motionMode = 'climb';
      mob.velocity[0] = 0;
      mob.velocity[1] = 2;
      mob.velocity[2] = 0;
    }
  }
  const distance = Math.max(...mob.velocity.map(Math.abs)) * dt;
  // Narrow registered planes can be crossed between frame endpoints. Slice
  // motion below the minimum body diameter and test each axis independently.
  const substeps = Math.max(1, Math.ceil(distance / .065));
  for (let i = 0; i < substeps; i++) {
    const time = dt / substeps;
    for (const axis of [0, 2, 1]) {
      const displacement = mob.velocity[axis] * time;
      if (swimming && axis === 1 && displacement > 0) {
        const [px, py, pz] = mob.position;
        if (world.medium([px, py + Math.min(.18, mob.species.body.height * .3) + displacement, pz]) !== 'water') {
          mob.velocity[1] = 0;
          continue;
        }
      }
      attemptAxis(world, mob, axis, displacement, riderHeight);
    }
    mob.grounded = world.grounded(mob.position, mob.species.body);
  }
}

export function supportedPosition(world, x, z, high, low, body) {
  if (![x, z, high, low].every(Number.isFinite) || high < low || high - low > 5)
    return null;
  let upper = high;
  if (world.volume([x, high, z], body) !== 'clear') return null;
  for (let y = high; ; y = Math.max(low, y - .125)) {
    const status = world.volume([x, y, z], body);
    if (status === 'unknown') return null;
    if (status === 'solid') {
      let bottom = y;
      for (let i = 0; i < 11; i++) {
        const midpoint = (bottom + upper) / 2;
        if (world.volume([x, midpoint, z], body) === 'clear') upper = midpoint;
        else bottom = midpoint;
      }
      const point = [x, upper, z];
      return world.grounded(point, body) ? point : null;
    }
    if (world.grounded([x, y, z], body)) return [x, y, z];
    if (y === low) return null;
    upper = y;
  }
}

export function supportsMovement(species, mode) {
  return species.movement.capabilities.includes(mode);
}
