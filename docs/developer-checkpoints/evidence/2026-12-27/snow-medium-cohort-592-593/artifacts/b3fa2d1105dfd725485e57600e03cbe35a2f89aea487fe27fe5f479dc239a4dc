import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { readVillageExtensionPlacements, villagePlacementReceiptReference } from './placement-stage.mjs';
import { inspectCombinedVillagePlacement, readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const scope = Object.freeze({ seed: 2131249359, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:2131249359:6:2' });
const original = Object.freeze({ canonicalId: 'r1:house:desert:small:005', sourceVersion: 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb', origin: [5111,13,1846], turns: 0 });
const placementDigest = 'b71b0202e38d5a20ccab5edc02d4e8bc71f23d9997e71336843d3b0587d76df8';
const pavingDigest = '159b95e0e867bb0eb9bb56f2574983466b46cb758c1fc82f0c3b856a5cc257e7';
const extensionReference = villagePlacementReceiptReference(scope, '172fa75a04574aca9d68f5ca000c04e59ec8bdc045c069f2c40bc44bc911441e', 'extension', 'mirage-saltcourt-home');
const partitionRows = [[5113,14,1855,"pack5:080","hearth-running-bond",0],[5113,15,1855,"pack5:080","hearth-running-bond",0],[5113,16,1855,"pack5:080","hearth-running-bond",0],[5114,15,1855,"pack5:080","hearth-running-bond",0],[5114,16,1855,"pack5:080","hearth-running-bond",0],[5115,16,1855,"pack5:080","hearth-running-bond",0],[5116,14,1855,"pack5:080","hearth-running-bond",0],[5116,15,1855,"pack5:080","hearth-running-bond",0],[5116,16,1855,"pack5:080","hearth-running-bond",0],[5117,14,1855,"pack5:080","hearth-running-bond",0],[5117,15,1855,"pack5:080","hearth-running-bond",0],[5117,16,1855,"pack5:080","hearth-running-bond",0],[5118,14,1855,"pack5:080","hearth-running-bond",0],[5118,15,1855,"pack5:080","hearth-running-bond",0],[5118,16,1855,"pack5:080","hearth-running-bond",0],[5119,14,1855,"pack5:080","hearth-running-bond",0],[5119,15,1855,"pack5:080","hearth-running-bond",0],[5119,16,1855,"pack5:080","hearth-running-bond",0],[5120,14,1855,"pack5:080","hearth-running-bond",0],[5120,14,1856,"pack5:080","hearth-running-bond",0],[5120,14,1857,"pack5:080","hearth-running-bond",0],[5120,14,1860,"pack5:080","hearth-running-bond",0],[5120,14,1861,"pack5:080","hearth-running-bond",0],[5120,14,1862,"pack5:080","hearth-running-bond",0],[5120,15,1855,"pack5:080","hearth-running-bond",0],[5120,15,1856,"pack5:080","hearth-running-bond",0],[5120,15,1857,"pack5:080","hearth-running-bond",0],[5120,15,1858,"pack5:080","hearth-running-bond",0],[5120,15,1860,"pack5:080","hearth-running-bond",0],[5120,15,1861,"pack5:080","hearth-running-bond",0],[5120,15,1862,"pack5:080","hearth-running-bond",0],[5120,16,1855,"pack5:080","hearth-running-bond",0],[5120,16,1856,"pack5:080","hearth-running-bond",0],[5120,16,1857,"pack5:080","hearth-running-bond",0],[5120,16,1858,"pack5:080","hearth-running-bond",0],[5120,16,1859,"pack5:080","hearth-running-bond",0],[5120,16,1860,"pack5:080","hearth-running-bond",0],[5120,16,1861,"pack5:080","hearth-running-bond",0],[5120,16,1862,"pack5:080","hearth-running-bond",0],[5121,14,1855,"pack5:080","hearth-running-bond",0],[5121,15,1855,"pack5:080","hearth-running-bond",0],[5121,16,1855,"pack5:080","hearth-running-bond",0],[5122,14,1855,"pack5:080","hearth-running-bond",0],[5122,15,1855,"pack5:080","hearth-running-bond",0],[5122,16,1855,"pack5:080","hearth-running-bond",0],[5123,14,1855,"pack5:080","hearth-running-bond",0],[5123,15,1855,"pack5:080","hearth-running-bond",0],[5123,16,1855,"pack5:080","hearth-running-bond",0],[5124,14,1855,"pack5:080","hearth-running-bond",0],[5124,15,1855,"pack5:080","hearth-running-bond",0],[5124,16,1855,"pack5:080","hearth-running-bond",0],[5125,14,1855,"pack5:080","hearth-running-bond",0],[5125,15,1855,"pack5:080","hearth-running-bond",0],[5125,16,1855,"pack5:080","hearth-running-bond",0],[5126,14,1855,"pack5:080","hearth-running-bond",0],[5126,15,1855,"pack5:080","hearth-running-bond",0],[5126,16,1855,"pack5:080","hearth-running-bond",0]];
const anchors = partitionRows.map(([x, y, z]) => [x, y, z]);
const expected = new Map(partitionRows.map(([x, y, z, ...identity]) => [[x, y, z].join(','), identity.join('/')]));
const sameWorld = (seed,generator) => seed === scope.seed && generator === scope.generator;
const samePlot = plot => plot?.canonicalId === original.canonicalId && plot.sourceVersion === original.sourceVersion &&
  plot.turns === original.turns && plot.origin.every((value,axis) => value === original.origin[axis]);
const sameRow = row => Boolean(row && expected.get(row.anchor.join(',')) === [row.symbolicId, row.variant, row.rotation].join('/'));

/** The indexed surface pager requires the signed Sunford extension and its intact original wall. */
export async function readMiragePartitionBinding({ indexedDB, seed, generator, isCurrent, verifySelection }) {
  if (!sameWorld(seed,generator) || !isCurrent() || !verifySelection()) return null;
  const isScope = identity => identity.site === scope.site && sameWorld(identity.seed,identity.generator) && isCurrent() && verifySelection();
  const status = await inspectCombinedVillagePlacement({ indexedDB, identity:scope, isCurrent:isScope, includePaving:true });
  if (!status.ok || status.receipt?.revision !== 1 || status.paving?.revision !== 2 || status.revision < 3 ||
      status.placementSha256 !== placementDigest || status.pavedStageSha256 !== pavingDigest) return null;
  const extension = await readCombinedVillagePlacementReceipt({ indexedDB, reference:extensionReference, isCurrent:isScope });
  if (!extension?.ok || !extension.replayed || extension.receipt.revision !== 3) return null;
  const plots = readVillageExtensionPlacements(extensionReference,extension.receipt.outcome);
  if (!plots || plots.length !== 13 || !samePlot(plots.at(-1)) || !isScope(scope)) return null;
  return (world,layer) => {
    if (!sameWorld(world.seed,world.base?.generationProfile?.generator)) return null;
    const readRevision = createMobSourceRevision(world);
    let checkedRevision, intact;
    return (row,[x,y,z]) => {
      if (!isCurrent() || world.pack5Layer !== layer || x < 5110 || x > 5130 || y < 12 || y > 25 ||
          z < 1844 || z > 1866 || !sameRow(row))
        return false;
      const revision = readRevision();
      if (checkedRevision !== revision) {
        intact = anchors.every(anchor => sameRow(layer.cell(anchor)));
        checkedRevision = revision;
      }
      return intact;
    };
  };
}
