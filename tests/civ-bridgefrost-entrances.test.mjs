import { ordinaryTheaterHillDoorLanes } from '../src/civilization/ordinary-theater-hill.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { intrinsicHearthContract } from '../tools/civilization/qualify-residential-building-family.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { twoDoorContract, throughRoute } from '../tools/civilization/two-door-plan.mjs';
import { verifyAuthoredHearthWorkday } from '../tools/civilization/original-service-workday.mjs';

const id = 'r1:greenhouse:snow:large:001';
const version = 'd431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7';
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const probe = (source, pin = version, turn = 0) => intrinsicHearthContract(source, pin, turn,
  () => assert.fail('both outside portals are required'), x => x);

test('an ID or a copied pair of portal labels cannot establish a greenhouse fixture', () => {
  const portals = [6,28].map(x => ({ at:[x,1,1], from:'outside', to:'room', passable:true, opening:'two-high-authored-opening' }));
  const copy = { id, category:'greenhouse', footprint:{width:35,height:21,depth:41}, walkable:[], placements:[],
    rooms:[{id:'room',min:[1,1,2],max:[34,5,40]}], portals };
  assert.throws(() => probe(copy), /authenticated entrances/);
  assert.throws(() => probe({ ...copy, id:'r1:greenhouse:snow:large:002' }), /Expected a passable/);
  assert.throws(() => probe({ ...copy, portals:portals.slice(0,1) }), /authenticated entrances/);
});

const builder = process.env.BUILDER;
test('Bridgefrost retains its two stone thresholds and connected gallery, without creating a duty',
  {skip: !builder && 'set BUILDER to the frozen checkout'}, async () => {
    const { inherited, sources } = await openPinnedBuilderSources(builder);
    const { blueprint } = await readPinnedBlueprint(inherited, sources.get(id));
    const load = file => import(pathToFileURL(resolve(builder, file)));
    const contract = await twoDoorContract(blueprint, version, load);
    assert.equal(hash(contract), 'bc862c671e4b7dac402b0b14de2fbae9c7462f8c70b3be5c6de1a0c80b2a5f51');
    assert.deepEqual(contract.entrances, [6,28].map(x => ({at:[x,1,1], facing:'north', road:true})));
    assert.equal(contract.foundations.length,968);
    const pose = { origin: [0,11,0], turns: 0 };
    const lanes = ordinaryTheaterHillDoorLanes(contract, pose);
    assert.deepEqual(lanes, new Set([6,28].flatMap(x => Array.from({length:8}, (_,i) => [x,-i].join(',')))));
    for (const patch of [{sourceVersion:'0'.repeat(64)}, {canonicalId:'foreign'}, {dimensions:[34,21,41]},
                         {entrances:contract.entrances.map(d => ({...d,road:false}))}])
      assert.equal(ordinaryTheaterHillDoorLanes({...contract,...patch}, pose), null);
    assert.equal(ordinaryTheaterHillDoorLanes(contract, {...pose, turns:1}), null);
    assert.deepEqual(throughRoute(blueprint,contract).openings, [[6,1,1],[11,1,20],[23,1,20],[28,1,1]]);
    assert.equal(verifyAuthoredHearthWorkday(null,blueprint,null,null,null), undefined);
    assert.throws(() => probe(blueprint, '0'.repeat(64)), /authenticated entrances/);
    assert.throws(() => probe(blueprint, version, 1), /authenticated entrances/);
    for (const change of [
      b => b.portals.pop(), b => b.portals[0].passable = false,
      b => b.placements.push({ at:[28,2,1], role:'wall' }),
      b => b.placements = b.placements.filter(p => p.at.join() !== '6,0,1'),
      b => b.walkable = b.walkable.filter(p => p.join() !== '28,1,2'),
      b => b.portals[1].to = 'outside', b => b.portals.reverse(),
      b => b.architecturalIdentity.nurseryPlantGrowth = true,
    ]) {
      const changed = structuredClone(blueprint);
      change(changed);
      assert.throws(() => probe(changed), /authenticated entrances/);
      assert.throws(() => probe(changed,hash(changed)), /authenticated entrances/);
    }
  });
