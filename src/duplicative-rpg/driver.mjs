import {captureWindRide, findSafeSpawn, restoreWindRide, stepPlayer} from '../physics.mjs';
import {TICKS_PER_SECOND} from './session.mjs';

export const PLAYER_STEP = 10000;

export function planCanonicalSpawn(source, originX = 0, originZ = 0) {
  // Planning is a read-only query of the original generator. It never
  // publishes a physical column or marks the minimap.
  const {x, z, feet} = findSafeSpawn({
    get: (x, y, z) => source.natural(x, y, z),
    getPack2State: source.getPack2State
  }, originX, originZ);
  return {x, y: feet, z, yaw: Math.PI, pitch: -.12};
}

export function createMotionDriver(session, begin = {}, savedTarget = null, savedWindRide = null) {
  let view, lifetime, dimension, actor, pendingWind, target = null;
  function sync(velocities = {}) {
    const player = session.player;
    lifetime = player.id;
    dimension = player.dimension;
    view = session.view(dimension);
    const {x, y: feet, z, yaw, pitch} = player.pose;
    actor = {x, feet, z, yaw, pitch, vX: 0, vY: 0, vZ: 0, onGround: false, coyote: 0,
      jumpBuffer: 0, ...velocities};
    target = null;
    pendingWind = null;
  }
  function currentPlayer() {
    const player = session.player;
    if (player.id !== lifetime || player.dimension !== dimension ||
        player.pose.x !== actor.x || player.pose.z !== actor.z || player.pose.y !== actor.feet) sync();
    return player;
  }
  sync(begin);
  pendingWind = savedWindRide;
  if (savedTarget !== null && (!Number.isSafeInteger(savedTarget) || savedTarget < session.clock ||
      savedTarget - session.clock > PLAYER_STEP)) throw new Error('Saved lifetime movement target requires recovery');
  target = savedTarget;
  return Object.freeze({
    sync,
    get backlog() { return target !== null; },
    get stepTarget() { return target; },
    windRideSnapshot() {
      currentPlayer();
      return pendingWind ?? captureWindRide(view, actor);
    },
    step(input, {eventBudget = 1024, readWind, sampleMovement} = {}) {
      const player = currentPlayer();
      target ??= session.clock + PLAYER_STEP;
      if (!session.advanceTo(target, {eventBudget}).reached) return false;
      if (pendingWind) {
        restoreWindRide(view, actor, pendingWind, readWind);
        pendingWind = null;
      }
      const before = player.pose;
      const previous = sampleMovement && { x: actor.x, feet: actor.feet, z: actor.z, onGround: actor.onGround };
      actor.yaw = input.yaw ?? actor.yaw;
      actor.pitch = input.pitch ?? actor.pitch;
      const result = stepPlayer(view, actor, input, PLAYER_STEP / TICKS_PER_SECOND, readWind);
      if (actor.x !== before.x || actor.feet !== before.y || actor.z !== before.z ||
          actor.yaw !== before.yaw || actor.pitch !== before.pitch)
        session.move(target, {x: actor.x, y: actor.feet, z: actor.z, yaw: actor.yaw, pitch: actor.pitch});
      target = null;
      if (previous) sampleMovement(previous, { x: actor.x, feet: actor.feet, z: actor.z, onGround: actor.onGround }, result);
      return true;
    },
    movementState() {
      const {vX, vY, vZ, onGround, coyote, jumpBuffer} = actor;
      return {vX, vY, vZ, onGround, coyote, jumpBuffer};
    }
  });
}
