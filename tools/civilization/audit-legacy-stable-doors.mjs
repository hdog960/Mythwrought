import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { review as historicCity } from '../../assets/civilization/seed42/review.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
const houseJambs = extra[0] === '--original-house-jambs';
assert.ok(builder && output && extra.length === Number(houseJambs),
  'Pass the pinned Builder checkout, output JSON path and optional --original-house-jambs');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const load = path => import(pathToFileURL(resolve(builder, path)));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key = cell => cell.join(',');
const [{ getInheritedStables }, pinnedDoors, inheritance] = await Promise.all([
  load('src/building-pool/roadmap-1b/legacy-import.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  readFile(resolve(builder, 'src/building-pool/roadmap-1b/legacy-inheritance.json'), 'utf8').then(JSON.parse),
]);
assert.equal(inheritance.originalPR, 121);
assert.equal(inheritance.originalHead, '88a9e410a0eda7cf961cb6b624241666eb3a48a1');

const originals = getInheritedStables();
assert.deepEqual(originals.map(row => row.id).toSorted(), inheritance.entries.map(row => row.legacyId).toSorted());
const stables = [];
for (const original of originals) {
  const sourceVersion = hash(original);
  const { blueprint } = await inherited.inspectPlacementSource(original.id, sourceVersion);
  assert.equal(inherited.get(original.id).sourceVersion, sourceVersion);
  assert.deepEqual(blueprint, original);
  assert.throws(() => pinnedDoors.buildHearthsDoorSuccessor(blueprint), /Unknown historical jamb material/);

  const overlay = buildHearthsDoorSuccessor(blueprint);
  assert.equal(overlay.original, blueprint);
  assert.equal(hash(blueprint), sourceVersion);
  const changed = overlay.staticPlacements.filter((cell, index) => cell !== blueprint.placements[index]);
  assert.equal(overlay.doors.length, 2);
  assert.equal(changed.length, 2);
  assert.deepEqual(changed, overlay.restoredJambs);
  const cells = new Map(blueprint.placements.map(cell => [key(cell.at), cell]));
  const bayPortals = blueprint.portals.filter(portal => portal.opening === 'open-stall-bay');
  assert.equal(bayPortals.length, 4);
  for (const { at: [x, y, z] } of bayPortals) {
    assert.ok(!cells.has(key([x, y, z])) && !cells.has(key([x, y + 1, z])));
    assert.ok(!overlay.doors.some(door => key(door.portalAt) === key([x, y, z])));
  }
  const tack = overlay.doors.find(door => door.to === 'tack-room');
  assert.ok(tack);
  const [jambX, jambY, jambZ] = tack.sourceStowedAt;
  const copied = cells.get(key([jambX, 2, jambZ]));
  assert.equal(jambY, 1);
  assert.deepEqual(changed.find(cell => key(cell.at) === key(tack.sourceStowedAt)),
    { ...copied, at: tack.sourceStowedAt });
  assert.equal(copied.asset, 'live:wood');
  assert.equal(cells.has(key([jambX, 3, jambZ])), false);

  const ambiguousAssets = new Set(overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack5:') &&
    cell.variant === undefined).map(cell => cell.asset));
  const unresolvedVariants = [];
  for (const asset of [...ambiguousAssets].sort()) {
    try {
      resolveManualFivePackAsset(asset);
    } catch (error) {
      assert.match(error.message, /variant/i);
      const authored = blueprint.placements.filter(cell => cell.asset === asset && cell.variant === undefined);
      unresolvedVariants.push({ asset, reason: error.message, placements: authored.length,
        uses: [...new Set(authored.map(cell => cell.purpose ?? cell.role))].sort() });
    }
  }
  assert.ok(unresolvedVariants.some(({ asset }) => asset === 'pack5:096'));
  assert.ok(unresolvedVariants.some(({ asset }) => asset === 'pack5:085'));
  stables.push({ id: original.id, title: original.title, sourceVersion, staticPlacements: blueprint.placements.length,
    hingedDoors: overlay.doors.map(({ id, portalAt, yaw, openOffset, sourceStowedAt }) =>
      ({ id, portalAt, yaw, openOffset, sourceStowedAt })),
    openBays: bayPortals.map(({ to, at }) => ({ to, at })), restoredTackJamb: copied, unresolvedVariants });
}

