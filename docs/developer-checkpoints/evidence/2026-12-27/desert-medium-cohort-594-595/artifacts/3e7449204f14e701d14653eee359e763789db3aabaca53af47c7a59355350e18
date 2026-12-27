import { dungeonCreatureProfile, dungeonHazardHits } from '../forgotten-depths/dungeon-creature-combat.mjs';
import { normalizeSpecies } from '../mobs/species.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { frontierEncounterForGenerator } from '../veilreach-expansion/frontier-encounter-profiles.mjs';
import { buildFrontierEncounterModel, frontierEncounters, observeFrontierEncounterActivation, planFrontierEncounter,
  readFrontierEncounterHazard } from '../veilreach-expansion/frontier-encounters.mjs';

export const frontierArenaActorId = (profile, id) =>
  'veilreach:' + profile.sourceVersion + ':' + profile.seed + '/encounter:' + id + ':boss';

export function frontierArenaSource(world) {
  const base = world.base ?? world;
  const edition = frontierEncounterForGenerator(base.generationProfile?.generator);
  if (!edition || base.celestialFrontierArchipelago?.id !== edition.layout) return null;
  const source = { profile: base.upperSourceProfile, archipelago: base.celestialFrontierArchipelago,
    get: (...cell) => base.naturalAndLandmarkBlock(...cell) };
  const ids = edition.encounters ?? frontierEncounters.filter(row => row.layout === edition.layout).map(row => row.id);
  const plans = ids.map(id => planFrontierEncounter(source, id));
  return plans.length && plans.every(Boolean) ? { source, plans } : null;
}

