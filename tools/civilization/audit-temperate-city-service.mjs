import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { prepareCityServicePlacement, hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectCityService, openTownService } from './town-service-survey.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, ...options] = process.argv.slice(2);
const currentAlphaProfile = options[0] === '--current-alpha-profile';
const alphaProfile = currentAlphaProfile || options[0] === '--alpha-profile';
const args = alphaProfile ? options.slice(1) : options;
const templeStage = args[0]?.startsWith('--after-temple=') ? args.shift().slice('--after-temple='.length) : null;
const [roadStage, stageOutput, ...extra] = args;
const profile = currentAlphaProfile ? 'v45' : alphaProfile ? 'v43' : 'v41';
assert.ok(builder && roadStage && !extra.length && (templeStage === null || alphaProfile && templeStage),
  'Pass the pinned Builder, signed city road stage, and optional output. The Alpha profile also accepts --after-temple=PATH before the road stage');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/unified/placement.mjs')));
const evidenceRoot = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const readEvidence = async name => JSON.parse(await readFile(new URL('civ-' + profile + '-city-' + name + '-native.json', evidenceRoot), 'utf8'));
const { generator, site, district: { replay: { stage: street, witness } } } = await readEvidence('street');
const streetRecord = await readFile(roadStage, 'utf8');
assert.equal(createHash('sha256').update(streetRecord).digest('hex'), street.sha256);
const seed = Number(site.id.split(':')[2]);
const terrain = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const road = witness.connection.route;
let predecessorRecord = streetRecord, predecessorDigest = street.sha256;
const originalPlots = [...witness.buildings], retainedRoutes = [road];
if (templeStage) {
  const { service: temple } = await readEvidence('service');
  const { record, builds } = JSON.parse(await readFile(templeStage, 'utf8'));
  assert.equal(builds[0].blueprint.id, temple.id);
  assert.equal(createHash('sha256').update(record).digest('hex'), temple.replay.stage.sha256);
  predecessorRecord = record;
  predecessorDigest = temple.replay.stage.sha256;
  originalPlots.push(builds[0].candidate);
  retainedRoutes.push(...temple.connections.map(({ route }) => route));
}
const occupiedRoutes = new Set(retainedRoutes.flat().map(([x, , z]) => x + ',' + z));
const reservations = originalPlots.map(hearthPlotReservation);
const reserved = (x, z) => occupiedRoutes.has(x + ',' + z) || reservations.some(holds => holds(x, z));
const [x, y, z] = site.center;
const centers = templeStage ? [[x - 25, y, z - 37], [x + 4, y, z - 6], [x - 45, y, z + 47], [x - 107, y, z - 11],
  [x - 101, y, z + 49], [x - 137, y, z - 22], [x - 68, y, z - 96], [x - 102, y, z - 103]] :
  [[x - 75, y, z - 25], [x - 55, y, z - 48], [x - 88, y, z + 25],
  [x - 101, y, z + 5], [x - 91, y, z - 34], [x - 48, y, z + 58]];
const sources = [
  ['r2:jeweler:temperate:medium:01', '91e8b4e5945930be671f835b76ab354e1166730a0f987c24e0eed4f5ea737dd1'],
  ['r2:market-square:temperate:large:04', '069eccd89af991455fe0f6c986ef65eefa413645f45b0be46ab32a9138cfe915'],
  ['r2:temple:temperate:medium:03', '16259cb8eaec4bde7cd79514cdc84834598558cb212c953bc23463051d9aad72'],
];
const surveys = [];
let service;
const choices = templeStage ? [['r2:theater:temperate:small:02', '201dcda08cd99de5fe3d21953f574ddb9ffadcdc63abed2a5d05346de515aa4b']] :
  alphaProfile ? sources.slice(-1) : sources;
for (const [id, version] of choices) {
  const source = await openTownService({ builder, inherited, createPlacementContract }, id, version, 'city');
  const { candidate, connections, attempts, refusals } = connectCityService({ terrain, site, source, road, centers,
    isReserved: reserved, planBuildingPlacement, radius: 24, reserveApproaches: true, anchors: retainedRoutes.flat() });
  surveys.push({ id, version, attempts, refusals });
  if (!candidate) continue;
  let fixture;
  const replay = replayVillageExtension({ sourceFixture: { record: predecessorRecord }, expectedSourceSha256: predecessorDigest, seed, site,
    additions: [{ blueprint: source.blueprint, contract: source.contract, candidate, reserved, tradeApproach: true,
      expectedNavigation: source.expectedNavigation, links: connections }],
    planBuildingPlacement, traceTradeNavigation: source.traceTradeNavigation, preparePlot: prepareCityServicePlacement,
    extension: templeStage ? 'city-theater' : 'city-service', retainedRoutes, measureStage: true, captureStage: stage => { fixture = stage; } });
  service = { id, version, origin: candidate.plan.origin, turns: candidate.plan.turns,
    foundationCells: candidate.plan.foundationCells, approaches: candidate.approaches, connections, replay };
  if (stageOutput) await writeFile(stageOutput, JSON.stringify(fixture), { flag: 'wx' });
  break;
}
console.log(JSON.stringify({ builderHead, generator, site: site.id, roadStageSha256: street.sha256, surveys, service,
  ...(templeStage ? { templeStageSha256: predecessorDigest } : {}),
  productionAdmitted: false }, null, 2));