const controls = [];
for (const { canonicalId, sourceVersion } of historicCity.selection) {
  const url = new URL('../../assets/civilization/seed42/' + sourceVersion + '.json.gz', import.meta.url);
  const blueprint = JSON.parse(gunzipSync(await readFile(url)));
  if (!blueprint.placements?.some(cell => cell.role === 'door')) continue;
  const before = pinnedDoors.buildHearthsDoorSuccessor(blueprint);
  assert.deepEqual(buildHearthsDoorSuccessor(blueprint), before, canonicalId);
  controls.push({ canonicalId, sourceVersion, doors: before.doors.length });
}
assert.ok(controls.length > 0);

const disallowedBay = structuredClone(originals[0]);
const bay = disallowedBay.portals.find(portal => portal.opening === 'open-stall-bay');
disallowedBay.placements.push({ at: [...bay.at], asset: 'live:wood', role: 'partition' });
assert.throws(() => buildHearthsDoorSuccessor(disallowedBay), /Invalid original open stable bay/);
const disallowedJamb = structuredClone(originals[0]);
const tack = disallowedJamb.portals.find(portal => portal.to === 'tack-room');
const leaf = disallowedJamb.placements.find(cell => cell.role === 'door' &&
  cell.mount?.[0] === tack.at[0] && cell.mount?.[1] === tack.at[2]);
disallowedJamb.placements.find(cell => key(cell.at) === key([leaf.at[0], 2, leaf.at[2]])).role = 'furnishing';
assert.throws(() => buildHearthsDoorSuccessor(disallowedJamb), /Unknown historical jamb material/);

const houses = [];
if (houseJambs) {
  const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-builder-doorway-compatibility-inputs.json.gz', import.meta.url);
  const inputs = JSON.parse(gunzipSync(await readFile(archive)));
  assert.deepEqual([inputs.builderHead, inputs.builderTree], [builderHead, builderTree]);
  for (const { canonicalId, sourceVersion, reason } of inputs.results.filter(row => row.reason.startsWith('Unknown historical jamb'))) {
    const source = sources.get(canonicalId);
    assert.equal(source.version, sourceVersion);
    const { blueprint } = await readPinnedBlueprint(inherited, source);
    const stowed = reason.split(' ').at(-1);
    assert.throws(() => pinnedDoors.buildHearthsDoorSuccessor(blueprint), error => error.message === reason);
    const overlay = buildHearthsDoorSuccessor(blueprint);
    const placement = overlay.restoredJambs.find(row => key(row.at) === stowed);
    const [x, y, z] = placement.at;
    const middle = blueprint.placements.find(row => key(row.at) === key([x, y + 1, z]));
    const high = blueprint.placements.find(row => key(row.at) === key([x, 3, z]));
    assert.deepEqual(placement, { ...high, at: [x, y, z] });
    assert.ok(overlay.staticPlacements.includes(middle), 'The authored window or timber above the jamb must stay intact');
    const conflicting = structuredClone(blueprint);
    conflicting.placements.find(row => key(row.at) === key(middle.at)).orientation = 'east';
    assert.throws(() => buildHearthsDoorSuccessor(conflicting), error => error.message === reason);
    assert.equal(hash(blueprint), sourceVersion);
    houses.push({ canonicalId, sourceVersion, doors: overlay.doors.length,
      jamb: placement, retainedPlacement: middle, conflictingOrientationRefused: true });
  }
  assert.equal(houses.length, 4);
}

const result = { builderHead, builderTree, originalPR: inheritance.originalPR, originalHead: inheritance.originalHead,
  stables, controls, refusedOccupiedBay: true, refusedNonStructuralJamb: true, productionPlacements: 0,
  ...(houseJambs && { houses }) };
await writeFile(output, JSON.stringify(result, null, 2) + '\n');
console.log(stables.length + ' original stable door overlays, ' + controls.length + ' unchanged reviewed controls' +
  (houseJambs ? ', ' + houses.length + ' original house jambs' : ''));
