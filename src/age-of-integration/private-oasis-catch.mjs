import { HARVEST_VERSION } from '../age-of-harvest/activity.mjs';
import { WORLD_ASCENSION_PEAKS_GENERATOR } from '../environment-ground.mjs';
import { privateCivilizationActor as actorId, privateOasisPerch } from './private-inventory-ports.mjs';

const bait = 'artifice:consumable:fiber-lure';
const rod = 'artifice:tool:reed-fishing-rod';
const cell = [2598, 6, 509];
const world = 'world:180';
const profile = WORLD_ASCENSION_PEAKS_GENERATOR;
const waterSource = 'oasis:civ-host-fixture:180:' + cell.join(':');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const privateFishingCatchSource = 'harvest:fishing:oasis-perch';

// The closed seed-180 witness supplies one catch from the original observed
// water cell. The associated rod wears once when that catch is committed.
const caught = Object.freeze({ source: waterSource, rodWear: 1 });
export const validPrivateOasisCatch = value => value === undefined || same(value, caught);

export function planPrivateOasisCatch(request, inventory, priorCatch) {
  if (request?.source !== privateFishingCatchSource || request.actorId !== actorId || priorCatch ||
      inventory?.stock[rod] !== 1 || !(inventory.stock[bait] > 0)) return null;
  let harvest;
  try { harvest = JSON.parse(request.evidence); } catch { return null; }
  if (harvest?.version !== HARVEST_VERSION || harvest.world !== world || harvest.profile !== profile ||
      harvest.actor !== actorId || harvest.source !== waterSource || !same(harvest.cell, cell) ||
      harvest.kind !== 'fishing' || harvest.outcome !== 'catch-request' || harvest.attempt !== request.attemptId ||
      !/^private-fishing:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(harvest.attempt) ||
      !Number.isSafeInteger(harvest.expectedRevision) ||
      harvest.expectedRevision < 0 || request.sourceRevision !== String(harvest.expectedRevision)) return null;
  const itemId = privateOasisPerch.id;
  const quantity = (inventory.stock[itemId] ?? 0) + 1;
  if (quantity > privateOasisPerch.stackMax) return null;
  const stock = { ...inventory.stock, [bait]: inventory.stock[bait] - 1, [itemId]: quantity };
  if (!stock[bait]) delete stock[bait];
  const nextInventory = { revision: inventory.revision + 1, stock,
    capacity: { ...inventory.capacity, [itemId]: privateOasisPerch.stackMax } };
  return { claim: waterSource, inventory: nextInventory, fishingCatch: caught,
    outcome: JSON.stringify({ kind: 'private-oasis-catch', itemId, quantity: 1, bait, rodWear: caught.rodWear,
      source: waterSource, inventoryRevision: nextInventory.revision }) };
}
