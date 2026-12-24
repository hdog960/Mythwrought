import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ordinaryCivicHallSource, townCivicHallSources, villageCivicHallSources, inspectOriginalCivicHall,
  readVillageCivicCustody } from '../src/civilization/original-civic-hall.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
// Canary: Builder adcdef73 roadmap-4a/m1-blueprints.mjs blob 14ecb6fc, 31x23x27.
const town = { canonicalId: 'r4:civic-hall:temperate:large:01',
  sourceVersion: '9817d37fd38cb821b2956541e313464f0e0db430bcad198025dbad14a9c1b181', turns: 0 };
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const blueprint = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-temperate-large-01/' +
  town.sourceVersion + '.json', import.meta.url)));

test('the Town clerk list holds only the exact authenticated canary, apart from every Village row', () => {
  assert.equal(sha(blueprint), town.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, town.sourceVersion).placement), '51b0aab773f8bcb94722788f380efa06cd1dcba99047ce22620dba8bc89e39f9');
  assert.equal(townCivicHallSources[0].canonicalId, town.canonicalId);
  assert.equal(ordinaryCivicHallSource(town, 'town')?.placementSha256, 'ff56ff7cb8eacf7b5a19a634039eb6a731fb5746032e602aff0dd1f074a047d6');
  assert.deepEqual(blueprint.spaces.map(space => space.kind).slice(0, 2), ['meeting', 'administration']);
});

test('refusal controls: wrong class, version, turn or list never yields a civic source', () => {
  assert.equal(ordinaryCivicHallSource(town, 'village'), undefined);
  assert.equal(ordinaryCivicHallSource(town, 'city'), undefined);
  assert.equal(ordinaryCivicHallSource({ ...town, turns: 1 }, 'town'), undefined);
  assert.equal(ordinaryCivicHallSource({ ...town, sourceVersion: 'f355704d98884a8e39c856b0ce29f9f97688be20d71d09bf996587f2143b39b1' }, 'town'), undefined);
  for (const row of villageCivicHallSources) {
    const plot = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, turns: 0 };
    assert.equal(ordinaryCivicHallSource(plot, 'village'), row);
    assert.equal(ordinaryCivicHallSource(plot, 'town'), undefined);
  }
  assert.equal(inspectOriginalCivicHall({}, { ...blueprint, biome: 'snow' }, town), null);
});

test('custody refuses before any world read when the site is a City or the receipts are missing', async () => {
  const world = { seed: 7, base: { generationProfile: { generator: 'mythwrought-world-ascension-v120' } } };
  for (const site of ['civ:surface-v1:7:0:0', undefined])
    assert.equal(await readVillageCivicCustody(world, { scope: { site, seed: 7, generator: 'mythwrought-world-ascension-v120' } }, [], null, () => true), null);
  assert.equal(await readVillageCivicCustody(world, null, [], null, () => true), null);
});

const siblings = [{"canonicalId": "r4:civic-hall:mountain:large:01", "sourceVersion": "952f13b247d863d107a42c01694bd65bd4086c26e7ccd7b462a8a121d7c01b3e", "native": "e60449e981eddb5933a5295dde5f9c2eb95714afb2efe2537f2c03cf797324a2", "turn0": "7782964fe150ee5442a98c6a39b20d13abe3b1cdfb47ca1c202f49ea48b71acc", "course": 32}, {"canonicalId": "r4:civic-hall:enchanted-forest:large:01", "sourceVersion": "d387c3a7374004704549f278d822bda8ee06c6dec8fc482a1d5f4562db562e1b", "native": "98ce4f3058032e496ea24cfec6e11eec706bce680dcddbeacf70fd436a62524e", "turn0": "097055ce19006a91ea186d73c09c47c72d273b3d7fc576255d45b6ca8242da6e", "course": 29}];
test('Mountain and Forest large civic hall 01 are exact Town rows with both clerk rooms and an authored walk', () => {
  assert.deepEqual(townCivicHallSources.map(row => row.canonicalId), [town.canonicalId, ...siblings.map(row => row.canonicalId)]);
  for (const sibling of siblings) {
    const plot = { canonicalId: sibling.canonicalId, sourceVersion: sibling.sourceVersion, turns: 0 };
    const own = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-' +
      sibling.canonicalId.split(':').slice(2).join('-') + '/' + sibling.sourceVersion + '.json', import.meta.url)));
    assert.equal(sha(own), sibling.sourceVersion);
    assert.equal(sha(originalInstitutionPlacement(own, sibling.sourceVersion).placement), sibling.native);
    assert.equal(ordinaryCivicHallSource(plot, 'town')?.placementSha256, sibling.turn0);
    assert.equal(ordinaryCivicHallSource(plot, 'village'), undefined);
    assert.equal(ordinaryCivicHallSource({ ...plot, turns: 2 }, 'town'), undefined);
    const nav = new Set(own.navigation.filter(n => n.mode === 'walk').map(n => n.at.join(',')));
    const at = kind => own.spaces.find(space => space.kind === kind)?.access;
    assert(at('administration') && at('meeting') && nav.has(at('administration').join(',')) && nav.has(at('meeting').join(',')));
    assert(sibling.course > 0);
  }
});
