import { createDungeonTrapRuntime } from './forgotten-depths-traps.mjs';

export function mountArchipelagoDungeonTrap({ world, readPlayer, resident, isCurrent, notify }) {
  const base = world.base ?? world;
  const plan = base.celestialFrontierDungeon;
  if (!plan) return null;
  const trap = plan.trap, room = plan.rooms.find(row => row.id === trap.roomId);
  if (!room) return null;

  const { x: centerX, y: supportY, z: centerZ, id, halfX, halfZ } = room;
  function roomAt(player) {
    if (!player?.onGround || Math.abs(player.feet - supportY - 1) > .045) return null;
    const x = Math.floor(player.x), z = Math.floor(player.z);
    if (Math.abs(x - centerX) > halfX || Math.abs(z - centerZ) > halfZ) return null;
    return { id, cell: [x, supportY + 1, z] };
  }

  const original = Object.freeze({ discovered: Object.freeze([id]), disarmedTraps: Object.freeze([]) });
  let warning = null;
  const runtime = createDungeonTrapRuntime({ world, resident, readPlayer, isCurrent, roomAt, notify,
    trapSpecs: [trap], layoutDigest: base.upperSourceProfile.sourceVersion,
    observeWarning: plan.id === 'veilreach:cradle-refuge' ? evidence => {
      warning = Object.freeze({ ...evidence, position: Object.freeze(evidence.position) });
    } : undefined });
  return Object.freeze({ ...runtime, step: () => runtime.step(original),
    readWarning: () => isCurrent() ? warning : null });
}

