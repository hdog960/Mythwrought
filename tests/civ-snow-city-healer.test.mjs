import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { createSnowHospitalClinic, inspectPlacedSnowHospital, openPlacedSnowHospital, readSnowCityHospitalWorkday, snowHospitalAid, snowHospitalSource }
  from '../src/civilization/avalanche-hospital.mjs';
import { openGardenCourtHealth, openWardHealth, wardHealthScope } from '../src/civilization/garden-court-health.mjs';
import { housePositions } from '../src/civilization/hearth-materializer.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// Exact original: Builder adcdef73 roadmap-4b/m2-healing-library.mjs findM2Blueprint('r4:healers-house:snow:medium:01').
const bytes = gunzipSync(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-22/avalanche-hospital-' +
  snowHospitalSource.sourceVersion + '.json.gz', import.meta.url)));
const blueprint = JSON.parse(bytes);
const sha = value => createHash('sha256').update(value).digest('hex');
const site = 'civ:surface-v1:1467945716:-8:0', town = 'civ:surface-v1:1467945716:5:1', village = 'civ:surface-v1:180:4:-2';
const generator = 'mythwrought-world-ascension-v120';
const scopeAt = at => ({ site: at, seed: 1467945716, generator });
const digest = 'a'.repeat(64), signed = '5d028939a1f62cdf1b93741b7c310870fce7ec83a0321484d1d63ef9505a2981';
const hospital = Object.freeze({ ...snowHospitalSource, origin: [600, 6, -300], turns: 0 });
const forge = Object.freeze({ canonicalId: 'r3:blacksmith:snow:medium:1',
  sourceVersion: '220e3a9cf9aec90da9840f0988a83270b1823575fe96de3966ee9aa872d2c596', origin: [0, 6, 0], turns: 0 });
const hall = Object.freeze({ canonicalId: 'r4:civic-hall:snow:medium:01',
  sourceVersion: 'e104fbaae7a122bb862c2a42a37701403c107106982b13a8616c7455cc1f6efc', origin: [40, 6, 0], turns: 0 });
const gatedPorts = () => ({ isCurrent: () => true, getWorld() { throw Error('world read past the healer gate'); } });

test('the evidence bytes are the exact original', () => {
  assert.equal(sha(bytes), snowHospitalSource.sourceVersion);
  assert.deepEqual([blueprint.id, blueprint.type, blueprint.bounds], [snowHospitalSource.canonicalId, 'healers-house', [24, 10, 27]]);
});

test('the real healer opener refuses every non-exact case before any world read', async () => {
  const receipts = (at = site, placementSha256 = digest) => ({ scope: scopeAt(at), placementSha256 });
  const drift = { ...hospital, sourceVersion: hospital.sourceVersion.slice(0, -1) + '0' };
  for (const [input, plots] of [
    [receipts(), [drift]], [receipts(town), [hospital]], [receipts(village), [hospital]],
    [receipts(site, signed), [hospital]], [receipts(), [hospital, { ...hospital, origin: [700, 6, -300] }]],
    [receipts(), [hospital]], // no committed placement receipt
    [{ ...receipts(), placement: { revision: 1, claim: site, request: { source: 'civ:placement', evidence: 'other' } } }, [hospital]],
  ]) assert.equal(await openPlacedSnowHospital(gatedPorts(), input, plots), null);
  assert.equal(readSnowCityHospitalWorkday(receipts(site, signed), [hospital]), null);
  const workday = readSnowCityHospitalWorkday(receipts(), [forge, hall, hospital]);
  assert.equal(workday.citizenId, site + ':avalanche-field-hospital:healer');
  assert.equal(workday.course.length, 9);
  assert.deepEqual(workday.treatmentPoint, workday.course.at(-2).map(Math.floor));
});

// The exact original's own cells at a City plot, on a stone apron, read through the real collision rules.
function hospitalWorld(plot) {
  const { at } = housePositions({ original: { footprint: { width: blueprint.bounds[0], depth: blueprint.bounds[2] } } },
    { ...plot, entrances: [{ facing: ['north', 'east', 'south', 'west'][plot.turns] }] });
  const blocks = new Map();
  const [ox, oy, oz] = plot.origin;
  for (let x = ox - 12; x < ox + 40; x++) for (let z = oz - 12; z < oz + 40; z++) blocks.set([x, oy - 1, z].join(), BLOCK.STONE);
  for (const cell of blueprint.cells) blocks.set(at(cell.at).join(), cell.asset === 'live:wood' ? BLOCK.WOOD : BLOCK.STONE);
  const leaf = { id: 67, rotation: (1 + plot.turns) % 4, variant:'standard', open:true };
  const door = new Set([[10,2,6],[10,3,6]].map(p=>at(p).join()));
  return { seed: 1467945716, generationProfile: { generator },
    get: (x, y, z) => door.has([x,y,z].join()) ? 67 : blocks.get([x, y, z].join()) ?? BLOCK.AIR,
    getPack2State: (x,y,z) => door.has([x,y,z].join()) ? leaf : null };
}

