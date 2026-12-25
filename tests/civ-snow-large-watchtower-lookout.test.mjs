import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { deriveWatchtowerLookoutPosts, snowLargeWatchtowerLookoutSource as source, inspectPlacedWatchtowerLookout,
  openPlacedWatchtowerLookout, watchtowerLookoutIntents, watchtowerLookoutStepHeight } from '../src/civilization/original-watchtower-lookout.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { BLOCK, collides } from '../src/voxel.mjs';
import { pack2IsHinged } from '../src/pack2-integration.mjs';
import { desertSmallWatchtowerLookoutSource, watchtowerLookoutIds } from '../src/civilization/original-watchtower-lookout.mjs';
import { ELDERWOOD_WORKERS } from '../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { originalModulePlacement } from '../tools/civilization/original-module-placement.mjs';
import { walkResidentRoute } from '../tools/civilization/resident-route-traversal.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// Rebuilt from frozen Builder adcdef73 roadmap-3b/legacy-watchtowers.mjs blob 2d4e1c71 (snow, large); bytes equal the version.
const version = '7451a2f5f4b827dce39c9e4cc2b1e5d50cde97fdeff1f7a63e8295548cffa5a5';
const bytes = gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-25/watchtower-snow-large-1/' +
  version + '.json.gz', import.meta.url)));
const tower = JSON.parse(bytes);
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz',
  import.meta.url)))).admissions;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const site = 'civ:surface-v1:180:3:3', villageSite = 'civ:surface-v1:1417612859:1:5';
const scope = { site, seed: 180, generator: 'mythwrought-world-ascension-v120' };
const origin = [3000, 30, -2000];
const plot = Object.freeze({ canonicalId: tower.id, sourceVersion: version, origin, turns: 0 });
const placementSha256 = 'e'.repeat(64);
const memory = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };

// Disposable test receipt and catalog row: stand-ins for Root's real placement and candidate row, written nowhere else.
function disposableReceipts(plots = [plot], at = scope) {
  const reference = villagePlacementReceiptReference(at, placementSha256);
  const { source: route, claim } = villagePlacementReceiptRoute(reference);
  return { scope: at, placementSha256,
    placement: { claim, revision: 1, request: { source: route, evidence: reference }, outcome: JSON.stringify({ reference, placements: plots }) } };
}
const candidate = { category: 'watchtower', biome: 'snow', sourceVersion: version, settlements: ['town'], placement: { orientations: [0] } };
const catalogOf = (blueprint = tower, entry = candidate) => ({ get: id => id === tower.id ? entry : null,
  loadBlueprint: async (id, { version: v }) => id === tower.id && v === version ? structuredClone(blueprint) : null });

// The mounted tower as collision sees it: full source cells, and every Builder pack cell with its own resolved shape
// (half-slab floors and roof, stair halves, trim), exactly as the module materializer places them in the source pose.
function mountedWorld(blueprint = tower) {
  const full = new Set(), boxes = [];
  const placements = originalModuleStaticPlacements(blueprint, version);
  for (const { at: [x, y, z], asset, orientation, variant } of placements) {
    const w = [x + origin[0], y + origin[1], z + origin[2]];
    if (/^pack[1-4]:/.test(asset)) for (const b of resolveManualFivePackAsset(asset, { orientation, variant }).collisionBoxes)
      boxes.push([w[0] + b[0], w[1] + b[1], w[2] + b[2], w[0] + b[3], w[1] + b[4], w[2] + b[5]]);
    else full.add(w.join());
  }
  const e = 1e-5;
  return { full, seed: scope.seed, base: { generationProfile: { generator: scope.generator } },
    get: (x, y, z) => full.has([x, y, z].join()) ? BLOCK.STONE : BLOCK.AIR,
    manual14Collision: ([x0, y0, z0, x1, y1, z1]) => boxes.some(q => x1 > q[0] + e && x0 < q[3] - e && y1 > q[1] + e && y0 < q[4] - e &&
      z1 > q[2] + e && z0 < q[5] - e) };
}

test('the exact original is the Alpha Snow large watchtower with one turn-0 module contract and no hinges', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), version);
  assert.deepEqual([tower.id, tower.type, tower.biome, tower.size], [source.canonicalId, 'watchtower', 'snow', 'large']);
  assert.equal(source.sourceVersion, version);
  assert.deepEqual(alphaBuildingScope.originals.find(row => row[0] === tower.id).slice(0, 3), [tower.id, version, 'alpha']);
  assert.equal(admissions.find(row => row.canonicalId === tower.id)?.sourceVersion, version, 'Cataloged exact Snow large source');
  const placement = originalModulePlacement(tower, version, 'snow');
  assert.deepEqual([placement.dimensions, placement.orientations, placement.entrances, placement.foundations.length],
    [[24, 24, 30], [0], [{ at: [11, 2, 29], facing: 'south', road: true }], 720]);
  assert.equal(hash(placement), '362614ffc17496e8a92edba3e85754030935d1d1d82a4ce7ece5d16a7d7f1e56');
  assert.deepEqual(tower.openings, [{ id: 'main-entrance', facing: 'south', x: 11, y: 2, z: 29, width: 2, height: 3 }]);
  const pack2 = [...new Set(tower.modules.flatMap(({ cells }) => cells.filter(([, , , a]) => a.startsWith('pack2:')).map(c => c[3])))];
  assert.deepEqual(pack2, ['pack2:015']);
  assert.equal(pack2IsHinged(resolveManualFivePackAsset('pack2:015', {}).numericId), false);
  assert.deepEqual(tower.features.filter(f => f.unresolvedDependency).map(f => f.name), ['static observation signal mount']);
});

