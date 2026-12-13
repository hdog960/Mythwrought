import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pack4BuilderAsset } from '../../src/block-packs/pack-4/builder-handoff.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';

const facings = ['north', 'east', 'south', 'west'];
const solidWall = new Set(['live:wood', 'live:stone', 'pack1:006', 'pack2:013']);

function authoredLampMount(cell, occupied, entrance) {
  if (cell.asset !== 'pack4:064' || cell.role !== 'furnishing' || cell.supportAt) return null;
  const mount = orientation => {
    const [offset] = resolveManualFivePackAsset(cell.asset, { orientation }).supportOffsets;
    if (!offset) return false;
    const backing = occupied.get(cell.at.map((value, axis) => value + offset[axis]).join(','));
    return backing && ['wall', 'partition', 'support'].includes(backing.role) && solidWall.has(backing.asset) ? backing : null;
  };
  if (mount(cell.orientation === 'none' ? 'north' : cell.orientation)) return null;
  const supported = facings.flatMap(facing => {
    const wall = mount(facing);
    return wall ? [{ facing, wall }] : [];
  });
  // The original reviewed legacy placement uses the entrance wall when a
  // corner furnishing has two structural backing faces.
  const entranceWall = supported.find(({ wall }) => wall.at[2] === entrance?.at[2]);
  const selected = supported.length === 1 ? supported[0] : entranceWall;
  return selected ? { orientation: selected.facing } : null;
}

export function nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources, mount }) {
  const authored = blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
    { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
  // Legacy windows author the Pack 4 family and facing. Keep that pose and
  // use the Pack 4 owner's default only when the original has no variant ID.
  const glazing = new Map(blueprint.placements.filter(cell => cell.role === 'window' && cell.asset === 'pack4:031' &&
    cell.glazingApproved === false && cell.numericId === undefined).map(cell => [cell.at.join(','), {
    numericId: pack4BuilderAsset(cell.asset).id,
  }]));
  const occupied = new Map(authored.staticPlacements.map(cell => [cell.at.join(','), cell]));
  const entrance = blueprint.portals.find(portal => portal.from === 'outside');
  const sourceAudit = auditM1PhysicalSources(glazing.size ? { ...blueprint, placements: blueprint.placements.map(cell =>
    glazing.has(cell.at.join(',')) ? { ...cell, ...glazing.get(cell.at.join(',')) } : cell) } : blueprint);
  assert.deepEqual(sourceAudit.errors, []);
  const variants = new Map(sourceAudit.descriptors.filter(row => row.startsWith('pack5:')).map(row => {
    const [asset, facing, variant] = row.split('/');
    return [asset + '/' + facing, variant];
  }));
  if (mount) {
    assert.equal(blueprint.placements.find(cell => cell.at.join(',') === mount.wallAt.join(','))?.asset, 'live:wood');
    const fixture = resolveManualFivePackAsset(mount.asset, { orientation: mount.supportedFacing });
    assert.deepEqual(fixture.supportOffsets.map(offset => mount.at.map((n, i) => n + offset[i])), [mount.wallAt]);
  }
  const overrides = [];
  const staticPlacements = authored.staticPlacements.map((cell, index) => {
    const pane = glazing.get(cell.at.join(','));
    if (pane) {
      assert.equal(cell.asset, 'pack4:031');
      overrides.push([index, pane]);
      return { ...cell, ...pane };
    }
    if (mount && cell.asset === mount.asset && cell.at.join(',') === mount.at.join(',')) {
      assert.equal(cell.orientation, mount.originalFacing);
      const patch = { orientation: mount.supportedFacing };
      overrides.push([index, patch]);
      return { ...cell, ...patch };
    }
    const lamp = authoredLampMount(cell, occupied, entrance);
    if (lamp) {
      overrides.push([index, lamp]);
      return { ...cell, ...lamp };
    }
    if (!cell.asset.startsWith('pack5:') || cell.variant) return cell;
    const facing = cell.orientation === 'none' ? 'north' : cell.orientation;
    const variant = variants.get(cell.asset + '/' + facing);
    assert.ok(variant, 'Source Pack 5 fixture variant');
    overrides.push([index, { variant }]);
    return { ...cell, variant };
  });
  return { overlay: { ...authored, staticPlacements }, variants, overrides };
}

export async function readReviewedSnowFixtureOverlays(builder, geometry, selection) {
  const [{ buildHearthsDoorSuccessor }, { auditM1PhysicalSources }, cottage] = await Promise.all([
    import(pathToFileURL(resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs'))),
    import(pathToFileURL(resolve(builder, 'src/building-pool/roadmap-1a/m1-physical-sources.mjs'))),
    readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v311-snow-cottage-native.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  const overlays = {};
  for (const { canonicalId, sourceVersion } of selection) {
    assert.match(sourceVersion, /^[a-f0-9]{64}$/);
    const source = await readFile(resolve(geometry, sourceVersion + '.json'));
    assert.equal(createHash('sha256').update(source).digest('hex'), sourceVersion);
    const blueprint = JSON.parse(source);
    assert.equal(blueprint.id, canonicalId);
    const { overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources,
      mount: canonicalId === cottage.canonicalId ? cottage.mount : undefined });
    if (overrides.length) overlays[canonicalId] = { sourceVersion, overrides };
  }
  return overlays;
}
