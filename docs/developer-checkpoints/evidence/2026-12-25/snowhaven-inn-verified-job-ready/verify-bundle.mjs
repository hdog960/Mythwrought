// Read-only check of this bundle: every pin, then the stock one-site inn job verifier on each installed site.
//   node BUNDLE/verify-bundle.mjs        (from the root of a checkout with the patch applied; no browser, no Builder)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const load = path => import(pathToFileURL(process.cwd() + '/' + path)), sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { verifyReviewedRegisteredInnJob } = await load('tools/civilization/reviewed-registered-inn-job.mjs'), { openVillagePlacementStage } = await load('src/civilization/placement-stage.mjs'), evidence = new URL('./evidence/', import.meta.url);
for (const name of await readdir(evidence)) {
  const store = new Map(), at = file => new URL(name + '/' + file, evidence), keep = bytes => { store.set(sha(bytes), bytes); return bytes; }, read = async file => keep(await readFile(at(file)));
  const entry = JSON.parse(await readFile(at('entry.json'))), original = await read('original-source.json'), manifest = sha(await read('private-manifest.json')), e = artifactSha256 => ({ artifactSha256 });
  assert.equal(sha(original), entry.sourceVersion);
  for (const site of (await readdir(at('.'))).filter(file => /^site-\d+$/.test(file))) {
    const receipt = JSON.parse(await readFile(at(site + '/job-ready-receipt.json'))), pin = {};
    for (const [key, file] of Object.entries({ native: 'native-report.json', pair: 'native-pair.json', report: 'actual-job-report.json', bookedLedger: 'booked-ledger.json', ledger: 'ledger.json', workday: 'workday.json', exterior: 'exterior.png', interior: 'interior.png', counter: 'counter.png', coldCounter: 'cold-counter.png' })) pin[key] = sha(await read(site + '/' + file));
    assert.deepEqual({ ...pin, manifest }, receipt.pins);
    const course = sha(await read(site + '/native-approach-course.json')), { scope, placement, paving } = JSON.parse(await readFile(at(site + '/native-pair.json'))), { plots: [plot], before } = openVillagePlacementStage(placement, scope).stage;
    // The prefab receipt is still the owner's to write; only the two pins this verifier reads are named here.
    const basis = sha(keep(Buffer.from(JSON.stringify({ siteArtifacts: [{ site: scope.site, native: course, booked: pin.bookedLedger, ledger: pin.ledger, workday: pin.workday }] }))));
    const pins = await verifyReviewedRegisteredInnJob({ entry, readArtifact: key => store.get(key), prefab: { evidence: { authoredRole: e(entry.sourceVersion), structure: e(basis) } },
      sites: [{ scope: { ...scope, classification: entry.classes[0], biome: entry.biome, turns: plot.turns, placementAuthority: 'ordinary', servicePath: 'ordinary', origin: plot.origin, placementSha256: sha(placement), pavingSha256: sha(paving), baselineSha256: sha(JSON.stringify(before)), runtimeDependenciesSha256: manifest },
        evidence: { bearing: e(pin.pair), road: e(pin.pair), gameplay: e(pin.report), settingsSave: e(pin.report), offlineRecovery: e(pin.report) } }] });
    console.log(name + ' ' + site + ' (' + scope.site + '): the installed job passes the stock verifier (' + pins.length + ' evidence pins). Not a catalog approval.');
  }
}
