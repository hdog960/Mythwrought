import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { housePositions, resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK, collides, raycast } from '../../src/voxel.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const started = performance.now();
const [output, option, ...extra] = process.argv.slice(2);
const southFront = option === '--south-front';
assert.ok(output && !extra.length && (option === undefined || southFront), 'Pass a new optical plan path and optional --south-front');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const read = async name => gunzipSync(await readFile(new URL(name + '.json.gz', evidence)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [sourceBytes, nativeBytes] = await Promise.all([
  read('original-sunspire-school-1287-blueprint'), read('original-sunspire-v125601-scoped-stages'),
]);
const original = JSON.parse(sourceBytes), draft = JSON.parse(nativeBytes), version = sha(sourceBytes);
assert.equal(version, '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d');
assert.equal(version, draft.version);
assert.equal(draft.productionQualified, false);
const viewport = { width: 932, height: 430 };
// Stock mobile controls occupy part of the viewport around the live WebGL canvas.
const framebuffer = [596, 369];
const halfAngle = Math.tan(72 * Math.PI / 360);
const eyeOf = ([x, y, z]) => [x, y + 1.55, z];
const vector = (a, b) => a.map((n, i) => n - b[i]);
const dot = (a, b) => a.reduce((value, n, i) => value + n * b[i], 0);
const center = point => point.map(n => n + .5);
const same = (a, b) => a?.join(',') === b.join(',');
const grounded = (world, [x, y, z]) => !collides(world, x, y, z) && collides(world, x, y - .002, z);
function cameraContains(stance, aim, points, margin = .90) {
  const eye = eyeOf(stance);
  const forward = vector(aim, eye), length = Math.hypot(...forward);
  const [x, y, z] = forward.map(value => value / length), horizontal = Math.hypot(x, z);
  const right = [z / horizontal, 0, -x / horizontal], up = [-x * y / horizontal, horizontal, -z * y / horizontal];
  return points.every(point => {
    const local = vector(point, eye), depth = dot(local, [x, y, z]);
    return depth > 0 && Math.abs(dot(local, right)) <= depth * halfAngle * framebuffer[0] / framebuffer[1] * margin &&
      Math.abs(dot(local, up)) <= depth * halfAngle * margin;
  });
}
function firstHit(world, stance, point, extra = .1) {
  const eye = eyeOf(stance), direction = vector(point, eye);
  return raycast(world, eye, direction, Math.hypot(...direction) + extra);
}
const scopes = [];
for (const [index, row] of draft.rows.entries()) {
  const priorBytes = await read('original-sunspire-v125601-' + (index === 0 ? 'north' : 'south') + '-stock-cold');
  const prior = JSON.parse(priorBytes);
  assert.deepEqual([prior.identity, prior.original, prior.saved.registration.length, prior.pass, prior.cold.exactReceiptsScheduleAndConstruction,
    prior.manifestSha256, prior.fixtureSha256], [row.identity, row.plot, 1, true, true,
    '8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b', sha(nativeBytes)]);
  assert.deepEqual([sha(row.placement), sha(row.paving)], [row.placementSha256, row.pavingSha256]);
  const { stage } = openVillagePlacementStage(row.paving, row.identity);
  assert.deepEqual(stage.plots, [row.plot]);
  const views = await inspectSavedVillageStage(row.paving, world => {
    const plot = row.plot;
    const { overlay, entries } = originalInstitutionPlacement(original, version);
    const { at, playerAt } = housePositions(overlay, { ...plot, entrances: [{ facing: plot.turns === 0 ? 'north' : 'south' }] });
    const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD };
    const geometry = overlay.staticPlacements.map(cell => {
      const point = at(cell.at), block = liveIds[cell.asset];
      if (block !== undefined) {
        assert.equal(world.get(...point), block);
        return { point, block, role: cell.role };
      }
      const { numericId, variant, orientation } = resolveHearthCell(cell);
      const mounted = world.manual14Layer.get(point);
      const turn = (orientation + plot.turns) % 4;
      assert.deepEqual([mounted?.numericId, mounted?.asset, mounted?.orientation, mounted?.variant],
        [numericId, cell.asset, turn, variant]);
      return { point, block: numericId, asset: cell.asset, variant, orientation: turn, role: cell.role };
    });
    const doors = overlay.doors.flatMap(door => door.cells.map(local => {
      const point = at(local), state = world.getPack2State(...point);
      assert.ok(state?.open === true);
      return { point, block: world.get(...point), state };
    }));
    const natural = ([a, , c]) => {
      const [x, , z] = at([a, 0, c]), column = readSettlementPlotBearing(world, x, z, 'desert');
      return column && !column.water ? [x + .5, column.topY + 1, z + .5] : null;
    };
    const walk = original.navigation.map(({ at }) => at);
    const road = stage.road.map(({ at, state }) => {
      assert.equal(world.get(...at), VILLAGE_ROAD_PAVING_ID);
      assert.deepEqual(world.getPack2State(...at), state);
      return { point: at, block: VILLAGE_ROAD_PAVING_ID };
    });
    const captures = [];
    function pick(id, candidates, aim, targets, minimum, { context = [], clearTarget = false, ...details } = {}) {
      let attempted = 0, blockedGround = 0, blockedFrame = 0, best = 0, closest;
      for (const stance of candidates) {
        attempted++;
        if (!stance || !grounded(world, stance)) { blockedGround++; continue; }
        if (!cameraContains(stance, aim, [...context, ...targets.map(({ sample }) => sample)])) { blockedFrame++; continue; }
        if (clearTarget && firstHit(world, stance, aim, -.002)) continue;
        const rays = targets.map(({ point, sample, exposed = [] }) => {
          const probes = [sample, ...exposed].map(probe => ({ probe, hit:firstHit(world,stance,probe)?.hit }));
          const visible = probes.find(({ probe, hit }) => same(hit,point) && cameraContains(stance,aim,[probe]));
          return { point, hit: visible?.hit ?? probes[0].hit, ...(visible && { sample:visible.probe }) };
        });
        const visible = rays.filter(({point,hit}) => same(hit,point));
        if(visible.length > best) {
          best = visible.length;
          closest = { stance, missed: rays.filter(({point,hit}) => !same(hit,point)) };
        }
        if (visible.length < minimum) continue;
        const [x, y, z] = stance;
        captures.push({ id, stance, teleportY: Math.ceil(y - .002), aim, targets: visible.map(({ point }) => point),
          ground: [Math.floor(x), Math.ceil(y) - 1, Math.floor(z)], attempted, blockedGround, blockedFrame,
          visibleChecks: visible.length, ...details });
        return;
      }
      assert.fail(JSON.stringify({ site: row.identity.site, id, blockedGround, blockedFrame, best, minimum, closest }));
    }
    function markers(local) {
      return local.map(point => ({ point: at(point), sample: playerAt(center(point)) }));
    }
    const poses = (x, z, sides, steps) => steps.flatMap(step => sides.map(side => natural([x + side, 0, z + step])));
    const front = [[6,4,8],[22,4,1],[30,4,1],[38,4,1],[50,4,1]];
    const rear = [[7,3,45],[14,4,45],[25,3,45],[37,4,45],[48,3,45]];
    const frontContext = [[1,0,18],[51,0,1],[1,7,18],[51,7,1],[42,10,17]].map(playerAt);
    if (southFront && plot.turns === 2) {
      const frontage = [6,10,16,22,30,34,38,42,46,50].flatMap(x => [3,5].map(y => original.cells
        .filter(({ at: [a,b], role }) => a === x && b === y && ['wall','window','beam'].includes(role))
        .map(({ at }) => at).sort((a,b) => a[2]-b[2])[0]));
      assert.ok(frontage.every(Array.isArray));
      const previous = natural([26,0,-24]);
      assert.ok(grounded(world, previous));
      const earlierBlocked = markers(frontage).flatMap(({ point, sample }) => {
        const hit = firstHit(world,previous,sample)?.hit;
        return same(hit,point) ? [] : [{ point, hit }];
      });
      assert.ok(earlierBlocked.some(({ point, hit }) => hit && Math.hypot(...vector(point,hit))>8));
      const sides = [0, ...Array.from({length:16}, (_,i)=>[-i-1,i+1]).flat()];
      const distances = Array.from({length:22}, (_,i)=>-19-i);
      const legal = poses(26,0,sides,distances);
      const face = frontage.map(([x,y,z]) => ({
        point:at([x,y,z]), sample:playerAt([x+.5,y+.5,z+.5]),
        exposed:[[.5,.78],[.25,.65],[.75,.65]].map(([a,b]) => playerAt([x+a,y+b,z+.5])),
      }));
      pick('front', legal, playerAt([26.5,5.5,6.5]), face, frontage.length,
        { context:frontContext, sourceFacadeMarkers:frontage.length, previous, earlierBlocked });
    } else {
      pick('front', poses(26, 0, [0,-6,6,-12,12], [-24,-30,-36,-42]), playerAt([26.5,5.5,6.5]), markers(front), 4,
        { context:frontContext });
    }
    pick('rear', poses(26, 45, [0,-7,7,-14,14], [20,25,30,36]), playerAt([28.5,5.5,43.5]), markers(rear), 4,
      { context: [[6,0,45],[49,0,45],[6,8,45],[49,8,45],[42,10,39]].map(playerAt) });
    const [entry] = entries;
    const threshold = row.course.points.slice(0, 6);
    pick('entrance-threshold', threshold, playerAt([entry.at[0]+.5,2.65,entry.at[2]+.2]),
      markers([[25,2,1],[27,2,1],[25,3,1],[27,3,1],[26,1,1]]), 3);
    const cobbles = road.map(({ point: [x,y,z] }) => ({
      point:[x,y,z], sample:[x+.5,pavedRoadPosition(world,x,y+1,z).feet-.03,z+.5],
    }));
    const [rx, ry, rz] = row.branch.at(-1), pavingPose = [rx+.5, ry, rz+.5];
    const mid = cobbles[Math.floor(cobbles.length / 2)].sample;
    pick('paved-access', [pavingPose, ...threshold].filter(pose => Math.abs(pose[0]-mid[0])+Math.abs(pose[2]-mid[2])>2),
      mid, cobbles, 3);
    for (const kind of ['classroom', 'teacher-area', 'shared-study']) {
      const room = original.spaces.find(room => room.kind === kind), [x, y, z] = room.access;
      const distance = ([a, , c]) => Math.hypot(a - x, c - z);
      const vista = walk.filter(point => distance(point) >= 3 && distance(point) <= 7)
        .sort((a, b) => Math.abs(distance(a)-4) - Math.abs(distance(b)-4));
      pick(kind, vista.map(([a, b, c]) => playerAt([a+.5,b,c+.5])), playerAt([x+.5,y+1,z+.5]),
        room.footprint.map(([a,c]) => ({ point: at([a,y-1,c]), sample: playerAt([a+.5,y-.015,c+.5]) })),
        5, { room: at(room.access), clearTarget: true });
    }
    for (const feature of original.features) {
      const pos = at(feature.at), fixture = world.manual14Layer.get(pos);
      assert.equal(fixture.asset,feature.dependency);
      const box = fixture.shape.collisionBoxes.toSorted((a,b)=>volume(b)-volume(a))[0];
      const sample = pos.map((value, axis) => value + (box[axis]+box[axis+3])/2);
      const distance = ([x,,z]) => Math.hypot(x-feature.at[0], z-feature.at[2]);
      const vista = walk.filter(p => distance(p) >= 2.5 && distance(p) <= 6)
        .sort((a,b) => Math.abs(distance(a)-3) - Math.abs(distance(b)-3));
      pick(feature.kind, vista.map(([a,b,c])=>playerAt([a+.5,b,c+.5])), sample, [{ point: pos, sample }], 1);
    }
    return { geometry, doors, road, captures };
  });
  scopes.push({ identity: row.identity, plot: row.plot, placementSha256: row.placementSha256,
    pavingSha256: row.pavingSha256, installedProofSha256: sha(priorBytes), ...views });
}
function volume([x,y,z,a,b,c]) { return (a-x)*(b-y)*(c-z); }
const plan = { original: original.id, version, pairSha256: sha(nativeBytes), viewport, framebuffer, ...(southFront && { southFrontSupplement: true }), status: 'native camera positions and original scene readback verified', scopes };
const bytes = Buffer.from(JSON.stringify(plan) + '\n');
await writeFile(output, output.endsWith('.gz') ? gzipSync(bytes,{level:9}) : bytes, { flag: 'wx' });
console.log(JSON.stringify({ milliseconds: Math.round(performance.now()-started), planSha256: sha(bytes), scopes: scopes.map(({ identity,captures,geometry,doors,road }) =>
  ({ identity, geometry: geometry.length, doors: doors.length, road: road.length,
    captures: captures.map(({ id, attempted, visibleChecks }) => [id, attempted, visibleChecks]) })) },null,2));
