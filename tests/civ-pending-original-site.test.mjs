import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { inspectPendingOriginalSite } from '../tools/civilization/inspect-pending-original-site.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-desert-v1158-two-fresh-native-drafts.json.gz', import.meta.url);
const frozenMirage = new URL('../docs/developer-checkpoints/evidence/2026-12-19/mirage-alpha-source-revision/revised-fireplace-omission.json.gz', import.meta.url);

test('authentic reviewed Desert Village offers exact pending Mirage, with approved services and beds', async () => {
  const bytes = await readFile(archive);
  assert.equal(sha256(bytes), '5136c6ed4608e7f2b1f1b6605da6da2483d09a8d054959234bfca4a79c6fcdc4');
  const { site, generator } = JSON.parse(gunzipSync(bytes)).rows.find(row => row.site.id === 'civ:surface-v1:2131249359:0:-3');
  const compressedSource = await readFile(frozenMirage);
  assert.equal(sha256(compressedSource), 'be59fb8969f05439a48881d7c2689e24b7b3c7fd7beee72753d1a708e46e0720');
  const sourceBytes = gunzipSync(compressedSource);
  const sourceVersion = sha256(sourceBytes);
  assert.equal(sourceVersion, 'ae301f9a2fc7dbcf4aa3f299bb7533e9b22696be7064292c44da28569c94c784');
  const blueprint = JSON.parse(sourceBytes);
  const { id: canonicalId, category, size, biome, footprint: { width, height, depth } } = blueprint;
  const foundations = blueprint.placements.filter(cell => cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]);
  const portals = blueprint.portals.filter(portal => portal.from === 'outside');
  assert.equal(portals.length, 1);
  assert.deepEqual(portals[0].at, [7, 1, 1]);
  assert.equal(portals[0].passable, true);

  // The stock standard-Hearth qualification contract for this one north entrance.
  // The independent contract pin guards the derivation as well as the source bytes.
  const placement = {
    canonicalId, sourceVersion, dimensions: [width, height, depth], foundations,
    entrances: [{ at: portals[0].at, facing: 'north', road: true }],
    orientations: [0], surfaceKinds: [biome], setbacks: 1,
    maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4,
  };
  assert.equal(sha256(JSON.stringify(placement)), 'd3db02e180f2709d75763177db5b24aff0b6a80044d052353dffab2291681c1f');
  const candidate = { canonicalId, sourceVersion, category, size, biome, settlements: ['village'], placement };
  const assets = new URL('../assets/civilization/', import.meta.url);
  const fetchBase = new URL('http://127.0.0.1/assets/civilization/');
  const { catalog, residentCapacity } = await openOrdinaryDesertProduction({ assets: fetchBase, async fetcher(url) {
    const address = new URL(url);
    assert.equal(address.origin, fetchBase.origin);
    assert.ok(address.pathname.startsWith(fetchBase.pathname));
    return new Response(await readFile(new URL(address.pathname.slice(fetchBase.pathname.length), assets)));
  } });
  const registered = catalog.get(candidate.canonicalId);
  assert.equal(registered.placement, null);
  const options = {
    site, generator, candidate, catalog, residentCapacity, isCurrent: () => true,
    pins: {
      siteSha256: '2a3b31627712a1517b4a25ea18eace0311035eae2bfd1751809f8c97b9c2d51a',
      candidateSha256: 'b13888ab9d297da7975b68fadff4d99a0ebfcbbf276c2894733d7f33a727d152',
    },
  };
  const accepted = inspectPendingOriginalSite(options);
  assert.equal(accepted.state, 'metadata-eligible', JSON.stringify(accepted));
  assert.deepEqual([accepted.pendingSlot, accepted.slots.length, accepted.pendingResidentCredit], [0, 8, 0]);
  assert.ok(accepted.beds >= accepted.minimumResidents);
  assert.equal(catalog.get(candidate.canonicalId), registered);
  assert.equal(registered.placement, null);

  assert.equal(inspectPendingOriginalSite({ ...options, isCurrent: () => false }).state, 'stale-input');
  const staleAfterOffer = [true, false];
  assert.equal(inspectPendingOriginalSite({ ...options, isCurrent: () => staleAfterOffer.shift() }).state, 'stale-input');
  assert.equal(inspectPendingOriginalSite({
    ...options, site: { ...site, center: [site.center[0] + 1, ...site.center.slice(1)] },
  }).state, 'unverified-stock-descriptor');
  assert.equal(inspectPendingOriginalSite({
    ...options, candidate: { ...candidate, sourceVersion: 'a'.repeat(64) },
  }).state, 'unverified-pending-original');
  assert.equal(inspectPendingOriginalSite({
    ...options, residentCapacity: () => 0,
  }).state, 'insufficient-settlement-housing');

  const noEntrance = { ...candidate, placement: { ...candidate.placement, entrances: [] } };
  assert.equal(inspectPendingOriginalSite({
    ...options, candidate: noEntrance,
    pins: { ...options.pins, candidateSha256: sha256(JSON.stringify(noEntrance)) },
  }).state, 'missing-authored-road-entrance');

  const noAgriculture = {
    get: id => catalog.get(id),
    query: query => catalog.query(query).filter(entry => !['farm-barn', 'greenhouse'].includes(entry.category)),
  };
  const refused = inspectPendingOriginalSite({ ...options, catalog: noAgriculture });
  assert.equal(refused.state, 'insufficient-settlement-functions');
  assert.ok(refused.missing.includes('agriculture'));

  const limited = inspectPendingOriginalSite({ ...options, candidatesPerPlot: 1 });
  assert.equal(limited.state, 'pending-not-offered-in-prioritized-roster');
  assert.equal(limited.slots[0].pendingState, 'outside-stock-offer-limit');
});
