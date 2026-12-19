import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openVillagePlacementStage, villageCohortPlacementOutcome, villagePlacementReceiptReference,
  villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { combinedVillagePlacementScope } from '../src/civilization/service-placement.mjs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..');
const source = resolve(root, 'src');
const repositoryModules = ['/assets/', '/mob-preview/'];
const fixture = process.argv[2];
const sharedLedger = process.argv[3] === '--shared-ledger';
const sharedPanel = process.argv[3] === '--shared-panel';
const sharedSettlement = process.argv[3] === '--shared-settlement';
const sharedFunding = process.argv[3] === '--shared-funding';
const sharedTownMerchants = process.argv[3] === '--shared-town-merchants';
const sameMarket = process.argv[3] === '--same-market';
const saltwindGrain = process.argv[3] === '--saltwind-grain';
let sharedOffer;
if (sameMarket) {
  const bytes = await readFile(fixture);
  const native = JSON.parse(fixture.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  const row = native.results.find(result => result.canonicalId === 'r2:market-square:enchanted-forest:medium:01');
  assert.equal(row.state, 'native-compatible');
  assert.ok(['living-fiber', 'mushrooms'].every(name => row.marketStalls.some(stall => stall.visitor.name === name)));
  const placementScope = { site: 'civ:surface-v1:27206:-2:9', seed: 27206, generator: 'mythwrought-world-ascension-v55' };
  const original = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion,
    origin: row.roofAlignment.origin, turns: row.intrinsic.turns };
  const reference = villagePlacementReceiptReference(placementScope, createHash('sha256').update(bytes).digest('hex'), 'placement');
  sharedOffer = { placementScope, scope: combinedVillagePlacementScope(placementScope), original,
    reference, outcome: JSON.stringify({ reference, placements: [original] }) };
} else if (fixture) {
  const bytes = await readFile(fixture);
  const { placement } = JSON.parse(fixture.endsWith('.gz') ? gunzipSync(bytes) : bytes);
  const placementScope = villagePlacementStageScope(placement);
  const { stage } = openVillagePlacementStage(placement, placementScope);
  const original = stage.plots.find(plot => plot.canonicalId ===
    (saltwindGrain ? 'r1:farm-barn:desert:medium:001' : 'r1:tavern:desert:medium:001'));
  assert.ok(original, 'The exact recorded merchant placement must be present');
  const reference = villagePlacementReceiptReference(placementScope, createHash('sha256').update(placement).digest('hex'), 'placement');
  sharedOffer = { placementScope, scope: combinedVillagePlacementScope(placementScope), original,
    redwash: stage.plots.find(plot => plot.canonicalId === 'r2:butcher:desert:small:01'),
    reference, outcome: villageCohortPlacementOutcome(reference, placement) };
}
if (sharedTownMerchants) {
  const { review } = await import('../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs');
  assert.ok(sharedOffer?.redwash);
  assert.deepEqual(sharedOffer.placementScope, review.scope);
  assert.equal(JSON.parse(sharedOffer.reference).digest, review.placementSha256);
}
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Merchant recovery</title>');
    const prefix = repositoryModules.find(entry => pathname.startsWith(entry));
    const directory = prefix ? resolve(root, prefix.slice(1, -1)) : source;
    const relative = pathname.slice(prefix?.length ?? 1);
    const file = resolve(directory, decodeURIComponent(relative));
    if (!file.startsWith(directory + sep) || !file.endsWith('.mjs')) return response.writeHead(404).end();
    const bytes = await readFile(file);
    return response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bytes);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext();
  const url = 'http://127.0.0.1:' + server.address().port;
  async function rehearseSaltwind(write) {
    const page = await context.newPage();
    await page.goto(url);
    try {
      return await page.evaluate(async ({ write, fixture }) => {
        const require = (condition, message) => { if (!condition) throw Error(message); };
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const { openGameplayTransactions } = await import('/age-of-integration/gameplay-transactions.mjs');
        const { adoptSharedMerchantOffer, openSharedMerchantCommerce, readPrivateCreatureRoster, validPrivateCivilizationState } =
          await import('/age-of-integration/private-roster-adoption.mjs');
        const { saltwindDeliveryLots, saltwindGrainStockPolicy } = await import('/age-of-discovery/commerce-settlement.mjs');
        const { redwashTerms } = await import('/civilization/redwash-stock-commerce.mjs');
        const { scope, placementScope, reference, outcome, original, redwash } = fixture;
        const itemId = 'artifice:material:threshed-grain', seed = placementScope.seed, actorId = 'civ-builder';
        const isCurrent = () => true;
        const common = { indexedDB, scope, seed, isCurrent, placementReference: reference };
        const open = plan => openGameplayTransactions({ indexedDB, scope, canInitialize: () => write,
          readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
          initialState: '{}', validateState: raw => raw === '{}' || validPrivateCivilizationState(raw), plan });
        let cycle = 0;
        const venue = (plot, terms) => ({ ...common, merchantId: plot.canonicalId,
          terms: { ...terms, merchantId: plot.canonicalId, placementVersion: plot.sourceVersion },
          readCounter: () => ({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, sourceRevision: 1 }),
          readSupplyCycle: () => cycle });
        const butcher = venue(redwash, redwashTerms);
        const barn = venue(original, { ...redwashTerms, itemId, catalogRevision: 'civ:saltwind:wares-v1',
          valuationRevision: 'adventure:ad5:saltwind-v1', stockPolicyRevision: saltwindGrainStockPolicy,
          stockCapacity: saltwindDeliveryLots, stock: 0 });
        async function read() {
          const owner = await open(() => null);
          try {
            const snapshot = await owner.snapshot();
            require(snapshot.ok, 'The settlement ledger is unavailable');
            return JSON.parse(snapshot.raw);
          } finally { owner.close(); }
        }
        if (write) {
          const owner = await open(request => request.evidence === reference ? { claim: placementScope.site,
            state: JSON.stringify({ settlement: placementScope.site }), outcome } : null);
          try {
            require((await owner.initialize()).ok, 'The original settlement aggregate could not initialize');
            require((await owner.commit({ actorId, source: 'civ:placement', sourceRevision: '0',
              attemptId: placementScope.site, expectedRevision: 0, evidence: reference })).ok, 'Original placement refused');
          } finally { owner.close(); }
          require((await adoptSharedMerchantOffer(butcher)).ok, 'Original Redwash offer refused');
          require((await adoptSharedMerchantOffer(barn)).ok, 'Original Saltwind offer refused');
          let commerce = await openSharedMerchantCommerce(barn);
          require(commerce, 'The farm commerce owner is unavailable');
          const untouched = await read();
          require(await commerce.refresh() && !commerce.readOffers().rows.length && same(await read(), untouched),
            'Unprocessed cargo was offered for sale');
          require(!Object.hasOwn(commerce.readInventory().capacity, itemId), 'Opening the barn changed earlier inventory capacity');
          cycle = 1;
          commerce = await openSharedMerchantCommerce(barn, { replenishOnOpen: true });
          require(commerce?.isAvailable() && same(commerce.readOffers().rows, [{ offerId: 'buy', label: 'Buy Threshed Grain' }]),
            'The first completed workday was refused');
          const first = await read();
          require(JSON.parse(first.receipts.at(-1).outcome).quantity === 1, 'The first cycle produced an incorrect number of lots');
          await commerce.refresh();
          require(same(await read(), first), 'The workday was credited twice');
          const quote = await commerce.requestQuote('buy');
          require(quote.ok && quote.totalUnits === 120 && (await commerce.submitTrade({ quoteId: quote.quoteId, offerId: 'buy' })).committed,
            'The barn sale did not use the existing quote and inventory owner');
          require(commerce.readWallet() === 880 && commerce.readInventory().stock[itemId] === 1, 'The canonical purse or grain inventory differs');
          cycle = saltwindDeliveryLots;
          await commerce.refresh();
          const delivered = await read();
          require(JSON.parse(delivered.receipts.at(-1).outcome).quantity === saltwindDeliveryLots - 1, 'The remaining delivery was not recovered');
          cycle++;
          await commerce.refresh();
          require(same(await read(), delivered), 'The finished delivery yielded extra grain');
        }
        const [first, second] = await Promise.all([readPrivateCreatureRoster(butcher), readPrivateCreatureRoster(barn)]);
        require(first.ok && second.ok, 'Cold stock owner verification refused');
        require(first.merchantAccount?.wallet === 880 && second.merchantAccount?.wallet === 880 && same(first.inventory, second.inventory),
          'The counters did not recover one shared purse and inventory');
        require(first.merchantAccount.stock === redwashTerms.stock && second.merchantAccount.stock === saltwindDeliveryLots - 1 &&
          second.merchantAccount.lastSupplyCycle === saltwindDeliveryLots, 'Cold stock and workday accounting differ');
        return { wallet: second.merchantAccount.wallet, grain: second.inventory.stock[itemId], redwash: first.merchantAccount,
          saltwind: second.merchantAccount, ledger: await read() };
      }, { write, fixture: sharedOffer });
    } finally { await page.close(); }
  }
  async function rehearseTownMerchants(testContext, write, reverseOrder) {
    const page = await testContext.newPage();
    await page.goto(url);
    try {
      return await page.evaluate(async ({ write, fixture, reverseOrder, sameMarket }) => {
        const require = (condition, message) => { if (!condition) throw Error(message); };
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const { openGameplayTransactions } = await import('/age-of-integration/gameplay-transactions.mjs');
        const { adoptSharedMerchantOffer, openSharedMerchantCommerce, quoteSharedMerchantOffer, settleSharedMerchantOffer,
          recoverSharedMerchantOffer, readPrivateCreatureRoster, validPrivateCivilizationState } =
          await import('/age-of-integration/private-roster-adoption.mjs');
        const { saffroncupStockTerms } = await import('/civilization/saffroncup-stock-terms.mjs');
        const { redwashTerms } = await import('/civilization/redwash-stock-commerce.mjs');
        const { merchantRestockQuantity } = await import('/age-of-discovery/commerce-settlement.mjs');
        const { scope, placementScope, reference, outcome } = fixture;
        const actorId = 'civ-builder', seed = placementScope.seed, isCurrent = () => true;
        const readContext = () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true });
        const validateState = raw => raw === '{}' || validPrivateCivilizationState(raw);
        const base = { indexedDB, scope, seed, isCurrent, placementReference: reference };
        const venue = (plot, original) => {
          const merchantId = plot.canonicalId, placementVersion = plot.sourceVersion;
          return { ...base, merchantId, terms: { ...original, merchantId, placementVersion },
            readCounter: () => ({ canonicalId: merchantId, sourceVersion: placementVersion, sourceRevision: 1 }),
            readSupplyCycle: () => 1 };
        };
        let saffron, redwash;
        if (sameMarket) {
          const { originalStallMerchantId } = await import('/civilization/market-stall-identity.mjs');
          const { privateBotanicalItem } = await import('/age-of-integration/private-inventory-ports.mjs');
          const { canonicalId, sourceVersion } = fixture.original;
          const marketVenue = (name, itemId, terms) => {
            const result = venue(fixture.original, { ...terms, itemId });
            const merchantId = originalStallMerchantId(canonicalId, sourceVersion, name);
            return { ...result, merchantId, terms: { ...result.terms, merchantId, originalStall: { buildingId: canonicalId, name } },
              readCounter: () => ({ ...result.readCounter(), stall: name }) };
          };
          saffron = marketVenue('living-fiber', 'artifice:material:plant-fiber', saffroncupStockTerms);
          redwash = marketVenue('mushrooms', privateBotanicalItem('veilreach:flora:hollow-lanterncap').id, redwashTerms);
        } else {
          saffron = venue(fixture.original, saffroncupStockTerms);
          redwash = venue(fixture.redwash, redwashTerms);
        }
        const [firstHost, secondHost] = reverseOrder ? [redwash, saffron] : [saffron, redwash];
        const open = plan => openGameplayTransactions({ indexedDB, scope, readContext, validateState,
          initialState: '{}', canInitialize: () => write, plan });
        const quote = (host, side = 'buy', quantity = 1) => quoteSharedMerchantOffer({ ...host, side, quantity });
        async function snapshot() {
          const owner = await open(() => null);
          try { return JSON.parse((await owner.snapshot()).raw); } finally { owner.close(); }
        }
        async function census() {
          const [one, two] = await Promise.all([readPrivateCreatureRoster(firstHost), readPrivateCreatureRoster(secondHost)]);
          require(one.ok && two.ok, 'The two original offers could not be replayed: '+JSON.stringify([one.state,two.state]));
          require(same(one.inventory, two.inventory), 'The counters do not share the original inventory');
          const { receipts, state } = await snapshot();
          return { one: one.merchantAccount, two: two.merchantAccount, inventory: one.inventory, receipts, state };
        }
        if (write) {
          const owner = await open(request => request.evidence === reference ? { claim: placementScope.site,
            state: JSON.stringify({ settlement: placementScope.site }), outcome } : null);
          try {
            require((await owner.initialize()).ok, 'The native town profile did not initialize');
            require((await owner.commit({ actorId, source: 'civ:placement', sourceRevision: '0',
              attemptId: placementScope.site, expectedRevision: 0, evidence: reference })).ok, 'Original town placement refused');
          } finally { owner.close(); }
          require((await adoptSharedMerchantOffer(firstHost)).ok, 'First original offer refused');
          const oldTrade = await quote(firstHost, 'buy', 2);
          require(oldTrade.ok && (await settleSharedMerchantOffer({ ...firstHost, quote: oldTrade })).ok, 'Original one-merchant trade refused');
          const legacy = await snapshot();
          const unstaffed = await adoptSharedMerchantOffer({ ...secondHost, readCounter: () => null });
          require(unstaffed.state === 'merchant-unavailable', 'The unstaffed second counter returned ' + unstaffed.state);
          if (sameMarket) {
            require((await adoptSharedMerchantOffer({ ...secondHost, readCounter: firstHost.readCounter })).state === 'merchant-unavailable',
              'Another original stall could register the observed offer');
            const forged = { ...secondHost.terms, originalStall: { ...secondHost.terms.originalStall, name: 'unverified-stall' } };
            require((await adoptSharedMerchantOffer({ ...secondHost, terms: forged })).state === 'merchant-terms',
              'An unverified original stall identity could register');
          }
          require((await adoptSharedMerchantOffer(secondHost)).ok, 'Second original offer refused');
          const [old, fresh] = await Promise.all([quote(firstHost), quote(secondHost)]);
          require(old.ok && fresh.ok && old.aggregateRevision === fresh.aggregateRevision, 'Unpaired quote controls');
          require((await settleSharedMerchantOffer({ ...secondHost, quote: fresh })).ok, 'Secondary trade refused');
          const beforeDenial = await snapshot();
          require((await settleSharedMerchantOffer({ ...firstHost, quote: old })).state === 'stale-merchant-quote',
            'Cross-counter stale quote settled');
          require(same(await snapshot(), beforeDenial), 'Stale quote wrote an aggregate or reservation');
          const recovered = await recoverSharedMerchantOffer({ ...firstHost, quote: oldTrade });
          require(recovered.verified && recovered.status === 'committed' && same(recovered.receipt, legacy.receipts[3]),
            'The original pre-extension trade receipt did not recover');
          require(same(beforeDenial.receipts.slice(0, legacy.receipts.length), legacy.receipts), 'Earlier receipt bytes changed');
          const sale = await quote(firstHost, 'sell');
          require(sale.ok && (await settleSharedMerchantOffer({ ...firstHost, quote: sale })).ok, 'Cross-counter sale refused');
          const beforeSupply = await census();
          require(beforeSupply.one.wallet === beforeSupply.two.wallet && beforeSupply.one.wallet ===
            firstHost.terms.playerFunds-oldTrade.totalUnits-fresh.totalUnits+sale.totalUnits, 'The second offer changed the original purse');
          const firstItem = firstHost.terms.itemId, secondItem = secondHost.terms.itemId;
          const stock = beforeSupply.inventory.stock;
          const expectedStock = firstItem === secondItem ? stock[firstItem] === 2 : stock[firstItem] === 1 && stock[secondItem] === 1;
          require(beforeSupply.one.funds === firstHost.terms.merchantFunds + oldTrade.totalUnits - sale.totalUnits &&
            beforeSupply.two.funds === secondHost.terms.merchantFunds + fresh.totalUnits &&
            beforeSupply.one.stock === firstHost.terms.stock - 1 && beforeSupply.two.stock === secondHost.terms.stock - 1 &&
            expectedStock, 'One operation changed the other merchant’s stock or funds');
          const [primary, secondary] = await Promise.all([openSharedMerchantCommerce(firstHost), openSharedMerchantCommerce(secondHost)]);
          require(primary && secondary && await primary.refresh() && await secondary.refresh(), 'A staffed original supply cycle refused');
          const supplied = await census();
          require(supplied.one.stock === beforeSupply.one.stock + merchantRestockQuantity(firstHost.terms, beforeSupply.one.stock) &&
            supplied.two.stock === beforeSupply.two.stock + merchantRestockQuantity(secondHost.terms, beforeSupply.two.stock) &&
            supplied.one.lastSupplyCycle === 1 && supplied.two.lastSupplyCycle === 1, 'Same numbered supply cycles collided');
          require(supplied.receipts.at(-2).claim === 'supply:1:restock' &&
            supplied.receipts.at(-1).claim === 'supply:' + secondHost.merchantId + ':1:restock', 'Source supply receipt identities changed');
          await primary.refresh();
          await secondary.refresh();
          require(same(await census(), supplied), 'Reopening a completed supply cycle credited stock again');
        }
        return census();
      }, { write, fixture: sharedOffer, reverseOrder, sameMarket });
    } finally { await page.close(); }
  }

  async function rehearse(phase) {
    const page = await context.newPage();
    page.on('response', response => {
      if (response.status() >= 400) console.error(response.status(), new URL(response.url()).pathname);
    });
    await page.goto(url);
    try {
      return await page.evaluate(async ({ phase, sharedOffer, sharedLedger, sharedSettlement, sharedPanel, sharedFunding }) => {
        const require = (condition, message) => { if (!condition) throw Error(message); };
        const { openPrivateMerchantTransactions } = await import('/age-of-integration/private-merchant-transactions.mjs');
        const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import('/age-of-integration/gameplay-transactions.mjs');
        const scope = { worldId: 'world:42', profileId: 'merchant:browser', generation: 'recovery:1' };
        const terms = { merchantId: 'market:merchant', placementVersion: 'version:1', itemId: 'artifice:material:dry-twig',
          currencyRef: 'market:currency', catalogRevision: 'catalog:1', valuationRevision: 'valuation:1',
          stockPolicyRevision: 'stock:1', stockCapacity: 10, stock: 8, playerFunds: 1000, merchantFunds: 1000,
          items: 1, baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000,
          productionFunding: { treasury: 100, units: 50, revision: 'craft:1', recipeId: 'craft:slat', fundRef: 'market:treasury' } };
        if (sharedOffer) {
          const { openGameplayTransactions } = await import('/age-of-integration/gameplay-transactions.mjs');
          const { adoptSharedMerchantOffer, fundSharedMerchantProduction, openSharedMerchantCommerce, quoteSharedMerchantOffer,
            readPrivateCreatureRoster, recoverSharedMerchantOffer, settleSharedMerchantOffer, validPrivateCivilizationState } =
            await import('/age-of-integration/private-roster-adoption.mjs');
          const { scope, placementScope, original, reference, outcome } = sharedOffer;
          const actorId = 'civ-builder';
          const isCurrent = () => true;
          const policy = { ...terms, merchantId: original.canonicalId, placementVersion: original.sourceVersion };
          const recipeId = 'artifice:recipe:splitwood-slat';
          if (sharedFunding) policy.productionFunding = { ...policy.productionFunding, recipeId, treasury: 50 };
          const shared = { indexedDB, scope, seed: placementScope.seed, isCurrent, terms: policy, placementReference: reference };
          if (phase === 'write') {
            const owner = await openGameplayTransactions({ indexedDB, scope,
              readContext: () => ({ ...scope, actorId, mode: 'survival', active: true, writable: true }),
              canInitialize: () => true, initialState: '{}',
              validateState: raw => raw === '{}' || validPrivateCivilizationState(raw),
              plan: request => request.evidence === reference ? { claim: placementScope.site,
                state: JSON.stringify({ settlement: placementScope.site, ...(sharedFunding ? { roster: null } : {}) }), outcome } : null });
            try {
              require((await owner.initialize()).ok, 'Native control profile did not initialize');
              const placed = await owner.commit({ actorId, source: 'civ:placement', sourceRevision: '0',
                attemptId: placementScope.site, expectedRevision: 0, evidence: reference });
              require(placed.ok, 'Exact native placement receipt could not be established');
            } finally { owner.close(); }
            const counter = revision => ({ canonicalId: policy.merchantId, sourceVersion: policy.placementVersion, sourceRevision: revision });
            const unavailable = await adoptSharedMerchantOffer({ ...shared, readCounter: () => null });
            require(unavailable.state === 'merchant-unavailable', 'An unstaffed counter registered an offer');
            const foreign = await adoptSharedMerchantOffer({ ...shared, readCounter: () => counter(1),
              terms: { ...policy, placementVersion: '0'.repeat(64) } });
            require(foreign.state === 'merchant-placement', 'A foreign native source registered an offer');
            let revision = 0;
            const stale = await adoptSharedMerchantOffer({ ...shared, readCounter: () => counter(++revision) });
            require(!stale.ok, 'A changing counter registered an offer');
            const adopted = await adoptSharedMerchantOffer({ ...shared, readCounter: () => counter(1) });
            require(adopted.ok && adopted.receipt.revision === 2, 'Verified terms were not written into the canonical world');
            if (sharedFunding) {
              const { openPrivateStarterCombat } = await import('/age-of-integration/private-starter-combat.mjs');
              const host = { ...shared, readCounter: () => counter(7) };
              const craftFromPurchasedItems = async () => {
                const quote = await quoteSharedMerchantOffer({ ...host, side: 'buy', quantity: 2 });
                require(quote.ok && (await settleSharedMerchantOffer({ ...host, quote })).ok, 'Craft items could not be purchased');
                const crafting = await openPrivateStarterCombat({ scope, locks: navigator.locks, indexedDB,
                  world: { revision: () => 1, lineOfSight: () => false }, verifyLease: isCurrent, starterBirths: [], canAttack: () => false,
                  observeCraft: () => ({ grounded: true, point: [1, 2, 3] }) });
                try {
                  const crafted = await crafting.craft(recipeId);
                  require(crafted.ok, 'The original handcraft owner did not commit: ' + JSON.stringify(crafted));
                  return crafted.receipt;
                } finally { await crafting.close(); }
              };
              const craft = await craftFromPurchasedItems();
              const denied = await fundSharedMerchantProduction({ ...shared, request: { ...craft.request, evidence: '{}' } });
              require(denied.state === 'unverified-production-receipt', 'Altered craft proof released funds');
              const funded = await fundSharedMerchantProduction({ ...shared, request: craft.request });
              require(funded.ok && funded.receipt.revision === 7 && JSON.parse(funded.receipt.outcome).units === 50,
                'Exact canonical craft could not debit its treasury: ' + JSON.stringify(funded));
              const repeated = await fundSharedMerchantProduction({ ...shared, request: craft.request });
              require(repeated.ok && repeated.replayed && JSON.stringify(repeated.receipt) === JSON.stringify(funded.receipt),
                'The same craft did not recover its exact funding receipt');
              const second = await craftFromPurchasedItems();
              const empty = await fundSharedMerchantProduction({ ...shared, request: second.request });
              // v381 refuses an exhausted treasury before opening a write, with an explicit reason.
              require(!empty.ok && empty.state === 'treasury-exhausted', 'The finite treasury funded a second craft');
            }
            if (sharedPanel) {
              const { mountCommercePanel } = await import('/age-of-discovery/commerce-interface.mjs');
              let staffed = true;
              const commerce = await openSharedMerchantCommerce({ ...shared, readCounter: () => staffed ? counter(7) : null });
              require(commerce, 'The canonical offer did not open the Commerce host');
              const panel = mountCommercePanel(document.body, { ...commerce, onClose: () => panel.dispose() });
              const section = document.querySelector('section[aria-label="Commerce"]');
              const status = section.querySelector('[aria-live]');
              const waitFor = async phrase => {
                for (let attempt = 0; attempt < 100 && !status.textContent.includes(phrase); attempt++)
                  await new Promise(resolve => setTimeout(resolve, 10));
                require(status.textContent.includes(phrase), 'Panel did not report ' + phrase + ': ' + status.textContent);
              };
              const click = label => Array.from(section.querySelectorAll('button')).find(button => button.textContent === label).click();
              const select = side => Array.from(section.querySelectorAll('article'))
                .find(row => row.querySelector('h3').textContent.startsWith(side)).querySelector('button').click();
              select('Buy');
              await waitFor('confirm to trade');
              staffed = false;
              click('Confirm trade');
              await waitFor('Trade denied.');
              const denied = await readPrivateCreatureRoster(shared);
              require(denied.merchantOfferAggregateRevision === 2 && denied.inventory === undefined,
                'Losing the counter during confirmation changed the world');
              staffed = true;
              panel.refresh();
              select('Buy');
              await waitFor('confirm to trade');
              click('Confirm trade');
              await waitFor('Trade confirmed.');
              select('Sell');
              await waitFor('confirm to trade');
              click('Confirm trade');
              await waitFor('Trade confirmed.');
              click('Close');
              require(!section.isConnected, 'Commerce panel did not close');
            }
            if (sharedSettlement) {
              const host = { ...shared, readCounter: () => counter(7) };
              const purchase = await quoteSharedMerchantOffer({ ...host, side: 'buy', quantity: 2 });
              let observations = 0;
              const interrupted = await settleSharedMerchantOffer({ ...host, quote: purchase,
                readCounter: () => ++observations <= 4 ? counter(7) : null });
              require(!interrupted.ok && observations > 4, 'A withdrawn service unexpectedly completed its atomic trade');
              const denied = await recoverSharedMerchantOffer({ ...shared, quote: purchase });
              require(denied.ok && denied.verified && denied.status === 'denied', 'The absent atomic receipt could not prove denial');
              const pristine = await readPrivateCreatureRoster(shared);
              require(pristine.ok && pristine.merchantOfferAggregateRevision === 2 &&
                pristine.inventory === undefined && pristine.merchantAccount === undefined, 'Refused trade left a partial reservation');
              const bought = await settleSharedMerchantOffer({ ...host, quote: purchase });
              require(bought.ok && bought.receipt.revision === 4, 'Canonical purchase did not settle: ' + JSON.stringify(bought));
              const recovered = await recoverSharedMerchantOffer({ ...shared, quote: purchase });
              require(recovered.ok && recovered.verified && recovered.status === 'committed' &&
                JSON.stringify(recovered.receipt) === JSON.stringify(bought.receipt), 'Atomic purchase receipt did not replay exactly');
              const changedQuote = await recoverSharedMerchantOffer({ ...shared, quote: { ...purchase, totalUnits: purchase.totalUnits - 1 } });
              require(!changedQuote.ok && changedQuote.state === 'different-merchant-quote',
                'An altered quote recovered a foreign commitment');
              const repeated = await settleSharedMerchantOffer({ ...host, quote: purchase });
              require(!repeated.ok && repeated.state === 'stale-merchant-quote', 'A repeated quote applied a second purchase');
              const sale = await quoteSharedMerchantOffer({ ...host, side: 'sell', quantity: 1 });
              const sold = await settleSharedMerchantOffer({ ...host, quote: sale });
              require(sold.ok && sold.receipt.revision === 7, 'Canonical sale did not settle: ' + JSON.stringify(sold));
            }
            if (sharedLedger) {
              const inventoryPorts = await import('/age-of-integration/private-inventory-ports.mjs');
              const { applyPrivateCommerceInventory, craftPrivateHandcraft, privateHandcraftOutcome, privateHandcraftRecipe, readPrivateInventory } = inventoryPorts;
              const recipe = privateHandcraftRecipe('artifice:recipe:splitwood-slat');
              const quote = await quoteSharedMerchantOffer({ ...shared, readCounter: () => counter(1), side: 'buy', quantity: 2 });
              require(quote.ok, 'Missing exact shared quote for the replay fixture');
              const token = 'trade:replay-fixture';
              const fixed = { actorId, sourceRevision: '1' };
              const action = { ...fixed, source: 'civ:commerce:action', attemptId: token + ':action', expectedRevision: 3,
                evidence: JSON.stringify({ scope: quote.scope, attemptId: token + ':action', merchantId: quote.merchantId,
                  itemId: quote.itemId, side: quote.side, quantity: quote.quantity, expectedAggregateRevision: 3,
                  expectedStockRevision: quote.revision, expectedCatalogRevision: quote.catalogRevision,
                  expectedValuationRevision: quote.valuationRevision, expectedStockPolicyRevision: quote.stockPolicyRevision,
                  expectedCurrencyRef: quote.currencyRef, expectedTotalUnits: quote.totalUnits }) };
              const pending = { scope, actionKind: 'trade', quoteId: token, pendingRevision: token, request: action };
              const commands = [
                { ...fixed, source: 'civ:commerce:reserve', attemptId: token + ':reserve', expectedRevision: 2, evidence: token },
                action,
                { ...fixed, source: 'civ:commerce:clear', attemptId: token + ':clear', expectedRevision: 4, evidence: JSON.stringify(action) },
                { ...fixed, source: recipe.id, attemptId: 'shared:craft', expectedRevision: 5, evidence: JSON.stringify({ elapsedTicks: recipe.durationTicks }) },
              ];
              const replay = await openGameplayTransactions({ indexedDB, scope, readContext: () => ({
                ...scope, actorId, mode: 'survival', active: true, writable: true }),
                canInitialize: () => false, initialState: '{}', validateState: validPrivateCivilizationState,
                plan(request, raw) {
                  const state = JSON.parse(raw);
                  const claim = request.attemptId;
                  if (request.source === 'civ:commerce:reserve') return { claim, state: JSON.stringify({ ...state,
                    adventure: { pendingTrade: pending },
                    merchantAccount: { wallet: policy.playerFunds, funds: policy.merchantFunds, stock: policy.stock, revision: 0 } }),
                    outcome: JSON.stringify({ kind: 'trade-pending', pendingRevision: token, attemptId: action.attemptId, version: 1, pending }) };
                  if (request.source === 'civ:commerce:action') return { claim, state: JSON.stringify({ ...state,
                    merchantAccount: { wallet: 760, funds: 1240, stock: 6, revision: 1 },
                    inventory: applyPrivateCommerceInventory(readPrivateInventory(raw, actorId), { itemId: quote.itemId, playerItemDelta: 2 }) }),
                    outcome: JSON.stringify({ kind: 'adventure-trade', pendingRevision: token, quoteId: token, merchantId: quote.merchantId,
                      itemId: quote.itemId, side: 'buy', quantity: 2, currencyRef: quote.currencyRef, totalUnits: 240 }) };
                  if (request.source === 'civ:commerce:clear') return { claim, state: JSON.stringify({ ...state, adventure: { pendingTrade: null } }),
                    outcome: JSON.stringify({ kind: 'trade-pending-cleared', pendingRevision: token, status: 'committed', attemptId: action.attemptId,
                      version: 1, reservationRevision: 3, actionRevision: 4 }) };
                  const inventory = craftPrivateHandcraft(readPrivateInventory(raw, actorId), recipe, claim, recipe.durationTicks);
                  return { claim: 'craft:' + claim, state: JSON.stringify({ ...state, inventory }), outcome: privateHandcraftOutcome(recipe, inventory) };
                },
              });
              try {
                for (const request of commands) require((await replay.commit(request)).ok, 'Could not build the mixed canonical replay');
              } finally { replay.close(); }
              const host = { ...shared, readCounter: () => counter(7) };
              const purchase = await quoteSharedMerchantOffer({ ...host, side: 'buy', quantity: 1 });
              require(purchase.ok, 'A legacy clear prevented a new quote');
              const settled = await settleSharedMerchantOffer({ ...host, quote: purchase });
              require(settled.ok && settled.receipt.revision === 8, 'Could not add a compact trade to the legacy ledger');
            }
            return adopted.receipt;
          }
          const saved = await readPrivateCreatureRoster(shared);
          require(saved.ok && saved.merchantOffer?.placementReference === reference &&
            saved.merchantOffer.terms.merchantId === original.canonicalId && saved.placementReceipts.length === 1,
            'Cold offer recovery changed the exact native receipt');
          if (sharedFunding) {
            require(saved.merchantOfferAggregateRevision === 11 && saved.inventory.revision === 4 &&
              Object.keys(saved.inventory.stock).length === 1 && saved.inventory.stock['artifice:material:splitwood-slat'] === 2 &&
              saved.merchantAccount.wallet === 570 && saved.merchantAccount.funds === 1480 &&
              saved.merchantAccount.stock === 4 && saved.merchantAccount.treasury === 0 && saved.merchantPending === null,
              'Shared funding did not cold reopen into the exact account and craft inventory');
            return saved.merchantOfferReceipt;
          }
          if (sharedLedger) require(saved.merchantOfferAggregateRevision === 9 && saved.inventory.revision === 3 &&
            saved.inventory.stock['artifice:material:dry-twig'] === 1 && saved.inventory.stock['artifice:material:splitwood-slat'] === 1 &&
            saved.merchantAccount.wallet === 640 && saved.merchantAccount.funds === 1360 && saved.merchantAccount.stock === 5 &&
            saved.merchantPending === null, 'Legacy and compact trades did not cold reopen into one inventory');
          else if (sharedPanel) require(saved.merchantOfferAggregateRevision === 8 && saved.inventory.revision === 2 &&
            Object.keys(saved.inventory.stock).length === 0 && saved.merchantAccount.wallet === 960 &&
            saved.merchantAccount.funds === 1040 && saved.merchantAccount.stock === 8 && saved.merchantPending === null,
            'The panel trades did not cold reopen in the same world');
          else if (sharedSettlement) require(saved.merchantOfferAggregateRevision === 8 && saved.inventory.revision === 2 &&
            saved.inventory.stock['artifice:material:dry-twig'] === 1 && saved.merchantAccount.wallet === 840 &&
            saved.merchantAccount.funds === 1160 && saved.merchantAccount.stock === 7 && saved.merchantPending === null,
          'Cold stock did not reopen the canonical purchase and sale');
          else require(saved.inventory === undefined, 'Recording the offer issued inventory');
          const counter = revision => ({ canonicalId: policy.merchantId, sourceVersion: policy.placementVersion, sourceRevision: revision });
          const buy = await quoteSharedMerchantOffer({ ...shared, readCounter: () => counter(7), side: 'buy', quantity: 2 });
          const sell = await quoteSharedMerchantOffer({ ...shared, readCounter: () => counter(7), side: 'sell', quantity: 1 });
          require(buy.ok && buy.totalUnits === 240 && sell.ok && sell.totalUnits === 80 &&
            buy.aggregateRevision === (sharedPanel || sharedSettlement ? 8 : sharedLedger ? 9 : 2) &&
            buy.revision === (sharedPanel || sharedSettlement || sharedLedger ? 2 : 0) &&
            buy.offerRevision === 2 && buy.sourceRevision === 7 &&
            buy.placementReference === reference && buy.scope.worldId === scope.worldId,
          'The canonical quote was not bound to its exact offer and counter');
          const absent = await quoteSharedMerchantOffer({ ...shared, readCounter: () => null, side: 'buy', quantity: 2 });
          let moved = 0;
          const changed = await quoteSharedMerchantOffer({ ...shared, readCounter: () => counter(++moved), side: 'buy', quantity: 2 });
          require(!absent.ok && !changed.ok, 'Missing or moving counter returned a quote');
          const afterQuote = await readPrivateCreatureRoster(shared);
          require(afterQuote.merchantOfferAggregateRevision === (sharedPanel || sharedSettlement ? 8 : sharedLedger ? 9 : 2) &&
            JSON.stringify(afterQuote.inventory) === JSON.stringify(saved.inventory),
            'Quoting changed the canonical aggregate');
          const recovered = await adoptSharedMerchantOffer({ ...shared, readCounter: () => null });
          require(recovered.ok && recovered.replayed, 'Cold recovery did not retain the exact offer receipt');
          return saved.merchantOfferReceipt;
        }
        const sourceReceipt = { claim: 'craft:receipt', revision: 1, request: { sourceRevision: '1' } };
        const expected = { wallet: 890, funds: 1160, stock: 9, revision: 3, treasury: 50, lastSupplyCycle: 1 };
        const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const open = () => openPrivateMerchantTransactions({ indexedDB, scope, terms, verifyLease: () => true,
          readCounter: () => phase === 'write' ? {
            canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1,
          } : null, readProductionReceipt: async () => sourceReceipt, readSupplyCycle: () => 1 });
        async function state() {
          const owner = await open();
          try {
            const result = await owner.read();
            require(result.ok, 'Merchant state unavailable');
            return JSON.parse(result.state);
          } finally { owner.close(); }
        }
        if (phase === 'write') {
          const owner = await open();
          try {
            require((await owner.fund({})).ok, 'Funding failed');
            require((await owner.fund({})).replayed, 'Repeated funding changed the balance');
            for (const side of ['buy', 'sell']) {
              if (side === 'sell') require((await owner.restock()).ok, 'Restock failed');
              const quote = await owner.quote(side, side === 'buy' ? 2 : 1);
              require(quote.ok && (await owner.submit(quote.quoteId)).status === 'committed', 'Trade failed');
            }
            const result = JSON.parse((await owner.read()).state);
            require(equal(result.economy, expected), 'Native transactions did not produce the expected finite balances');
            return result;
          } finally { owner.close(); }
        }
        const cold = await state();
        require(equal(cold.economy, expected) && cold.inventory.stock[terms.itemId] === 2, 'Cold economy changed');
        const db = await new Promise((resolve, reject) => {
          const request = indexedDB.open(GAMEPLAY_DB);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const key = JSON.stringify([scope.worldId, scope.profileId, scope.generation]);
        const read = () => new Promise((resolve, reject) => {
          const request = db.transaction(GAMEPLAY_STORE).objectStore(GAMEPLAY_STORE).get(key);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const write = bytes => new Promise((resolve, reject) => {
          const transaction = db.transaction(GAMEPLAY_STORE, 'readwrite', { durability: 'strict' });
          transaction.objectStore(GAMEPLAY_STORE).put(bytes, key);
          transaction.oncomplete = resolve;
          transaction.onerror = () => reject(transaction.error);
        });
        try {
          const original = await read();
          const rejectedChanges = ['wallet', 'funds', 'stock', 'treasury'];
          for (const field of rejectedChanges) {
            const profile = JSON.parse(original), altered = JSON.parse(profile.state);
            altered.economy[field]++;
            profile.state = JSON.stringify(altered);
            const bytes = JSON.stringify(profile);
            await write(bytes);
            const rejection = await state().then(() => false, error => error.message.includes('receipts do not match'));
            require(rejection && await read() === bytes, 'Replay accepted or replaced an altered ' + field);
          }
          const foreign = JSON.parse(original);
          const reservation = foreign.receipts.find(row => row.request.source === 'civ:commerce:reserve');
          const reserveOutcome = JSON.parse(reservation.outcome);
          reserveOutcome.pending.scope.worldId = 'world:-42';
          reservation.outcome = JSON.stringify(reserveOutcome);
          const foreignBytes = JSON.stringify(foreign);
          await write(foreignBytes);
          const denied = await state().then(() => false, error => error.message.includes('receipts do not match'));
          require(denied && await read() === foreignBytes, 'A different world reservation authorized a trade');

          // Reopen at the first stored reservation, before its item or currency effect.
          const interrupted = JSON.parse(original);
          const reserved = interrupted.receipts.find(row => row.request.source === 'civ:commerce:reserve');
          const pending = JSON.parse(reserved.outcome).pending;
          const preTrade = JSON.parse(interrupted.state);
          preTrade.adventure = { pendingTrade: pending };
          preTrade.economy = { wallet: 1050, funds: 1000, stock: 8, revision: 0, treasury: 50 };
          preTrade.inventory = { ...preTrade.inventory, revision: 1, stock: { [terms.itemId]: 1 } };
          interrupted.revision = reserved.revision;
          interrupted.receipts = interrupted.receipts.slice(0, reserved.revision);
          interrupted.state = JSON.stringify(preTrade);
          await write(JSON.stringify(interrupted));
          const actor = await open();
          try { require((await actor.recover()).status === 'denied', 'The interruption was not cancelled'); }
          finally { actor.close(); }
          const cancelled = await state();
          require(cancelled.adventure.pendingTrade === null && equal(cancelled.economy, preTrade.economy) &&
            equal(cancelled.inventory, preTrade.inventory), 'A cancelled reservation moved money, stock or inventory');

          await write(original);
          require(equal(await state(), cold), 'The exact original merchant account did not reopen');
          return { state: cold, rejectedChanges, foreignReservationRefused: true, coldCancellationPreservedBalances: true };
        } finally { db.close(); }
      }, { phase, sharedOffer, sharedLedger, sharedSettlement, sharedPanel, sharedFunding });
    } finally { await page.close(); }
  }

  if (saltwindGrain) {
    const initial = await rehearseSaltwind(true);
    const cold = await rehearseSaltwind(false);
    assert.deepEqual(cold, initial);
    console.log(JSON.stringify({ chromium: browser.version(), scope: sharedOffer.placementScope,
      isolatedCompletedWorkdays: true, canonicalTrade: true, exactColdState: true, ...cold }, null, 2));
  } else if (sharedTownMerchants || sameMarket) {
    const orders = [];
    for (const reverseOrder of [false, true]) {
      const testContext = reverseOrder ? await browser.newContext() : context;
      const initial = await rehearseTownMerchants(testContext, true, reverseOrder);
      const cold = await rehearseTownMerchants(testContext, false, reverseOrder);
      assert.deepEqual(cold, initial);
      const first = sameMarket ? (reverseOrder ? 'mushrooms' : 'living-fiber') : (reverseOrder ? 'Redwash' : 'Saffroncup');
      orders.push({ first, ...cold });
      await testContext.close();
    }
    console.log(JSON.stringify({ chromium: browser.version(), scope: sharedOffer.placementScope,
      ...(sameMarket && { scopedLedgerFixture: true, originalMarket: sharedOffer.original.canonicalId }),
      exactColdState: true, preservedLegacyTrade: true, exactSameCycleSupplyReceipts: true,
      crossCounterStaleQuoteRefused: true, noExtraPurse: true, orders }, null, 2));
  } else {
    const initial = await rehearse('write');
    const cold = await rehearse('cold');
    if (sharedOffer) {
    assert.deepEqual(cold, initial);
    console.log(JSON.stringify({ chromium: browser.version(), scope: sharedOffer.placementScope,
      exactOfferReceipt: true, offerRevision: cold.revision, canonicalQuoteVerified: true,
      ...(!sharedFunding ? { unstaffedAndStaleQuotesRefused: true } : {}),
      unrelatedInventoryPreserved: true, fixtureTerms: true,
      ...(sharedLedger ? { mixedTradeCraftHistoryReplayed: true, wallet: 760, merchantFunds: 1240, stock: 6 } : {}),
      ...(sharedSettlement ? { atomicSharedBuySell: true, withdrawnTradeLeftNoReservation: true, oldQuoteRefused: true,
        exactConfirmationRecovery: true, alteredQuoteRecoveryRefused: true,
        coldInventoryItems: 1, wallet: 840, merchantFunds: 1160, stock: 7 } : {}),
      ...(sharedPanel ? { existingCommercePanel: true, boughtAndSoldWithOriginalControls: true,
        unavailableCounterDeniedConfirmation: true, coldWallet: 960, coldMerchantFunds: 1040, coldStock: 8 } : {}),
      ...(sharedFunding ? { originalHandcraftOwner: true, alteredCraftRefused: true, exactFundingReplay: true,
        exhaustedTreasuryRefused: true, fundingUnits: 50, coldWallet: 570, coldMerchantFunds: 1480,
        coldStock: 4, coldTreasury: 0, coldCraftedSlats: 2 } : {}) }, null, 2));
    } else {
    assert.deepEqual(cold.state, initial);
    console.log(JSON.stringify({ chromium: browser.version(), exactColdState: true, changedBalancesRefused: cold.rejectedChanges,
    foreignReservationRefused: cold.foreignReservationRefused, coldCancellationPreservedBalances: cold.coldCancellationPreservedBalances,
    wallet: cold.state.economy.wallet, merchantFunds: cold.state.economy.funds, stock: cold.state.economy.stock,
    treasury: cold.state.economy.treasury, inventoryItems: cold.state.inventory.stock['artifice:material:dry-twig'] }, null, 2));
    }
  }
} finally {
  await browser?.close();
  server.close();
}
