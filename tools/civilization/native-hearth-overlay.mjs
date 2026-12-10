import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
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
  const overrides = [];
  const staticPlacements = authored.staticPlacements.map((cell, index) => {
    if (mount && cell.asset === mount.asset && cell.at.join(',') === mount.at.join(',')) {
      assert.equal(cell.orientation, mount.originalFacing);
      const patch = { orientation: mount.supportedFacing };
      overrides.push([index, patch]);
      return { ...cell, ...patch };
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