test('the lookout walk is the tower\'s own graph: base post, fourteen-step stair, the authored platform turn, the lookout', () => {
  const posts = deriveWatchtowerLookoutPosts(tower);
  assert.deepEqual([posts.room, posts.floor, posts.post, posts.watch, posts.stairs, posts.cells.length],
    ['entry-chamber', 'observation-floor', 'base', 'lookout', 13, 43]);
  assert.deepEqual(posts.nodes, ['base', ...Array.from({ length: 14 }, (_, i) => 'step-' + i), 'platform', 'lookout']);
  assert.deepEqual([posts.cells[0], posts.cells.at(-1)], [[11, 2, 3], [11, 15, 3]]);
  // The one turn is the observation platform the tower itself names; its four open floor cells are the only exception.
  assert.deepEqual(posts.corner, tower.features.find(f => f.name === 'observation platform').position);
  for (const [mutate, reason] of [
    [b => ({ ...b, navigation: { ...b.navigation, edges: b.navigation.edges.filter(e => e.to !== 'step-5') } }), /lookout-not-reachable/],
    [b => ({ ...b, clearances: b.clearances.filter(c => !(c.x === 5 && c.y === 15 && c.depth === 26)) }), /no-single-authored-turn/],
    [b => ({ ...b, modules: [...b.modules, { id: 'x', role: 'wall', cells: [[7, 15, 3, 'biome130:006']] }] }), /no-single-authored-turn/],
    [b => ({ ...b, modules: b.modules.map(m => ({ ...m, cells: m.cells.filter(([x, y, z]) => !(x === 8 && y === 14 && z === 3)) })) }), /no-single-authored-turn/],
  ]) assert.throws(() => deriveWatchtowerLookoutPosts(mutate(structuredClone(tower))), reason);
});

test('on the mounted tower the stock creature walks the stair both ways only with stair stepping, and the player reaches the lookout', () => {
  const world = mountedWorld(), placed = inspectPlacedWatchtowerLookout(world, tower, plot);
  assert.equal(placed.course.length, 43);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const { species } = ELDERWOOD_WORKERS.find(member => member.id === 'aw:leaf-weaver');
  const walk = (stepHeight, route) => walkResidentRoute(query, route, scope.seed, { ...species, movement: { ...species.movement, stepHeight } });
  const up = walk(watchtowerLookoutStepHeight, placed.course), down = walk(watchtowerLookoutStepHeight, placed.course.toReversed());
  assert.ok(up.ok && down.ok && up.reached === 43 && down.reached === 43);
  assert.equal(walk(0, placed.course).ok, false, 'A flat-only worker cannot climb the authored stair');
  const player = placed.course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  assert.ok(traverseRetainedDescent(world, player).ok && traverseRetainedDescent(world, player.toReversed()).ok);
  for (const drifted of [{ ...plot, sourceVersion: '0'.repeat(64) }, { ...plot, turns: 1 }, { ...plot, canonicalId: 'r3:watchtower:snow:large:2' }])
    assert.equal(inspectPlacedWatchtowerLookout(world, tower, drifted), null);
  assert.equal(inspectPlacedWatchtowerLookout(world, { ...tower, biome: 'desert' }, plot), null);
  const blocked = mountedWorld();
  blocked.full.add([origin[0] + 7, origin[1] + 15, origin[2] + 3].join());
  assert.equal(inspectPlacedWatchtowerLookout(blocked, tower, plot), null, 'A block on the platform turn refuses the walk');
});

