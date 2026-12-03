import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { openUnifiedBuildingCatalog } from '../../src/building-pool/unified/catalog.mjs';
import { planBuildingPlacement } from '../../src/building-pool/unified/placement.mjs';
import { createHearthFixtureContract, createTradeFixtureContract } from './fixture-placement-contracts.mjs';

const docs = new URL('../../docs/building-pool/unified/', import.meta.url);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
const reports = [
  { file: 'housing-hospitality-originals-native', contract: createHearthFixtureContract, take: row => row.naturalTerrain },
  { file: 'regional-small-houses-native', contract: createHearthFixtureContract },
  { file: 'regional-courts-and-halls-native', contract: createHearthFixtureContract },
  { file: 'hospitality-courtyards-native', contract: createHearthFixtureContract },
  { file: 'inns-and-taverns-native', contract: createHearthFixtureContract },
  { file: 'guesthouses-and-taprooms-native', contract: createHearthFixtureContract, take: row => row.naturalTerrain },
  { file: 'small-dwellings-native', contract: createHearthFixtureContract },
  { file: 'medium-dwellings-native', contract: createHearthFixtureContract },
  { file: 'desert-and-woodland-dwellings-native', contract: createHearthFixtureContract },
  { file: 'mountain-and-snow-dwellings-native', contract: createHearthFixtureContract },
  { file: 'temperate-medium-dwellings-native', contract: createHearthFixtureContract },
  { file: 'desert-and-woodland-large-houses-native', contract: createHearthFixtureContract },
  { file: 'highland-and-winter-large-houses-native', contract: createHearthFixtureContract },
  { file: 'winter-and-temperate-large-houses-native', contract: createHearthFixtureContract },
  { file: 'natural-desert-originals', contract: createHearthFixtureContract },
  { file: 'regional-service-furnishing-repairs-native', contract: createHearthFixtureContract, take: row => row.grading === null },
  { file: 'ridge-and-water-services-native', contract: createHearthFixtureContract },
  { file: 'woodland-and-highland-services-native', contract: createHearthFixtureContract },
  { file: 'regional-lighthouses-native', contract: createHearthFixtureContract },
  { file: 'rushlight-native', contract: createHearthFixtureContract },
  { file: 'last-regional-services-native', contract: createHearthFixtureContract },
  { file: 'trade-native-timber', contract: createTradeFixtureContract },
  { file: 'temple-native-timber', contract: createTradeFixtureContract },
  { file: 'regional-trade-and-culture-native', contract: createTradeFixtureContract },
  { file: 'workshops-and-markets-native', contract: createTradeFixtureContract },
  { file: 'small-temples-native', contract: createTradeFixtureContract },
  { file: 'regional-markets-native', contract: createTradeFixtureContract },
  { file: 'regional-jewelers-native', contract: createTradeFixtureContract },
  { file: 'bookshops-and-butchers-native', contract: createTradeFixtureContract },
  { file: 'medium-temples-native', contract: createTradeFixtureContract },
  { file: 'regional-tailors-native', contract: createTradeFixtureContract },
  { file: 'regional-theaters-native', contract: createTradeFixtureContract },
  { file: 'large-temple-courts-native', contract: createTradeFixtureContract },
  { file: 'large-temple-halls-native', contract: createTradeFixtureContract },
  { file: 'released-temples-native', contract: createTradeFixtureContract },
];
const seen = new Set();
const rows = [];
for (const { file, contract, take = () => true } of reports) {
  const path = `qualification/${file}.json`;
  const evidence = await readFile(new URL(path, docs));
  const { profile, rows: tested } = JSON.parse(evidence);
  for (const row of tested.filter(take)) {
    const { canonicalId, version, origin, contactColumns, replay } = row;
    const entry = catalog.get(canonicalId);
    assert.ok(!seen.has(canonicalId));
    assert.equal(entry.sourceVersion, version);
    assert.equal(entry.disposition, 'provisional');
    assert.equal(entry.placement, null);
    seen.add(canonicalId);
    const blueprint = await catalog.inspectBlueprint(canonicalId, version);
    assert.equal(hash(JSON.stringify(blueprint)), version);
    const turns = row.turns ?? replay.turns;
    const maxFoundationCells = row.maxFoundationCells ?? 3_000;
    const placement = contract(blueprint, { sourceVersion: version, turns, maxFoundationCells });
    assert.deepEqual(placement.dimensions, entry.dimensions);
    assert.equal(placement.foundations.length, contactColumns);
    const foundationFill = row.foundationCells ?? row.foundationFillVoxels ?? row.fillVoxels;
    assert.ok(Number.isInteger(foundationFill) && foundationFill <= placement.maxFoundationCells);
    const entrances = row.entrances ?? [row.entrance];
    const snapshotSha256 = replay.snapshotSha256 ?? replay.snapshotDigest;
    assert.match(snapshotSha256, /^[0-9a-f]{64}$/);

    // Reuse the catalog placement function to check the exported local anchor
    // and orientation. The native receipt below records real terrain behavior.
    const anchorCheck = planBuildingPlacement(placement, { origin, turns }, {
      isClear: () => true,
      surfaceAt: () => ({ kind: placement.surfaceKinds[0], topY: origin[1] - 1, bearing: true }),
      canUseEntrance: () => true,
      canConnectRoad: () => true,
    });
    assert.equal(anchorCheck.ok, true);
    assert.deepEqual(anchorCheck.entrances, entrances);
    rows.push({
      canonicalId, sourceVersion: version, qualification: 'provisional',
      placement,
      testedSite: {
        profile, origin, turns, entrances, foundationFill, approachFill: row.approachFill ?? 0,
        evidence: path, evidenceSha256: hash(evidence),
        snapshotSha256,
        ...(row.grading ? { grading: row.grading } : {}),
      },
    });
  }
}

const output = {
  schema: 'mythwrought.unified-fixture-placement-candidates.v1',
  scope: 'Exact placement contracts used in the isolated generated-terrain fixtures. Site observations are versioned and provisional.',
  rows,
};
const contents = JSON.stringify(output, null, 2).replace(/\[\n\s+(\d+),\n\s+(\d+)\n\s+\]/g, '[$1, $2]') + '\n';
const target = new URL('qualification/fixture-placement-candidates.json', docs);
if (process.argv.includes('--check')) assert.equal(contents, await readFile(target, 'utf8'));
else await writeFile(target, contents);
console.log(`Verified ${rows.length} versioned placement candidates against the unified catalog and native fixture evidence.`);
