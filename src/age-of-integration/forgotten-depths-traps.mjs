import { advanceTrap, initialTrapState, trapCatalog } from '../forgotten-depths/traps.mjs';
import { advanceAlarm, alarmCatalog, initialAlarm } from '../forgotten-depths/alarms.mjs';
import { BODY_HEIGHT, BODY_RADIUS, outlineVertices } from '../voxel.mjs';
import { resolveDamage } from '../age-of-valor/damage.mjs';
import { FAMILIES } from '../age-of-valor/registry.mjs';

// Signed Alpha balance for the original FD8 mechanisms. The source owns timing and exposure.
const profiles = {
  'spike-floor': ['piercing', 7],
  'dart-launcher': ['piercing', 5],
  'swinging-blade': ['slashing', 9],
  'crushing-ceiling': ['crushing', 13],
  'rolling-stone': ['crushing', 11],
  'toxic-mist': ['poison', 6],
  'flame-vent': ['fire', 7],
  'falling-rubble': ['crushing', 9],
  'crushing-wall': ['crushing', 13],
  'electric-arc': ['lightning', 6],
  'freezing-vent': ['frost', 5],
  'cursed-tiles': ['arcane', 6],
  'magical-pulse': ['resonance', 8],
  'spectral-projectiles': ['arcane', 7],
};
const damage = new Map(Object.entries(profiles).map(([trap, [family, amount]]) => [trap, resolveDamage({
  definition: { id: 'valor:' + trap, delivery: 'area', power: 'none', critical: false,
    damage: [{ family, amount, scaling: 0 }] },
  offense: { physicalAttack: 0, magicalAttack: 0, criticalChance: 0, criticalDamage: 1 },
  defense: { mitigation: 0, blockReduction: 0, resistance: Object.fromEntries(FAMILIES.map(family => [family, 0])) },
  roll: 0, blockable: false, parryable: false,
}).amount]));

function trapLabel(family) {
  return family[0].toUpperCase() + family.slice(1).replaceAll('-', ' ');
}

export function createForgottenDepthsTraps({ world, readPlayer, resident, isCurrent, notify, deliverAlarm }) {
  const { geometry, furnishing, roomAt } = world.forgottenDepthsLayout;
  return createDungeonTrapRuntime({ world, readPlayer, resident, isCurrent, notify, deliverAlarm, roomAt,
    trapSpecs: trapCatalog(geometry, furnishing), alarmSpecs: alarmCatalog(geometry, furnishing),
    layoutDigest: geometry.layoutDigest });
}

