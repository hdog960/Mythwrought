import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { reviewedBrassfanCatalog } from '../../src/civilization/brassfan-sites.mjs';
import { brassfanWorkplace, readBrassfanReceptionPlan } from '../../src/civilization/brassfan-reception.mjs';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { villageCohortPlacementOutcome, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { createCitizenWorkday } from '../../src/civilization/workplace-citizen.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { moveBody } from '../../src/mobs/movement.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and an output report');
const { inherited, builderHead } = await openPinnedBuilderSources(builder);
const sha = value => createHash('sha256').update(value).digest('hex');
const { canonicalId, sourceVersion } = brassfanWorkplace;
const bp = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(sha(JSON.stringify(bp)), sourceVersion);
const intents = { travel: ['to-reception', 'to-supper-room'], rest: ['at-reception', 'at-supper-room'] };
const { species: template } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
const species = { ...template, movement: { ...template.movement, stepHeight: 0 } };
const evidence = [];

for (const seed of [28473, 29705, 30231]) {
  const catalog = reviewedBrassfanCatalog(seed);
  const { review } = await catalog.read();
  const { scope, placementSha256, pavedStageSha256, selection: [identity] } = review;
  const dir = new URL('../../assets/civilization/' + catalog.directory + '/', import.meta.url);
  const [placement, paving] = await Promise.all([
    readFile(new URL('placement.json.gz', dir)).then(gunzipSync).then(bytes => bytes.toString('utf8')),
    readFile(new URL('paving.json.gz', dir)).then(gunzipSync).then(bytes => bytes.toString('utf8')),
  ]);
  assert.equal(sha(placement), placementSha256);
  assert.equal(sha(paving), pavedStageSha256);
  assert.deepEqual([identity.canonicalId, identity.sourceVersion], [canonicalId, sourceVersion]);
  const reference = villagePlacementReceiptReference(scope, placementSha256);
  const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  const receiptWitness = { scope,
    placement: { revision: 1, request: { evidence: reference }, outcome: villageCohortPlacementOutcome(reference, placement) },
    paving: { revision: 2, request: { evidence: pavingReference }, outcome: pavingReference } };
  assert.equal(readBrassfanReceptionPlan(review, { ...receiptWitness, paving: null }), null);
  const plan = readBrassfanReceptionPlan(review, receiptWitness);
  assert.ok(plan);
  const local = ([x, y, z]) => [identity.origin[2] + 36 - z, y - identity.origin[1], x - identity.origin[0]];
  const floorPlan = new Set(bp.walkable.map(cell => cell.join(',')));
  assert.ok(plan.route.every(point => floorPlan.has(local(point).map(Math.floor).join(','))));
  const table = bp.placements.find(row => row.asset === 'pack4:059' && row.at.join() === '17,1,6');
  assert.ok(table);
  const checked = await inspectSavedVillageStage(paving, world => {
    const furniture = world.manual14Layer.get(plan.table);
    assert.deepEqual([furniture.numericId,furniture.orientation],[172,3]);
    for (const { at:[x,y,z], rotation } of plan.doors) for (const top of [y,y+1]) {
      const door = world.getPack2State(x,top,z);
      assert.deepEqual([door.id,door.rotation,door.open],[67,rotation,true]);
    }
    const [x,y,z] = plan.publicStance;
    assert.equal(world.get(x,y-1,z),BLOCK.STONE);
    const ordinary = inspectDesertVillageWorkplaces(world, [identity]);
    assert.equal(ordinary.length, 1);
    assert.deepEqual([ordinary[0].route, ordinary[0].publicCell], [plan.route, plan.publicStance]);
    assert.deepEqual(inspectDesertVillageWorkplaces(world, [{ ...identity, turns: 0 }]), []);
    const getPack2State = world.getPack2State;
    const firstLeaf = plan.doors[0].at.join(',');
    try {
      world.getPack2State = (...at) => {
        const state = getPack2State.call(world, ...at);
        return at.join(',') === firstLeaf ? { ...state, open: false } : state;
      };
      assert.deepEqual(inspectDesertVillageWorkplaces(world, [identity]), []);
    } finally { world.getPack2State = getPack2State; }
    const path = plan.route.map(([x,feet,z]) => ({x:x-.5,feet,z:z-.5}));
    const forward = traverseRetainedDescent(world,path);
    const reverse = traverseRetainedDescent(world,path.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));

    const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
    assert.ok(plan.route.every(point=>query.grounded(point,species.body)));
    const home = plan.route[0];
    const workday = createCitizenWorkday([plan.route.slice(1), plan.route.slice(0,-1).reverse()],
      home, intents, null, 0);
    const actor = { species, position:[...home], velocity:[0,0,0], grounded:true };
    let receptionTick = null, returnTick = null;
    for (let tick = 1; tick <= 2100 && returnTick === null; tick++) {
      const command = workday.command(actor, 1/30, () => true);
      moveBody(query, actor, command?.direction ?? [0,0], 1/30, command);
      if (workday.intent === 'at-reception') receptionTick ??= tick;
      if (workday.intent === 'at-supper-room') returnTick ??= tick;
    }
    assert.ok(receptionTick > 0 && returnTick > receptionTick, JSON.stringify({ receptionTick, returnTick, actor:actor.position }));
    assert.ok(actor.grounded);
    return { forward,reverse,receptionTick,returnTick,publicFloor: BLOCK.STONE,
      ordinary: { route: ordinary[0].route, publicCell: ordinary[0].publicCell, closedLeafRefused: true } };
  });
  evidence.push({ scope, placementSha256,pavedStageSha256,identity,plan, ...checked });
  console.log(JSON.stringify({ seed, receptionTick:checked.receptionTick, returnTick:checked.returnTick }));
}
await writeFile(output, JSON.stringify({ builderHead, provenance: 'exact paved images and original geometry', evidence }, null, 2) + '\n');
