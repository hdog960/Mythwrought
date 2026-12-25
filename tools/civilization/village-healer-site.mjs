import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { wardHealthScope } from '../../src/civilization/garden-court-health.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { healerSettlementFor, inspectOrdinaryVillageHealerRoute, ordinaryVillageHealerFor, villageHealerAidSource, villageHealerWard, villageHealerWorkday }
  from '../../src/civilization/ordinary-village-healer.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { proceduralSettlementSites, settlementBiomeAt, settlementClassAtRegion, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { collides, BLOCK } from '../../src/voxel.mjs';
import {isCandidateGeologyMaterial} from '../../src/living-underworld/protected-entrance-envelope.mjs';
import {mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

// The Garden-Court Town intake (garden-court-town.mjs), for any registered Village healers-house:
// the same pair authentication, player walk, installed treatment report and raw health record checks.
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const generator = 'mythwrought-world-ascension-v120';
/** One world keeps one ordinary Village ward record per biome: [world, profile, generation]. */
export const villageHealerHealthRecord = (scope, biome, classification = 'village') => {
  const { worldId, profileId, generation } = wardHealthScope(scope, villageHealerWard(biome, classification).namespace);
  return [worldId, profileId, generation];
};

/** The patient's walk inside the house, in building cells: patient cell, back along the healer's route, then out the front door. */
export function villageHealerInteriorWalk(station) {
  const { course, patient, entry, doorway, level, entrance } = station;
  const cells = course.map(([x, , z]) => [Math.floor(x), Math.floor(z)]);
  const inside = [...cells.slice(0, -1).toReversed().slice(cells.at(-2)[0] === patient[0] && cells.at(-2)[1] === patient[2] ? 0 : 1),
    ...entry.toReversed().slice(1)];
  const lateral = facing => facing === 'east' || facing === 'west' ? 2 : 0;
  return inside.map(([x, z], index) => {
    const point = [x, level, z];
    // Each open leaf leaves its doorway clear a tenth of a cell to one side, as at the Garden-Court ward.
    const near = doorway && Math.abs(x - doorway.at[0]) + Math.abs(z - doorway.at[2]) <= 1 &&
      (lateral(doorway.facing) === 2 ? z === doorway.at[2] : x === doorway.at[0]);
    if (near) point[lateral(doorway.facing)] += .1;
    if (index === inside.length - 1 && x === entrance.at[0] && z === entrance.at[2]) point[lateral(entrance.facing)] += .1;
    return point;
  });
}

// A foundation plan's foundationCells counts only added fill. Prove every authored
// contact against the actual mounted, paved world instead of requiring an artificial minimum.
export function verifyFoundationContactSupport(world,plot,contract){
  assert.deepEqual([contract.canonicalId,contract.sourceVersion],[plot.canonicalId,plot.sourceVersion]);
  assert.equal(plot.turns,0,'Village healer foundations must be unturned');
  assert(contract.foundations.length>0);
  const [ox,oy,oz]=plot.origin;
  return contract.foundations.map(([x,z])=>{
    const at=[ox+x,oy-1,oz+z],id=world.get(...at),material=mountainV8Material(id);
    const terrain=id!==BLOCK.AIR&&(isCandidateGeologyMaterial(id)||[262,263,264].includes(id)||
      material?.terrain===true&&material.solid===true&&material.boxes.some(b=>JSON.stringify(b)==='[0,0,0,1,1,1]'));
    assert(terrain,'Unsupported authored foundation contact '+at+' material '+id);
    return {at,id};
  });
}

/** Authenticate one detached v120 Village placement and road for one registered healers-house, from its bytes alone. It admits and signs nothing. */
export function receiveVillageHealerSite(bytes, { pairSha256, placementContract } = {}) {
  assert.equal(sha(bytes), pairSha256, 'These are not the pinned pair bytes');
  const pair = JSON.parse(bytes), scope = villagePlacementStageScope(pair.placement);
  assert.deepEqual(pair.scope, scope, 'The pair names a different site than its placement');
  const [, , seed, regionX, regionZ] = scope.site.split(':').map(Number);
  assert.deepEqual([scope.seed, scope.generator], [seed, generator], 'This healer needs a stock v120 region');
  assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, scope), 'The road must follow this exact placement');
  const { stage: placed } = openVillagePlacementStage(pair.placement, scope), { stage: paved } = openVillagePlacementStage(pair.paving, scope);
  const [plot, ...others] = placed.plots, source = ordinaryVillageHealerFor(plot);
  assert.ok(source && plot.turns === 0 && others.length === 0, 'The pair must hold only one registered healers-house, unturned');
  assert.equal(settlementClassAtRegion(seed,regionX,regionZ),healerSettlementFor(source),'Wrong registered settlement class');
  const { station, biome } = source, workday = villageHealerWorkday(source), { extents, key, occupation } = workday;
  const { base, profile, ...construction } = placed.before;
  assert.ok(JSON.parse(base[0]).edits.length === 0 && Object.values(construction).flat().every(value => value === null), 'The house must start from untouched ground');

  const open = image => {
    const storage = storageForVillageImage(seed, image), { world, source: chosen } = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.equal(chosen, 'primary');
    mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
    return world;
  };
  const [site] = proceduralSettlementSites(open(placed.before), regionX, regionZ);
  assert.deepEqual([site?.id, site?.classification, site?.biome], [scope.site, healerSettlementFor(source), biome], 'Stock discovery must find this Village');

  const world = open(paved.staged), at = local => local.map((value, axis) => value + plot.origin[axis]), road = paved.road.map(cell => cell.at);
  if(placementContract){assert.equal(sha(JSON.stringify(placementContract)),source.placementContractSha256);verifyFoundationContactSupport(world,plot,placementContract);}
  const columns = new Set([...world.base.edits.keys()].map(cell => { const [x, , z] = cell.split(','); return x + ',' + z; }));
  for (let x = -1; x <= extents.x; x++) for (let z = -1; z <= extents.z; z++) columns.add([plot.origin[0] + x, plot.origin[2] + z].join(','));
  for (const [x, , z] of road) columns.add(x + ',' + z);
  for (const column of columns) {
    const [x, z] = column.split(',').map(Number);
    assert.ok(settlementRegionContains(regionX, regionZ, x, z) && settlementBiomeAt(x, z, seed) === biome, 'The house leaves its Village at ' + column);
  }
  const contract = inspectOrdinaryVillageHealerRoute(world, plot);
  assert.ok(contract, 'The derived healer route, any open door and the patient cell must all be intact here');
  const [{ route, publicCell: patient }] = inspectVillageWorkplaces(world, [plot], [contract]);
  assert.ok(road.length > 1 && road.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID), 'Every road cell must be real paving');

  // Walk a player from beyond the far end of the road, through the front door (and any inner door), to the patient cell and back.
  const paving = new Map(road.map(([x, y, z]) => [x + ',' + z, y])), end = road.at(-1), next = road.at(-2), [doorX, floor, doorZ] = at(station.entrance.at);
  const stand = (x, z, from) => paving.has(x + ',' + z) ? pavedRoadPosition(world, x, paving.get(x + ',' + z) + 1, z).feet :
    [0, -1, 1].map(step => from + step).find(feet => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5));
  const outside = [];
  for (let z = doorZ - 1; z >= road[0][2]; z--) outside.push([doorX, z]);
  outside.push(...road.map(([x, , z]) => [x, z]), [2 * end[0] - next[0], 2 * end[2] - next[2]]);
  const walk = villageHealerInteriorWalk(station).map(at);
  for (const [x, z] of outside.filter(([x, z], index) => !index || x + ',' + z !== outside[index - 1].join())) {
    const feet = stand(x, z, Math.round(walk.at(-1)[1]));
    assert.ok(feet !== undefined, 'The road has no footing at ' + [x, z]);
    walk.push([x, feet, z]);
  }
  const course = walk.toReversed().map(([x, feet, z]) => ({ x, feet, z }));
  for (const path of [course, course.toReversed()]) {
    const { ok, reached, reason } = traverseRetainedDescent(world, path);
    assert.ok(ok, 'A player cannot walk the road to the patient cell: ' + JSON.stringify({ reason, at: path[reached] }));
  }
  assert.equal(patient[1], floor);
  return Object.freeze({ scope, site, plot, source, pairSha256, beforeSha256: sha(JSON.stringify(placed.before)),
    placementSha256: sha(pair.placement), pavedStageSha256: sha(pair.paving), road, patient,
    approach: walk.toReversed().map(([x, feet, z]) => [x + .5, feet, z + .5]), route, station: route.at(-1), waiting: route[0],
    healerId: [scope.site, key, occupation].join(':'), pair, admitted: false, grantsAuthority: false });
}

