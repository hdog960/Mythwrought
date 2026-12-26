// Read-only check of this bundle: every pin, then the stock one-site bath job verifier on each installed site. It approves nothing.
//   node BUNDLE/verify-bundle.mjs   (from the root of a checkout with the patch applied; no browser, no Builder)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const load = path => import(pathToFileURL(process.cwd() + '/' + path)), sha = bytes => createHash('sha256').update(bytes).digest('hex'), hash = value => sha(JSON.stringify(value));
const { registeredBathFor, verifyReviewedRegisteredBathJobSite } = await load('tools/civilization/reviewed-registered-bath-job.mjs'), { openVillagePlacementStage } = await load('src/civilization/placement-stage.mjs');
const evidence = new URL('./evidence/', import.meta.url), files = ['source.json', 'native.json', 'pair.json', 'report.json', 'private-manifest.json', 'facade.png', 'exterior.png', 'interior.png'];
export async function verifyFolder(folder) {
  const store = new Map(), pin = {};
  for (const file of files) { const bytes = await readFile(new URL(file, folder)); store.set(pin[file] = sha(bytes), bytes); }
  const json = file => JSON.parse(store.get(pin[file])), [stock] = JSON.parse(await readFile(new URL('stock-native-workday.json', folder))).results, report = json('report.json'), pair = json('pair.json'), role = registeredBathFor(report.plot);
  assert.equal(pin['source.json'], role.sourceVersion);
  assert.deepEqual([hash(stock.placement), stock.workday.nativeBinding.routeOffset, stock.workday.nativeBinding.publicCell], [role.placementContractSha256, role.routeOffset, role.publicCell]);
  const basis = Buffer.from(JSON.stringify({ native: [pin['native.json']] })), classification = role.settlement ?? 'village', stage = openVillagePlacementStage(pair.placement, report.scope).stage;
  store.set(sha(basis), basis);
  const scope = { ...report.scope, biome: role.canonicalId.split(':')[2], classification, turns: role.turns ?? 0, origin: report.plot.origin, placementAuthority: 'ordinary', servicePath: 'ordinary',
    placementSha256: sha(pair.placement), pavingSha256: sha(pair.paving), baselineSha256: hash(stage.before), runtimeDependenciesSha256: pin['private-manifest.json'] };
  const at = artifactSha256 => ({ artifactSha256 }), proof = { bearing: at(pin['pair.json']), road: at(pin['pair.json']), gameplay: at(pin['report.json']), settingsSave: at(pin['report.json']), offlineRecovery: at(pin['report.json']) };
  const verified = await verifyReviewedRegisteredBathJobSite({ entry: { canonicalId: role.canonicalId, sourceVersion: role.sourceVersion, role: 'bath-attendant', classes: [classification], biome: scope.biome, placement: stock.placement },
    prefab: { evidence: { authoredRole: at(role.sourceVersion), structure: at(sha(basis)) } }, sites: [{ scope, evidence: proof }], readArtifact: async key => { assert.ok(store.has(key), 'Missing ' + key); return store.get(key); } });
  return { role, report, pin, verified };
}
if (process.argv[1]?.endsWith('verify-bundle.mjs')) for (const name of await readdir(evidence)) {
  const folder = new URL(name + '/', evidence), { report, pin, verified } = await verifyFolder(folder), receipt = JSON.parse(await readFile(new URL('job-ready-receipt.json', folder)));
  assert.deepEqual([receipt.reportSha256, receipt.pairSha256, receipt.manifestSha256, receipt.nativeSha256, receipt.verified], [pin['report.json'], pin['pair.json'], pin['private-manifest.json'], pin['native.json'], verified]);
  console.log(name + ' (' + report.scope.site + '): the installed job passes the stock verifier (' + verified.length + ' evidence pins). Not a catalog approval.');
}
