import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BLOCK_NAMES } from '../src/blocks.mjs';
import { readRegisteredSnapshot } from '../src/creative-integration/registry-snapshot.mjs';

const [awRoot, uniRoot, ...extra] = process.argv.slice(2);
assert.ok(awRoot && uniRoot && !extra.length, 'Pass detached Aetherwilds and UNI checkouts');
const aetherwilds = '8540637a96455919916bc54a32531982a2790ffb';
const unification = '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d';
const source = (root, path) => pathToFileURL(resolve(root, path)).href;
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
for (const [root, head] of [[awRoot, aetherwilds], [uniRoot, unification]]) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('status', '--porcelain'), '');
}

const { gatewayBlueprint } = await import(source(awRoot, 'src/aetherwilds/gateway.mjs'));
const { CANDIDATE_MATERIALS, SYMBOLS } = await import(source(awRoot, 'src/aetherwilds/material-port.mjs'));
const fenceSource = source(uniRoot, 'src/age-of-integration/aw-material-registry-fence.mjs');
const historic = (await import(fenceSource + '?pinned')).readAWRegistryFence();
const dependencies = new Map([
  '../blocks.mjs', '../voxel.mjs', '../builder-assets/manual-five-pack.mjs',
  '../creative-integration/registry-snapshot.mjs',
].map(path => [path, new URL(path.replace('../', '../src/'), import.meta.url).href]));
const attached = new Set();
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL !== fenceSource || !dependencies.has(specifier)) return next(specifier, context);
    attached.add(specifier);
    return next(dependencies.get(specifier), context);
  },
});
let receiving;
try {
  const { readAWRegistryFence } = await import(fenceSource);
  receiving = readAWRegistryFence();
} finally {
  hooks.deregister();
}
assert.deepEqual(attached, new Set(dependencies.keys()));
const creative = readRegisteredSnapshot();
assert.equal(receiving.creativeRevision, creative.revision);
assert.equal(receiving.completeGlobalReservation, false);

const blueprint = gatewayBlueprint();
const counts = new Map();
for (const { material } of blueprint.cells) {
  const symbol = 'aw:' + material;
  counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
}
const normalize = name => String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
const labels = [...new Set([...Object.values(BLOCK_NAMES), ...creative.records.map(record => record.name)])];
const materials = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([symbol, cells]) => {
  const rows = CANDIDATE_MATERIALS.filter(material => material.id === symbol);
  assert.equal(rows.length, 1);
  assert.equal(SYMBOLS.filter(id => id === symbol).length, 1);
  const [material] = rows;
  assert.equal(material.solid, true);
  assert.deepEqual(material.boxes, [[0, 0, 0, 1, 1, 1]]);
  return { symbol, cells, descriptorSha256: sha256(material), material,
    matchingHostLabels: labels.filter(label => normalize(label) === normalize(symbol.slice(3))) };
});
assert.equal(materials.length, 4);
assert.equal(materials.reduce((total, row) => total + row.cells, 0), blueprint.cells.length);
const registered = new Set(receiving.ids), formerlyRegistered = new Set(historic.ids);
const summarize = ({ ids, ...scope }) => ({ ...scope, knownIdCount: ids.length, knownIdSha256: sha256(ids) });
console.log(JSON.stringify({
  sources: { aetherwilds, unification },
  blueprintSha256: sha256(blueprint), materials,
  historicFence: summarize(historic), receivingFence: summarize(receiving),
  addedKnownIds: receiving.ids.filter(id => !formerlyRegistered.has(id)),
  removedKnownIds: historic.ids.filter(id => !registered.has(id)),
  approvedNumericMapSupplied: false, allocationsMade: false,
}, null, 2));
