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
const alphaProfile = options[0] === '--alpha-profile';
const [roadStage, stageOutput, ...extra] = alphaProfile ? options.slice(1) : options;
const profile = alphaProfile ? 'v43' : 'v41';
assert.ok(builder && roadStage && !extra.length, 'Pass the pinned Builder, signed city road stage, and optional output');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder,
  'src/building-pool/unified/placement.mjs')));
const { generator, site, district: { replay: { stage: street, witness } } } = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/civ-' + profile + '-city-street-native.json', import.meta.url), 'utf8'));
const record = await readFile(roadStage, 'utf8');
assert.equal(createHash('sha256').update(record).digest('hex'), street.sha256);
const seed = Number(site.id.split(':')[2]);
const terrain = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const road = witness.connection.route;
const occupiedRoad = new Set(road.map(([x, , z]) => x + ',' + z));
const houseReservations = witness.buildings.map(hearthPlotReservation);
const reserved = (x, z) => occupiedRoad.has(x + ',' + z) || houseReservations.some(holds => holds(x, z));
const [x, y, z] = site.center;
const centers = [[x - 75, y, z - 25], [x - 55, y, z - 48], [x - 88, y, z + 25],
  [x - 101, y, z + 5], [x - 91, y, z - 34], [x - 48, y, z + 58]];
const sources = [
  ['r2:jeweler:temperate:medium:01', '91e8b4e5945930be671f835b76ab354e1166730a0f987c24e0eed4f5ea737dd1'],
  ['r2:market-square:temperate:large:04', '069eccd89af991455fe0f6c986ef65eefa413645f45b0be46ab32a9138cfe915'],
  ['r2:temple:temperate:medium:03', '16259cb8eaec4bde7cd79514cdc84834598558cb212c953bc23463051d9aad72'],
];
const surveys = [];
let service;
for (const [id, version] of alphaProfile ? sources.slice(-1) : sources) {
  const source = await openTownService({ builder, inherited, createPlacementContract }, id, version, 'city');
  const { candidate, connections, attempts, refusals } = connectCityService({ terrain, site, source, road, centers,
    isReserved: reserved, planBuildingPlacement, radius: 24, reserveApproaches: true });
  surveys.push({ id, version, attempts, refusals });
  if (!candidate) continue;
  let fixture;
  const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: street.sha256, seed, site,
    additions: [{ blueprint: source.blueprint, contract: source.contract, candidate, reserved, tradeApproach: true,
      expectedNavigation: source.expectedNavigation, links: connections }],
    planBuildingPlacement, traceTradeNavigation: source.traceTradeNavigation, preparePlot: prepareCityServicePlacement,
    extension: 'city-service', retainedRoutes: [road], measureStage: true, captureStage: stage => { fixture = stage; } });
  service = { id, version, origin: candidate.plan.origin, turns: candidate.plan.turns,
    foundationCells: candidate.plan.foundationCells, approaches: candidate.approaches, connections, replay };
  if (stageOutput) await writeFile(stageOutput, JSON.stringify(fixture), { flag: 'wx' });
  break;
}
console.log(JSON.stringify({ builderHead, generator, site: site.id, roadStageSha256: street.sha256, surveys, service,
  productionAdmitted: false }, null, 2));
