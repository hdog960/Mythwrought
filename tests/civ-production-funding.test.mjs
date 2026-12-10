import assert from 'node:assert/strict';
import test from 'node:test';
import { planSharedCraftFunding, readUnpaidSharedProduction } from '../src/age-of-integration/private-roster-adoption.mjs';
import { privateCivilizationActor as actorId } from '../src/age-of-integration/private-inventory-ports.mjs';

const recipeId = 'artifice:recipe:splitwood-slat';
const scope = { worldId: 'world:-88', profileId: 'mythwrought-world-ascension-v45', generation: 'civilization:1' };
const terms = { currencyRef: 'fixture:currency', productionFunding: { treasury: 50, units: 50,
  revision: 'fixture:production:1', recipeId, fundRef: 'fixture:treasury' } };
const account = { wallet: 760, funds: 1240, stock: 6, revision: 2 };
const offerRevision = 3;

const craft = (revision, attemptId, source = recipeId, actor = actorId) => ({ revision, claim: 'craft:' + attemptId,
  request: { actorId: actor, source, attemptId, expectedRevision: revision - 1, sourceRevision: '2', evidence: '{}' },
  outcome: '{}' });
const fundingRequest = (source, expectedRevision = source.revision) => ({ actorId, source: 'civ:commerce:fund',
  attemptId: 'earn:' + source.claim, expectedRevision, sourceRevision: String(source.revision),
  evidence: JSON.stringify({ claim: source.claim, revision: source.revision, recipeId: source.request.source }) });
const funding = source => ({ revision: source.revision + 1, request: fundingRequest(source),
  claim: 'earn:' + source.claim, outcome: '{}' });

test('a committed craft after the offer receives exactly one finite policy payout', () => {
  const source = craft(10, 'a1');
  const plan = planSharedCraftFunding({ scope, terms, account, pending: null, request: fundingRequest(source), craft: source,
    afterRevision: offerRevision });
  assert.deepEqual(plan.account, { ...account, wallet: 810, treasury: 0 });
  assert.equal(plan.claim, 'earn:craft:a1');
  assert.deepEqual(JSON.parse(plan.outcome), { kind: 'adventure-production-funding', sourceReceipt: 'craft:a1',
    sourceReceiptRevision: 10, currencyRef: 'fixture:currency', units: 50 });
});

test('crafts at or before the offer, foreign recipes and altered requests are refused', () => {
  const plan = (source, overrides = {}) => planSharedCraftFunding({ scope, terms, account, pending: null,
    request: fundingRequest(source), craft: source, afterRevision: offerRevision, ...overrides });
  assert.equal(plan(craft(offerRevision, 'early')), null);
  assert.equal(plan(craft(offerRevision - 1, 'earlier')), null);
  assert.equal(plan(craft(10, 'peg', 'artifice:recipe:wooden-peg')), null);
  assert.equal(plan(craft(10, 'other', recipeId, 'civ-visitor')), null);
  assert.equal(plan(craft(10, 'a1'), { afterRevision: undefined }), null);
  assert.equal(plan(craft(10, 'a1'), { pending: { quoteId: 'q1' } }), null);
  const source = craft(10, 'a1');
  assert.equal(plan(source, { request: { ...fundingRequest(source), evidence: '{}' } }), null);
  assert.equal(plan(source, { request: fundingRequest(source, source.revision - 1) }), null);
});

test('a previously paid craft between roster adoption and the merchant offer still has its original payout', () => {
  const source = craft(offerRevision - 1, 'old');
  const input = { scope, terms, account, pending: null, request: fundingRequest(source, offerRevision), craft: source };
  assert.equal(planSharedCraftFunding({ ...input, afterRevision: offerRevision }), null);
  const historical = planSharedCraftFunding({ ...input, afterRevision: 1 });
  assert.equal(historical.claim, 'earn:craft:old');
  assert.equal(historical.account.wallet, account.wallet + 50);
  assert.equal(historical.account.treasury, 0);
});

test('an exhausted or partly spent treasury refuses the payout without touching the account', () => {
  const source = craft(10, 'a1');
  for (const treasury of [0, 49]) {
    const before = { ...account, treasury };
    assert.equal(planSharedCraftFunding({ scope, terms, account: before, pending: null, request: fundingRequest(source),
      craft: source, afterRevision: offerRevision }), null);
    assert.deepEqual(before, { ...account, treasury });
  }
});

test('unpaid production lists only covered crafts after the offer, oldest first, and skips paid ones', () => {
  const beforeOffer = craft(2, 'before');
  const paid = craft(5, 'paid');
  const peg = craft(7, 'peg', 'artifice:recipe:wooden-peg');
  const visitor = craft(8, 'visitor', recipeId, 'civ-visitor');
  const first = craft(9, 'first');
  const second = craft(11, 'second');
  const receipts = [beforeOffer, paid, funding(paid), peg, visitor, first, second].sort((a, b) => a.revision - b.revision);
  assert.deepEqual(readUnpaidSharedProduction(receipts, terms, offerRevision).map(row => row.claim),
    ['craft:first', 'craft:second']);
  assert.deepEqual(readUnpaidSharedProduction([...receipts, funding(first)], terms, offerRevision).map(row => row.claim),
    ['craft:second']);
  assert.deepEqual(readUnpaidSharedProduction(receipts, { currencyRef: 'fixture:currency' }, offerRevision), []);
  assert.deepEqual(readUnpaidSharedProduction(receipts, terms, undefined), []);
});
