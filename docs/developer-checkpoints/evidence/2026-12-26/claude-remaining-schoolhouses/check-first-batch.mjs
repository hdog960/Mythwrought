// From a clean checkout at e30d4a143 or later: apply the patch, copy evidence/docs into the repo, then run from the repo root:
//   node <this folder>/check-evidence.mjs
// Read only. Re-derives every registry row from the pinned original, replays the repo's own job verifier on the packaged bytes, and runs the pool reader and projector.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const repo = process.cwd(), load = p => import(pathToFileURL(join(repo, p))), sha = b => createHash('sha256').update(b).digest('hex'), hash = v => sha(JSON.stringify(v)), k = p => p.join(',');
const {verifyReviewedRegisteredSchoolJobSite} = await load('tools/civilization/reviewed-registered-school-job.mjs'), {verifyCompanionPins} = await load('tools/civilization/read-tracked-pool-receipt.mjs');
const {projectVerifiedPool} = await load('tools/civilization/verified-pool-projection.mjs'), {originalInstitutionPlacement} = await load('src/civilization/original-institution.mjs'), {requireNewAlphaBuilding} = await load('src/civilization/alpha-building-scope.mjs');
const registry = readFileSync(join(repo, 'src/civilization/ordinary-registered-school.mjs'), 'utf8'), rows = JSON.parse(readFileSync(new URL('./pool-rows.json', import.meta.url))), receipts = new Map();
// The walk is the shortest path over the original's own walk cells, trying north, east, south, west. This rule reproduces all 21 rows already in the registry.
function walk(blueprint, from, to) { const nav = new Set(blueprint.navigation.filter(n => n.mode === 'walk').map(n => k(n.at))), queue = [from], prior = new Map([[k(from), null]]);
  for (const p of queue) { if (k(p) === k(to)) break; for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const n = [p[0] + dx, p[1], p[2] + dz]; if (nav.has(k(n)) && !prior.has(k(n))) { prior.set(k(n), p); queue.push(n); } } }
  const out = []; for (let p = to; p; p = prior.get(k(p))) out.unshift(p); return out; }
for (const row of rows) {
  const dir = join(repo, row.evidence.receiptPath.slice(0, row.evidence.receiptPath.lastIndexOf('/'))), read = name => readFileSync(join(dir, name)), receipt = JSON.parse(read('job-ready-receipt.json')), {entry} = receipt;
  requireNewAlphaBuilding({canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion}); assert.deepEqual([entry.canonicalId, entry.sourceVersion], [row.id, row.version]);
  const original = read('original-source.json'), blueprint = JSON.parse(original); assert.equal(sha(original), row.version);
  const room = kind => { const found = blueprint.spaces.filter(s => s.kind === kind); assert.equal(found.length, 1); return found[0].access; }, cells = walk(blueprint, room('teacher-area'), room('classroom'));
  const doors = blueprint.openings.filter(o => o.kind === 'door' && cells.some(c => k(c) === k(o.at))); assert(doors.length <= 1);
  const authored = {digest: hash(entry.placement), course: cells.map(([x, y, z]) => [x + .5, y, z + .5]), doorway: doors[0] ? {kind: 'door', at: doors[0].at, facing: doors[0].facing, plannedClosure: doors[0].plannedClosure} : null, ...(entry.classes[0] === 'town' && {settlement: 'town'})};
  for (const line of [[row.id, row.version], [row.id, authored], [row.id, hash(originalInstitutionPlacement(blueprint, row.version).placement)]]) assert(registry.includes('\n  ' + JSON.stringify(line) + ','), 'registry row differs from the original: ' + row.id);
  assert(verifyCompanionPins(receipt, read), 'pool reader refuses the companions');
  const artifacts = new Map(readdirSync(dir).map(name => { const bytes = read(name); return [sha(bytes), bytes]; }));
  const pins = await verifyReviewedRegisteredSchoolJobSite({entry, prefab: {evidence: {authoredRole: {artifactSha256: row.version}}}, sites: receipt.sites, readArtifact: async pin => { assert(artifacts.has(pin)); return artifacts.get(pin); }});
  assert.deepEqual(pins, receipt.typedPins); assert.equal(receipt.admitted, false); receipts.set(row.evidence.receiptPath, receipt);
  const s = receipt.sites[0].scope; console.log('ok', row.id, s.site, s.classification, 'origin', s.origin.join(','));
}
const pool = projectVerifiedPool({revision: 0, registry: {approvedCount: 0, alphaTarget: 1515}, rows: rows.map(r => ({...r, stage: 'job-ready'})), eligibilityPool: {workingJobCandidates: rows, workerFreeCandidates: []}}, [], path => receipts.get(path));
assert.deepEqual([pool.count, pool.dispatchableCount, pool.excluded.length], [rows.length, rows.length, 0]); console.log('pool projector:', pool.dispatchableCount, 'of', rows.length, 'dispatchable');