export function createFrontierLiveArena({ world, readPlayer, readCleared, readEngine, resident, readRevision, notify }) {
  const native = frontierArenaSource(world);
  if (!native) return null;
  const baseline = dungeonCreatureProfile('fd-species:forgotten-knight');
  const arenas = native.plans.map(plan => openArena(plan, baseline));
  const byActor = new Map(arenas.map(arena => [arena.id, arena]));
  const models = arenas.map(({ species }) => [species.id, buildFrontierEncounterModel(species.id)]);
  let active = null;
  const authority = Object.freeze({
    profile: (id, model) => byActor.get(id)?.species.id === model ? byActor.get(id).species : null,
    authorize: request => byActor.get(request.id)?.authorize(request) === true,
    lifecycle: (mob, state) => byActor.get(mob.id)?.lifecycle(mob, state) === true,
    restore: () => false,
  });
  return Object.freeze({
    authority, models,
    ownsActor: id => byActor.has(id),
    get actorId() { return active?.id ?? null; },
    reconcile() {
      active = null;
      for (const arena of arenas) if (arena.reconcile()) active = arena;
    },
    step: (elapsed, target) => active?.step(elapsed, target) ?? null,
    draw: () => active?.draw() ?? null,
    warning: () => active?.warning() ?? null,
    downed: () => active?.downed() ?? null,
    status: () => active?.status() ?? null,
  });

  function openArena(plan, basis) {
    const { source } = native, { proposal } = plan, modelId = proposal.id;
    const id = frontierArenaActorId(source.profile, modelId);
    const species = normalizeSpecies({ ...basis, id: modelId, displayName: proposal.name,
      body: { ...basis.body, ...proposal.body }, render: { ...basis.render, model: modelId } }, { dungeon: true });
    const [x, y, z] = plan.anchor, center = [x + .5, y, z + .5];
    const [minX, minY, minZ, maxX, maxY, maxZ] = plan.bounds;
    const terminal = () => readCleared()?.includes(modelId) === true;
    const currentActor = () => readEngine()?.get(id);
    const original = (cell, air) => {
      const block = source.get(...cell);
      return (block === BLOCK.AIR) === air && world.get(...cell) === block && resident(cell) &&
        !world.edits?.has(worldKey(...cell)) && !world.getPack2State?.(...cell) && !world.pack3Runtime?.get?.(cell) &&
        !world.manual14Layer?.get?.(cell) && !world.pack5Layer?.cell?.(cell);
    };
    const intact = () => original([x, y - 1, z], false) && original([x, y, z], true) && original([x, y + 1, z], true);
    let attack = null, moveIndex = 0, sequence = 0, lastStrike = null;

    function observer() {
      const player = readPlayer();
      if (!player || !readCleared() || !intact()) return null;
      const { x, feet, z } = player;
      const pose = [x, feet, z];
      if (!pose.every(Number.isFinite) || x < minX || x >= maxX + 1 || z < minZ || z >= maxZ + 1 ||
          feet < minY - .025 || feet >= maxY + 1 || !resident(pose.map(Math.floor)) || collides(world, ...pose)) return null;
      return { player, pose, grounded: player.onGround === true && collides(world, x, feet - .025, z) };
    }

    function authorize(request) {
      if (request.id !== id || request.modelId !== modelId || request.revision !== readRevision() || terminal() ||
          !request.center.every((value, axis) => value === center[axis])) return false;
      const live = observer();
      if (!live?.grounded || Math.hypot(...live.pose.map((n, axis) => n - center[axis])) <= species.body.radius + .34)
        return false;
      if (!observeFrontierEncounterActivation({ plan, source, world, player: live.player,
        isResident: (...cell) => resident(cell), verifyAttempt: value => value.encounter === modelId })) return false;
      return !readEngine()?.all().some(mob => mob.id !== id && mob.state !== 'dormant' &&
        Math.abs(mob.position[0] - center[0]) < mob.species.body.radius + species.body.radius &&
        Math.abs(mob.position[2] - center[2]) < mob.species.body.radius + species.body.radius &&
        mob.position[1] < y + species.body.height && mob.position[1] + mob.species.body.height > y);
    }

    function reconcile() {
      const engine = readEngine(), mob = currentActor();
      if (!engine) return false;
      if (terminal()) {
        if (mob?.state === 'downed') engine.transition(id, 'removed');
        attack = null;
        return false;
      }
      if (!observer()) {
        if (mob?.state === 'active' || mob?.state === 'idle') engine.transition(id, 'dormant');
        attack = null;
        return false;
      }
      if (!mob) return Boolean(engine.admitEncounter({ id, modelId, center, revision: readRevision() }));
      if (mob.state === 'dormant' && !engine.transition(id, 'idle')) return false;
      return true;
    }

    function hazard(observation) {
      return readFrontierEncounterHazard({ plan, source, world, observation, isResident: (...cell) => resident(cell),
        revision: () => String(readRevision()), verifyAction: action => action === observation && action.actorId === id });
    }
    function step(elapsed, target) {
      const live = observer(), mob = currentActor();
      if (!live || !mob || mob.health <= 0 || mob.state === 'dormant' || target?.alive !== true) {
        attack = null;
        return null;
      }
      const tick = Math.floor(elapsed * 30 + 1e-6), revision = String(readRevision());
      if (attack && attack.revision !== revision) { attack = null; return null; }
      if (attack?.mode === 'recovering' && tick >= attack.nextAt) attack = null;
      if (attack?.mode === 'warning' && tick >= attack.nextAt) {
        const field = hazard({ ...attack.observation, tick });
        const warned = new Set(attack.field.cells.map(cell => worldKey(...cell)));
        const cells = field?.cells.filter(cell => warned.has(worldKey(...cell))) ?? [];
        attack = { ...attack, mode: 'recovering', nextAt: tick + attack.move.recoveryTicks };
        const hit = dungeonHazardHits({ cells }, target.position);
        lastStrike = { ability: attack.move.ability, hit, cells: cells.length, body: [...target.position] };
        return hit ? id : null;
      }
      if (attack || !live.grounded || Math.hypot(...live.pose.map((n, axis) => n - center[axis])) > species.combat.reach) return null;
      const dx = live.pose[0] - center[0], dz = live.pose[2] - center[2];
      const facing = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      if (!facing.some(Boolean)) return null;
      const move = proposal.moves[moveIndex];
      const observation = { actorId: id, speciesId: modelId, ability: move.ability, actionId: id + '/' + sequence,
        revision, origin: plan.anchor, facing, phase: 'strike', tick };
      const field = hazard(observation);
      if (!field) return null;
      attack = { mode: 'warning', move, observation, field, revision, nextAt: tick + move.warningTicks, yaw: Math.atan2(...facing) };
      moveIndex = (moveIndex + 1) % proposal.moves.length;
      sequence++;
      notify(move.cue);
      return null;
    }

    function downed() {
      const mob = currentActor(), live = observer();
      if (!live?.grounded || terminal() || !mob?.encounter || mob.state !== 'downed' || mob.health !== 0 ||
          Math.hypot(...live.pose.map((n, axis) => n - center[axis])) > species.combat.reach) return null;
      return { encounter: modelId, actorId: id, point: plan.anchor, profile: source.profile, outcome: 'defeated' };
    }
    function draw() {
      const mob = currentActor();
      if (!mob || mob.state === 'dormant' || !observer() || terminal()) return null;
      return { ...mob, yaw: attack?.yaw ?? mob.yaw, visual: attack?.mode === 'warning' ? 'prepare-attack' : 'arena' };
    }
    return Object.freeze({
      id, species, authorize, reconcile, step, draw, downed,
      lifecycle(mob, state) {
        if (mob.id !== id || mob.encounter !== true || mob.species.id !== modelId) return false;
        return state === 'removed' ? mob.state === 'downed' && mob.health === 0 && terminal() :
          state === 'idle' && mob.state === 'dormant' && !terminal() && observer() !== null;
      },
      warning: () => attack?.mode === 'warning' && attack.revision === String(readRevision()) && draw()?.health > 0 ? attack.field : null,
      status: () => { const mob = draw(); return mob ? { id, encounter: modelId, health: mob.health, state: mob.state,
        ability: attack?.move.ability ?? null, mode: attack?.mode ?? null, cells: attack?.field.cells.length ?? 0, lastStrike } : null; },
    });
  }
}
