import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { readCinnabarWorkday } from '../../src/civilization/cinnabar-citizen.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference,
  villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [stagePath, streetPath, ledgerPath] = process.argv.slice(2);
assert.ok(stagePath && streetPath && ledgerPath && process.argv.length === 5,
  'Pass the signed city stage, original street approaches and verified Saffroncup ledger report.');
async function readRecord(path) {
  const bytes = await readFile(path);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}
const [{ placement, paved }, streets, ledger] = await Promise.all([stagePath, streetPath, ledgerPath].map(readRecord));
const scope = villagePlacementStageScope(placement);
const sha = value => createHash('sha256').update(value).digest('hex');
const placementSha256 = sha(placement), pavedStageSha256 = sha(paved);
for (const record of [streets, ledger]) {
  assert.deepEqual(record.scope, scope);
  assert.equal(record.placementSha256, placementSha256);
  assert.equal(record.pavedStageSha256, pavedStageSha256);
}
const tavern = 'r1:tavern:desert:medium:001', house = 'r1:house:desert:large:017';
const bathhouse = 'r1:bathhouse:desert:large:001', market = 'r2:market-square:desert:medium:04';
const segment = (from, to) => streets.routes.find(link => link.from === from && link.to === to).positions;
const roadSections = [segment(house, tavern).toReversed(), segment(house, bathhouse),
  segment(market, bathhouse).toReversed()];
for (let index = 1; index < roadSections.length; index++)
  assert.deepEqual(roadSections[index - 1].at(-1), roadSections[index][0]);
const road = roadSections.flatMap((positions, index) => index ? positions.slice(1) : positions);
const marketApproach = streets.approaches.find(({ canonicalId }) => canonicalId === market);
assert.deepEqual(road.at(-1), marketApproach.positions.at(-1));

const { stage } = openVillagePlacementStage(placement, scope);
const reference = villagePlacementReceiptReference(scope, placementSha256);
const cinnabar = readCinnabarWorkday({ claim: scope.site, request: { source: 'civ:placement', evidence: reference },
  outcome: JSON.stringify({ reference, placements: stage.plots }) });
assert.equal(cinnabar?.plot.sourceVersion, marketApproach.sourceVersion);
const { home, homeApproach, street, tavernApproach } = ledger.sections;
const tavernExit = ledger.route.slice(home + homeApproach + street, home + homeApproach + street + tavernApproach).toReversed();
const publicRoute = ledger.serviceCounter.authoredPublicRoute.waypoints.toReversed();
const [ex, ey, ez] = marketApproach.entrance.at;
const [ax, ay, az] = cinnabar.course[0];
assert.equal(ey, ay);
assert.ok(az < ez && Math.abs(ax - ex - .5) <= 1);
// The original open panel occupies the center of the full-body route.
const marketDoorOffset = -.125;
const marketAisle = Array.from({ length: ez - Math.floor(az) + 1 }, (_, index) =>
  [ex + .5 + (index < 2 ? marketDoorOffset : 0), ey, ez + .5 - index]);
const toPlayerPoint = ([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 });

const result = await inspectSavedVillageStage(paved, world => {
  function surface([x, y, z]) {
    return world.get(x, y - 1, z) === VILLAGE_ROAD_PAVING_ID ? pavedRoadPosition(world, x, y, z) : { x, feet: y, z };
  }
  const marketDoor = world.getPack2State(ex, ey, ez);
  assert.equal(marketDoor?.open, true);
  assert.equal(world.getPack2State(ex, ey + 1, ez)?.open, true);
  const marketExterior = marketApproach.positions.toReversed().slice(1).map(surface);
  const nearDoor = marketExterior.at(-1);
  marketExterior[marketExterior.length - 1] = { ...nearDoor, x: nearDoor.x + marketDoorOffset };
  const section = {
    tavern: [...publicRoute, ...tavernExit].map(toPlayerPoint),
    street: road.map(surface),
    market: [...marketExterior, ...[...marketAisle, ...cinnabar.course].map(toPlayerPoint)],
  };
  const raw = Object.values(section).flat();
  const route = raw.filter(({ x, feet, z }, index) => {
    const prior = raw[index - 1];
    return !prior || x !== prior.x || feet !== prior.feet || z !== prior.z;
  });
  const forward = traverseRetainedDescent(world, route);
  const reverse = traverseRetainedDescent(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { positions: route.length, forward, reverse, route,
    marketDoor: { at: marketApproach.entrance.at, xOffset: marketDoorOffset, state: marketDoor },
    sections: Object.fromEntries(Object.entries(section).map(([name, points]) => [name, points.length])) };
});
console.log(JSON.stringify({ scope, placementSha256, pavedStageSha256,
  buildings: [tavern, house, bathhouse, market], ...result }, null, 2));
