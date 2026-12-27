// Run from the patched development checkout. The evidence lives beside this script.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const base = '0d877b0578aabd1c469ed6a2ca013a1f2f1ad944';
const git = (...args) => execFileSync('git', args, {maxBuffer:128*1024*1024});
const root = fileURLToPath(new URL('.', import.meta.url));
const hash = b => createHash('sha256').update(b).digest('hex');
const game = path => import(pathToFileURL(resolve(path)));
const {allowsNewAlphaBuilding} = await game('src/civilization/alpha-building-scope.mjs');
const {generalStoreSources:arcaneFixtureSources} = await game('src/civilization/original-general-store.mjs');
const manifest = 'assets/civilization/alpha-1515-scope.mjs';
const catalog = 'assets/civilization/ordinary-desert-production/production-approvals.json.gz';
for (const f of [manifest,catalog]) assert.equal(hash(readFileSync(f)),hash(git('show',base+':'+f)),f);
const {admissions} = JSON.parse(gunzipSync(readFileSync(catalog)));
const prior = readFileSync(resolve(root,'prior-exclusions.json'));
assert.equal(hash(prior),'5290449f708580382e2d11c199c0dac36355c21976f76e25f661caeaf721b7ba');
const {exclusions} = JSON.parse(prior);
const ids = new Set(), versions = new Set();
console.log('Base',base,'admissions',admissions.length,'prior exclusions',exclusions.length,'Alpha SHA-256',hash(readFileSync(manifest)));
for (const key of readdirSync(resolve(root,'sources')).sort()) {
  const bytes = readFileSync(resolve(root,'sources',key,'original-source.json'));
  const {id:canonicalId} = JSON.parse(bytes), sourceVersion = hash(bytes);
  const selected = arcaneFixtureSources.filter(s=>s.key===key);
  assert.equal(selected.length,1,key);
  assert.deepEqual([canonicalId,sourceVersion],[selected[0].canonicalId,selected[0].sourceVersion]);
  assert.match(canonicalId,/^r2:(potion-shop|magic-shop|jeweler):/);
  assert(allowsNewAlphaBuilding({canonicalId,sourceVersion}));
  assert(!ids.has(canonicalId) && !versions.has(sourceVersion),'Repeated source '+key);
  assert(![...admissions,...exclusions].some(r=>r.canonicalId===canonicalId||r.sourceVersion===sourceVersion),key);
  ids.add(canonicalId);
  versions.add(sourceVersion);
  console.log('Alpha, unadmitted, distinct',canonicalId,sourceVersion);
}
assert(ids.size>0);
const files = git('ls-tree','--name-only','-r',base,'--','docs').toString().split('\n')
  .filter(p=>/[^/]*(receipt|job-ready|job-proof|handoff)[^/]*\.json(\.gz)?$/i.test(p));
const terms = [...ids,...versions];
const plain = files.filter(p=>!p.endsWith('.gz'));
for (let i=0;i<plain.length;i+=150) {
  try {
    const match = git('grep','-l','-F',...terms.flatMap(t=>['-e',t]),base,'--',...plain.slice(i,i+150));
    assert.fail('Review the exact match in '+match);
  } catch (e) { if(e.status!==1)throw e; }
}
let history = 0;
for (const file of files.filter(p=>p.endsWith('.gz'))) {
  const text = gunzipSync(git('show',base+':'+file)).toString();
  if (!terms.some(t=>text.includes(t))) continue;
  const rows = JSON.parse(text).reconciliation.filter(r=>ids.has(r.canonicalId)||versions.has(r.sourceVersion));
  assert(rows.length,file);
  for (const r of rows) {
    assert.deepEqual(r.inherited,{geometry:true},file);
    if(r.action==='automated-verification') {
      assert.equal(r.canonicalId,'r2:jeweler:desert:medium:01');
      assert.equal(r.sourceVersion,'0fb0a569ae425dda938dc53ea528a87169e251fd83ea5d442b5831c548d84d96');
      assert.equal(r.dependency,'version-specific native and applicable installed evidence');
    }else assert.equal(r.action,'shared-correction',file);
  }
  history++;
}
console.log('Checked',files.length,'tracked receipt and handoff files. Geometry-only reconciliations:',history);