test('the lookout climbs to the lookout, holds each post, and resumes after Save and reopen', async () => {
  const world = mountedWorld(), storage = memory(), { indexedDB } = nativeJournalDatabases();
  const mob = { position: null }, state = { workday: null };
  const id = site + ':watchtower:lookout';
  const readCitizen = who => who === id && state.workday ? { registrationRevision: 1, intent: state.workday.intent,
    actor: { grounded: true, state: 'active', position: mob.position } } : null;
  const ports = { indexedDB, storage, getWorld: () => world, isCurrent: () => true, readCitizen };
  const open = () => openPlacedWatchtowerLookout(ports, disposableReceipts(), [plot], catalogOf());
  // Steering only: the climb itself is proved by the stock creature physics above, so feet follow the authored course.
  let course;
  // Feet follow the mounted surface: the highest grounded stance within the lookout's step, else the next one down.
  const settle = () => { const [x, y, z] = mob.position;
    for (let f = y + watchtowerLookoutStepHeight; f >= y - 1; f -= .02) {
      const feet = Math.round(f * 2) / 2;
      if (!collides(world, x, feet, z) && collides(world, x, feet - .002, z)) { mob.position[1] = feet; return; }
    } };
  const step = () => { const order = state.workday.command(mob, .05, () => true);
    if (order) { mob.position = [mob.position[0] + order.direction[0] * order.pace * .15, mob.position[1], mob.position[2] + order.direction[1] * order.pace * .15]; settle(); } };
  const until = (done, limit = 4000) => { for (let frame = 0; frame < limit && !done(); frame++) step(); assert.ok(done()); };

  const lookout = await open();
  course = lookout.course;
  assert.equal(lookout.citizen.registrationRevision, 1);
  state.workday = lookout.citizen.createWorkday();
  mob.position = [...state.workday.start];
  until(() => Math.abs(mob.position[2] - course[9][2]) < .2 && Math.abs(mob.position[0] - course[9][0]) < .2);
  assert.equal(state.workday.intent, 'climb-to-lookout');
  assert.equal(lookout.readDuty(), null);
  assert.equal(lookout.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const second = await open();
  state.workday = second.citizen.createWorkday();
  assert.equal(state.workday.restored, true);
  until(() => state.workday.intent === watchtowerLookoutIntents.rest[0]);
  assert.equal(second.readDuty(), 'watch-from-lookout');
  for (let frame = 0; frame < 59 / .05; frame++) step();
  assert.equal(second.readDuty(), 'watch-from-lookout');
  until(() => state.workday.intent === watchtowerLookoutIntents.rest[1]);
  assert.equal(second.readDuty(), 'staff-entry-chamber');
  assert.equal(second.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const third = await open();
  state.workday = third.citizen.createWorkday();
  assert.equal(state.workday.intent, 'staff-entry-chamber');
  assert.equal(third.readDuty(), 'staff-entry-chamber');
  const cell = [origin[0] + 6, origin[1] + 15, origin[2] + 3].join();
  world.full.add(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), null);
  world.full.delete(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), 'staff-entry-chamber');
});

test('only an ordinary Town with the exact Snow large candidate row opens the lookout', async () => {
  assert.deepEqual([settlementClassForSite(site), settlementClassForSite(villageSite)], ['town', 'village']);
  assert.deepEqual(watchtowerLookoutIds, [desertSmallWatchtowerLookoutSource.canonicalId, 'r3:watchtower:snow:small:1', 'r3:watchtower:enchanted-forest:small:1', 'r3:watchtower:mountain:small:1', 'r3:watchtower:desert:medium:1', 'r3:watchtower:snow:medium:1', 'r3:watchtower:enchanted-forest:medium:1', 'r3:watchtower:mountain:medium:1', 'r3:watchtower:desert:large:1', 'r3:watchtower:mountain:large:1', 'r3:watchtower:enchanted-forest:large:1', source.canonicalId]);
  const ports = { isCurrent: () => true, getWorld() { throw Error('world read past the gate'); } };
  for (const [plots, entry, at] of [
    [[{ ...plot, sourceVersion: '0'.repeat(64) }], { ...candidate, sourceVersion: '0'.repeat(64) }, scope],
    [[{ ...plot, turns: 1 }], candidate, scope],
    [[{ ...plot, canonicalId: 'r3:watchtower:snow:large:2' }], candidate, scope],
    [[plot], { ...candidate, biome: 'desert' }, scope],
    [[plot], null, scope],
    [[plot], { ...candidate, settlements: ['village'] }, scope],
    [[plot], { ...candidate, biome: 'temperate' }, scope],
    [[plot], { ...candidate, category: 'gatehouse' }, scope],
    [[plot], { ...candidate, placement: { orientations: [] } }, scope],
    [[plot], { ...candidate, settlements: ['town', 'village'] }, { ...scope, site: villageSite, seed: 1417612859 }],
    [[], candidate, scope],
  ]) assert.equal(await openPlacedWatchtowerLookout(ports, disposableReceipts(plots, at), plots, catalogOf(tower, entry)), null);
});

 
test('exact registered Snow Town watchtower may use natural hill without authorizing foreign structures', async()=>{
 const {authorizeOrdinaryInstitutionHill}=await import('../src/civilization/ordinary-theater-hill.mjs');
 const {originalModulePlacement:contractFor}=await import('../src/civilization/original-module-placement-contract.mjs');
 const c=contractFor(tower,version,'snow'),s={id:'civ:surface-v1:-1828312652:0:-1',classification:'town',biome:'snow'};
 assert.ok(await authorizeOrdinaryInstitutionHill(s,tower,c));
 assert.equal(await authorizeOrdinaryInstitutionHill({...s,classification:'city'},tower,c),null);
 assert.equal(await authorizeOrdinaryInstitutionHill({...s,biome:'mountain'},tower,c),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(s,tower,{...c,sourceVersion:'0'.repeat(64)}),null);
 assert.equal(await authorizeOrdinaryInstitutionHill(s,{...tower,modules:[]},c),null);
});
