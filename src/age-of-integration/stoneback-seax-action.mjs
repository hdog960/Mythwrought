import { catalog } from '../age-of-artifice/wa/catalog.mjs';
import { resolveDamage } from '../age-of-valor/damage.mjs';
import { createCombatRegistry, FAMILIES } from '../age-of-valor/registry.mjs';
import { createCombatScheduler } from '../age-of-valor/scheduler.mjs';

const item = catalog.find(entry => entry.id === 'artifice:equipment:stoneback-seax');
const milliseconds = ticks => Math.round(ticks * 1000 / 30);
const ticks = item.candidateStats.actionTicks;
const windupMs = milliseconds(ticks / 2), activeMs = milliseconds(2);
const timing = { windupMs, activeMs, recoveryMs: milliseconds(ticks) - windupMs - activeMs, cooldownMs: 0 };
const actionId = 'valor:stoneback-seax-cut';
const registry = createCombatRegistry([{
  id: actionId, scope: 'fixture', version: 1, type: 'ability', requirements: [],
  delivery: 'melee', power: 'physical', reach: 2.6,
  damage: [{ family: 'slashing', amount: 8, scaling: 1 }],
  timing, cost: { stamina: 0, mana: 0 }, critical: false,
  geometry: { shape: 'ray', radius: 0, maxTargets: 1 }, effects: [], hooks: { animation: null, feedback: null },
}]);
const definition = registry.get(actionId);
const damage = resolveDamage({ definition,
  offense: { physicalAttack: item.candidateStats.power, magicalAttack: 0, criticalChance: 0, criticalDamage: 1 },
  defense: { mitigation: 0, blockReduction: 0, resistance: Object.fromEntries(FAMILIES.map(family => [family, 0])) },
  roll: 0, blockable: false, parryable: false }).amount;

export function createStonebackSeaxAction(readEquipment) {
  const scheduler = createCombatScheduler();
  let pending = null, fractional = 0;
  const equipped = () => readEquipment() === item.id;

  function begin(targetId, eye, direction, player) {
    if (!equipped() || typeof targetId !== 'string' || pending) return false;
    const started = scheduler.begin({ kind: 'light', ...definition.timing });
    if (!started.ok) return false;
    pending = { targetId, offset: eye.map((coordinate, axis) => coordinate - player[axis]),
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
    if (!equipped()) { cancel(); return; }
    const elapsed = fractional + seconds * 1000, whole = Math.floor(elapsed);
    fractional = elapsed - whole;
    const advanced = scheduler.advance(whole);
    if (!advanced.ok) { cancel(); return; }
    for (const event of advanced.events) {
      if (event.actionId !== pending?.actionId) continue;
      if (event.to === 'attack-active') {
        const origin = player.map((coordinate, axis) => coordinate + pending.offset[axis]);
        apply(pending.targetId, origin, pending.direction, damage, item.name);
      } else if (event.to === 'idle') cancel();
    }
  }

  return { item, equipped, begin, advance, cancel };
}
