import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const sourceRepairs = {
  'r1:house:snow:medium:004': {
    sourceVersion: '3e4cefa2b7c4e6ca8ad8ac84892a145d94a1efe933ed3de0ba9a1629d5c46270',
    version: '5b0ee441b94c8e31ab5efddca11e89a433343ef168cb1b2d15ebd8e0456d9a34',
    roofCells: 360, shelfAt: [9, 1, 13], oldMountAt: [10, 1, 4], mountAt: [11, 1, 4], backingAt: [12, 1, 4], orientation: 'west',
  },
  'r1:house:snow:medium:003': {
    sourceVersion: '7e54ae979037a9ecb556f011cc2ab05b136cd3d03a239b07874174b2bf381612',
    version: 'fc2b238f418dcd691e64a1a70dc17f19defb0b7a3f8337f3f26380de38b0ed48',
    roofCells: 460, shelfAt: [11, 1, 14], oldMountAt: [11, 1, 4], mountAt: [10, 1, 3], backingAt: [9, 1, 3], orientation: 'east',
  },
  'r1:house:snow:medium:005': {
    sourceVersion: '3f0ff99c7f1b4f22002f89f6d037ebf016d375018c0c91241fa89a603bd61ca7',
    version: '128cbfedc6061bbebd2e14768790e6de1a26f1b07552c4f97cb40954326432ed',
    roofCells: 528, shelfAt: [5, 1, 16], oldMountAt: [5, 1, 5], mountAt: [2, 1, 5], backingAt: [1, 1, 5], orientation: 'east',
  },
  'r1:house:snow:large:002': {
    sourceVersion: '0dfd04ab52434257ce104837c349692102b4d2070eee646ea3c71f8a23b236a0',
    version: 'c92a7cd256410990f2f1ae0d1c1a0dcdd4b5b6d58c422ba8f66d7227e89bf118',
    roofCells: 628, shelfAt: [5, 1, 19], oldMountAt: [13, 1, 4], mountAt: [14, 1, 2], backingAt: [14, 1, 1], orientation: 'south',
  },
};
const hash = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');

// Keep a separate geometry hash for a proposal. Original Builder admission
// still governs both the original and any successor supplied for review.
export async function prepareProposedSnowHouse(inherited, id, validateBlueprint) {
  const repair = sourceRepairs[id];
  assert.ok(repair, 'No pinned prototype repair for ' + id);
  const { sourceVersion, version, roofCells, shelfAt, oldMountAt, mountAt, backingAt, orientation } = repair;
  assert.equal(inherited.get(id).sourceVersion, sourceVersion);
  const original = await inherited.inspectBlueprint(id, sourceVersion);
  assert.equal(hash(original), sourceVersion);
  for (const v of [sourceVersion, version]) assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: v }), null);
  const roof = original.placements.filter(cell => cell.asset === 'pack3:025');
  const shelves = original.placements.filter(cell => cell.asset === 'pack5:084' && !cell.variant);
  const mounts = original.placements.filter(cell => cell.asset === 'pack4:064');
  assert.equal(roof.length, roofCells);
  assert.ok(roof.every(cell => cell.role === 'roof'));
  assert.deepEqual(shelves.map(({ at }) => at), [shelfAt]);
  assert.deepEqual(mounts.map(({ at, orientation }) => ({ at, orientation })), [{ at: oldMountAt, orientation: 'north' }]);
  const [oldMount] = mounts, [shelf] = shelves;
  assert.ok(original.walkable.some(at => at.join(',') === mountAt.join(',')));
  assert.ok(original.placements.some(cell => cell.at.join(',') === backingAt.join(',') && cell.asset === 'live:wood'));
  const successor = {
    ...original,
    walkable: original.walkable.map(at => at.join(',') === mountAt.join(',') ? oldMount.at : at),
    placements: original.placements.map(cell => {
      if (cell === oldMount) return { ...cell, at: [...mountAt], orientation };
      if (cell === shelf) return { ...cell, variant: 'scholar-oak-stack' };
      if (cell.asset === 'pack3:025') return { ...cell, asset: 'live:wood', occupancy: { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] } };
      return cell;
    }),
    dependencies: original.dependencies.filter(row => row.asset !== 'pack3:025'),
  };
  validateBlueprint(successor);
  assert.equal(hash(successor), version);
  return { successor, sourceVersion, version, roof, shelf, oldMount, mountAt: [...mountAt], backingAt: [...backingAt] };
}
