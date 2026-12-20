// Pending, turn-zero Village lighthouses only. Geometry and access proof confer no site grant.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openPendingPrestigeSources } from './pending-prestige-source.mjs';
import { assessIntrinsicReuse, builderIdentity } from './prefab-intrinsic-reuse.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function openPendingLighthouse({stock, builder, site, source, intrinsic, intrinsicPin}) {
  assert(site.classification==='village' && stock.acceptsSite(site));
  const {canonicalId,sourceVersion}=source;
  const pending=await openPendingPrestigeSources(builder,stock);
  const {report,forScreen,mounted}=await pending.inspect(canonicalId);
  assert.equal(report.state,'pending-source-derived',report.reason);
  assert.equal(report.category,'lighthouse');
  assert.equal(report.basis,'frozen-fixture');
  assert.equal(report.turns,0);
  assert.equal(report.sourceVersion,sourceVersion);
  assert(report.ordinaryClasses.includes(site.classification));
  const catalog=forScreen(report.candidate,site);
  const placement=catalog.get(canonicalId).placement;
  const evidence=await assessIntrinsicReuse({root:fileURLToPath(new URL('../../',import.meta.url)),
    builder:await builderIdentity(builder),approvedBuilderHead:pending.builderHead,
    reportBytes:await readFile(intrinsic),reportSha256:intrinsicPin,
    request:{canonicalId,sourceVersion,placementContractSha256:report.contractSha256,turns:0,mode:'--selected-hearth-services'}});
  assert.equal(evidence.decision,'reuse',JSON.stringify(evidence.reasons));
  const {row}=evidence;
  assert.deepEqual(row.fixtureOverrides,[]);
  assert.deepEqual(row.placement,placement);
  assert.deepEqual(row.originalWitness,{file:report.witness.file,digest:report.witness.sha256,snapshot:report.witness.snapshot});
  const payload=gunzipSync(await readFile(join(intrinsic+'.geometry',sourceVersion+'.json.gz')));
  assert.equal(sha(payload),sourceVersion);
  assert.deepEqual(JSON.parse(payload),mounted.original);
  assert.deepEqual(mounted.staticPlacements,mounted.original.placements);
  assert.equal(row.pairedDoorSha256,report.doorSha256);
  assert.equal(row.nativeAccess.doorPairsChecked,1);
  assert.equal(row.nativeAccess.beacon?.beaconReached,true);
  const [door]=mounted.doors;
  assert.equal(mounted.doors.length,1);
  assert(door.from==='outside' && door.initialOpen && door.asset==='pack2:020');
  const [{at,facing,road}]=placement.entrances;
  assert(placement.entrances.length===1 && facing==='north' && road);
  assert.deepEqual(door.portalAt,at);
  assert.deepEqual(door.cells,[at,[at[0],at[1]+1,at[2]]]);
  const {auditLighthouseNavigation}=await import(pathToFileURL(resolve(builder,'tools/building-pool/audit-lighthouse-navigation.mjs')));
  return {catalog,mounted,contractPin:report.contractSha256,doorPin:report.doorSha256,
    checkBeacon(world,globalAt) {
      const access=auditLighthouseNavigation(mounted.original,{world,playerAt:globalAt,placeAt:globalAt},0);
      assert.deepEqual(access,row.nativeAccess.beacon);
      return access;
    }};
}
