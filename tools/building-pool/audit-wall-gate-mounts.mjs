import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { buildDuneclaspFreightCircuit, buildAlderrootGreenwall } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { BODY_RADIUS } from '../../src/voxel.mjs';

const panels = ['citadel-ironbound-leaves', 'falling-portcullis-grille'].map(variant =>
  resolveManualFivePackAsset('pack5:094', { orientation: 0, variant }));
const rows = [];
for (const build of [buildDuneclaspFreightCircuit, buildAlderrootGreenwall]) {
  const blueprint = build();
  const version = createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
  const occupied = new Map(blueprint.modules.flatMap(group =>
    group.cells.map(([x, y, z, asset]) => [[x, y, z].join(','), asset])));
  for (const x of blueprint.fortification.gateIndices) {
    const mount = [x, 1, 6];
    const at = offset => mount.map((value, axis) => value + offset[axis]).join(',');
    const variants = panels.map(panel => {
      assert.ok(panel.physical);
      assert.equal(panel.supportPolicy, 'floor');
      assert.deepEqual(panel.occupiedOffsets, [[0, 0, 0], [1, 0, 0]]);
      for (const offset of panel.occupiedOffsets) assert.ok(!occupied.has(at(offset)));
      for (const offset of panel.supportOffsets) assert.equal(occupied.get(at(offset)), 'builtin:stone');
      const maxCollisionHeight = Math.max(...panel.collisionBoxes.map(box => box[4]));
      const bodyCenterRanges = panel.collisionBoxes.map(box => [box[0] - BODY_RADIUS, box[3] + BODY_RADIUS])
        .sort((a, b) => a[0] - b[0]);
      let covered = BODY_RADIUS;
      for (const [lo, hi] of bodyCenterRanges) {
        if (lo > covered) break;
        covered = Math.max(covered, hi);
      }
      const blocksGroundLevelCrossing = covered >= 2 - BODY_RADIUS;
      assert.ok(blocksGroundLevelCrossing);
      assert.ok(maxCollisionHeight < 1);
      return { variant: panel.variant, exactFloorMount: true, occupiedCells: 2,
        blocksGroundLevelCrossing, maxCollisionHeight };
    });
    rows.push({ canonicalId: blueprint.id, version, mount, openingHeight: 3, variants });
  }
}
const contents = JSON.stringify({
  scope: 'Physical Pack5 variant envelope and floor-mount check. Opening-height coverage and dynamic gate state remain open.',
  rows,
}, null, 2) + '\n';
const output = new URL('../../docs/building-pool/unified/qualification/large-city-wall-gate-mounts.json', import.meta.url);
if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
else await writeFile(output, contents);
console.log(`Checked two actual gate variants at all ${rows.length} source openings.`);
