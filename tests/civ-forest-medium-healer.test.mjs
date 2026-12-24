import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ordinaryVillageHealerFor, villageHealerWorkday } from '../src/civilization/ordinary-village-healer.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
// Builder adcdef73 roadmap-4b/m2-distinctive.mjs blob 4a3bddd0, 30x12x27.
const plot = { canonicalId: 'r4:healers-house:enchanted-forest:medium:01',
  sourceVersion: 'ef9d4e79e815498d403315a89b28dd82b1606d8c7e02730fbe803556c5be64bf', turns: 0 };
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const blueprint = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/healers-house-enchanted-forest-medium-01/' +
  plot.sourceVersion + '.json', import.meta.url)));

test('Forest medium healer 01 is bound to its exact version and its own registry', () => {
  const source = ordinaryVillageHealerFor(plot);
  assert.equal(source?.biome, 'enchanted-forest');
  assert.equal(source.placementContractSha256, 'ebbeb6f58d867bb292f1789975c2d262c489f7325777420dddea01b3d398ac4c');
  assert.equal(ordinaryVillageHealerFor({ ...plot, sourceVersion: '8de55114a4afef2cc17798c5f7f7c455658cc132a36c745b930c223b37db2f0c' }) ?? null, null);
  const workday = villageHealerWorkday(source);
  assert.equal(workday.registryGeneration, 'civ-enchanted-forest-village-healer-enchanted-forest-medium-healers-house-01');
  assert.deepEqual(workday.fixtures, []);
  assert.deepEqual(workday.publicCell, [8, 2, 18]);
});

test('Forest medium healer 01 route walks the authored floor from waiting room to treatment room', () => {
  assert.equal(sha(blueprint), plot.sourceVersion);
  assert.equal(sha(originalInstitutionPlacement(blueprint, plot.sourceVersion).placement), '540e53dbdad5dd507fec662c4824be945b59577e762e9c20c4a7c219e56ae42c');
  const { station } = ordinaryVillageHealerFor(plot);
  const access = id => blueprint.spaces.find(space => space.id === id).access;
  const cell = point => point.map(Math.floor);
  assert.deepEqual([cell(station.course[0]), cell(station.course.at(-1))], [access('waiting-0'), access('treatment-1')]);
  const walk = new Set(blueprint.navigation.filter(n => n.mode === 'walk').map(n => n.at.join(',')));
  assert(station.course.every(point => walk.has(cell(point).join(','))));
  assert(station.course.slice(1).every((point, i) => Math.abs(point[0] - station.course[i][0]) + Math.abs(point[2] - station.course[i][2]) === 1));
  const floor = new Map(originalInstitutionPlacement(blueprint, plot.sourceVersion).overlay.staticPlacements
    .filter(c => c.role === 'floor' && c.at[1] === 1).map(c => [c.at[0] + ',' + c.at[2], c.asset]));
  assert(station.course.every(point => floor.get(cell(point)[0] + ',' + cell(point)[2]) === 'live:wood'));
  assert.equal(station.floor, 4);
  assert(!blueprint.openings.some(o => o.kind !== 'window' && station.course.some(p => cell(p).join(',') === o.at.join(','))));
});
