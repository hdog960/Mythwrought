import { advanceTrap, initialTrapState, trapCatalog } from '../forgotten-depths/traps.mjs';
import { BODY_HEIGHT, BODY_RADIUS, outlineVertices } from '../voxel.mjs';

export function createForgottenDepthsTraps({ world, readPlayer, resident, isCurrent, notify }) {
  const { geometry, furnishing, roomAt } = world.forgottenDepthsLayout;
  const traps = new Map(trapCatalog(geometry, furnishing).map(spec => [spec.roomId, spec]));
  const states = new Map();
  let tick = 0, visible = null, status = null;

  function step(dungeon) {
    const player = isCurrent() ? readPlayer() : null;
    if (!player) { visible = status = null; return; }
    const presence = roomAt(player), spec = presence && traps.get(presence.id);
    tick++;
    if (!spec || !resident(presence.cell) || !dungeon.discovered.includes(spec.roomId)) {
      visible = status = null;
      return;
    }
    const { x, feet, z } = player;
    const body = [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
    const read = (x, y, z) => resident([x,y,z]) ? world.get(x,y,z) : null;
    const previous = states.get(spec.id) ?? initialTrapState();
    const result = advanceTrap(spec, previous, { tick, body, readCell: read, disarmed: dungeon.disarmedTraps.includes(spec.id) });
    const { state, cues, exposure } = result;
    states.set(spec.id, state);
    status = { id: spec.id, family: spec.family, phase: state.phase, cycle: state.cycle, exposure };
    const label = spec.family[0].toUpperCase() + spec.family.slice(1).replaceAll('-', ' ');
    if (cues.includes('warning')) notify('Trap warning · ' + label);
    if (cues.includes('activate')) notify(label + ' active');
    if (state.phase !== 'warning' && state.phase !== 'active') { visible = null; return; }
    const key = spec.id + '/' + state.cycle + '/' + state.phase;
    if (visible?.key === key) return;
    const cells = state.phase === 'warning' ? spec.trigger : spec.path;
    const color = state.phase === 'warning' ? [.95, .73, .3] :
      spec.family === 'freezing-vent' ? [.46, .76, 1] : [1, .3, .22];
    visible = { key, vertices: Float32Array.from(cells.filter(cell => read(...cell) === 0)
      .flatMap(cell => Array.from(outlineVertices(cell, color)))) };
  }

  return { step, picture: () => visible, status: () => status };
}
