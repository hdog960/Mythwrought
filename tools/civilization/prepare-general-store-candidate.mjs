// PENDING CANDIDATE ONLY. Prepares one detached build for installed runs of registered Village shops, Village or Town inns, Town baths and self-service Village temples. It approves nothing; never commit or publish the result.
//   node tools/civilization/prepare-general-store-candidate.mjs BUILDER NEW_OUTPUT NATIVE_REPORT...
// Run from the root of a detached checkout. Each native report must hold one accepted placement of a registered shop, inn, Town bath or temple that the catalog does not carry yet.
// A temple's report is the summary.json of its pending receiver.
import assert from 'node:assert/strict';
import {requireAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { laterLayoutForgeCandidates } from '../../src/civilization/original-blacksmith-later-layout-candidates.mjs';
import { generalStoreSources } from '../../src/civilization/original-general-store.mjs';
import { villageBakeries } from '../../src/civilization/original-village-bakeries.mjs';
import { originalVillagePublicans } from '../../src/civilization/original-village-publicans.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { originalRegionalTownBaths } from '../../src/civilization/ordinary-town-baths.mjs';
import { villageTempleServices } from '../../src/civilization/settlement-temple.mjs';
import { bindPendingWriterSources } from './prestige-qualification-flow.mjs';
import { villageTempleRole } from './reviewed-village-temple.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, output, ...reports] = process.argv.slice(2), sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.ok(output && reports.length, 'Pass BUILDER NEW_OUTPUT NATIVE_REPORT...');
const production = 'assets/civilization/ordinary-desert-production';
// Only an inn that names its settlement and pins its own placement contract can be prepared here.
// Allow only the exact mixed Forest candidate in the detached two-source build.
const forestForge = laterLayoutForgeCandidates.find(row=>row.canonicalId==='r3:blacksmith:enchanted-forest:small:3');
const registered = [{...forestForge, occupation:'blacksmith',placementSha256:forestForge.placementContractSha256}, ...generalStoreSources, ...originalVillagePublicans,
  ...villageBakeries.map(baker => ({ ...baker, placementSha256: baker.placementContractSha256 })),
  ...originalRegionalInns.filter(inn => ['village', 'town'].includes(inn.settlement) && inn.placementContractSha256)
  .map(inn => ({ ...inn, biome: inn.canonicalId.split(':')[2], placementSha256: inn.placementContractSha256 })),
  // A Town bath that pins its own placement contract keeps its registered attendant and turn.
  ...Object.values(originalRegionalTownBaths).flat().filter(bath => bath.settlement === 'town' && bath.placementContractSha256)
    .map(bath => ({ ...bath, placementSha256: bath.placementContractSha256 })),
  ...villageTempleServices.map(temple => ({ ...temple, biome: temple.canonicalId.split(':')[2], placementSha256: temple.placementContractSha256, occupation: villageTempleRole(temple) }))];
const natives = await Promise.all(reports.map(async path => {
  const bytes = await readFile(path), report = JSON.parse(bytes), pending = report.state === 'detached-ordinary-theater' && report.ok && !report.admitted;
  const { saveUnchanged, results: [row] } = pending ? { saveUnchanged: report.sourceUnchanged, results: [{ ...report.source, state: 'native-placement' }] } : report;
  assert.ok(saveUnchanged && row.state === 'native-placement', 'Not an accepted native placement: ' + path);
  const source = registered.find(candidate => candidate.canonicalId === row.canonicalId && candidate.sourceVersion === row.sourceVersion);
  assert.ok(source, 'Not a registered shop, inn or temple: ' + row.canonicalId);
  if (source.canonicalId===forestForge.canonicalId) {
    assert(!pending && report.results.length===1 && report.site.classification==='village' &&
      report.site.biome===source.biome && row.accepted.turns===0 && row.accepted.pavedStageSha256 &&
      row.accepted.publicApproachCourse.contractSha256===source.placementSha256);
  }
  if (source.occupation === 'publican') {
    const accepted = row.accepted;
    assert.ok(!pending && report.results.length === 1 && report.site.classification === source.settlement &&
      report.site.biome === source.biome && accepted?.turns === source.turns &&
      accepted.ownerReview?.state === 'pending-root-reservation' && accepted.pavedStageSha256 &&
      accepted.publicApproachCourse?.contractSha256 === source.placementSha256 &&
      accepted.publicApproachCourse.companionPavingSha256 === accepted.pavedStageSha256 &&
      accepted.publicApproachCourse.placementSha256 === accepted.stageSha256 &&
      accepted.interiors?.occupation === source.occupation && accepted.interiors.outward?.ok &&
      accepted.interiors.returning?.ok && accepted.interiors.stockPolicyRevision === source.stockPolicyRevision,
    'Expected a registered publican, clear owner review and paved frontage');
    assert.deepEqual(accepted.interiors.fixtures, source.fixtures);
  }
  if (source.occupation === 'baker') {
    assert.ok(!pending && report.results.length === 1 && report.site.classification === 'village' &&
      report.site.biome === source.biome && row.accepted.turns === 0 && row.accepted.pavedStageSha256 &&
      row.accepted.publicApproachCourse?.contractSha256 === source.placementSha256,
    'Expected the exact baker and its paved Village frontage');
  }
  return { source, evidence: 'sha256:' + sha(bytes) + '#' + row.canonicalId };
}));

if(natives.some(n=>n.source.canonicalId===forestForge.canonicalId))
  assert.deepEqual(natives.map(n=>n.source.canonicalId),[forestForge.canonicalId,'r2:butcher:enchanted-forest:medium:02']);

// The stock pending binder reads each exact original from the frozen Builder and re-derives its placement contract.
const pending = await bindPendingWriterSources({ root: process.cwd(), builder: resolve(builder),
  entries: natives.map(({ source: { canonicalId, sourceVersion, biome, placementSha256 } }) => ({ canonicalId, sourceVersion, biome, placementContractSha256: placementSha256 })) });
const { builderHead, builderTree } = pending, stock = await openOriginalServiceProduction(production, { builderHead, builderTree });
const { catalog, geometry, payloads } = pending.prepareTransfer(stock), notYet = 'sha256:' + '0'.repeat(64) + '#pending-installed-run';
// Source-sealed structural proof before candidate stage/browser. The owner writer remains untouched.
for(const [index,entry] of pending.bound.entries()){
  const exact=payloads.get(entry.sourceVersion);
  assert(exact,'Missing authenticated candidate source payload');
  const blueprint=JSON.parse(exact);
  const roofContact=requireAuthoredRoofContact(blueprint,pending.payloadPins[index]);
  if(roofContact.state==='verified')console.log(JSON.stringify({sourceRoofContact:entry.canonicalId,roofCells:roofContact.roofCells,rootedRoofCells:roofContact.rootedRoofCells,payloadSha256:roofContact.payloadSha256}));
}
const result = await writeOriginalServiceProduction({ output: resolve(output), builderHead, builderTree, catalog, packet: stock.packet, geometry, payloads, candidateOnly: true,
  entries: pending.bound.map((entry, index) => ({ ...entry, role: natives[index].source.occupation ?? natives[index].source.worker?.occupation ?? 'shopkeeper', classes: [natives[index].source.settlement ?? 'village'], turns: natives[index].source.turns ?? 0, native: natives[index].evidence, functional: notYet, originalVisual: notYet })) });
const { status } = JSON.parse(await readFile(resolve(output, 'decision.json')));
assert.equal(status, 'pending-canonical-review');

// Lay it over this detached tree only, then reseal the offline manifest.
await cp(resolve(output), production, { recursive: true });
execFileSync(process.execPath, ['scripts/ci/build-stage-cache-manifest.mjs'], { stdio: 'inherit' });
console.log(JSON.stringify({ status, admitted: false, sources: natives.map(({ source }) => source.canonicalId), ...result, MANIFEST_SHA256: sha(await readFile('nonblock-stage-assets.json')) }, null, 2));
