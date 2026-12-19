import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { encodeVillagePlacementStage, MAX_VILLAGE_PLACEMENT_STAGE_LENGTH } from '../src/civilization/placement-stage.mjs';
import { fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { inspectPlacementVisualPreflight } from '../tools/civilization/inspect-placement-visual-preflight.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const scope = { site: 'civ:surface-v1:19:3:4', seed: 19, generator: 'mythwrought-world-ascension-v120' };
const plot = { canonicalId: 'r1:house:desert:small:001', sourceVersion: 'a'.repeat(64), origin: [10, 4, 20], turns: 0 };

// Synthetic serializer control only. No original was built or mounted.
function fixture({ type = 'placement', roofOwner = true, plans = [plot], otherScope = scope } = {}) {
  const profile = JSON.stringify(fourRegionProfile(otherScope.seed, otherScope.generator));
  const rawProfile = JSON.stringify({ version: 1, checksum: saveFingerprint(profile), raw: profile });
  const before = { base: [JSON.stringify({ schema: 1, seed: otherScope.seed, edits: [] }), null, null],
    profile: [rawProfile, rawProfile], pack2: [null,null,null], manual14: [null,null], pack5: [null,null,null],
    ...(roofOwner ? { pack3: [null,null] } : {}) };
  const primary = JSON.stringify({ schema: 1, seed: otherScope.seed, edits: [[10,3,20,3]] });
  const staged = { ...before, base: [primary, JSON.stringify({ version: 1, seed: otherScope.seed,
    checksum: saveFingerprint(primary), raw: primary }), before.base[0]] };
  const phases = { placement: {}, road: { road: [{ at: [10,3,20], prior: 3, state: { id: 71, rotation: 0 } }] },
    service: { service: plot.canonicalId }, extension: { extension: 'test-extension' } };
  return Buffer.from(encodeVillagePlacementStage({ ...otherScope, plans, before, staged, ...phases[type] }));
}
const review = (record, fields = {}) => inspectPlacementVisualPreflight(record,
  { expectedSha256: sha(record), scope, plot, ...fields });

test('exact six-owner placement draft yields only frozen descriptive metadata', () => {
  const record = fixture(), out = review(record);
  assert.equal(out.kind, 'development-visual-input-only');
  assert.equal(out.placementSha256, sha(record));
  assert.deepEqual([out.scope,out.plot],[scope,plot]);
  assert.deepEqual(Object.keys(out.stagedOwnerShape),['base','profile','pack2','manual14','pack5','pack3']);
  assert.deepEqual(out.stagedOwnerShape.pack3,{slots:2,populated:0});
  assert.equal(out.stagedOwnerShape.base.populated,3);
  assert.ok(Object.isFrozen(out)&&Object.isFrozen(out.plot.origin)&&Object.isFrozen(out.stagedOwnerShape.base));
  assert.deepEqual(Object.keys(out), ['kind','placementSha256','scope','plot','stagedOwnerShape']);
});
test('wrong validated phase refuses even with a matching independent hash and scope', () => {
  for (const type of ['road','service','extension']) {
    const bytes = fixture({type});
    assert.throws(() => review(bytes), /placement-only/);
  }
});
test('foreign scope, source id/version and exact pose cannot borrow the fixture', () => {
  const record=fixture();
  assert.throws(()=>review(record,{scope:{...scope,site:'civ:surface-v1:19:3:5'}}),/scope/);
  assert.throws(()=>review(record,{scope:{...scope,site:'civ:surface-v1:019:3:4'}}),/scope/);
  for(const changed of [{canonicalId:'r1:house:desert:small:002'},{sourceVersion:'b'.repeat(64)},
    {origin:[11,4,20]},{turns:1}]) assert.throws(()=>review(record,{plot:{...plot,...changed}}),/original or pose/);
  assert.throws(()=>review(fixture({plans:[plot,{...plot,canonicalId:'r1:house:desert:small:002'}]})),/single original/);
});
test('raw tamper either disagrees with external hash or fails the stock record parser', () => {
  const record=fixture(), invalid=Buffer.concat([record,Buffer.from('x')]);
  assert.throws(()=>review(invalid,{expectedSha256:sha(record)}),/digest/);
  assert.throws(()=>review(invalid),/stage/);
  const foreignSource = fixture({plans:[{...plot,sourceVersion:'b'.repeat(64)}]});
  assert.throws(()=>review(foreignSource,{expectedSha256:sha(record)}),/digest/);
  assert.throws(()=>review(foreignSource),/original or pose/);
  assert.throws(()=>review(record,{expectedSha256:undefined}),/digest/);
  assert.throws(()=>review(Buffer.alloc(MAX_VILLAGE_PLACEMENT_STAGE_LENGTH+1)),/limit/);
});
test('legacy owner shape is refused even when its placement serializes correctly', () => {
  assert.throws(()=>review(fixture({roofOwner:false})),/six owner/);
});

test('CLI explains independent pins, accepts raw stdin and refuses a genuine-format wrong phase', () => {
  const cli = fileURLToPath(new URL('../tools/civilization/check-placement-visual-input.mjs', import.meta.url));
  const call = (args, input) => spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8' });
  const help = call(['--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /independently reviewed/);
  assert.match(help.stdout, /stdin/);
  const args = (bytes, origin = plot.origin.join(',')) => [sha(bytes), scope.site, scope.generator,
    plot.canonicalId, plot.sourceVersion, origin, String(plot.turns)];
  const bytes = fixture();
  const good = call(args(bytes), bytes);
  assert.equal(good.status, 0, good.stderr);
  assert.equal(good.stderr, '');
  assert.deepEqual(JSON.parse(good.stdout), review(bytes));
  assert.equal(call(args(bytes), bytes).stdout, good.stdout);
  const road = fixture({ type: 'road' });
  const wrong = call(args(road), road);
  assert.equal(wrong.status, 1);
  assert.equal(wrong.stdout, '');
  assert.match(wrong.stderr, /placement-only/);
  for (const cmd of [[], [...args(bytes), '--extra'], args(bytes, '10,4e0,20')]) {
    const bad = call(cmd, bytes);
    assert.equal(bad.status, 2);
    assert.equal(bad.stdout, '');
    assert.match(bad.stderr, /Usage:/);
  }
});
