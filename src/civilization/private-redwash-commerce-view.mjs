import { mountCommercePanel } from '../age-of-discovery/commerce-interface.mjs';

// Only the closed developer fixture supplies these terms. The original
// Adventure panel gets its quote and settlement from the existing GI2 owner.
const offer = Object.freeze({
  merchantId: 'r2:butcher:desert:small:01',
  placementVersion: 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b',
  itemId: 'artifice:material:dry-twig', currencyRef: 'fixture:currency',
  catalogRevision: 'fixture:catalog:1', valuationRevision: 'fixture:valuation:1', stockPolicyRevision: 'fixture:stock:1',
  stockCapacity: 10, stock: 8, playerFunds: 1000, merchantFunds: 1000, items: 2, baseUnits: 100,
  regionBps: 10000, rarityBps: 10000, conditionBps: 10000,
});
const rows = Object.freeze([Object.freeze({ offerId: 'buy', label: 'Buy 2 Dry Twigs' }),
  Object.freeze({ offerId: 'sell', label: 'Sell 2 Dry Twigs' })]);

export function mountPrivateRedwashCommerce({ root, readAccess, openOwner, pauseWorld, resumeWorld, onTrade }) {
  const document = root.ownerDocument;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('../age-of-discovery/adventure-journal.css', import.meta.url).href;
  document.head.append(style);
  const entry = document.createElement('button');
  entry.className = 'adventure-fixture-entry';
  entry.id = 'redwashTrade';
  entry.type = 'button';
  entry.textContent = 'Trade at Redwash';
  entry.hidden = true;
  root.append(entry);
  const dialog = document.createElement('dialog');
  dialog.className = 'adventure-fixture-dialog';
  dialog.setAttribute('aria-label', 'Redwash trade');
  document.body.append(dialog);

  let panel = null, opening = null, snapshot = null, epoch = 0;
  async function refresh(owner) {
    try {
      const saved = await owner.read();
      snapshot = saved.ok ? JSON.parse(saved.state) : null;
    } catch { snapshot = null; }
  }
  function readPending() {
    return snapshot ? { ok: true, attempt: snapshot.adventure.pendingTrade } : { ok: false };
  }
  function close() {
    if (!dialog.open) return;
    epoch++;
    panel?.dispose();
    panel = null;
    dialog.close();
    resumeWorld();
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });

  async function recover(owner, attempt) {
    const result = await owner.recover();
    await refresh(owner);
    if (!result.ok) return null;
    if (result.status !== 'idle') return { verified: true, status: result.status };
    // The panel can also recover after an uncertain response to an already
    // cleared transaction. Resolve that exact attempt against durable history.
    let cursor = 0;
    for (;;) {
      const page = await owner.receipts(cursor);
      if (!page.ok) return null;
      if (page.receipts.some(row => row.request.attemptId === attempt.quoteId + ':action'))
        return { verified: true, status: 'committed' };
      if (!page.hasMore) return { verified: true, status: 'denied' };
      cursor = page.nextRevision;
    }
  }

  entry.addEventListener('click', async () => {
    if (dialog.open || !readAccess() || !pauseWorld()) return;
    const opened = ++epoch;
    dialog.replaceChildren();
    const loading = document.createElement('p');
    loading.setAttribute('role', 'status');
    loading.textContent = 'Opening Redwash trade…';
    dialog.append(loading);
    dialog.showModal();
    try {
      opening ??= openOwner(offer).catch(error => { opening = null; throw error; });
      const owner = await opening;
      if (opened !== epoch) return;
      await owner.restock?.();
      await refresh(owner);
      if (opened !== epoch) return;
      loading.remove();
      panel = mountCommercePanel(dialog, {
        readOffers() {
          if (!readAccess() || !snapshot) return { ok: false };
          const held = snapshot.inventory.stock[offer.itemId] ?? 0;
          return { ok: true, rows: rows.filter(row => row.offerId === 'buy' ? snapshot.economy.stock >= 2 :
            held >= 2 && snapshot.economy.stock <= offer.stockCapacity - 2) };
        },
        async requestQuote(side) {
          if (!rows.some(row => row.offerId === side)) return null;
          const reviewed = await owner.quote(side, 2);
          return reviewed.ok ? { ...reviewed, currencyLabel: 'fixture units' } : reviewed;
        },
        async submitTrade({ quoteId }) {
          const visit = readAccess();
          let result;
          try { result = await owner.submit(quoteId); }
          finally { await refresh(owner); }
          if (result.status === 'committed' && visit) onTrade?.(visit);
          return { committed: result.status === 'committed', definitiveDenial: result.status === 'denied' ||
            result.ok === false && snapshot?.adventure.pendingTrade === null };
        },
        readPending,
        async recoverTrade(attempt) {
          const visit = readAccess();
          const result = await recover(owner, attempt);
          if (result?.status === 'committed' && visit) onTrade?.(visit);
          return result;
        },
        onClose: close,
      });
    } catch {
      if (opened !== epoch) return;
      loading.textContent = 'Commerce is unavailable.';
      const back = document.createElement('button');
      back.type = 'button';
      back.textContent = 'Close';
      back.addEventListener('click', close);
      dialog.append(back);
    }
  });

  return {
    update(available) { entry.hidden = !available || dialog.open || !readAccess(); },
    close,
  };
}
