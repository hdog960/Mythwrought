import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { bankApproachLength, bankSource, prepareBankDoors, readBankDoors } from '../src/civilization/bank-source.mjs';
import { bankClerkSources, inspectBankClerk } from '../src/civilization/original-bank.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { draftVillagePlacementStorage } from '../src/civilization/placement-save-repair.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';

for (const row of bankClerkSources) test(row.canonicalId + ' reserves two exact north approaches without broadening other plots', async () => {
  assert(allowsNewAlphaBuilding(row));
  const contract = { ...row, dimensions: row.contractDimensions, orientations: [0], setbacks: 1 };
  assert.equal(bankSource(contract), row);
  assert.equal(bankApproachLength(contract, 5), 9);
  assert.equal(bankApproachLength(contract, 12), 12);
  for (const change of [{ sourceVersion: '0'.repeat(64) }, { canonicalId: 'r2:bank:temperate:small:01' },
    { entrances: row.entrances.slice(1) }, { orientations: [1] }, { dimensions: [1, 1, 1] }, { setbacks: 0 }])
    assert.equal(bankApproachLength({ ...contract, ...change }, 5), 5);
  const plot = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, turns: 0 };
  const foreign = { category: 'bank', id: row.canonicalId };
  assert.equal(await prepareBankDoors(foreign, plot), false);
  assert.throws(() => readBankDoors(foreign, plot), /Unverified bank/);
  assert.equal(inspectBankClerk({}, foreign, { ...plot, turns: 1 }), null);
  assert.equal(inspectBankClerk({}, foreign, { ...plot, sourceVersion: '0'.repeat(64) }), null);
});

// The private, one-site evidence is delivered separately from the runtime patch.
if (process.env.BANK_PROOF) test('cold paving and both sides of the exact original desk survive intact', async () => {
  const read = name => JSON.parse(readFileSync(resolve(process.env.BANK_PROOF, name)));
  const blueprint = read('original.json'), report = read('native-report.json'), pair = read('native-pair.json');
  const hash = input => createHash('sha256').update(input).digest('hex');
  const scope = villagePlacementStageScope(pair.placement);
  assert(consecutiveVillageRoadStages(pair.placement, pair.paving, scope));
  const paved = openVillagePlacementStage(pair.paving, scope).stage, [plot] = paved.plots;
  const source = bankSource(plot), result = report.results.find(r => r.canonicalId === plot.canonicalId);
  assert.equal(hash(JSON.stringify(blueprint)), source.sourceVersion);
  assert.equal(result.sourceVersion, source.sourceVersion);
  assert.equal(result.accepted.stageSha256, hash(pair.placement));
  assert.equal(result.accepted.pavedStageSha256, hash(pair.paving));
  assert.equal(result.accepted.publicApproachCourse.contractSha256, source.placementSha256);
  assert.equal(report.site.id, scope.site);
  assert.equal(report.saveUnchanged, true);
  assert.equal(report.productionQualified, false);
  assert.equal(await prepareBankDoors(blueprint, plot), true);
  const doors = readBankDoors(blueprint, plot);
  assert.equal(doors.length, 8);
  assert.equal(doors.filter(d => d.external).length, 2);
  const storage = draftVillagePlacementStorage(scope.seed, paved.staged);
  const { source: opened, world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(opened, 'primary');
  mountSettlementConstruction(world, storage, { allowCompactPack1: true, includePack3: true });
  const roads = paved.road.map(r => r.at.join(','));
  const current = () => inspectBankClerk(world, blueprint, plot, scope, roads);
  const work = current();
  const { outbound, returning, ...expected } = result.accepted.interiors.clerk;
  assert(outbound.ok && returning.ok && outbound.grounded && returning.grounded);
  assert.deepEqual(work, expected);
  assert.equal(work.publicCourses.length, 2);
  assert.equal(work.fixtures.filter(x => x.pack2 && x.open).length, 16);
  assert.equal(work.fixtures.find(x => x.pack5)?.variant, 'ledger-service');
  assert.deepEqual(work.customerRoute[0].map(Math.floor), work.records);
  assert.deepEqual(work.customerRoute.at(-1).map(Math.floor), work.council);
  assert.equal(inspectBankClerk(world, blueprint, plot, scope, []), null);
  const ledger = work.fixtures.find(x => x.pack5);
  const original = world.pack5Layer.cell.bind(world.pack5Layer);
  const changed = Object.create(world);
  const layer = Object.create(world.pack5Layer);
  Object.defineProperty(layer, 'cell', { value: p => p.join() === ledger.at.join() ? null : original(p) });
  Object.defineProperty(changed, 'pack5Layer', { value: layer });
  assert.equal(inspectBankClerk(changed, blueprint, plot, scope, roads), null);
  blueprint.openings[0].x++;
  assert.throws(() => readBankDoors(blueprint, plot), /Unverified bank/);
  assert.equal(await prepareBankDoors(blueprint, plot), false);
});
