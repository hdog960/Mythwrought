import { catalog } from '../age-of-artifice/wa/catalog.mjs';
import { resolveDamage } from '../age-of-valor/damage.mjs';
import { createCombatRegistry, FAMILIES } from '../age-of-valor/registry.mjs';
import { createCombatScheduler } from '../age-of-valor/scheduler.mjs';

const milliseconds = ticks => Math.round(ticks * 1000 / 30);
const bindings = [
  ['flint-dirk', 'flint-dirk-thrust', 'piercing'],
  ['flint-knife', 'flint-knife-cut', 'slashing'],
  ['splitwood-sword', 'splitwood-sword-cut', 'slashing'],
  ['stoneback-seax', 'stoneback-seax-cut', 'slashing'],
];
const actions = bindings.map(([name, action, family]) => {
  const item = catalog.find(entry => entry.id === 'artifice:equipment:' + name);
  const { actionTicks, reachMm } = item.candidateStats;
  const windupMs = milliseconds(actionTicks / 2), activeMs = milliseconds(2);
  const timing = { windupMs, activeMs, recoveryMs: milliseconds(actionTicks) - windupMs - activeMs, cooldownMs: 0 };
  // Convert the authored extensions using the same stance that gave the Seax its 2.6-block reach.
  const reach = (1890 + reachMm) / 1000;
  const definition = {
    id: 'valor:' + action, scope: 'fixture', version: 1, type: 'ability', requirements: [],
    delivery: 'melee', power: 'physical', reach,
    damage: [{ family, amount: 8, scaling: 1 }],
    timing, cost: { stamina: 0, mana: 0 }, critical: false,
    geometry: { shape: 'ray', radius: 0, maxTargets: 1 }, effects: [], hooks: { animation: null, feedback: null },
  };
  return { item, definition };
});
const registry = createCombatRegistry(actions.map(({ definition }) => definition));
const defense = { mitigation: 0, blockReduction: 0, resistance: Object.fromEntries(FAMILIES.map(family => [family, 0])) };
const byItem = new Map(actions.map(({ item, definition }) => {
  const action = registry.get(definition.id);
  const damage = resolveDamage({ definition: action, defense,
    offense: { physicalAttack: item.candidateStats.power, magicalAttack: 0, criticalChance: 0, criticalDamage: 1 },
    roll: 0, blockable: false, parryable: false }).amount;
  return [item.id, Object.freeze({ item, timing: action.timing, reach: action.reach, damage })];
}));

export function createForgottenDepthsWeaponAction(readEquipment) {
  const scheduler = createCombatScheduler();
  let pending = null, fractional = 0;
  const equipped = () => byItem.get(readEquipment()) ?? null;

  function begin(targetId, eye, direction, player) {
    const action = equipped();
    if (!action || typeof targetId !== 'string' || pending) return false;
    const started = scheduler.begin({ kind: 'light', ...action.timing });
    if (!started.ok) return false;
    pending = { targetId, action, offset: eye.map((coordinate, axis) => coordinate - player[axis]),
      direction: [...direction], actionId: started.snapshot.actionId };
    return true;
  }

  function cancel() {
    pending = null;
    fractional = 0;
    scheduler.abortForLifecycle();
  }

  function advance(seconds, player, apply) {
    if (!pending) return;
    if (equipped() !== pending.action) { cancel(); return; }
    const elapsed = fractional + seconds * 1000, whole = Math.floor(elapsed);
    fractional = elapsed - whole;
    const advanced = scheduler.advance(whole);
    if (!advanced.ok) { cancel(); return; }
    for (const event of advanced.events) {
      if (event.actionId !== pending?.actionId) continue;
      if (event.to === 'attack-active') {
        const origin = player.map((coordinate, axis) => coordinate + pending.offset[axis]);
        const { damage, reach, item } = pending.action;
        apply(pending.targetId, origin, pending.direction, damage, item.name, reach);
      } else if (event.to === 'idle') cancel();
    }
  }

  return { equipped, begin, advance, cancel };
}
