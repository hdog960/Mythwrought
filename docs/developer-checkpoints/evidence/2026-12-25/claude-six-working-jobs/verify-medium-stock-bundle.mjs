// Read-only check of this bundle: every pin, then the stock one-site shop job verifier on each installed site.
//   node BUNDLE/verify-bundle.mjs        (from the root of a checkout with the patch applied; no browser, no Builder)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const load = path => import(pathToFileURL(process.cwd() + '/' + path)), sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { verifyReviewedGeneralStoreJob } = await load('tools/civilization/reviewed-general-store.mjs'), evidence = new URL('./evidence/', import.meta.url);
for (const name of await readdir(evidence)) {
  const store = new Map(), at = file => new URL(name + '/' + file, evidence), read = async file => { const bytes = await readFile(at(file)); store.set(sha(bytes), bytes); return bytes; };
  const entry = JSON.parse(await readFile(at('entry.json'))), original = await read('original-source.json'), manifest = sha(await read('private-manifest.json'));
  assert.equal(sha(original), entry.sourceVersion);
  for (const site of (await readdir(at('.'))).filter(file => /^site-\d+$/.test(file))) {
    const receipt = JSON.parse(await readFile(at(site + '/job-ready-receipt.json'))), pin = {};
    for (const [key, file] of Object.entries({ pair: 'native-pair.json', native: 'native-report.json', report: 'actual-job-report.json', ledger: 'ledger.json', workdays: 'workdays.json', coldAudit: 'cold-audit.json', front: 'front.png', counter: 'counter.png', coldCounter: 'cold-counter.png' })) pin[key] = sha(await read(site + '/' + file));
    assert.deepEqual({ ...pin, manifest }, Object.fromEntries(Object.entries(receipt.pins)));
    const { scope, plot } = JSON.parse(await readFile(at(site + '/actual-job-report.json'))), { placement, paving } = JSON.parse(await readFile(at(site + '/native-pair.json'))), e = artifactSha256 => ({ artifactSha256 });
    const pins = await verifyReviewedGeneralStoreJob({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, readArtifact: key => store.get(key),
      site: { scope: { ...scope, classification: 'village', biome: entry.biome, turns: 0, placementAuthority: 'ordinary', servicePath: 'ordinary', origin: plot.origin, placementSha256: sha(placement), pavingSha256: sha(paving), runtimeDependenciesSha256: manifest },
        evidence: { bearing: e(pin.native), road: e(pin.native), gameplay: e(pin.report), settingsSave: e(pin.report), offlineRecovery: e(pin.report) } },
      artifact: { site: scope.site, pairSha256: pin.pair, ledgerSha256: pin.ledger, workdaysSha256: pin.workdays, coldAuditSha256: pin.coldAudit, frontSha256: pin.front, counterSha256: pin.counter, coldCounterSha256: pin.coldCounter } });
    console.log(name + ' ' + site + ' (' + scope.site + '): the installed job passes the stock verifier (' + pins.length + ' evidence pins). Not a catalog approval.');
  }
}