export function createDungeonTrapRuntime({ world, readPlayer, resident, isCurrent, notify, deliverAlarm,
  roomAt, trapSpecs, alarmSpecs = [], layoutDigest, observeWarning }) {
  const traps = new Map(trapSpecs.map(spec => [spec.roomId, spec]));
  const alarms = new Map(alarmSpecs.map(spec => [spec.roomId, spec]));
  const states = new Map(), alarmStates = new Map();
  const injuredCycles = new Map();
  const revision = () => layoutDigest;
  let tick = 0, visible = null, status = null;
  let alarmVisible = null, alarmStatus = null, pendingDamage = null;

  function playerBody({ x, feet, z }) {
    return [x - BODY_RADIUS, feet, z - BODY_RADIUS, x + BODY_RADIUS, feet + BODY_HEIGHT, z + BODY_RADIUS];
  }

  function observeDamage() {
    const amount = damage.get(status?.family);
    if (amount === undefined || status.phase !== 'active' || injuredCycles.get(status.id) === status.cycle ||
        !status.exposure.length || !isCurrent()) return null;
    const player = readPlayer(), presence = roomAt(player);
    if (!presence || traps.get(presence.id)?.id !== status.id || !resident(presence.cell)) return null;
    const body = playerBody(player);
    const exposed = status.exposure.some(cell => resident(cell) && world.get(...cell) === 0 &&
      cell.every((coordinate, axis) => body[axis] < coordinate + 1 && body[axis + 3] > coordinate));
    return exposed ? { id: status.id, family: status.family, cycle: status.cycle, amount } : null;
  }

  function reportDamage(hit) {
    notify('The ' + trapLabel(hit.family).toLowerCase() + ' hit you');
  }

  function consumeDamage(apply) {
    if (pendingDamage) return false;
    const hit = observeDamage();
    if (!hit || apply(hit.amount) !== true) return false;
    injuredCycles.set(hit.id, hit.cycle);
    reportDamage(hit);
    return true;
  }

  async function settleDamage(apply) {
    if (pendingDamage) return false;
    const hit = observeDamage();
    if (!hit) return false;
    const event = Object.freeze({ type: 'damage', target: 'player',
      source: 'dungeon-trap:' + hit.id + ':' + hit.cycle, amount: hit.amount });
    pendingDamage = event;
    try {
      const result = await apply(event);
      if (!result || result.reason === 'owner-ineligible') return false;
      // An unresolved acknowledgment may already have persisted the hit.
      // Consume the observed cycle so an uncertain reply cannot hit twice.
      if (result.status === 'committed' || result.status === 'unresolved') injuredCycles.set(hit.id, hit.cycle);
      if (result.status === 'committed' && result.playEffect && isCurrent()) reportDamage(hit);
      return result.status === 'committed';
    } finally {
      pendingDamage = null;
    }
  }

  function stepAlarm(presence, body, read) {
    const spec = presence && alarms.get(presence.id);
    if (!spec) { alarmVisible = alarmStatus = null; return; }
    const { id, dungeonId, layoutDigest, plates } = spec;
    const previous = alarmStates.get(id) ?? { state: initialAlarm(spec), requests: 0, accepted: 0 };
    const observation = { id, dungeonId, layoutDigest, tick, body, revision: revision() };
    const result = advanceAlarm(spec, previous.state, observation, read, revision, witness => witness === observation);
    const [x, y, z] = plates[1];
    const heard = result.alert && deliverAlarm(result.alert, [x + .5, y, z + .5]) === true;
    const current = { state: result.state, requests: previous.requests + Number(!!result.alert), accepted: previous.accepted + Number(!!heard) };
    alarmStates.set(id, current);
    alarmStatus = { id, phase: current.state.phase, requests: current.requests, accepted: current.accepted };
    const key = id + '/' + current.state.serial;
    if (current.state.phase === 'warning' && alarmVisible?.key !== key) {
      alarmVisible = { key, vertices: Float32Array.from(plates.flatMap(cell => Array.from(outlineVertices(cell, [1,.63,.3])))) };
    } else if (current.state.phase !== 'warning') alarmVisible = null;
    if (result.cue) notify('A dungeon alarm is rattling');
    if (result.alert) notify('Dungeon alarm rang');
  }

  function step(dungeon) {
    const player = isCurrent() ? readPlayer() : null;
    if (!player) { visible = status = alarmVisible = alarmStatus = null; return; }
    const presence = roomAt(player), spec = presence && traps.get(presence.id);
    tick++;
    if (!spec || !resident(presence.cell) || !dungeon.discovered.includes(spec.roomId)) {
      visible = status = alarmVisible = alarmStatus = null;
      return;
    }
    const body = playerBody(player);
    const read = (x, y, z) => resident([x,y,z]) ? world.get(x,y,z) : null;
    stepAlarm(presence, body, read);
    const previous = states.get(spec.id) ?? initialTrapState();
    const result = advanceTrap(spec, previous, { tick, body, readCell: read, disarmed: dungeon.disarmedTraps.includes(spec.id) });
    const { state, cues, exposure } = result;
    states.set(spec.id, state);
    status = { id: spec.id, family: spec.family, phase: state.phase, cycle: state.cycle, exposure };
    const label = trapLabel(spec.family);
    if (cues.includes('warning')) {
      notify('Trap warning · ' + label);
      observeWarning?.({ id: spec.id, family: spec.family, position: [player.x, player.feet, player.z], cycle: state.cycle });
    }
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

  return { step, consumeDamage, settleDamage, authorizesDamage: event => pendingDamage !== null && event === pendingDamage && isCurrent(),
    picture: () => visible, status: () => status,
    alarmPicture: () => alarmVisible, alarmStatus: () => alarmStatus };
}
