import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { BLOCK } from '../src/voxel.mjs';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { originalCragsteamBath as role } from '../src/civilization/original-cragsteam-bath.mjs';
import { originalScreeledgeBath } from '../src/civilization/original-screeledge-bath.mjs';
import { originalStoneveinBath } from '../src/civilization/original-stonevein-bath.mjs';
import { deriveCragsteamBathRoles } from '../tools/civilization/original-service-workday.mjs';
import { registeredBathFor, verifyReviewedRegisteredBath } from '../tools/civilization/reviewed-registered-bath-job.mjs';

// Exact original rebuilt from Builder adcdef73 src/building-pool/builder-6/session09-services.mjs blob 6bded8d0.
const version = '8426bb427d310fdd565fea0553b5c2782ce01690307cf1834fd63854893d0677';
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-24/cragsteam-bath-mountain-small-003/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = gunzipSync(await readFile(new URL(version + '.json.gz', evidence)));
const blueprint = JSON.parse(bytes);
const admissions = JSON.parse(gunzipSync(await readFile(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url)))).admissions;
const stock = JSON.parse(await readFile(new URL('stock-native-workday.json', evidence), 'utf8'));
const cells = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
const room = id => blueprint.rooms.find(candidate => candidate.id === id);
const inside = (at, id) => at.every((value, axis) => value >= room(id).min[axis] && value < room(id).max[axis]);
const origin = [4000, 20, -6000], plot = { canonicalId: role.canonicalId, sourceVersion: version, origin, turns: 0 };

// The mounted house as the runtime reads it: the source's own stone floor and solid shell, and its two native fixtures.
function worldFixture({ missingLinen = false, brokenFloor = null } = {}) {
  const local = (x, y, z) => [x - origin[0], y - origin[1], z - origin[2]];
  return {
    seed: 1518278573, base: { generationProfile: { generator: 'mythwrought-world-ascension-v120' } },
    get(x, y, z) {
      const key = local(x, y, z).join(',');
      if (key === brokenFloor) return 0;
      const cell = cells.get(key);
      if (!cell || cell.asset.startsWith('pack4:')) return 0;
      return BLOCK.STONE;
    },
    getPack2State: () => null,
    manual14Layer: { size: () => 0, get(at) {
      const cell = cells.get(local(...at).join(','));
      if (!cell?.asset.startsWith('pack4:') || missingLinen && cell.asset === 'pack4:057') return null;
      const { numericId, orientation } = resolveHearthCell(cell);
      return { numericId, orientation };
    } },
  };
}

test('the rebuilt original is the exact uncataloged Alpha source with its own linen room, bath and reception', () => {
  assert.equal(sha(bytes), version);
  assert.deepEqual([blueprint.id, blueprint.category, blueprint.biome, blueprint.size], [role.canonicalId, 'bathhouse', 'mountain', 'small']);
  assert.equal(blueprint.title, role.building);
  assert.deepEqual(alphaBuildingScope.originals.find(row => row[0] === role.canonicalId).slice(0, 3), [role.canonicalId, version, 'alpha']);
  assert.equal(admissions.some(row => row.canonicalId === role.canonicalId), false, 'Not yet cataloged');
  assert.deepEqual(stock.producer, { path: 'src/building-pool/builder-6/session09-services.mjs', blob: '6bded8d0a313d32af3313769544753b9fbfffbff' });
  assert.deepEqual([stock.dimensions, stock.entrances], [[52, 12, 49], [{ at: [22, 1, 4], facing: 'north', road: true }]]);
  assert.deepEqual(blueprint.rooms.map(r => r.id), ['arrival', 'warm', 'linen', 'bath', 'change']);
  assert.deepEqual(blueprint.portals.map(p => [p.from, p.to, p.passable]), [['outside', 'arrival', true], ['arrival', 'linen', true],
    ['arrival', 'bath', true], ['arrival', 'warm', true], ['warm', 'change', true]]);
  for (const fixture of role.fixtures) {
    const cell = cells.get(fixture.at.join(',')), resolved = resolveHearthCell(cell);
    assert.deepEqual([cell.role, cell.asset, cell.orientation], ['furnishing', fixture.asset, 'north']);
    assert.deepEqual([resolved.numericId, resolved.orientation, resolved.physical, resolved.sourcePack], [fixture.numericId, 0, true, 4]);
  }
  assert.ok(inside(role.fixtures[0].at, 'linen') && inside(role.fixtures[1].at, 'bath'));
});

