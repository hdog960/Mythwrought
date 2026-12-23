import assert from 'node:assert/strict';
import {housePositions} from '../../src/civilization/hearth-materializer.mjs';
import {certifiedResidentialTurns} from './prefab-intrinsic-reuse.mjs';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { locateSettlementHomes } from '../../src/civilization/settlement-home-template.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { resolvePack5BuilderAsset } from '../../src/pack5-integration/catalog.mjs';
import { PACK5_GPU_PAGE_BYTES, pack5TerrainVertices } from '../../src/pack5-integration/terrain-buffer.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Shared with pack-residential-family-production. World coordinates belong to the intrinsic fixture.
export function localResidentialRooms(result) {
  const toLocal = point => point.map((coordinate, axis) => coordinate - result.nativeOrigin[axis]);
  return result.rooms.map(home => ({ house: result.canonicalId, sourceVersion: result.sourceVersion,
    origin: [0, 0, 0], turns: result.turns, room: home.room, bed: toLocal(home.bed),
    bedVariant: home.bedVariant, bedRotation: home.bedRotation, route: home.route.map(toLocal) }));
}

export function residentialModule(rooms, overrides) {
  return 'export const templates = ' + JSON.stringify(rooms) + ';\n' +
    'export const fixtureOverlays = ' + JSON.stringify(overrides) + ';\n';
}

// Developer preflight only. Run before the browser with a verified native result and independently
// reviewed assignment digest. It never writes a module, registers a role or emits a site receipt.
export async function prepareResidentialReceiving({ blueprint, result, fixtureSha256, contractSha256, orientations = [0] }) {
  const { canonicalId: id, sourceVersion, placement, fixtureOverrides: assignments } = result;
  requireNewAlphaBuilding(result);
  const { templates, fixtureOverlays } = await import('../../assets/civilization/ordinary-desert-production/residential-receiving.mjs');
  const { fixtureOverlays: services } = await import('../../assets/civilization/ordinary-desert-production/service-receiving.mjs');
  assert.deepEqual([blueprint.id, blueprint.category, hash(blueprint), result.state, result.turns],
    [id, 'house', sourceVersion, 'native-compatible', 0]);
  assert.deepEqual([placement.canonicalId, placement.sourceVersion, hash(placement)], [id, sourceVersion, contractSha256]);
  assert.equal(hash(assignments), fixtureSha256, 'Changed fixture assignments');
  assert(!Object.hasOwn(services, id), 'Conflicting service fixture owner');
  // The producer indexes static placements after the authored door transformation.
  const { staticPlacements } = buildReviewedHearthOverlay(blueprint, sourceVersion, {}, buildHearthsDoorSuccessor);
  const seen = new Set();
  for (const [index, patch] of assignments) {
    const cell = staticPlacements[index];
    assert(Number.isSafeInteger(index) && cell && !seen.has(index) && cell.asset.startsWith('pack5:'));
    assert.deepEqual(Object.keys(patch), ['variant'], 'Only a reviewed variant can change');
    assert(cell.variant === undefined && typeof patch.variant === 'string' && patch.variant.length);
    seen.add(index);
  }
  assert.deepEqual(orientations,[...new Set(orientations)].sort());
  assert(orientations.includes(0));
  const variants=[result,...certifiedResidentialTurns(result)].filter(r=>orientations.includes(r.turns));
  assert.deepEqual(variants.map(r=>r.turns),orientations,'uncertified residential turn');
  assert(variants.every(r=>r.rooms.length===result.rooms.length),'different room count');
  const rooms = variants.flatMap(localResidentialRooms);
  assert(rooms.length && rooms.every(r => r.route.length > 1 && r.bedVariant));
  const prior = templates.filter(r => r.house === id);
  const fixture = assignments.length ? { sourceVersion, overrides: assignments } : undefined;
  if (prior.length || Object.hasOwn(fixtureOverlays, id)) {
    assert.deepEqual(prior, rooms, 'Existing home owner differs');
    assert.deepEqual(fixtureOverlays[id], fixture, 'Existing fixture owner differs');
  }
  const overrides = fixture ? { ...fixtureOverlays, [id]: fixture } : fixtureOverlays;
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion,
    { fixtureOverlays: { ...overrides, ...services } }, buildHearthsDoorSuccessor);
  assert.equal(overlay.doors.length, result.nativeAccess.doorPairsChecked);
  const checked = new Set();
  const blocks = overlay.staticPlacements.filter(p => p.asset.startsWith('pack5:')).map(p => {
    const rotation = ['north', 'east', 'south', 'west'].indexOf(p.orientation === 'none' ? 'north' : p.orientation);
    assert(rotation >= 0 && p.variant, 'Missing authored fixture variant or rotation');
    const key = JSON.stringify([p.asset, p.variant, rotation]);
    if (!checked.has(key)) {
      const { descriptor, mesh } = resolvePack5BuilderAsset(p.asset, p.variant);
      assert(pack5TerrainVertices(mesh(descriptor, { rotation })).byteLength <= PACK5_GPU_PAGE_BYTES);
      checked.add(key);
    }
    return [...p.at, p.asset, rotation, p.variant];
  });
  const blocksByTurn=Object.fromEntries(variants.map(({turns})=>{
    const {at}=housePositions({original:blueprint},{origin:[0,0,0],turns,entrances:[{facing:['north','east','south','west'][turns]}]});
    return [turns,blocks.map(b=>[...at(b.slice(0,3)),b[3],(b[4]+turns)%4,b[5]])];
  }));
  for (const r of rooms) assert(blocksByTurn[r.turns].some(b => b[3] === 'pack5:082' && b[4] === r.bedRotation &&
    b[5] === r.bedVariant && r.bed.every((v,i) => v === b[i])), 'Missing exact bed');
  const baseline = await readFile(new URL('../../assets/civilization/ordinary-desert-production/residential-receiving.mjs', import.meta.url));
  assert(baseline.equals(Buffer.from(residentialModule(templates, fixtureOverlays))), 'Non-canonical registry bytes');
  return { state: prior.length ? 'already-bound' : 'needs-owner-review',
    module: residentialModule(prior.length ? templates : [...templates, ...rooms], overrides),
    rooms, blocks, blocksByTurn, capacity:result.rooms.length, overlaySha256: hash(overlay), baseline, grantsAuthority: false };
}