for (const turns of [0, 1]) test('stock goblin damage 100 to 93, Aid restores 100, one block away refused (turns ' + turns + ')', async () => {
  const plot = { ...hospital, turns };
  const world = hospitalWorld(plot);
  const fitted=inspectPlacedSnowHospital(world, blueprint, plot);
  assert.ok(fitted);
  assert.equal(inspectPlacedSnowHospital({...world,getPack2State:(...p)=>{const s=world.getPack2State(...p);return s&&{...s,open:false};}},blueprint,plot),null);
  assert.equal(inspectPlacedSnowHospital({...world,getPack2State:(...p)=>{const s=world.getPack2State(...p);return s&&{...s,rotation:(s.rotation+1)%4};}},blueprint,plot),null);
  assert.equal(inspectPlacedSnowHospital({...world,getPack2State:()=>null},blueprint,plot),null);
  const dry=world.get;
  assert.equal(inspectPlacedSnowHospital({ ...world, get: (...xyz) => xyz[1] >= plot.origin[1] ? BLOCK.STONE : dry(...xyz) }, blueprint, plot), null);
  const workday = readSnowCityHospitalWorkday({ scope: scopeAt(site), placementSha256: digest }, [forge, hall, plot]);
  const [px, py, pz] = workday.treatmentPoint;
  let pose = { x: px + .5, feet: py, z: pz + .5, onGround: true };
  const citizen = { id: workday.citizenId, registrationRevision: 1, placementRevision: 1 };
  let staffing = 'staff-treatment';
  const readCitizen = id => id === citizen.id ? { ...citizen, intent: staffing,
    actor: { grounded: true, state: 'idle', position: [...workday.course.at(-1)] } } : null;
  const clinic = createSnowHospitalClinic({ getWorld: () => world, readPlayer: () => pose, readCitizen, isCurrent: () => true },
    citizen, workday);

  const session = createLiveMobSession({ world, seed: 1467945716, storage: { getItem: () => null }, resident: () => true,
    biomeAt: () => 'snow', skyAt: () => .8, caveAt: () => false, playerAt: () => [pose.x, pose.feet, pose.z] });
  const goblin = getSpecies('goblin');
  const [ox, oy, oz] = plot.origin;
  const goblinId = session.engine.spawn('goblin', [ox - 4.5, oy, oz - 4.5]);
  assert.ok(goblinId, 'stock goblin did not spawn');
  const { indexedDB } = nativeJournalDatabases();
  const ward = { scope: wardHealthScope({ seed: 1467945716, generator }, 'snow-city'), namespace: 'snow-city' };
  const open = () => openWardHealth({ indexedDB, site, ward, createTreatment: clinic.createTreatment, readTreatment: clinic.readTreatment,
    isCurrent: () => true, isPatientPresent: () => true, legacyHealth: () => 100, now: () => 0, candidateRespawn: () => false,
    authorizeDamage(event) { // the main.mjs hostile rule
      const source = session.engine.get(event.source);
      return event.type === 'damage' && event.target === 'player' && source?.species.classification === 'hostile' &&
        source.species.combat.damage === event.amount;
    } });
  let owner = await open();
  assert.ok(owner && session.useCanonicalHealth(owner.health));
  assert.equal(goblin.combat.damage, 7);
  const hit = await session.settleDamage({ type: 'damage', target: 'player', source: goblinId, amount: goblin.combat.damage });
  assert.equal(hit?.status, 'committed');
  assert.equal(owner.health.project().health, 93);

  // One block away the Aid is unavailable and nothing is written.
  pose = { ...pose, x: pose.x + 1 };
  assert.equal(owner.observe(), null);
  assert.deepEqual(await owner.treat(), { ok: false, reason: 'healer-unavailable' });
  assert.equal(owner.health.project().health, 93);
  // A healer off the station is refused too.
  pose = { ...pose, x: pose.x - 1 };
  staffing = 'staff-waiting-area';
  assert.equal(owner.observe(), null);
  staffing = 'staff-treatment';
  const aid = await owner.treat();
  assert.equal(aid.ok, true);
  const healed = JSON.parse(aid.receipt.outcome);
  assert.deepEqual([healed.kind, healed.healthBefore, healed.healthAfter], ['heal', 93, 100]);
  assert.equal(aid.receipt.request.source, snowHospitalAid);
  assert.equal(owner.health.project().health, 100);
  assert.deepEqual(await owner.treat(), { ok: false, reason: 'full-health' });
  owner.close();

  // Reopen the same journal: health and both receipts are kept; a second site in this world is refused.
  owner = await open();
  assert.equal(owner.health.project().health, 100);
  owner.close();
  assert.equal(await openWardHealth({ indexedDB, site: 'civ:surface-v1:1467945716:-7:0', ward, createTreatment: clinic.createTreatment,
    readTreatment: clinic.readTreatment, isCurrent: () => true, isPatientPresent: () => true, legacyHealth: () => 100, now: () => 0,
    authorizeDamage: () => false, candidateRespawn: () => false }), null);
  assert.equal(await openGardenCourtHealth({ indexedDB, site, generator, createTreatment: clinic.createTreatment,
    readTreatment: clinic.readTreatment, isCurrent: () => true, isPatientPresent: () => true, legacyHealth: () => 100, now: () => 0,
    authorizeDamage: () => false, candidateRespawn: () => false }), null);
  session.dispose?.();
});
