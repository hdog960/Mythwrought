import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { inspectSnowTownLodging, isSnowTownInnPlot } from '../src/civilization/regional-town-services.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { standardDoorsMatchPinned } from '../tools/civilization/pinned-builder-sources.mjs';

const plotOf = ({ canonicalId, sourceVersion, turns }, origin = [0, 0, 0]) => ({ canonicalId, sourceVersion, turns, origin });
const untouched = new Proxy({}, { get() { throw Error('A refused plot must not read the world'); } });

test('a Snow Town receives a registered Snow inn only when its row names Town, at the one version and turn it pins', () => {
  const town = originalRegionalInns.filter(inn => inn.canonicalId.startsWith('r1:inn:snow:') && inn.settlement === 'town');
  assert.ok(town.some(inn => inn.key === 'snowhaven' && inn.turns === 3));
  for (const inn of town) {
    assert.ok(isSnowTownInnPlot(plotOf(inn)));
    assert.equal(isSnowTownInnPlot({ ...plotOf(inn), turns: (inn.turns + 1) % 4 }), false);
    assert.equal(isSnowTownInnPlot({ ...plotOf(inn), sourceVersion: '0'.repeat(64) }), false);
    assert.equal(inspectSnowTownLodging(untouched, [{ ...plotOf(inn), turns: (inn.turns + 1) % 4 }], new Map()), null);
  }
  // Village inns, other biomes' town inns and an empty plot never open here.
  for (const inn of originalRegionalInns.filter(row => !town.includes(row))) assert.equal(isSnowTownInnPlot(plotOf(inn)), false, inn.key);
  assert.equal(isSnowTownInnPlot(null), false);
});

test('a quarter-turned inn keeps its desk, bed and bedside exactly where the game turns the building', () => {
  const inn = originalRegionalInns.find(row => row.key === 'snowhaven'), move = tradePlacementTransform(inn, plotOf(inn, [1927, 8, 7251])), [west] = inn.rooms;
  assert.deepEqual([move(inn.fixture.at), move(inn.publicCell), move(inn.route.at(-1))], [[1932, 9, 7275], [1931, 9, 7275], [1933, 9, 7275]]);
  assert.deepEqual([move(west.bed), move(west.stance, 0)], [[1957, 9, 7276], [1957.5, 9, 7277.5]]);
  // An unturned inn still moves by its origin alone, so earlier proofs read the same cells.
  for (const row of originalRegionalInns.filter(({ turns }) => turns === 0)) assert.deepEqual(tradePlacementTransform(row, plotOf(row, [10, 20, 30]))(row.publicCell), row.publicCell.map((value, axis) => value + [10, 20, 30][axis]));
});

test('standard doors stand in for a missing door producer only when they reproduce the pinned record exactly', () => {
  const doors = [{ asset: 'pack2:020', at: [1, 1, 1] }], version = createHash('sha256').update(JSON.stringify(doors)).digest('hex'), authored = { placements: [{ role: 'door' }] }, build = () => ({ doors });
  const source = { sourcePath: 'src/building-pool/unified/guesthouses-and-taprooms.mjs', pairedDoorOverlay: { version, doorCount: 1 } };
  assert.equal(standardDoorsMatchPinned(source, authored, build), true);
  assert.equal(standardDoorsMatchPinned({ ...source, pairedDoorOverlay: { version: '0'.repeat(64), doorCount: 1 } }, authored, build), false);
  assert.equal(standardDoorsMatchPinned({ ...source, pairedDoorOverlay: { version, doorCount: 2 } }, authored, build), false);
  // A family with its own audited producer, an original without authored doors and one without a pinned record keep their present path.
  assert.equal(standardDoorsMatchPinned({ ...source, sourcePath: 'src/building-pool/unified/regional-lighthouses.mjs' }, authored, build), false);
  assert.equal(standardDoorsMatchPinned(source, { placements: [{ role: 'wall' }] }, build), false);
  assert.equal(standardDoorsMatchPinned({ sourcePath: source.sourcePath }, authored, build), false);
});
