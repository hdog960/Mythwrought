import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {frontierSurveyQuests, needlewatchMysteryQuests} from '../../src/veilreach-expansion/frontier-quests.mjs';
import {HOLLOW_LANTERNCAP_ID, veilreachPlant} from '../../src/veilreach/flora.mjs';
import {FourRegionWorld, fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {gleamstepVent} from '../../src/veilreach-expansion/windcut-lift.mjs';

const sourceRoot = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const routeHash = route => digest(JSON.stringify(route));
const read = async path => JSON.parse(await readFile(new URL(path, sourceRoot)));
const checkedLegs = rows => assert.ok(rows.every(({route, routeSha256, forward, reverse}) =>
  routeHash(route) === routeSha256 && forward.ok && reverse.ok));

async function checkSources(sources) {
  return Promise.all(sources.map(async ({file, sha256}) => {
    const bytes = await readFile(new URL('2026-12-12/' + file, sourceRoot));
    assert.equal(digest(bytes), sha256);
    return JSON.parse(bytes);
  }));
}

export async function readOriginalNeedlewatchCourse() {
  const [original, lower, crown, ground, ravineApproach, crew, relay, marker, reader, register] = await Promise.all([
    '2026-12-12/v737-needlewatch-full-installed.json',
    '2026-12-14/duplicative-rpg-v93-original-lower-windcut-branch.json',
    '2026-12-14/duplicative-rpg-original-windcut-upper-v1044-native.json',
    '2026-12-14/duplicative-rpg-bound-wedge-v1082-native-ground.json',
    '2026-12-14/duplicative-rpg-return-windcut-to-gleamstep-v1052-native.json',
    '2026-12-14/duplicative-rpg-v93-original-crew-route.json',
    '2026-12-14/duplicative-rpg-v93-original-bearing-relay-route.json',
    '2026-12-14/duplicative-rpg-v93-original-marker-route.json',
    '2026-12-14/duplicative-rpg-v93-original-reader-route.json',
    '2026-12-12/v734-native-needlewatch-ending.json',
  ].map(read));
  const {seed, generator} = original;
  assert.deepEqual([seed, generator], [27206, 'mythwrought-world-ascension-v93-windfold-needlewalk']);
  assert.ok(original.pass && original.offline && original.returnMark.exactCold && original.readingNeedle.exactCold);
  for (const proof of [lower, crew, relay, marker, reader]) assert.deepEqual([proof.seed, proof.generator], [seed, generator]);
  assert.equal(ground.seed, seed);
  assert.equal(ravineApproach.seed, seed);
  checkedLegs([...ground.legs, ravineApproach, ...crew.legs,
    ...marker.groups.twig, ...marker.groups.flintAndFiber, marker.groups.upperExit, ...marker.groups.slate,
    ...reader.groups.twigShelf, ...reader.groups.twigOutlier, ...reader.groups.lichen, ...reader.groups.glass, reader.groups.upperExit]);
  assert.equal(routeHash(lower.route), lower.sha);
  assert.equal(routeHash(crown.route), crown.routeSha256);
  assert.equal(routeHash(relay.route), 'f72a80cc579eb8455cafac323c463f714d5a426fe1cabb91be1c13a3c3d830df');
  const crewSource = await readFile(new URL('2026-12-12/v676-botanical-crew-rush-witnesses.json', sourceRoot));
  assert.equal(digest(crewSource), crew.sourceFileSha256);
  assert.deepEqual(crew.legs.map(({cell, aim}) => ({cell, aim})), JSON.parse(crewSource).plants.map(({cell, aim}) => ({cell, aim})));
  const [starter, flint, wedge] = await checkSources(marker.sources);
  const [twigs, glass, extraFlint] = await checkSources(reader.sources);
  const originalWitnesses = rows => rows.map(({cell, aim}) => ({cell, aim}));
  assert.deepEqual(originalWitnesses([...marker.groups.twig, ...marker.groups.flintAndFiber, ...marker.groups.slate]),
    originalWitnesses([starter.twig, ...starter.shards, flint.knapping, wedge.wedgeFiber, starter.fiber, ...flint.markSlates]));
  assert.deepEqual(originalWitnesses([...reader.groups.lichen, ...reader.groups.twigShelf, ...reader.groups.twigOutlier, ...reader.groups.glass]),
    originalWitnesses([...glass.lichen, ...twigs.twigs.slice(1), extraFlint.found, ...glass.quartz]));
  const {vent} = lower;
  assert.deepEqual(vent, {x: 272.5, z: 251.3, lower: 8, upper: 145.12});
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const ravine = world.celestialFrontierRavine;
  const gleamstep = [-1, 1].map((side, index) => ({...gleamstepVent(ravine, side), lower: ravine.launches[index]}));
  assert.deepEqual(gleamstep.map(({x, lower, z}) => [x, lower, z].map(Math.floor)),
    original.returnRoute.landings.toReversed().map(({x, feet, z}) => [x, feet, z].map(Math.floor)));
  const vault = world.celestialFrontierNeedlewalkVault;
  const vestibule = vault.landmark.point;
  assert.deepEqual(vestibule, original.readingNeedle.receipts.map(({outcome}) => JSON.parse(outcome))[2].point);
  assert.deepEqual([register.seed, register.generator, register.exactCold], [seed, generator, true]);
  assert.equal(register.registerReceipts.length, 8);
  assert.equal(register.registerReceipts[6].outcome, original.sealedRegister.inspection.outcome);
  assert.equal(register.registerReceipts[7].outcome, original.sealedRegister.door.outcome);
  assert.deepEqual(JSON.parse(register.registerReceipts[7].outcome).remove, vault.hiddenPanel);
  const panelBlocks = vault.hiddenPanel.map(cell => world.naturalAndLandmarkBlock(...cell));
  const groundJunction = ground.legs[1].route.findIndex(point => point.join() === lower.start.join());
  const relayJunction = relay.route.findIndex(point => point.join() === '214,145,272');
  assert.ok(groundJunction > 0 && relayJunction > 0);
  assert.deepEqual(relay.route.at(-1), [214, 147, 264]);
  const cap = original.underCrown.cell, box = veilreachPlant(HOLLOW_LANTERNCAP_ID).boxes[1];
  const hollowAim = cap.map((axis, index) => axis + (box[index] + box[index + 3]) / 2);
  const phases = [...frontierSurveyQuests, ...needlewatchMysteryQuests.slice(0, 3)].map(({id, name, stages}, index) =>
    ({id, name, scope: ['adventure:windcut-first-ascent', 'adventure:windcut-under-crown', 'adventure:gleamstep-return-route',
      'adventure:gleamstep-crew-cordage', 'adventure:needlewatch-return-mark', 'adventure:needlewatch-reading', 'adventure:needlewatch-register'][index],
    stage: stages.length - 1}));
  return {seed, generator, original, phases, vent, gleamstep, crown: crown.route, ground: ground.legs.map(({route}) => route),
    branch: lower.route, groundJunction, ravineApproach: ravineApproach.route, crew: crew.legs, marker: marker.groups, vestibule,
    reader: reader.groups, relay: relay.route.slice(relayJunction), hollowAim, vault, panelBlocks, register: register.registerReceipts};
}
