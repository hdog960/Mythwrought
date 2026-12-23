// Developer-only. From a pinned Builder and two packed Village healer pairs, writes the unsigned typed inputs the
// owner's receipts need: the exact entry (stock Garden-Court institution contract recipe) and both site scopes.
// Null values wait for the installed runs. It signs, approves and writes no catalog.
//   node tools/civilization/village-healer-typed-inputs.mjs BUILDER PAIR1 PAIR1_SHA256 PAIR2 PAIR2_SHA256 NEW_OUTPUT.json
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { ordinaryVillageHealerFor, healerSettlementFor } from '../../src/civilization/ordinary-village-healer.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { prepareOriginalInstitution } from './original-institution-placement.mjs';
import { receiveVillageHealerSite } from './village-healer-site.mjs';

const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');

/** The exact Village entry for one registered healers-house, rederived from the frozen original. */
export async function villageHealerEntry(builder, source) {
  const frozen = await openPinnedBuilderSources(builder), original = frozen.sources.get(source.canonicalId);
  assert.equal(original?.version, source.sourceVersion, 'The pinned Builder has a different original');
  assert.equal(frozen.git('rev-parse', frozen.builderHead + ':' + original.sourcePath), original.sourceBlob, 'Changed producer');
  const { blueprint } = await readPinnedBlueprint(frozen.inherited, original);
  assert.equal(sha(blueprint), source.sourceVersion);
  const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
  const { contract, overlay } = prepareOriginalInstitution(blueprint, source.sourceVersion, createPlacementContract);
  const placement = createPlacementContract({ ...contract, orientations: [0] });
  assert.ok(contract.entrances.length === 1 && overlay.staticPlacements.length === original.placements, 'Incompatible healers-house contract');
  assert.equal(sha(placement), source.placementContractSha256, 'The registered contract pin differs from the stock recipe');
  return { canonicalId: source.canonicalId, sourceVersion: source.sourceVersion, role: 'healer', placementContractSha256: sha(placement),
    classes: [healerSettlementFor(source)], biome: source.biome, source: { path: original.sourcePath, blob: original.sourceBlob }, placement };
}

/** One unsigned site scope from an authenticated pair; the build pin and installed evidence wait for the run. */
export function villageHealerSiteInputs(received) {
  const { scope, plot, placementSha256, pavedStageSha256, beforeSha256, pairSha256, source } = received;
  return { scope: { site: scope.site, seed: scope.seed, generator: scope.generator, biome: source.biome, classification: healerSettlementFor(source),
    origin: plot.origin, turns: plot.turns, placementAuthority: 'ordinary', servicePath: 'ordinary', placementSha256,
    pavingSha256: pavedStageSha256, baselineSha256: beforeSha256, runtimeDependenciesSha256: null },
  evidence: { bearing: pairSha256, road: pairSha256, gameplay: null, settingsSave: null, offlineRecovery: null } };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [builder, pair1, pin1, pair2, pin2, output] = process.argv.slice(2);
  const read = async file => { const bytes = await readFile(file); return file.endsWith('.gz') ? gunzipSync(bytes) : bytes; };
  const sites = [];
  for (const [file, pairSha256] of [[pair1, pin1], [pair2, pin2]]) sites.push(receiveVillageHealerSite(await read(file), { pairSha256 }));
  assert.equal(sites[0].source, sites[1].source, 'Both pairs must hold the same registered healers-house');
  assert.notEqual(sites[0].scope.seed, sites[1].scope.seed, 'The two Villages must be in different worlds');
  const source = ordinaryVillageHealerFor(sites[0].plot);
  const inputs = { status: 'unsigned inputs; null values wait for the installed runs', entry: await villageHealerEntry(builder, source),
    // Garden-Court typed route: the authored role is the original itself; each site's three installed pins are its treatment run.
    prefabAuthoredRole: source.sourceVersion,
    sites: sites.map(villageHealerSiteInputs) };
  await writeFile(output, JSON.stringify(inputs, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ output, entry: { ...inputs.entry, placement: undefined }, sites: inputs.sites.map(({ scope }) => scope.site) }));
}
