import { snowCityServices } from '../src/civilization/city-capability.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hasOriginalBlacksmithHearth } from '../src/civilization/original-blacksmith-hearth.mjs';
import { openPlacedDesertBlacksmith, openPlacedSnowBlacksmith, snowMediumForge } from '../src/civilization/original-blacksmith-workplace.mjs';
import { openPlacedDesertCivicHall, openPlacedSnowCivicHall, snowCivicHallSource } from '../src/civilization/original-civic-hall.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';

// Exact authored Snow City originals: Builder adcdef73 roadmap-3/m1.mjs createM1Blueprint('blacksmith','snow','medium')
// and roadmap-4a/m1-blueprints.mjs buildM1('civic-hall','snow','medium').
const forgeVersion = '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596';
const forge = Object.freeze({ canonicalId: snowMediumForge, sourceVersion: forgeVersion, turns: 0, origin: [0, 0, 0] });
const hall = Object.freeze({ ...snowCivicHallSource, turns: 0, origin: [40, 0, 0] });
const house = Object.freeze({ canonicalId: 'r1:house:snow:small:001', sourceVersion: '1'.repeat(64), turns: 0, origin: [80, 0, 0] });
const drift = plot => ({ ...plot, sourceVersion: plot.sourceVersion.slice(0, -1) + '0' });
const sites = { city: 'civ:surface-v1:1467945716:-8:0', town: 'civ:surface-v1:1467945716:5:1', village: 'civ:surface-v1:180:4:-2' };
const receipts = site => ({ scope: { site, seed: 1467945716, generator: 'mythwrought-world-ascension-v120' } });
const ports = () => ({ isCurrent: () => true, getWorld() { throw Error('world read past an opener gate'); } });

test('the exact authored sites and forge source are recognized before native role checks', () => {
  assert.deepEqual(Object.values(sites).map(settlementClassForSite), ['city', 'town', 'village']);
  assert.ok(hasOriginalBlacksmithHearth(forge.canonicalId, forge.sourceVersion));
});
test('the real Snow openers refuse wrong versions, wrong site classes and Desert plots before any world read', async () => {
  const catalog = { get: id => ({ category: id.includes(':civic-hall:') ? 'civic-hall' : 'blacksmith' }),
    loadBlueprint() { throw Error('blueprint loaded past an opener gate'); } };
  for (const site of [sites.town, sites.village]) {
    assert.equal(await openPlacedSnowBlacksmith(ports(), receipts(site), [forge], catalog), null);
    assert.equal(await openPlacedSnowCivicHall(ports(), receipts(site), [hall], catalog), null);
  }
  assert.equal(await openPlacedSnowBlacksmith(ports(), receipts(sites.city), [drift(forge)], catalog), null);
  assert.equal(await openPlacedSnowCivicHall(ports(), receipts(sites.city), [drift(hall)], catalog), null);
  assert.equal(await openPlacedSnowBlacksmith(ports(), receipts(sites.city), [{ canonicalId: 'r3:blacksmith:desert:medium:1',
    sourceVersion: 'b613ecfcafdd6a8a65f4843c416fd7d3b5d63e782ae767ef66c89e02aef7ef2d' }], catalog), null);
  assert.equal(await openPlacedSnowCivicHall(ports(), receipts(sites.city), [{ canonicalId: 'r4:civic-hall:desert:medium:01',
    sourceVersion: '0e9a93e319aebf03966844b0af09c992d42d7ef8154a3dafe04ec7559c375818' }], catalog), null);
});

test('the Desert openers still refuse the Snow originals', async () => {
  const catalog = { get: id => ({ category: id.includes(':civic-hall:') ? 'civic-hall' : 'blacksmith' }),
    loadBlueprint() { throw Error('blueprint loaded past a Desert gate'); } };
  assert.equal(await openPlacedDesertBlacksmith(ports(), receipts(sites.city), [forge], catalog), null);
  assert.equal(await openPlacedDesertCivicHall(ports(), receipts(sites.city), [hall], catalog), null);
});

test('the exact proven Snow civic hall binds only its witnessed receiving turns', () => {
  const clerk = snowCityServices.find(row => row.canonicalId === snowCivicHallSource.canonicalId);
  assert.equal(clerk.sourceVersion, snowCivicHallSource.sourceVersion);
  assert.deepEqual(clerk.turns, [0, 2]);
  const smith = snowCityServices.find(row => row.canonicalId === snowMediumForge);
  assert.deepEqual(smith.turns, [0], 'no forge turn is granted by a civic proof');
});
