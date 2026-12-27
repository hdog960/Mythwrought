import { planEconomicTransfer } from '../age-of-discovery/economic-transfer.mjs';
import { readLodgingPolicy } from '../civilization/lodging-policy.mjs';
import { readVillageCohortPlacements, validVillagePlacementReceiptOutcome, villagePlacementReceiptRoute }
  from '../civilization/placement-stage.mjs';
import { privateCivilizationActor as actorId } from './private-inventory-ports.mjs';

export const lodgingCheckInSource = 'civ:lodging:check-in';
export const lodgingRestSource = 'civ:lodging:rest';
const isNatural = value => Number.isSafeInteger(value) && value >= 0;
const shape = (value, keys) => value && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const validBinding = value => shape(value, ['placementReference', 'canonicalId', 'sourceVersion', 'room']) &&
  typeof value.placementReference === 'string' && typeof value.canonicalId === 'string' &&
  /^[a-f0-9]{64}$/.test(value.sourceVersion ?? '') && typeof value.room === 'string' && /^[a-z0-9-]+$/.test(value.room);

export function isLodgingSource(source) {
  return source === lodgingCheckInSource || source === lodgingRestSource;
}

export function readLodgingBinding(receipts, settlement, scope, binding) {
  if (!validBinding(binding)) return null;
  const reference = JSON.parse(binding.placementReference);
  if (reference.site !== settlement || reference.generator !== scope.profileId || !Number.isInteger(reference.seed) ||
      scope.worldId !== 'world:' + reference.seed + ':' + settlement || !/^[a-f0-9]{64}$/.test(reference.digest ?? '')) return null;
  const route = villagePlacementReceiptRoute(binding.placementReference);
  if (route?.source !== 'civ:placement') return null;
  const place = receipts.find(receipt => receipt.claim === route.claim && receipt.request.source === route.source &&
    receipt.request.actorId === actorId && receipt.request.sourceRevision === '0' &&
    receipt.request.attemptId === route.claim && receipt.request.evidence === binding.placementReference);
  if (!place) return null;
  const paving = receipts.find(receipt => {
    if (receipt.revision <= place.revision || receipt.request.source !== 'civ:road' || receipt.request.actorId !== actorId) return false;
    const road = JSON.parse(receipt.request.evidence);
    const roadRoute = villagePlacementReceiptRoute(receipt.request.evidence);
    return road.site === reference.site && road.generator === reference.generator && road.seed === reference.seed &&
      receipt.claim === roadRoute?.claim && receipt.request.attemptId === roadRoute.claim && receipt.request.sourceRevision === '0' &&
      validVillagePlacementReceiptOutcome(receipt.request.evidence, receipt.outcome);
  });
  if (!paving) return null;
  const plot = readVillageCohortPlacements(binding.placementReference, place.outcome)?.find(row =>
    row.canonicalId === binding.canonicalId && row.sourceVersion === binding.sourceVersion);
  const policy = plot && readLodgingPolicy(plot);
  const room = policy?.rooms.find(value => value.id === binding.room);
  return room ? { binding, policy, room, plot } : null;
}

export function validLodgingAccount(lodging) {
  if (lodging === undefined) return true;
  if (!shape(lodging, ['funds', 'stay']) || !isNatural(lodging.funds)) return false;
  const { stay } = lodging;
  return stay === null || Boolean(shape(stay, ['binding', 'revision']) && isNatural(stay.revision) && stay.revision > 0 &&
    validBinding(stay.binding));
}

export function planSharedLodging({ scope, request, receipts, settlement, account, currencyRef, lodging, pendingTrade }) {
  if (!isLodgingSource(request.source) || request.actorId !== actorId || pendingTrade || !isNatural(request.expectedRevision)) return null;
  const revision = request.expectedRevision + 1;
  if (!isNatural(revision)) return null;
  const current = lodging ?? { funds: 0, stay: null };
  const binding = JSON.parse(request.evidence);
  const resolved = readLodgingBinding(receipts, settlement, scope, binding);
  if (!resolved) return null;
  const { policy, room } = resolved;
  if (request.source === lodgingRestSource) {
    if (!current.stay || JSON.stringify(current.stay.binding) !== request.evidence ||
        request.sourceRevision !== String(current.stay.revision) || request.attemptId !== 'lodging:rest:' + current.stay.revision) return null;
    return { account, lodging: { ...current, stay: null }, claim: request.attemptId,
      outcome: JSON.stringify({ kind: 'lodging-rest', canonicalId: policy.canonicalId, room: room.id, stayRevision: current.stay.revision }) };
  }
  const sourceRevision = Number(request.sourceRevision);
  if (current.stay || currencyRef !== policy.currencyRef || !account || !isNatural(sourceRevision) ||
      request.sourceRevision !== String(sourceRevision) || request.attemptId !== 'lodging:book:' + revision) return null;
  const fields = { scope: { ...scope, actorId }, currencyRef, policyRevision: policy.revision, sourceRevision: request.sourceRevision,
    sourceRef: policy.canonicalId, fundRef: 'civ:lodging:' + policy.canonicalId, kind: 'sink' };
  const transfer = planEconomicTransfer({ ...fields, attemptId: request.attemptId,
    expectedAggregateRevision: request.expectedRevision, expectedUnits: policy.tariff }, {
    ...fields, mode: 'survival', active: true, authorized: true, aggregateRevision: request.expectedRevision,
    playerBalance: account.wallet, fundBalance: current.funds, units: policy.tariff, claimed: false,
    semanticId: request.attemptId, serviceRef: room.id, accessible: true, confirmed: true,
  }, (claim, frame) => claim.attemptId === frame.semanticId);
  if (!transfer.ok) return null;
  const { playerDelta, fundDelta } = transfer.plan;
  return { account: { ...account, wallet: account.wallet + playerDelta },
    lodging: { funds: current.funds + fundDelta, stay: { binding, revision } }, claim: request.attemptId,
    outcome: JSON.stringify({ kind: 'lodging-check-in', canonicalId: policy.canonicalId, room: room.id,
      currencyRef, units: -playerDelta, stayRevision: revision }) };
}
