import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {housePositions,placeHouse} from '../../src/civilization/hearth-materializer.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {inspectRegionalStableShelter,openRegionalAnimalShelter} from '../../src/civilization/icetrail-animal-shelter.mjs';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {findRoute} from '../../src/mobs/navigation.mjs';
import {getSpecies} from '../../src/mobs/species.mjs';
import {createWorldQuery} from '../../src/mobs/world-query.mjs';
import {loadPack2LiveWorld,Pack2LiveWorld,savePack2LiveWorld} from '../../src/pack2-world.mjs';
import {waterImmersion} from '../../src/physics.mjs';
import {worldSlotKey} from '../../src/seeds.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {FULL_CUBE,raycastShapes} from '../../src/voxel-shape-interactions.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {verifyOriginalStableShelter} from './original-stable-shelter.mjs';
import {originalRegionalStableShelters} from '../../src/civilization/original-stable-shelters.mjs';
import {nativeHearthOverlay} from './native-hearth-overlay.mjs';
import {openPinnedBuilderSources} from './pinned-builder-sources.mjs';
import {readOriginalGeometryTransfer} from './original-geometry-transfer.mjs';

const [builder, output, transfer, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass PINNED_BUILDER, a new OUTPUT path and an optional verified transfer directory');
const started = performance.now();
const id = 'r1:stable:snow:small:002';
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-hoarcurve-snow-02-v1234-native-alignment.json.gz', import.meta.url);
const sha = data => createHash('sha256').update(data).digest('hex');
const [bytes, {inherited, sources, builderHead, builderTree}, {auditM1PhysicalSources},
  {createPlacementContract, planBuildingPlacement}] = await Promise.all([
  readFile(archive), openPinnedBuilderSources(builder), load('src/building-pool/roadmap-1a/m1-physical-sources.mjs'),
  load('src/building-pool/unified/placement.mjs'),
]);
const prior = JSON.parse(gunzipSync(bytes)).results.find(row => row.canonicalId === id);
const source = sources.get(id);
const {blueprint, archiveRead} = await readOriginalGeometryTransfer(inherited, source, transfer);
assert.equal(prior.sourceVersion, source.version);
const {overlay} = nativeHearthOverlay(blueprint, {buildHearthsDoorSuccessor, auditM1PhysicalSources});
const {nativeOrigin: origin, turns} = prior;
const contract = createPlacementContract(prior.placement);
// Reopen the exact previously verified alignment without rescanning roof poses.
const recess = new Set(contract.foundations.filter((_, index) => index % 4 === 0)
  .map(([x, z]) => [origin[0] + x, origin[2] + z].join(',')));
const ground = (x, z) => origin[1] - 1 - Number(recess.has([x, z].join(',')));
function freshTerrain() {
  const base = new FourRegionWorld(179, fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR));
  base.legacyBlockAt = (x, y, z) => y <= ground(x, z) ? BLOCK.STONE : BLOCK.AIR;
  base.naturalAndLandmarkBlock = base.legacyBlockAt;
  base.environmentWaterState = () => null;
  return base;
}
const plan = planBuildingPlacement(contract, {origin, turns}, {
  surfaceAt: (x, z) => ({kind: contract.surfaceKinds[0], topY: ground(x, z), bearing: true}),
  isClear: ({min, max}) => min[1] > ground(min[0], min[2]) && max[1] > min[1],
  canUseEntrance: () => true,
  canConnectRoad: () => true,
});
assert.ok(plan.ok);
const {at, playerAt} = housePositions(overlay, plan);
const data = new Map();
const storage = {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)),
  removeItem: key => data.delete(key)};
const host = new Pack2LiveWorld(freshTerrain());
const owner = mountSettlementConstruction(host, storage, {includePack3: true});
placeHouse(host, owner, overlay, plan, at);
assert.ok(savePack2LiveWorld(storage, host).ok);
storage.setItem(worldSlotKey(host.seed), JSON.stringify(host.save()));
const base = freshTerrain();
for (const [x, y, z, id, rotation] of host.save().edits) assert.ok(base.set(x, y, z, id, rotation ?? 0));
const {world: cold} = loadPack2LiveWorld(storage, base);
const reopened = mountSettlementConstruction(cold, storage, {includePack3: true});
const nativeSnapshot = sha(JSON.stringify([cold.save(), cold.pack2Snapshot(), reopened.manual14.snapshot(),
  reopened.pack5.snapshot(), reopened.pack3.runtime.serialize()]));
assert.equal(nativeSnapshot, prior.nativeSnapshot);
const query = createWorldQuery(createM7MobCollisionReader(cold), {
  resident: () => true,
  sectionAt: runtimeSectionForY,
  observe: ([x, feet, z]) => ({hazard: waterImmersion(cold, {x, feet, z}) > 0}),
});
const roomIds = ['west-cold-pen-front', 'east-high-hayfront', 'west-cold-pen-rear', 'east-high-hayback'];
const rooms = new Map(blueprint.rooms.map(room => [room.id, room]));
const center = ([x, y, z]) => playerAt([x + .5, y, z + .5]);
const distance = (point, target) => point.reduce((sum, value, i) => sum + Math.abs(value - target[i]), 0);
function groundedStances(room, near, actor) {
  return blueprint.walkable.filter(cell => cell.every((value, axis) => value >= room.min[axis] && value < room.max[axis]) &&
    query.grounded(center(cell), actor.body)).sort((first, second) => distance(first, near) - distance(second, near));
}

