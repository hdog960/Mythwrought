import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pack4BuilderAsset } from '../../src/block-packs/pack-4/builder-handoff.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { prepareHearthDoorFixtureInput, approvedStableDividerLayout, inventoryWorktableOverrides } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { PACK5_FIRED_BRICK } from '../../src/pack5-integration/construction-layer.mjs';

const facings = ['north', 'east', 'south', 'west'];
const solidWall = new Set(['live:wood', 'live:stone', 'pack1:006', 'pack2:013', PACK5_FIRED_BRICK]);
const legacyStablePens = new Set(['west-front', 'east-front', 'west-rear', 'east-rear']);

function originalStableTroughs(blueprint) {
  if (blueprint.category !== 'stable' || blueprint.architecturalIdentity?.plan !== 'stable' ||
      blueprint.schema !== 'mythwrought.building-pool.roadmap-1.v1') return new Map();
  return new Map(blueprint.placements.filter(cell => cell.asset === 'pack5:096' && cell.role === 'furnishing' &&
    cell.variant === undefined && legacyStablePens.has(cell.room)).map(cell => [cell.at.join(','), { variant: 'stone-feed-trough' }]));
}

export function authoredLampMount(cell, occupied, blueprint, entrance, allowOriginalPlank = false) {
  if (cell.asset !== 'pack4:064' || cell.role !== 'furnishing' || cell.supportAt) return null;
  const mount = (at, orientation) => {
    const [offset] = resolveManualFivePackAsset(cell.asset, { orientation }).supportOffsets;
    if (!offset) return false;
    const backing = occupied.get(at.map((value, axis) => value + offset[axis]).join(','));
    return backing && ['wall', 'partition', 'support'].includes(backing.role) &&
      (solidWall.has(backing.asset) || allowOriginalPlank && backing.asset === 'pack1:004') ? backing : null;
  };
  const originalFacing = cell.orientation === 'none' ? 'north' : cell.orientation;
  if (mount(cell.at, originalFacing)) return null;
  const supported = facings.flatMap(facing => {
    const wall = mount(cell.at, facing);
    return wall ? [{ facing, wall }] : [];
  });
  // The original reviewed legacy placement uses the entrance wall when a
  // corner furnishing has two structural backing faces.
  const entranceWall = supported.find(({ wall }) => wall.at[2] === entrance?.at[2]);
  const selected = supported.length === 1 ? supported[0] : entranceWall;
  if (selected) return { orientation: selected.facing };
  if (supported.length) return null;

  // Some original room lamps specify a freestanding coordinate for a wall fixture.
  // Keep the same fixture and room, and keep the original height when the walk lane allows it.
  const room = blueprint.rooms.find(room => room.id === cell.room);
  if (!room) return null;
  const doors = new Set(blueprint.portals.map(portal => portal.at.join(',')));
  const stances = new Set(blueprint.walkable.map(at => at.join(',')));
  const distance = at => Math.abs(at[0] - cell.at[0]) + Math.abs(at[2] - cell.at[2]);
  const orientations = [originalFacing, ...facings.filter(facing => facing !== originalFacing)];
  const candidates = [];
  for (let y = cell.at[1]; y < Math.min(room.max[1], cell.at[1] + 3); y++) {
    for (let x = room.min[0]; x < room.max[0]; x++) {
      for (let z = room.min[2]; z < room.max[2]; z++) {
        const at = [x, y, z], key = at.join(',');
        if (occupied.has(key) || doors.has(key) || doors.has([x, y - 1, z].join(',')) ||
            stances.has(key) || stances.has([x, y - 1, z].join(','))) continue;
        const orientation = orientations.find(facing => mount(at, facing));
        if (orientation) candidates.push({ at, orientation });
      }
    }
  }
  candidates.sort((a, b) => a.at[1] - b.at[1] || distance(a.at) - distance(b.at) || a.at[0] - b.at[0] || a.at[2] - b.at[2]);
  return candidates[0] ?? null;
}

