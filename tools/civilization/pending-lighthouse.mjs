// Pending Village lighthouses, at the one turn their native run proved. Geometry and access proof confer no site grant.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openPendingPrestigeSources } from './pending-prestige-source.mjs';
import { assessIntrinsicReuse, builderIdentity } from './prefab-intrinsic-reuse.mjs';
import { contractTurn } from './prestige-turn.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

/** The authored doorway, exactly as the native run proved it: one stock paired door, or an original opening with no door.
 *  Neither is ever treated as the other. Its side comes from the contract, and the stock transform turns it with the building. */
export function lighthouseDoorway({original,doors}, placement, row, doorSha256) {
  assert.equal(row.nativeAccess.doorPairsChecked,doors.length,'The native run saw a different doorway');
  assert(doors.length<2 && placement.entrances.length===1 && placement.entrances[0].road);
  const [{at}]=placement.entrances, cells=[at,[at[0],at[1]+1,at[2]]], [door]=doors;
  if(door) {
    assert.equal(row.pairedDoorSha256,doorSha256);
    assert(door.from==='outside' && door.initialOpen && door.asset==='pack2:020');
    assert.deepEqual(door.portalAt,at);
    assert.deepEqual(door.cells,cells);
    return {door,cells};
  }
  assert([undefined,doorSha256].includes(row.pairedDoorSha256),'The native run saw a paired door');
  const portals=original.portals.filter(p=>p.from==='outside');
  assert(portals.length===1 && portals[0].passable===true);
  assert.deepEqual(portals[0].at,at);
  assert(!original.placements.some(p=>p.role==='door' || cells.some(c=>c.every((n,i)=>n===p.at[i]))),'The authored opening is not open');
  return {door:null,cells};
}

export async function openPendingLighthouse({stock, builder, site, source, intrinsic, intrinsicPin}) {
  assert(site.classification==='village' && stock.acceptsSite(site));
  const {canonicalId,sourceVersion}=source;
  const pending=await openPendingPrestigeSources(builder,stock);
  const {report,forScreen,mounted}=await pending.inspect(canonicalId);
  assert.equal(report.state,'pending-source-derived',report.reason);
  assert.equal(report.category,'lighthouse');
  assert(['frozen-fixture','native-open-portal'].includes(report.basis));
  assert.equal(report.sourceVersion,sourceVersion);
  assert(report.ordinaryClasses.includes(site.classification));
  const catalog=forScreen(report.candidate,site);
  const placement=catalog.get(canonicalId).placement, turns=contractTurn(placement);
  assert.equal(report.turns,turns,'The pending source and its contract name different turns');
  const evidence=await assessIntrinsicReuse({root:fileURLToPath(new URL('../../',import.meta.url)),
    builder:await builderIdentity(builder),approvedBuilderHead:pending.builderHead,
    reportBytes:await readFile(intrinsic),reportSha256:intrinsicPin,
    request:{canonicalId,sourceVersion,placementContractSha256:report.contractSha256,turns,mode:'--selected-hearth-services'}});
  assert.equal(evidence.decision,'reuse',JSON.stringify(evidence.reasons));
  const {row}=evidence;
  assert.deepEqual(row.fixtureOverrides,[]);
  assert.deepEqual(row.placement,placement);
  assert.deepEqual(row.originalWitness,report.witness ? {file:report.witness.file,digest:report.witness.sha256,snapshot:report.witness.snapshot} : undefined);
  const payload=gunzipSync(await readFile(join(intrinsic+'.geometry',sourceVersion+'.json.gz')));
  assert.equal(sha(payload),sourceVersion);
  assert.deepEqual(JSON.parse(payload),mounted.original);
  assert.deepEqual(mounted.staticPlacements,mounted.original.placements);
  assert.equal(row.nativeAccess.beacon?.beaconReached,true);
  const doorway=lighthouseDoorway(mounted,placement,row,report.doorSha256);
  const {auditLighthouseNavigation}=await import(pathToFileURL(resolve(builder,'tools/building-pool/audit-lighthouse-navigation.mjs')));
  return {catalog,mounted,turns,doorway,contractPin:report.contractSha256,doorPin:report.doorSha256,
    // `positions` are the stock house positions {at,playerAt}. At turn zero one offset function serves both, as before.
    checkBeacon(world,positions) {
      const offset=typeof positions==='function';
      assert(!offset||turns===0,'A turned lighthouse needs its stock house positions');
      const {at:placeAt,playerAt}=offset?{at:positions,playerAt:positions}:positions;
      const access=auditLighthouseNavigation(mounted.original,{world,playerAt,placeAt},turns);
      assert.deepEqual(access,row.nativeAccess.beacon);
      return access;
    }};
}
