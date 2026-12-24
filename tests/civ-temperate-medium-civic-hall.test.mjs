import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { villageCivicHallSources, inspectOriginalCivicHall } from '../src/civilization/original-civic-hall.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
// Builder adcdef73, 23x18x21; native Village pair at civ:surface-v1:2131249359:-4:3.
const plot = { canonicalId: 'r4:civic-hall:temperate:medium:01',
  sourceVersion: 'f355704d98884a8e39c856b0ce29f9f97688be20d71d09bf996587f2143b39b1', turns: 0 };
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const folder = new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-temperate-medium-01/', import.meta.url);

test('Temperate medium civic hall 01 is one exact Village civic source', () => {
  const rows = villageCivicHallSources.filter(row => row.canonicalId === plot.canonicalId);
  assert.deepEqual(rows, [{ ...plot, turns: undefined, biome: 'temperate',
    placementSha256: 'a2172f882e30bf66d13ef833284140a0463f34cf2d71607aadd778ea52faac2f' }].map(({ turns, ...row }) => row));
  const blueprint = JSON.parse(readFileSync(new URL(plot.sourceVersion + '.json', folder)));
  assert.equal(sha(blueprint), plot.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, plot.sourceVersion).placement), 'd8d8e8bf3848a58f61459f97feeae8aa36cd73e0a056f5efbe40a8d981b77b54');
  assert.deepEqual(blueprint.spaces.map(space => space.kind).slice(0, 2), ['meeting', 'administration']);
  // A wrong version, turn or biome never reaches the world.
  assert.equal(inspectOriginalCivicHall({}, { ...blueprint, biome: 'snow' }, plot), null);
});

test('the native Village pair is one placement stage followed by its paving stage', () => {
  const placement = readFileSync(new URL('site-2131249359-placement-stage.json', folder), 'utf8');
  const paving = readFileSync(new URL('site-2131249359-paving-stage.json', folder), 'utf8');
  const digest = text => createHash('sha256').update(text).digest('hex');
  assert.equal(digest(placement), '49d83bf3d97a4ba6aa54751ac932623342f0bf00291c90b95ce56a86d0049def');
  assert.equal(digest(paving), '3f21aa2852049d1a9ae17bfdce1e5170dc9d36f88b769fdc1f4da01d2841717b');
  const [first, second] = [placement, paving].map(text => JSON.parse(JSON.parse(text).raw));
  for (const stage of [first, second]) {
    assert.equal(stage.site, 'civ:surface-v1:2131249359:-4:3');
    assert.deepEqual(stage.plots.map(({ canonicalId, sourceVersion, turns }) => ({ canonicalId, sourceVersion, turns })), [plot]);
  }
  assert(Array.isArray(second.road) && second.road.length > 0 && first.road === undefined);
});

test('Mountain medium civic hall 01 row and its native pair at civ:surface-v1:167826651:8:18', () => {
  const mountain = { canonicalId: 'r4:civic-hall:mountain:medium:01',
    sourceVersion: '05b5ee50c4aaa13c37b6014e5dc3892db95bd29ca67e2530be822e90b9fa2c51', turns: 0 };
  const own = new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-mountain-medium-01/', import.meta.url);
  assert.deepEqual(villageCivicHallSources.filter(row => row.canonicalId === mountain.canonicalId),
    [{ canonicalId: mountain.canonicalId, sourceVersion: mountain.sourceVersion, biome: 'mountain',
      placementSha256: '175020608a2522daddf4545c55fecfb016482e10c0931d755975e0e8d422955c' }]);
  const blueprint = JSON.parse(readFileSync(new URL(mountain.sourceVersion + '.json', own)));
  assert.equal(sha(blueprint), mountain.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, mountain.sourceVersion).placement), '3a6cbd802e87597de41ffd3df350d5add8a587b72787e6e60dc6ab47f3323c37');
  const texts = ['placement', 'paving'].map(kind => readFileSync(new URL('site-167826651-' + kind + '-stage.json', own), 'utf8'));
  assert.deepEqual(texts.map(text => createHash('sha256').update(text).digest('hex')),
    ['d757fcbe62dae03d8a94f5e04c4787406b5ac935ca1ec3d7a3a09d39d36ea5dd', '0b27e2d18c295d920df9b0bf1c3fc1edd5c36147d1f51d5d427a316871214b82']);
  const [first, second] = texts.map(text => JSON.parse(JSON.parse(text).raw));
  for (const stage of [first, second]) assert.deepEqual(stage.plots.map(({ canonicalId, sourceVersion, turns }) =>
    ({ canonicalId, sourceVersion, turns })), [mountain]);
  assert(Array.isArray(second.road) && second.road.length > 0 && first.road === undefined);
});