const entrance = blueprint.portals.find(portal => portal.from === 'outside');
assert.equal(entrance?.to, 'front-snow-foyer');
const allRoutes = ['cow', 'horse'].map(species => {
  const actor = getSpecies(species);
  const reachable = new Map([[entrance.to, entrance.at]]);
  function bothWays(start, end) {
    const positions = [center(start), center(end)];
    const options = {quota: 128, radius: 14};
    return [findRoute(query, actor, positions[0], positions[1], options),
      findRoute(query, actor, positions[1], positions[0], options)];
  }
  const routes = roomIds.map(room => {
    const portal = blueprint.portals.find(portal => portal.to === room);
    assert.ok(portal?.passable && reachable.has(portal.from));
    const [from] = groundedStances(rooms.get(portal.from), portal.at, actor);
    const [to] = groundedStances(rooms.get(room), portal.at, actor);
    assert.ok(from && to && query.grounded(center(portal.at), actor.body));
    const connections = bothWays(reachable.get(portal.from), from);
    const approaches = bothWays(from, portal.at);
    const entries = bothWays(portal.at, to);
    assert.ok([...connections, ...approaches, ...entries].every(route => route.status === 'complete'),
      'Lost the original grounded route to ' + room);
    reachable.set(room, to);
    return {room, portal: portal.at, from: portal.from, fromStance: from, toStance: to,
      connectionWork: connections.map(({work}) => work), approachWork: approaches.map(({work}) => work),
      entryWork: entries.map(({work}) => work)};
  });
  return {species, routes};
});

const roofs = new Map(overlay.staticPlacements.filter(row => row.role === 'roof')
  .map(row => [[row.at[0], row.at[2]].join(','), row]));
function collisionShapeAt(x, y, z) {
  const manual = cold.manual14Layer.readShape(x, y, z, 'collision');
  if (manual) return manual;
  if (cold.pack3Runtime.get([x, y, z])) return cold.pack3Runtime.readShape(x, y, z);
  return cold.get(x, y, z) === BLOCK.AIR ? null : FULL_CUBE;
}
const actor = getSpecies('cow');
const live = openRegionalAnimalShelter(cold, [plan], () => true);
assert.ok(live && inspectRegionalStableShelter(cold, [plan]));
const coverage = roomIds.map(name => {
  const room = rooms.get(name);
  const feedRoom = name.startsWith('east');
  const stances = groundedStances(room, room.min, actor);
  const observations = stances.map(stance => {
    const roof = roofs.get([stance[0], stance[2]].join(','));
    assert.ok(roof);
    if (feedRoom) {
      const mounted = cold.manual14Layer.get(at(roof.at));
      assert.equal(roof.asset, 'pack4:030');
      assert.equal(mounted?.asset, roof.asset);
      assert.equal(mounted.orientation, 0);
    }
    const position = center(stance);
    assert.equal(live({position, species: actor}, query)?.id, feedRoom ? undefined : id);
    const radius = actor.body.radius / 2;
    const samples = [-radius, 0, radius].map(offset => {
      const eye = [position[0], position[1] + actor.body.height, position[2] + offset];
      return raycastShapes(eye, [0, 1, 0], collisionShapeAt, 32)?.cell ?? null;
    });
    return {stance, roof: roof.at, samples};
  });
  const exposedStances = observations.filter(row => row.samples.some(hit => hit === null)).length;
  assert.equal(exposedStances, feedRoom ? stances.length : 0);
  return {name, groundedStances: stances.length, exposedStances, examples: observations.slice(0, 1)};
});
const shelter = verifyOriginalStableShelter(cold, blueprint, plan, overlay);
assert.ok(shelter?.liveCoverage);
const policy = originalRegionalStableShelters.find(row => row.canonicalId === id && row.sourceVersion === source.version);
assert.deepEqual(shelter.pens.map(pen => pen.room), policy.penNames);
const columns = shelter.pens.flatMap(({certified}) => certified.map(cell =>
  [cell.at[0], cell.at[2], cell.roof[1], cell.roofAsset, cell.roofYaw]));
assert.deepEqual(columns.map(row => row.join(',')).sort(), policy.columns.map(row => row.join(',')).sort());
assert.equal(columns.length, 156);
assert.equal(coverage.filter(room => room.name.startsWith('east')).reduce((sum, room) => sum + room.exposedStances, 0), 46);
assert.equal(inspectRegionalStableShelter(cold, [{...plan, turns:1}]), false);
assert.equal(inspectRegionalStableShelter(cold, [{...plan, sourceVersion: '0'.repeat(64)}]), false);
const storedBeforeControl = [...data];
const [shingleX, shingleZ, shingleY] = policy.columns.find(([, , , asset]) => asset === 'pack3:025');
assert.ok(cold.pack3Runtime.remove(at([shingleX, shingleY, shingleZ])));
assert.equal(live({position: center([shingleX, 1, shingleZ]), species: actor}, query), null);
assert.equal(inspectRegionalStableShelter(cold, [plan]), false);
assert.deepEqual([...data], storedBeforeControl);
const report = {scope:'Exact Hoarcurve cold mounted livestock routes and source-bound western shelter',
  builderHead, builderTree, reusedAlignmentSha256:sha(bytes), geometryReads:Number(archiveRead), transferReads:Number(!archiveRead),
  results: [{...prior, shelter}], routeChecks: allRoutes, canopyChecks: coverage, nativeSnapshot,
  refusalControls: ['changed source version', 'changed rotation', 'removed original shingle'], productionQualified: false,
  elapsedMilliseconds:Math.round(performance.now() - started)};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', {flag:'wx'});
console.log(JSON.stringify({id, snapshot:nativeSnapshot, shelteredColumns:columns.length, exposedFeedStances:46,
  species:allRoutes.map(entry => entry.species), elapsedMilliseconds:report.elapsedMilliseconds}));
