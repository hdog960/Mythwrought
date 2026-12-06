import assert from 'node:assert/strict';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';

export function nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources, mount }) {
  const authored = blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
    { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
  const sourceAudit = auditM1PhysicalSources(blueprint);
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
  const staticPlacements = authored.staticPlacements.map(cell => {
    if (mount && cell.asset === mount.asset && cell.at.join(',') === mount.at.join(',')) {
      assert.equal(cell.orientation, mount.originalFacing);
      return { ...cell, orientation: mount.supportedFacing };
    }
    if (!cell.asset.startsWith('pack5:') || cell.variant) return cell;
    const facing = cell.orientation === 'none' ? 'north' : cell.orientation;
    const variant = variants.get(cell.asset + '/' + facing);
    assert.ok(variant, 'Source Pack 5 fixture variant');
    return { ...cell, variant };
  });
  return { overlay: { ...authored, staticPlacements }, variants };
}
