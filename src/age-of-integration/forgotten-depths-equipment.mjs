import { catalog } from '../age-of-artifice/wa/catalog.mjs';
import { forgottenDepthsRelics } from '../age-of-artifice/lr/forgotten-depths-relics.mjs';

const slot = 'main-hand';
const source = 'artifice:equipment:dungeon-main-hand';
const items = new Map(catalog.filter(item => item.slot === slot).map(item => [item.id, item]));
const relics = new Map(forgottenDepthsRelics.map(item => [item.id, item]));
const attempt = revision => slot + '/' + revision;
const decode = evidence => evidence === 'none' ? null : evidence;
const outcome = (itemId, revision) => ({ kind: 'dungeon-equipment-change', slot, itemId, receiptId: 'gi2:' + revision });

export function createForgottenDepthsEquipment({ canEquip, rewardSource }) {
  function settle(request, inventory, equipment) {
    const itemId = decode(request.evidence);
    if (!canEquip() || request.attemptId !== attempt(request.expectedRevision) || itemId === (equipment ?? null) ||
        itemId !== null && (!items.has(itemId) || !(inventory?.stock[itemId] > 0))) return null;
    return { equipment: itemId, claim: 'dungeon-equipment/' + request.attemptId,
      outcome: JSON.stringify(outcome(itemId, request.expectedRevision + 1)) };
  }

  function verifiedSnapshot(equipment, aggregate) {
    const owned = new Set();
    let equipped = null;
    for (const entry of aggregate.receipts) {
      if (entry.request.source === rewardSource) {
        for (const { itemId } of JSON.parse(entry.outcome).awards) owned.add(itemId);
        continue;
      }
      if (entry.request.source !== source) continue;
      const itemId = decode(entry.request.evidence), id = attempt(entry.revision - 1);
      if (entry.request.attemptId !== id || entry.claim !== 'dungeon-equipment/' + id || itemId === equipped ||
          itemId !== null && (!items.has(itemId) || !owned.has(itemId)) ||
          entry.outcome !== JSON.stringify(outcome(itemId, entry.revision))) return false;
      equipped = itemId;
    }
    return equipped === (equipment ?? null);
  }

  function inventoryRows(inventory, equipment) {
    return Object.entries(inventory?.stock ?? {}).map(([id, count]) => {
      const weapon = items.get(id);
      const item = weapon ?? relics.get(id);
      return { id, count, name: item?.name ?? id.split(':').at(-1).replaceAll('-', ' '),
        icon: item?.icon ?? null, canEquip: !!weapon, equipped: id === equipment };
    });
  }

  return { source, attempt, settle, verifiedSnapshot, inventoryRows };
}