test('the attendant route and visit are exactly the stock native workday, on the house\'s own clear stone floor', () => {
  const { workday } = stock;
  assert.deepEqual([workday.occupation, workday.visitor.room, workday.staff.room, workday.derivedFromOriginalRooms], ['bath-attendant', 'bath', 'linen', true]);
  assert.deepEqual(workday.verifiedMovementTicks, [1044, 1044]);
  assert.deepEqual(role.routeOffset, workday.route);
  assert.deepEqual(role.routeOffset, workday.nativeBinding.routeOffset);
  assert.deepEqual(role.publicCell, workday.visitor.cell);
  assert.deepEqual([role.extents, role.floor, role.turns, role.publicShift], [workday.nativeBinding.extents, BLOCK.STONE, 0, 0]);
  assert.equal(role.routeOffset.length, 33);
  assert.ok(inside(role.routeOffset[0].map(Math.floor), 'linen') && inside(role.publicCell, 'bath'));
  const walkable = new Set(blueprint.walkable.map(cell => cell.join(',')));
  for (const point of [...role.routeOffset.map(p => p.map(Math.floor)), role.publicCell]) {
    const [x, y, z] = point;
    assert.ok(walkable.has(point.join(',')) && !cells.has(point.join(',')) && !cells.has([x, y + 1, z].join(',')));
    assert.equal(cells.get([x, y - 1, z].join(','))?.asset, 'live:stone');
  }
  for (const [a, b] of role.routeOffset.slice(1).map((p, i) => [role.routeOffset[i], p]))
    assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]), 1, 'One cell per step');
  assert.ok(role.routeOffset.some(p => inside(p.map(Math.floor), 'arrival')), 'The attendant crosses the reception hall');
  assert.deepEqual(role.routeOffset.at(-1).map(Math.floor), [role.publicCell[0] + 1, 1, role.publicCell[2]], 'The station sits beside the visit');
});

test('the room rule names only this exact source and its own furnished rooms', () => {
  assert.deepEqual(deriveCragsteamBathRoles(blueprint), { visitor: 'bath', staff: 'linen', occupation: 'bath-attendant' });
  assert.equal(deriveCragsteamBathRoles({ ...blueprint, id: 'r1:bathhouse:mountain:small:001' }), undefined);
  assert.equal(deriveCragsteamBathRoles({ ...blueprint, placements: blueprint.placements.filter(c => c.asset !== 'pack4:057' || !inside(c.at, 'linen')) }), undefined);
  assert.equal(deriveCragsteamBathRoles({ ...blueprint, portals: blueprint.portals.filter(p => p.to !== 'bath') }), undefined);
  assert.equal(deriveCragsteamBathRoles({ ...blueprint, portals: blueprint.portals.map(p => p.to === 'linen' ? { ...p, passable: false } : p) }), undefined);
});

test('the Mountain Village owner opens the attendant on the mounted house and refuses drift', () => {
  const opened = inspectVillageWorkplaces(worldFixture(), [plot], [role]);
  assert.equal(opened.length, 1);
  assert.equal(opened[0].route.length, 33);
  assert.deepEqual(opened[0].route[0], [origin[0] + 11.5, origin[1] + 1, origin[2] + 18.5]);
  assert.deepEqual(opened[0].publicCell, [origin[0] + 37, origin[1] + 1, origin[2] + 13]);
  const refused = [];
  const refuse = (plots, world = worldFixture()) => inspectVillageWorkplaces(world, plots, [role], { onRefusal: r => refused.push(r.reason) });
  assert.deepEqual(refuse([{ ...plot, sourceVersion: version.slice(0, -1) + '0' }]), []);
  assert.deepEqual(refuse([{ ...plot, turns: 1 }]), []);
  assert.deepEqual(refuse([{ ...plot, canonicalId: originalScreeledgeBath.canonicalId }]), []);
  assert.deepEqual(refuse([plot], worldFixture({ missingLinen: true })), []);
  assert.deepEqual(refuse([plot], worldFixture({ brokenFloor: '20,0,18' })), []);
  assert.deepEqual(refused, ['source-or-worker', 'source-or-worker', 'source-or-worker', 'manual14-fixture', 'worker-floor']);
  assert.equal(inspectVillageWorkplaces(worldFixture(), [plot], [originalScreeledgeBath, originalStoneveinBath]).length, 0,
    'Neither existing Mountain attendant claims this house');
});

test('the reviewed bath intake knows the exact role and refuses a non-Village claim before reading evidence', async () => {
  assert.equal(registeredBathFor({ canonicalId: role.canonicalId, sourceVersion: version }), role);
  assert.equal(registeredBathFor({ canonicalId: role.canonicalId, sourceVersion: '0'.repeat(64) }), null);
  let reads = 0;
  const readArtifact = async () => { reads++; return Buffer.alloc(0); };
  const prefab = { evidence: { authoredRole: { artifactSha256: version } } };
  for (const entry of [{ ...plot, role: 'bath-attendant', biome: 'mountain', classes: ['town'] },
    { ...plot, role: 'bath-attendant', biome: 'snow', classes: ['village'] },
    { ...plot, role: 'publican', biome: 'mountain', classes: ['village'] }])
    await assert.rejects(verifyReviewedRegisteredBath({ entry, prefab, sites: [], readArtifact }));
  await assert.rejects(verifyReviewedRegisteredBath({ entry: { ...plot, role: 'bath-attendant', biome: 'mountain', classes: ['village'] },
    prefab, sites: [{ scope: { site: 'a' } }], readArtifact }), 'Two sites are the catalog gate');
  assert.equal(reads, 0);
});