test('Forest medium civic hall 01 row and its native pair at civ:surface-v1:167826651:-2:2', () => {
  const forest = { canonicalId: 'r4:civic-hall:enchanted-forest:medium:01',
    sourceVersion: 'b25a341e2928cf5b58811dc7d6045fa29559279f0ba9796484772178f58cebc8', turns: 0 };
  const own = new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-enchanted-forest-medium-01/', import.meta.url);
  assert.deepEqual(villageCivicHallSources.filter(row => row.canonicalId === forest.canonicalId),
    [{ canonicalId: forest.canonicalId, sourceVersion: forest.sourceVersion, biome: 'enchanted-forest',
      placementSha256: '1dab08b3a08efd167fae157cc474cc0f3950b0983be1d9d8d7aec7629ae0d7e3' }]);
  const blueprint = JSON.parse(readFileSync(new URL(forest.sourceVersion + '.json', own)));
  assert.equal(sha(blueprint), forest.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, forest.sourceVersion).placement), '4903e124f55352619dbf4a4e5d7a2105974cbbc47392938ab70254a4e2fa7a52');
  const texts = ['placement', 'paving'].map(kind => readFileSync(new URL('site-167826651-' + kind + '-stage.json', own), 'utf8'));
  assert.deepEqual(texts.map(text => createHash('sha256').update(text).digest('hex')),
    ['6d1bb0ee9a8f62e3a5b51417ab8ad15d4808cf20acd2418c70158b862b9d3bf8', '9d3075186537d858369265582fe74abd7acf2b79314f8035dedaca97d718ce95']);
  const [first, second] = texts.map(text => JSON.parse(JSON.parse(text).raw));
  for (const stage of [first, second]) assert.deepEqual(stage.plots.map(({ canonicalId, sourceVersion, turns }) =>
    ({ canonicalId, sourceVersion, turns })), [forest]);
  assert(Array.isArray(second.road) && second.road.length > 0 && first.road === undefined);
});

test('Temperate medium civic hall 02 row and its native pair at civ:surface-v1:1417612859:-4:-1', () => {
  const second = { canonicalId: 'r4:civic-hall:temperate:medium:02',
    sourceVersion: 'bf9d5490d39cc6512349551d7d43c079108f1c5453c71445e5e34e4a75c41305', turns: 0 };
  const own = new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-temperate-medium-02/', import.meta.url);
  assert.deepEqual(villageCivicHallSources.filter(row => row.canonicalId === second.canonicalId),
    [{ canonicalId: second.canonicalId, sourceVersion: second.sourceVersion, biome: 'temperate',
      placementSha256: '0be0b19bb5ce0b39cfa14d5ca5e90b7b1219e89a5c228bf7a5f85e9eedc090e3' }]);
  const blueprint = JSON.parse(readFileSync(new URL(second.sourceVersion + '.json', own)));
  assert.equal(sha(blueprint), second.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, second.sourceVersion).placement), '572571325784a45c2c58e9b045770ecd377f92af30d8152c3d301f05d394f973');
  const texts = ['placement', 'paving'].map(kind => readFileSync(new URL('site-1417612859-' + kind + '-stage.json', own), 'utf8'));
  assert.deepEqual(texts.map(text => createHash('sha256').update(text).digest('hex')),
    ['a53f09a65ee3d207383658fbc996533a422844aeb00bb796bc5f8f3067f013bc', 'be6b37a1001dd703adcf0d6e574e3603584f6421d8610e4f163124c0eda121e2']);
  const [first, paved] = texts.map(text => JSON.parse(JSON.parse(text).raw));
  for (const stage of [first, paved]) assert.deepEqual(stage.plots.map(({ canonicalId, sourceVersion, turns }) =>
    ({ canonicalId, sourceVersion, turns })), [second]);
  assert(Array.isArray(paved.road) && paved.road.length > 0 && first.road === undefined);
});