/** Additional legitimate damage may occur after successful treatment, including
 * during the return trip or after reopening. It must never masquerade as aid,
 * erase the treatment record, or change the authoritative health chain. */
export function verifyHealerDamageSuffix(rows, health, lastRevision) {
  assert.ok(Array.isArray(rows) && rows.length % 3 === 0);
  let healthRevision = null;
  for (let i=0;i<rows.length;i+=3) {
    const [reserve,event,clear]=rows.slice(i,i+3);
    assert.deepEqual([reserve.request.source,event.request.source,clear.request.source],['health:reserve','health:event','health:clear']);
    assert.deepEqual([reserve.revision,event.revision,clear.revision],[lastRevision+1,lastRevision+2,lastRevision+3]);
    assert.deepEqual([reserve.request.expectedRevision,event.request.expectedRevision,clear.request.expectedRevision],[lastRevision,lastRevision+1,lastRevision+2]);
    assert.ok([reserve,event,clear].every(r=>r.request.actorId==='ordinary-player'));
    const a=JSON.parse(reserve.outcome),b=JSON.parse(event.outcome),c=JSON.parse(clear.outcome),w=JSON.parse(event.request.evidence);
    assert.deepEqual([a.kind,b.kind,c.kind,w.kind],['health-reservation','damage','health-clearance','damage']);
    assert.deepEqual(a.pending.request,event.request);assert.deepEqual(c.pending.request,event.request);
    assert.ok(Number.isFinite(w.amount)&&w.amount>0&&typeof w.source==='string'&&w.source.length>0);
    assert.deepEqual([b.healthBefore,b.healthAfter,b.healthMax,b.down],[health,Math.max(0,health-w.amount),100,false]);
    assert.ok(b.healthAfter>0&&typeof b.healthRevision==='string');
    health=b.healthAfter;healthRevision=b.healthRevision;lastRevision=clear.revision;
  }
  return {health,healthRevision,lastRevision};
}
/** Check one installed treatment report and its raw health record against an authenticated Village site. */
export function verifyVillageHealerTreatment({ report, journal, received }) {
  const { scope, plot, source, placementSha256, pavedStageSha256, pairSha256, patient, station, waiting, healerId, approach } = received, { warm, cold } = report;
  const { intents, displayName } = villageHealerWorkday(source), namespace = villageHealerWard(source.biome, healerSettlementFor(source)).namespace;
  assert.deepEqual([report.scope, report.plot, report.pairSha256, report.errors, report.candidateOnly, report.installed, report.admitted],
    [scope, plot, pairSha256, [], true, true, false], 'A detached installed run of this exact site is required');
  assert.match(report.manifestSha256, /^[a-f0-9]{64}$/);
  const receipt = { placementSha256, pavedStageSha256, plots: [plot] };
  assert.deepEqual([warm.receipt, cold.receipt], [receipt, receipt], 'The signed placement and road must not change');
  const healer = ({ id, registrationRevision, placementRevision, intent, actor }, doing, stop) => {
    assert.deepEqual([id, registrationRevision, placementRevision, intent, actor?.grounded], [healerId, 1, 1, doing, true], 'This registered healer must be seen to ' + doing);
    assert.ok(!stop || Math.hypot(actor.position[0] - stop[0], actor.position[2] - stop[2]) <= .18 && Math.abs(actor.position[1] - stop[1]) <= .025,
      'The healer must stand at the derived stop for ' + doing);
  };
  healer(warm.commute, intents.travel[0]); healer(warm.healer, intents.rest[0], station);
  healer(warm.returned, intents.rest[1], waiting); healer(cold.healer, intents.rest[0], station);
  const standsIn = ([x, feet, z], pose) => assert.ok(pose.onGround && pose.creative === false && pose.seed === scope.seed && Math.floor(pose.x) === x &&
    Math.floor(pose.z) === z && Math.abs(pose.feet - feet) <= .025, 'The patient must stand in the treatment room in Survival');
  standsIn(patient, warm.pose); standsIn(patient, cold.pose);
  assert.deepEqual([warm.walkedIn, warm.walkedOut], [approach.length, approach.length], 'The patient must walk the whole road and every door, in and out');
  healer(warm.beside.healer, intents.rest[0], station);
  const besideCell = [patient[0] + 1, patient[1], patient[2]];
  standsIn(besideCell, warm.beside.pose);
  assert.deepEqual([warm.beside.treatment, warm.beside.offered], [null, false], 'One cell away there must be no treatment');

  assert.equal(sha(journal), warm.journalSha256, 'The report must match its raw health record');
  const { scope: owner, receipts, state: encoded } = JSON.parse(journal), state = JSON.parse(encoded);
  assert.deepEqual(JSON.parse(owner), villageHealerHealthRecord(scope, source.biome, healerSettlementFor(source)), 'The health record belongs to a different world or ward');
  const aidIndex=receipts.findIndex(({request})=>request.source===villageHealerAidSource);
  assert.ok(aidIndex>0&&receipts.filter(({request})=>request.source===villageHealerAidSource).length===1);
  const hits=(aidIndex-1)/3,sources=receipts.slice(0,aidIndex+1).map(({request})=>request.source);
  assert.ok(Number.isInteger(hits) && hits > 0, 'A real wound must come before the treatment');
  assert.deepEqual(sources, [namespace + ':initialize-health', ...Array(hits).fill(['health:reserve', 'health:event', 'health:clear']).flat(), villageHealerAidSource],
    'Only real hits and exactly one treatment');
  let health = 100;
  for (const { request, outcome } of receipts.slice(0,aidIndex).filter(row => row.request.source === 'health:event')) {
    const wound = JSON.parse(request.evidence), result = JSON.parse(outcome);
    assert.deepEqual([wound.kind, wound.amount, wound.source, result.kind, result.healthBefore, result.healthAfter], ['damage', 7, warm.goblin, 'damage', health, health - 7],
      'Every wound must be a seven-point hit from the same stock goblin');
    health -= 7;
  }
  const { request, outcome } = receipts[aidIndex], healed = JSON.parse(outcome), { sourceRevision, ...treatment } = JSON.parse(request.evidence);
  assert.deepEqual([healed.kind, healed.healthBefore, healed.healthAfter], ['heal', health, 100], 'The treatment must restore full health');
  assert.ok(Number.isSafeInteger(sourceRevision));
  assert.deepEqual(treatment, { clinic: source.canonicalId, sourceVersion: source.sourceVersion, healerId, registrationRevision: 1, placement: placementSha256, point: patient },
    'The treatment must come from this healer, at this site, beside this patient');
  const savedDamage=verifyHealerDamageSuffix(receipts.slice(aidIndex+1),100,receipts[aidIndex].revision);
  assert.deepEqual([state.settlement,state.health.health,state.healthPending],[scope.site,savedDamage.health,null]);
  assert.equal(state.health.healthRevision,savedDamage.healthRevision??healed.healthRevision);
  const full = 'Your health is already full.';
  assert.deepEqual([warm.aid,warm.again,warm.health],[displayName+' restored '+(100-health)+' health.',full,100],
    'The game must report one treatment, then refuse a healthy patient');
  if(cold.again===full) {
    assert.equal(cold.health,100);
    assert.equal(savedDamage.health,100,'A damaged saved patient cannot be silently restored to full');
    if(cold.postRecoveryJournal!==undefined)assert.equal(cold.postRecoveryJournal,journal);
  } else {
    assert.equal(cold.again,'not-requested-canonical-damage');
    assert.equal(typeof cold.postRecoveryJournal,'string');
    const reopened=JSON.parse(cold.postRecoveryJournal),reopenedState=JSON.parse(reopened.state);
    assert.equal(reopened.scope,owner);
    assert.deepEqual(reopened.receipts.slice(0,receipts.length),receipts);
    const extra=verifyHealerDamageSuffix(reopened.receipts.slice(receipts.length),savedDamage.health,receipts.at(-1).revision);
    assert.ok(extra.health<100);
    assert.deepEqual([reopenedState.settlement,reopenedState.health.health,reopenedState.healthPending,cold.health],[scope.site,extra.health,null,extra.health]);
    assert.equal(reopenedState.health.healthRevision,extra.healthRevision??state.health.healthRevision);
  }

  assert.equal(report.saved, 'World edits verified and saved', 'The normal Settings Save must confirm');
  assert.equal(report.originClosed, 'ECONNREFUSED', 'The second browser must start with the origin stopped');
  assert.deepEqual([cold.journalSha256, cold.workdaySha256, cold.fromServiceWorker, cold.glError, cold.contextLost],
    [warm.journalSha256, warm.workdaySha256, true, 0, false], 'The separate offline browser must recover the same treatment and workday');
  assert.match(warm.workdaySha256, /^[a-f0-9]{64}$/);
  assert.ok(cold.startedMs > warm.closedMs, 'The offline browser must be a separate later process');
  return true;
}
