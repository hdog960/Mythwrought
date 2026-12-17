export const aetherheartLedger = 'gi2:aetherwilds:gateway-relic';
export const aetherheartSource = 'aetherwilds:gateway-relic';
export const aetherheartActor = 'ordinary-player';
export const aetherheartItem = 'aetherheart';
const operation = 'aetherwilds-aetherheart';

function verifiedClaim(receipt, site) {
  const { provenance, outcome } = receipt;
  if (!site?.artifactEligible || provenance?.ledger !== aetherheartLedger ||
      provenance.revision !== 1 || provenance.actor !== aetherheartActor ||
      provenance.source !== aetherheartSource || provenance.attempt !== site.id ||
      provenance.claim !== site.id || outcome?.siteId !== site.id ||
      outcome.item !== aetherheartItem || outcome.quantity !== 1) return false;
  const terrain = /^terrain:(0|[1-9][0-9]*)$/u.exec(provenance.sourceRevision);
  return Boolean(terrain) && Number.isSafeInteger(Number(terrain[1])) && receipt.equipment.length === 0 &&
    receipt.inventory.length === 1 && receipt.inventory[0][0] === aetherheartItem && receipt.inventory[0][1] === 1;
}

export function acceptsAetherheartReceipt(receipt, site) {
  return receipt.domain === 'explore' && receipt.operation === operation && verifiedClaim(receipt, site);
}

export function projectAetherheartClaim(site, accepted, row, saved) {
  const { request } = row, state = JSON.parse(saved);
  const projected = { domain: 'explore', operation,
    outcome: { siteId: site.id, item: accepted?.item, quantity: accepted?.quantity },
    inventory: [[aetherheartItem, state.inventory?.[aetherheartItem]]], equipment: [] };
  const provenance = { ledger: aetherheartLedger, revision: row.revision, actor: request.actorId,
    source: request.source, sourceRevision: request.sourceRevision, attempt: request.attemptId, claim: row.claim };
  const evidence = JSON.parse(request.evidence);
  if (state.claimedSite !== site.id || evidence.siteId !== site.id ||
      JSON.stringify(evidence.pedestal) !== JSON.stringify(site.pedestal) ||
      request.sourceRevision !== 'terrain:' + evidence.revision || !verifiedClaim({ ...projected, provenance }, site))
    throw Error('Original Aetherheart receipt does not match its lifetime owner');
  return projected;
}
