import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditRedwashCounter } from './village-plot-replay.mjs';

const [redwashPath, extensionPath, uniPath] = process.argv.slice(2);
assert.ok(redwashPath && extensionPath && uniPath, 'Pass the Redwash fixture, six-building fixture and detached UNI checkout');
const uniHead = '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d';
const git = (...args) => execFileSync('git', args, { cwd: uniPath, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), uniHead);
assert.equal(git('status', '--porcelain'), '');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const proof = await json(new URL('../../docs/civilization/VILLAGE_SIX_BUILDING_CLOSED_GAME_EVIDENCE.json', import.meta.url));
const [redwash, extension] = await Promise.all([json(redwashPath), json(extensionPath)]);
const hash = value => createHash('sha256').update(value).digest('hex');
assert.equal(hash(redwash.record), proof.qualification.redwashWitnessSha256);
assert.equal(hash(extension.record), proof.digest);
const { plots, site, seed, generator } = JSON.parse(JSON.parse(extension.record).raw);
const { canonicalId, sourceVersion, origin, turns } = redwash.candidate.plan;
assert.equal(hash(JSON.stringify(redwash.blueprint)), sourceVersion);
const admitted = plots.find(plot => plot.canonicalId === canonicalId);
assert.deepEqual(admitted, { canonicalId, sourceVersion, origin, turns });
const access = auditRedwashCounter(redwash, extension, plan =>
  JSON.stringify(admitted) === JSON.stringify({ canonicalId: plan.canonicalId, sourceVersion: plan.sourceVersion,
    origin: plan.origin, turns: plan.turns }));
const load = file => import(pathToFileURL(resolve(uniPath, 'src', file)).href);
const [{ starterConsumables }, { planCommerceSettlement }] = await Promise.all([
  load('age-of-endurance/starter-consumables.mjs'), load('age-of-discovery/commerce-settlement.mjs'),
]);
const ration = starterConsumables.find(item => item.id === 'artifice:consumable:trail-ration');
assert.equal(ration?.acquisition.status, 'pending-owner-mapping');
assert.equal(ration.authority, 'candidate-only');
assert.equal(planCommerceSettlement(undefined, undefined, () => false).ok, false);
console.log(JSON.stringify({ site, seed, generator, canonicalId, sourceVersion, uniHead,
  redwashReceiptRevision: 3, villageExtensionReceiptRevision: 4, access,
  provision: { id: ration.id, acquisition: ration.acquisition.status, authority: ration.authority },
  commerceWithoutAuthorityRefused: true, purchaseCommitted: false }, null, 2));