// Compare the projected registry against the actual placement and paving banks before a costly launch.
// The caller opens the consecutive pair with the stock stage reader and binds the site and pose.
export function compareResidentialStage(receiving, stage) {
  const [plot] = stage.plots;
  assert.equal(stage.plots.length, 1);
  const blocks=receiving.blocksByTurn?.[plot.turns] ?? (plot.turns===0?receiving.blocks:null);
  assert(blocks,'uncertified receiving turn');
  const rooms = locateSettlementHomes(stage.site, stage.plots, receiving.rooms);
  assert(rooms.length && rooms.length === (receiving.capacity??receiving.rooms.length), 'Foreign or missing home');
  const at = point => point.map((x, i) => x + plot.origin[i]);
  const expected = blocks.map(row => [...at(row.slice(0, 3)), ...row.slice(3)]);
  const actual = JSON.parse(stage.staged.pack5[0]).entries;
  // Restrict this fast comparison to a fresh Pack 5 bank. A retained parcel needs its own delta proof.
  assert(stage.before.pack5[0] === null || stage.road, 'Pre-existing Pack 5 data');
  assert.equal(actual.length, expected.length, 'Unexpected Pack 5 anchors');
  const asMap = rows => new Map(rows.map(row => [row.slice(0,3).join(','),row]));
  const cells = asMap(actual);
  assert.equal(cells.size, actual.length, 'Duplicate Pack 5 anchor');
  assert.equal(asMap(expected).size, expected.length, 'Duplicate authored anchor');
  for (const row of expected) assert.deepEqual(cells.get(row.slice(0,3).join(',')), row, 'Pack 5 receiving mismatch');
  return { rooms, matched: expected.length, placementsSha256: hash(expected) };
}

// Pin the external scope and decoded plot independently of the pair before accepting a comparison.
// No stage or grade is created here. The authenticated site and installed qualification remain separate.
export function compareResidentialPair(receiving, { placement, paving, planBytes }, { scope, plot, beforeSha256 }) {
  assert(consecutiveVillageRoadStages(placement, paving, scope), 'Missing consecutive placement and paving');
  const a = openVillagePlacementStage(placement, scope).stage;
  const b = openVillagePlacementStage(paving, scope).stage;
  const plan = JSON.parse(planBytes);
  assert.equal(plan.kind, 'mythwrought.settlement-prestige.v1');
  assert.deepEqual(plan.scope, scope);
  assert.deepEqual([hash(a.before), plan.beforeSha256], [beforeSha256, beforeSha256]);
  assert.deepEqual([a.plots, b.plots, [{ ...plan.original, ...plan.pose }]], [[plot], [plot], [plot]]);
  assert(b.road.length);
  assert.deepEqual(b.road, plan.road.cells);
  const check = compareResidentialStage(receiving, a);
  assert.deepEqual(check, compareResidentialStage(receiving, b));
  return check;
}
