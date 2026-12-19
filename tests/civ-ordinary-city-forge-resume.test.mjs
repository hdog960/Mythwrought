import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { verifyOrdinaryDesertCityServices } from './helpers/civ-ordinary-desert-city-services.mjs';

const identity = { seed: 1775983142, generator: 'mythwrought-world-ascension-v56', site: 'civ:surface-v1:1775983142:13:-2' };
const canonicalId = 'r3:blacksmith:desert:medium:1';
const sourceVersion = 'b613ecfcafdd6a8a65f4843c416fd7d3b5d63e782ae767ef66c89e02aef7ef2d';
const itemId = 'artifice:material:flint-flake';
const arrival = [10395, 13.5, -1026];
const counter = [10396, 13.5, -1026];
const leg = route => ({
  route, routeSha256: createHash('sha256').update(JSON.stringify(route)).digest('hex'),
  forward: { ok: true }, reverse: { ok: true },
});
const beforeCounter = leg([arrival]);
const fixture = {
  scope: identity, originalStart: arrival, terrainAndPack2Exact: true, stages: { placement: 'placement', paving: 'paving' },
  visits: [{ service: 'map-discovery', ...beforeCounter }, { service: 'forge', canonicalId, sourceVersion,
    road: beforeCounter, lane: beforeCounter, inside: leg([arrival, counter]) }],
};
const draft = { verifiedServices: { beds: 32 }, plots: [{ canonicalId, sourceVersion }] };
const employee = { id: identity.site + ':blacksmith', intent: 'work-at-anvil', actor: { grounded: true }, completedCycles: 1 };
const action = { revision: 2, request: { source: 'civ:commerce:action' },
  outcome: JSON.stringify({ merchantId: canonicalId, itemId, side: 'buy', quantity: 1, totalUnits: 120 }) };
const supply = { revision: 1, request: { source: 'civ:commerce:restock' },
  outcome: JSON.stringify({ merchantId: canonicalId, itemId, quantity: 1, cycle: 1 }) };
const beforeTrade = { revision: 1, receipts: [supply], state: JSON.stringify({ merchantAccount: { wallet: 200 } }) };
const afterTrade = { revision: 2, receipts: [supply, action], state: JSON.stringify({ merchantAccount: { wallet: 80 } }) };

test('a resumed stock Forge with no catalog title buys from the exact Desert Blacksmith dialog', async () => {
  const assets = new URL('../assets/civilization/', import.meta.url);
  const { catalog } = await openOrdinaryDesertProduction({
    assets: new URL('http://localhost/assets/civilization/'),
    async fetcher(url) {
      const relative = new URL(url).pathname.slice('/assets/civilization/'.length);
      return new Response(await readFile(new URL(relative, assets)));
    },
  });
  const entry = catalog.get(canonicalId);
  assert.deepEqual([entry.sourceVersion, entry.name], [sourceVersion, null]);
  const point = [counter[0] + .5, counter[1], counter[2] + .5];
  const prior = { mapDiscovery: { id: settlementLandmarkId(identity.site), label: 'Copperhall' },
    services: {}, serviceStops: [{ point,
      reached: { x: point[0], feet: point[1], z: point[2], yaw: 0, seed: identity.seed, onGround: true, creative: false } }] };
  const report = { live: { name: 'Copperhall', citizens: [employee.id] },
    placementSha256: fixture.stages.placement, pavingSha256: fixture.stages.paving };
  const noMoreMockedWalking = Error('reached the first unverified stock walking input');
  const button = tap => ({ tap: async () => tap() });
  let phase = 'arrived';
  const transition = (from, to) => {
    assert.equal(phase, from);
    phase = to;
  };
  const review = { filter(options) {
    assert.equal(options.hasText, 'Buy Flint Flake');
    return { getByRole(role, name) {
      assert.deepEqual([role, name], ['button', { name: 'Review offer', exact: true }]);
      return button(() => transition('open', 'quoted'));
    } };
  } };
  const panel = {
    locator(selector) { assert.equal(selector, 'article'); return review; },
    getByText(text, options) {
      assert.deepEqual(options, { exact: true });
      const expected = { quoted: '120 coins — confirm to trade.', confirmed: 'Trade confirmed.' };
      assert.equal(text, expected[phase]);
      return { waitFor: async () => {} };
    },
    getByRole(role, options) {
      assert.deepEqual([role, options.exact], ['button', true]);
      if (options.name === 'Confirm trade') return button(() => transition('quoted', 'confirmed'));
      assert.equal(options.name, 'Close');
      return button(() => transition('confirmed', 'closed'));
    },
  };
  const map = { tap: async () => {}, isVisible: async () => false, locator: () => map,
    waitFor: async () => {}, textContent: async () => 'Copperhall', selectOption: async () => {} };
  const page = {
    locator: () => map,
    async waitForFunction(_callback, argument) {
      return { jsonValue: async () => argument?.occupation === 'blacksmith' ? employee : true };
    },
    getByRole(role, options) {
      assert.deepEqual(options, { name: role === 'dialog' ? 'Trade at Desert Blacksmith' : 'Trade', exact: true });
      return role === 'dialog' ? panel : button(() => transition('arrived', 'open'));
    },
    async evaluate(_callback, argument) {
      if (argument?.targets) throw noMoreMockedWalking;
      if (argument === canonicalId) return entry;
      assert.deepEqual(argument, { identity, ownerGeneration: undefined });
      return JSON.stringify(phase === 'closed' ? afterTrade : beforeTrade);
    },
  };
  await assert.rejects(verifyOrdinaryDesertCityServices({ page, identity, draft, arrival, report, save: async () => {}, fixture, prior }),
    error => error === noMoreMockedWalking);
  assert.equal(phase, 'closed');
  assert.deepEqual(report.services.forge, { worker: employee, action, supply, wallet: 80 });
  assert.deepEqual(report.serviceStops, prior.serviceStops);
});