test('medium Village custody reaches exact source loading and rejects a mislabeled size',async()=>{
 const {readVillageCivicCustody}=await import('../src/civilization/original-civic-hall.mjs');
 const {villagePlacementReceiptReference}=await import('../src/civilization/placement-stage.mjs');
 const entry=JSON.parse(readFileSync(new URL('entry.json',folder)));
 const scope={site:'civ:surface-v1:2131249359:-4:3',seed:2131249359,generator:'mythwrought-world-ascension-v120'},placed='1'.repeat(64),paved='2'.repeat(64);
 const ref=villagePlacementReceiptReference(scope,placed,'placement'),road=villagePlacementReceiptReference(scope,paved,'road');
 const receipts={scope,placementSha256:placed,pavedStageSha256:paved,placement:{revision:1,claim:scope.site,request:{source:'civ:placement',evidence:ref},outcome:JSON.stringify({reference:ref,placements:[{...plot,origin:[-2757,8,2625]}]})},paving:{revision:2,claim:scope.site+':road',request:{source:'civ:road',expectedRevision:1,evidence:road},outcome:road}};
 const world={seed:scope.seed,base:{generationProfile:{generator:scope.generator}}};let loads=0;
 const catalog={get:()=>entry,loadBlueprint(){loads++;return null;}};
 assert.equal(await readVillageCivicCustody(world,receipts,[],catalog,()=>true),null);assert.equal(loads,1,'exact medium source must reach authenticated blueprint loading');
 assert.equal(await readVillageCivicCustody(world,receipts,[],{...catalog,get:()=>({...entry,size:'small'})},()=>true),null);assert.equal(loads,1,'mislabeled source must not load');
});

test('Temperate small civic hall 02: the clerk walk crosses an open authored doorway, so no door adapter or fixture is added', () => {
  const small = { canonicalId: 'r4:civic-hall:temperate:small:02',
    sourceVersion: 'baf41ba77eb9c244ea21f6297c3245a4f493b82fd4cd61cf3b7b7201df529530', turns: 0 };
  assert.deepEqual(villageCivicHallSources.filter(row => row.canonicalId === small.canonicalId),
    [{ canonicalId: small.canonicalId, sourceVersion: small.sourceVersion, biome: 'temperate',
      placementSha256: 'f3ac3693ece5f6d20cb6ecbe714a6cd8da5a01e10466cba36fdcd6ad498d2b67' }]);
  const blueprint = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-temperate-small-02/' +
    small.sourceVersion + '.json', import.meta.url)));
  assert.equal(sha(blueprint), small.sourceVersion);
  const { overlay, placement } = originalInstitutionPlacement(blueprint, small.sourceVersion);
  assert.equal(sha(placement), '0becd3cf256744daeb7a3c64ad6ff9e615fc8e52b3e96117f28ef73119179829');
  const door = blueprint.openings.filter(opening => opening.kind === 'door');
  assert.deepEqual(door, [{ kind: 'door', at: [16, 1, 13], facing: 'east' }]);
  // Nothing authored stands in the doorway (no panel, no planned closure), so no fitter or closure applies.
  assert.equal(overlay.staticPlacements.filter(c => c.at[0] === 16 && c.at[2] === 13 && c.at[1] >= 1 && c.at[1] <= 3).length, 0);
  const walk = new Set(blueprint.navigation.filter(n => n.mode === 'walk').map(n => n.at.join(',')));
  const course = [...Array(9)].map((_, i) => [23 - i, 1, 13]).concat([[15, 1, 14], [14, 1, 14]]);
  assert.deepEqual([course[0], course.at(-1)], ['administration', 'meeting'].map(kind => blueprint.spaces.find(s => s.kind === kind).access));
  assert(course.every(point => walk.has(point.join(','))) && course.some(point => point.join(',') === '16,1,13'));
});
