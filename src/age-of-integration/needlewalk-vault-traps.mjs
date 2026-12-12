import { compileNeedlewalkTrap } from '../veilreach-expansion/needlewalk-vault.mjs';
import { createDungeonTrapRuntime } from './forgotten-depths-traps.mjs';

export function mountNeedlewalkVaultTrap({ world, readPlayer, resident, isCurrent, notify }) {
  const base = world.base ?? world;
  const vault = base.celestialFrontierNeedlewalkVault, aerie = base.celestialFrontierNeedlewalk;
  if (!vault || !aerie) return null;
  const trap = compileNeedlewalkTrap(vault, (...point) => base.naturalAndLandmarkBlock(...point));
  const room = vault.rooms.find(row => row.id === trap.roomId);
  if (!room) return null;
  const { id, bounds: [minX, minZ, maxX, maxZ] } = room;
  const floor = aerie.floor - 4;
  const roomAt = player => {
    if (!player?.onGround || Math.abs(player.feet - floor) > .045) return null;
    const x = Math.floor(player.x), z = Math.floor(player.z);
    if (x < aerie.x + minX || x > aerie.x + maxX ||
        z < aerie.z + minZ || z > aerie.z + maxZ) return null;
    return { id, cell: [x, floor, z] };
  };
  const activeLayout = Object.freeze({ discovered: Object.freeze([id]), disarmedTraps: Object.freeze([]) });
  const runtime = createDungeonTrapRuntime({ world, readPlayer, resident, isCurrent, notify, roomAt,
    trapSpecs: [trap], layoutDigest: vault.sourceVersion });
  return Object.freeze({ ...runtime, step: () => runtime.step(activeLayout) });
}
