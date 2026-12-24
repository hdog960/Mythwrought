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


const smallSiblings = [{"canonicalId": "r4:civic-hall:snow:small:02", "sourceVersion": "93fceeecc2123b95298d089b8a086cb2c70f93f326dbb3f92be63e8aed0ffd1a", "biome": "snow", "placementSha256": "b01cf4916ae1baaf54ca21993fa949ec0c03f8e863e8c410007877e054540ac8", "native": "866d2d21b2380d2e5641000a09950dc41c93c5fa2251391cbeb7ef7a8abef616"}, {"canonicalId": "r4:civic-hall:desert:small:02", "sourceVersion": "95b041c27e2220982372bf215ef2fa3e7c21d68927b78e7b5741145a22e3742f", "biome": "desert", "placementSha256": "18eaccb6549686d1dd4d276e62f556d82817194ade902a3aa5c9e9e02599d1f0", "native": "7d133a612fcc732b607cd4e94d95a75e00c6d417871faa6e5e8656d4da78b129"}, {"canonicalId": "r4:civic-hall:enchanted-forest:small:02", "sourceVersion": "fa2ec3ad21359c83646d486666cd0cdc15d733e8f39bb9ddf5aaf2c2ef6ae0d4", "biome": "enchanted-forest", "placementSha256": "36116b26fd398ab8ef9c2ad7b6a9b8fbbe9d337db068ac9ade89cf18ea47d673", "native": "97e9b40ee2ba073fb31421da34dd8a42a8c81f2ff261ecbe4892451831e4b0ab"}, {"canonicalId": "r4:civic-hall:mountain:small:02", "sourceVersion": "7a3e61ba466bbfb0f66cc36755b75257716b8b7a4e56089e0be04d16682db866", "biome": "mountain", "placementSha256": "02f78f64401f537faae0bd1351a6a7bd1370354c4cd60d099638f4b803d7f8d2", "native": "ffa445afca89745c9e24bcf91a305e3ed522219de7c1bd36905dc32c94ad12e8"}];
test('Snow, Desert, Forest and Mountain small civic hall 02: the clerk doorway holds only a lintel beam two cells above the walk', () => {
  for (const row of smallSiblings) {
    const { native, ...expected } = row;
    assert.deepEqual(villageCivicHallSources.filter(source => source.canonicalId === row.canonicalId), [expected]);
    const own = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/civic-hall-' + row.biome + '-small-02/' +
      row.sourceVersion + '.json', import.meta.url)));
    assert.equal(sha(own), row.sourceVersion);
    const { overlay, placement } = originalInstitutionPlacement(own, row.sourceVersion);
    assert.equal(sha(placement), native);
    const walk = new Set(own.navigation.filter(n => n.mode === 'walk').map(n => n.at.join(',')));
    const doors = own.openings.filter(opening => opening.kind === 'door');
    assert.equal(doors.length, 2);
    for (const door of doors) {
      assert.equal(door.plannedClosure, undefined);
      const [x, y, z] = door.at;
      const cells = overlay.staticPlacements.filter(c => c.at[0] === x && c.at[2] === z && c.at[1] >= y && c.at[1] < y + 3);
      // Feet and head cells are clear; the one authored cell is the wood lintel at y + 2.
      assert.deepEqual(cells.map(c => [c.at[1] - y, c.role, c.asset]), [[2, 'beam', 'live:wood']]);
      assert(walk.has(door.at.join(',')));
    }
  }
});
