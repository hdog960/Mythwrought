import { bankLanternSupport } from '../src/civilization/bank-lantern-support.mjs';
import { BLOCK } from '../src/voxel.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { bankApproachLength, bankSource, expandedLedgerBank, prepareBankDoors, readBankDoors, stoneledgerBank } from '../src/civilization/bank-source.mjs';
import { needsDistantBankWorkday, ledgerSource } from '../src/civilization/ordinary-ledger-clerk.mjs';
import { bankClerkSources, inspectBankClerk } from '../src/civilization/original-bank.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { originalTradeManual14Cells } from '../tools/civilization/audit-original-trade-section-phases.mjs';
import { orientedTradeShape, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { verifyManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { authorizeOrdinaryInstitutionHill } from '../src/civilization/ordinary-theater-hill.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, openVillagePlacementStage, villagePlacementStageScope,
  villagePlacementIncludesPack3, villagePlacementIncludesConstructionFence } from '../src/civilization/placement-stage.mjs';

for (const row of bankClerkSources) test(row.canonicalId + ' reserves its exact original approaches without broadening other plots', async () => {
  assert(allowsNewAlphaBuilding(row));
  const contract = { ...row, dimensions: row.contractDimensions, orientations: [0], setbacks: 1 };
  assert.equal(bankSource(contract), row);
  assert.equal(Boolean(expandedLedgerBank(contract)), row.paths ? row.manualCells > 2048 : row.size === 'large' || row.canonicalId === 'r2:bank:mountain:medium:01');
  assert(!expandedLedgerBank({ ...contract, sourceVersion: '0'.repeat(64) }));
  assert.equal(Boolean(stoneledgerBank(contract)), row.canonicalId === 'r2:bank:mountain:medium:01');
  assert(!stoneledgerBank({ ...contract, sourceVersion: '0'.repeat(64) }));
  assert.equal(await authorizeOrdinaryInstitutionHill({classification: 'village', biome: row.biome},
    { id: row.canonicalId, category: 'bank', biome: row.biome }, contract), null);
  assert.equal(bankApproachLength(contract, 5), Math.max(5, row.audit === 'C40' ? 10 : row.entrances[0].at[2] + 4));
  assert.equal(bankApproachLength(contract, 12), 12);
  for (const change of [{ sourceVersion: '0'.repeat(64) }, { canonicalId: 'r2:bank:temperate:small:99' },
    { entrances: row.entrances.slice(1) }, { orientations: [1] }, { dimensions: [1, 1, 1] }, { setbacks: 0 }])
    assert.equal(bankApproachLength({ ...contract, ...change }, 5), 5);
  const plot = { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, turns: 0 };
  const foreign = { category: 'bank', id: row.canonicalId };
  assert.equal(await prepareBankDoors(foreign, plot), false);
  assert.throws(() => readBankDoors(foreign, plot), /Unverified bank/);
  assert.equal(inspectBankClerk({}, foreign, { ...plot, turns: 1 }), null);
  assert.equal(inspectBankClerk({}, foreign, { ...plot, sourceVersion: '0'.repeat(64) }), null);
});

test('only a large bank route outside a waiting customer’s loaded surface needs the distant clock', () => {
  const bank = { category: 'bank', size: 'large' };
  const course = { records: [0, 1, 0], council: [31, 1, 0], route: [[0.5, 1, 0.5], [47.5, 1, 0.5]] };
  assert.equal(needsDistantBankWorkday(bank, course), false);
  course.route.push([48.5, 1, 0.5]);
  assert.equal(needsDistantBankWorkday(bank, course), true);
  assert.equal(needsDistantBankWorkday({ ...bank, size: 'medium' }, course), false);
  assert.equal(needsDistantBankWorkday({ ...bank, category: 'guildhall' }, course), false);
});

// The private, one-site evidence is delivered separately from the runtime patch.
if (process.env.BANK_PROOF) test('cold paving and both sides of the exact original desk survive intact', async () => {
  const read = name => JSON.parse(readFileSync(resolve(process.env.BANK_PROOF, name)));
  const blueprint = read('original.json'), report = read('native-report.json'), pair = read('native-pair.json');
  const hash = input => createHash('sha256').update(input).digest('hex');
  const scope = villagePlacementStageScope(pair.placement);
  assert(consecutiveVillageRoadStages(pair.placement, pair.paving, scope));
  const paved = openVillagePlacementStage(pair.paving, scope).stage, [plot] = paved.plots;
  // Shared road snapshots must retain their authenticated construction owners.
  for (const [key, includes] of [['pack3', villagePlacementIncludesPack3],
    ['constructionFence', villagePlacementIncludesConstructionFence]]) {
    assert.equal(includes(pair.paving), Object.hasOwn(paved.before, key));
    if (JSON.parse(pair.paving).version === 13) {
      const damaged = { ...JSON.parse(pair.paving), raw: 'tampered' };
      assert.equal(includes(JSON.stringify(damaged)), false);
    }
  }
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
  if (source.paths) {
    const original = blueprint.openings.filter(o => o.doorSymbol === 'pack2:020');
    assert.deepEqual(doors, original.map(o => ({ at: [o.x, o.y, o.z], facing: 'north', external: true })));
    assert.equal(source.entrances.length, blueprint.openings.filter(o => o.type === 'entrance').length);
    assert.equal(source.manualCells, originalTradeManual14Cells(blueprint).length);
  } else {
    assert.equal(doors.length, source.audit ? 2 : 8);
    assert.equal(doors.filter(d => d.external).length, 2);
  }
  if (source.audit === 'C40') {
    assert.deepEqual(doors.map(d => [d.at, d.facing]), [[[24, 2, 65], 'north'], [[25, 2, 65], 'south']]);
    assert.deepEqual(source.entrances.map(e => e.facing), ['south', 'south']);
  }
  const world = await inspectSavedVillageStage(pair.paving, world => world, { allowCompactPack1: true });
  if (expandedLedgerBank(plot)) {
    const placed = openVillagePlacementStage(pair.placement, scope).stage;
    assert(paved.staged.constructionFence[0]);
    assert.deepEqual(paved.staged.manual14, placed.staged.manual14);
    assert.deepEqual(paved.staged.constructionFence, placed.staged.constructionFence);
    const [current, previous] = await Promise.all(paved.staged.manual14.map(raw => verifyManual14ExpandedDocument(raw, scope)));
    assert.deepEqual([current.revision, previous.revision, current.count, previous.count], [1, 0, source.manualCells ?? (stoneledgerBank(plot) ? 3031 : source.audit === 'C40' ? 2418 : 3126), 0]);
    // Re-encoding must retain each marker, journal, road cell and unchanged owner.
    assert.equal(encodeVillagePlacementStage({ ...paved, plans: paved.plots }), pair.paving);
    if (JSON.parse(pair.paving).version === 14) {
      const changed = [
        s => s.packed.before.pack2[1].raw = null,
        s => s.packed.staged.pack2[1].seed++,
        s => s.packed.staged.pack2[1].checksum = 'bad',
        s => s.packed.before.pack2[1].extra = true,
        s => s.constructionFence = false,
        s => s.sharedBanks.push('pack2'),
      ];
      for (const change of changed) {
        const body = JSON.parse(JSON.parse(pair.paving).raw);
        change(body);
        const raw = JSON.stringify(body);
        const bad = JSON.stringify({ version: 14, raw, checksum: saveFingerprint(raw) });
        assert(!openVillagePlacementStage(bad, scope).stage);
        assert(!villagePlacementIncludesConstructionFence(bad));
        assert(!villagePlacementIncludesPack3(bad));
      }
    }
    const at = tradePlacementTransform(blueprint, plot), cells = originalTradeManual14Cells(blueprint);
    assert.equal(current.count, cells.length);
    for (const cell of cells) {
      const shape = orientedTradeShape(cell.asset, cell.orientation ?? 0, plot.turns, cell.variant);
      const actual = world.manual14Layer.get(at(cell.at));
      assert.deepEqual([actual.asset, actual.numericId, actual.orientation, actual.variant],
        [cell.asset, shape.numericId, shape.orientation, shape.variant ?? null]);
    }
    await assert.rejects(verifyManual14ExpandedDocument(current.raw.slice(0, -1), scope));
    await assert.rejects(verifyManual14ExpandedDocument(current.raw, { ...scope, seed: scope.seed + 1 }));
  }
  const roads = paved.road.map(r => r.at.join(','));
  const current = () => inspectBankClerk(world, blueprint, plot, scope, roads);
  const work = current();
  const { outbound, returning, ...expected } = result.accepted.interiors.clerk;
  assert(outbound.ok && returning.ok && outbound.grounded && returning.grounded);
  assert.deepEqual(work, expected);
  if (source.audit === 'C39-Ironquill') assert(needsDistantBankWorkday(ledgerSource(plot), work));
  assert.equal(work.publicCourses.length, source.entrances.length);
  if (source.canonicalId === 'r2:bank:enchanted-forest:small:02') {
    const { verifyPavedVillageConnections } = await import('../src/civilization/village-connection.mjs');
    const { courses, network } = result.accepted.institutionRoad;
    assert.equal(courses.length, 18);
    assert.equal(work.publicCourses.length, 18);
    assert(verifyPavedVillageConnections(world, network).ok);
    const faces = ['north', 'west', 'east', 'south'];
    assert.deepEqual(faces.map(f => source.entrances.filter(e => e.facing === f).length), [8,4,4,2]);
    const [x,,z] = plot.origin;
    for (const offSide of [
      ([a,,b]) => b >= z, ([a,,b]) => a >= x,
      ([a,,b]) => a < x + 44, ([a,,b]) => b < z + 46,
    ]) {
      const retained = roads.filter(r => offSide(r.split(',').map(Number)));
      assert(retained.length < roads.length);
      assert.equal(inspectBankClerk(world, blueprint, plot, scope, retained), null);
    }
  }
  if (source.paths) {
    const at = tradePlacementTransform(blueprint, plot);
    const support = bankLanternSupport(blueprint, plot);
    const wood = at(support.at), lamp = at(support.lantern);
    assert.equal(world.get(...wood), BLOCK.WOOD);
    assert.equal(world.manual14Layer.get(lamp)?.numericId, 165);
    const missingWood = Object.create(world, { get: { value: (...p) =>
      p.join() === wood.join() ? BLOCK.AIR : world.get(...p) } });
    assert.equal(inspectBankClerk(missingWood, blueprint, plot, scope, roads), null);
    for (const key of ['teller', 'desk']) {
      const [x,z] = source.paths[key];
      const pos = at([x,2,z]);
      const fixture = work.fixtures.find(f => f.at.join() === pos.join());
      assert.equal(fixture.variant, key === 'teller' ? 'ledger-service' : 'cartographers-oak-desk');
      const i = key === 'teller' ? 0 : -1;
      assert.deepEqual(work.route.at(i).map(Math.floor), at([x,2,z-1]));
      assert.deepEqual(work.customerRoute.at(i).map(Math.floor), at([x,2,z+1]));
    }
    const gate = work.fixtures.find(f => f.variant === 'citadel-ironbound-leaves' &&
      blueprint.openings.some(o => o.doorSymbol === 'pack5:094' && at([o.x,o.y,o.z]).join() === f.at.join()));
    assert(gate);
    for (const d of [0,1]) {
      const cell = gate.at.slice();
      cell[gate.orientation === 0 ? 0 : 2] += d;
      const mask = Object.create(world.pack5Layer, { cell: { value: p =>
        p.join() === cell.join() ? null : world.pack5Layer.cell(p) } });
      const changed = Object.create(world, { pack5Layer: { value: mask } });
      assert.equal(inspectBankClerk(changed, blueprint, plot, scope, roads), null);
    }
  }
  assert.equal(work.fixtures.filter(x => x.pack2 && x.open).length, 2 * doors.length);
  if (source.audit) {
    const counters = work.fixtures.filter(x => x.variant === 'ledger-service');
    assert.equal(counters.length, source.audit === 'C39' ? 1 : 2);
    assert.equal(work.fixtures.filter(x => x.variant === 'cartographers-oak-desk').length,
      ['EN29', 'EN31'].includes(source.audit) ? 1 : 0);
    assert.equal(work.fixtures.filter(x => x.variant === 'curio-arcade').length,
      ({ A29: 1, C39: 2, 'C39-Ironquill': 3, C40: 4 })[source.audit] ?? 0);
    assert.equal(work.fixtures.length,
      ({ EN25: 58, EN29: 42, EN31: 42, A29: 69, C39: 51, 'C39-Ironquill': 79, C40: 64 })[source.audit] + 2 * doors.length);
    for (const counter of counters) {
      const layer = Object.create(world.pack5Layer);
      const cell = world.pack5Layer.cell.bind(world.pack5Layer);
      Object.defineProperty(layer, 'cell', { value: p => p.join() === counter.at.join() ? null : cell(p) });
      const damaged = Object.create(world, { pack5Layer: { value: layer } });
      assert.equal(inspectBankClerk(damaged, blueprint, plot, scope, roads), null);
    }
  }
  assert.equal(work.fixtures.find(x => x.pack5 === 'pack5:086')?.variant, 'ledger-service');
  assert.deepEqual(work.customerRoute[0].map(Math.floor), work.records);
  assert.deepEqual(work.customerRoute.at(-1).map(Math.floor), work.council);
  assert.equal(inspectBankClerk(world, blueprint, plot, scope, []), null);
  const ledger = work.fixtures.find(x => x.pack5 === 'pack5:086');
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
