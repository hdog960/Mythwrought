import { MobEngine } from '../../src/mobs/engine.mjs';

export function walkResidentRoute(query, route, seed, actorSpecies) {
  const engine = new MobEngine(query, seed, { resolveSpecies: () => actorSpecies });
  const id = engine.spawn(actorSpecies.id, route[0]);
  if (!id || !engine.get(id).grounded) return { ok: false, reason: 'unsupported-start', position: route[0] };
  let next = 1, ticks = 0, unchanged = 0;
  let position = route[0];
  // Replay the existing workday steering through the original creature physics.
  while (next < route.length && ticks < route.length * 180 && unchanged < 120) {
    engine.advance(1 / 60, actor => {
      let point = route[next];
      if (Math.hypot(actor.position[0] - point[0], actor.position[2] - point[2]) < .12 &&
          Math.abs(actor.position[1] - point[1]) < .08) {
        next++;
        if (next === route.length) return [0, 0];
        point = route[next];
      }
      const dx = point[0] - actor.position[0], dz = point[2] - actor.position[2];
      const distance = Math.hypot(dx, dz);
      return distance ? { direction: [dx / distance, dz / distance], mode: 'walk', pace: Math.min(.8, distance * 4) } : [0, 0];
    }, id);
    const actual = engine.get(id).position;
    unchanged = actual.every((value, axis) => value === position[axis]) ? unchanged + 1 : 0;
    position = actual;
    ticks++;
  }
  const { grounded } = engine.get(id);
  const ok = next === route.length && grounded;
  return { ok, reached: next, ticks, position, grounded, ...(!ok && route[next] ? { next: route[next] } : {}) };
}