export function nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources, mount, pairedDoors, reviewedDividerLayout }) {
  const entrance = blueprint.portals.find(portal => portal.from === 'outside');
  let authored = { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
  const overrides = [];
  const mountedForPortal = new Set();
  if (pairedDoors) {
    assert(!blueprint.placements.some(cell=>cell.role==='door'),'conflicting inline and paired doors');
    authored.doors=pairedDoors;
  } else if (blueprint.placements.some(cell => cell.role === 'door')) {
    try {
      authored = buildHearthsDoorSuccessor(blueprint);
    } catch (error) {
      if (!error.message.startsWith('No authentic portal approach ')) throw error;
      const occupied = new Map(blueprint.placements.map(cell => [cell.at.join(','), cell]));
      const lamps = blueprint.placements.flatMap((cell, index) => {
        const patch = authoredLampMount(cell, occupied, blueprint, entrance, true);
        return patch?.at ? [[index, patch]] : [];
      });
      const received = prepareHearthDoorFixtureInput(blueprint, lamps);
      if (received === blueprint) throw error;
      authored = { ...buildHearthsDoorSuccessor(received), original: blueprint };
      for (const [index, patch] of lamps) {
        if (received.placements[index] === blueprint.placements[index]) continue;
        overrides.push([index, patch]);
        mountedForPortal.add(index);
      }
    }
  }
  // Legacy windows author the Pack 4 family and facing. Keep that pose and
  // use the Pack 4 owner's default only when the original has no variant ID.
  const glazing = new Map(blueprint.placements.filter(cell => cell.role === 'window' && cell.asset === 'pack4:031' &&
    cell.glazingApproved === false && cell.numericId === undefined).map(cell => [cell.at.join(','), {
    numericId: pack4BuilderAsset(cell.asset).id,
  }]));
  const fixtureVariants = new Map([...glazing, ...originalStableTroughs(blueprint)]);
  const tables = ['farm-barn', 'greenhouse'].includes(blueprint.category)
    ? inventoryWorktableOverrides(blueprint, createHash('sha256').update(JSON.stringify(blueprint)).digest('hex')) : [];
  for (const [index, patch] of tables) fixtureVariants.set(blueprint.placements[index].at.join(','), patch);
  const occupied = new Map(authored.staticPlacements.map(cell => [cell.at.join(','), cell]));
  // Exact reviewed partitions are independently revalidated by stock replay; the pinned old builder
  // cannot express the new single rail. Every other cell still runs its original physical audit.
  if(reviewedDividerLayout)assert.deepEqual(reviewedDividerLayout,approvedStableDividerLayout(blueprint.id,createHash('sha256').update(JSON.stringify(blueprint)).digest('hex')),'Unapproved reviewed divider layout');
  const dividerKeys=new Set(reviewedDividerLayout?[...reviewedDividerLayout.pairs.flat(),...reviewedDividerLayout.singles].map(p=>p.join(',')):[]);
  const sourceAudit = auditM1PhysicalSources(fixtureVariants.size||dividerKeys.size ? { ...blueprint, placements: blueprint.placements.filter(cell=>!dividerKeys.has(cell.at.join(','))).map(cell =>
    fixtureVariants.has(cell.at.join(',')) ? { ...cell, ...fixtureVariants.get(cell.at.join(',')) } : cell) } : blueprint);
  assert.equal(sourceAudit.errors.length, 0,
    sourceAudit.errors.map(({ asset, at, reason }) => `${asset} at ${at.join(',')} ${reason}`).join('; '));
  const variants = new Map(sourceAudit.descriptors.filter(row => row.startsWith('pack5:')).map(row => {
    const [asset, facing, variant] = row.split('/');
    return [asset + '/' + facing, variant];
  }));
  if (mount) {
    assert.equal(blueprint.placements.find(cell => cell.at.join(',') === mount.wallAt.join(','))?.asset, 'live:wood');
    const fixture = resolveManualFivePackAsset(mount.asset, { orientation: mount.supportedFacing });
    assert.deepEqual(fixture.supportOffsets.map(offset => mount.at.map((n, i) => n + offset[i])), [mount.wallAt]);
  }
  const staticPlacements = authored.staticPlacements.map((cell, index) => {
    if (mountedForPortal.has(index)||dividerKeys.has(cell.at.join(','))) return cell;
    const fixture = fixtureVariants.get(cell.at.join(','));
    if (fixture) {
      assert.ok(cell.asset === 'pack4:031' || cell.asset === 'pack5:096' ||
        tables.some(([i, patch]) => i === index && patch === fixture));
      overrides.push([index, fixture]);
      return { ...cell, ...fixture };
    }
    if (mount && cell.asset === mount.asset && cell.at.join(',') === mount.at.join(',')) {
      assert.equal(cell.orientation, mount.originalFacing);
      const patch = { orientation: mount.supportedFacing };
      overrides.push([index, patch]);
      return { ...cell, ...patch };
    }
    const lamp = authoredLampMount(cell, occupied, blueprint, entrance);
    if (lamp) {
      overrides.push([index, lamp]);
      if (lamp.at) {
        occupied.delete(cell.at.join(','));
        occupied.set(lamp.at.join(','), { ...cell, ...lamp });
      }
      return { ...cell, ...lamp };
    }
    if (!cell.asset.startsWith('pack5:') || cell.variant) return cell;
    const facing = cell.orientation === 'none' ? 'north' : cell.orientation;
    const variant = variants.get(cell.asset + '/' + facing);
    assert.ok(variant, 'Source Pack 5 fixture variant');
    overrides.push([index, { variant }]);
    return { ...cell, variant };
  });
  if (tables.length) {
    assert.equal(authored.doors.length, 0);
    assert.deepEqual(overrides, tables, 'Expected only the two approved inventory worktables');
  }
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
