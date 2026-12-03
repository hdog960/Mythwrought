import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { comparePackedWallVolumes, packWallVolume } from '../../src/building-pool/builder-3/session14-wall-volume.mjs';
import { buildFrostlineCityWall, buildMossarchCityWall, buildSunrackCityWall }
  from '../../src/building-pool/unified/session58-medium-walls.mjs';
import { buildReedcrossCityWall, buildShalegateCityWall } from '../../src/building-pool/unified/regional-city-walls.mjs';
import { buildAlderrootGreenwall, buildDuneclaspFreightCircuit } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { buildAlderrootPanelGateWall, buildDuneclaspPanelGateWall }
  from '../../src/building-pool/unified/large-city-wall-panel-gates.mjs';
import { loadInheritedBuilding } from '../../src/building-pool/unified/source-loader.mjs';

const repo = new URL('../../', import.meta.url);
const docs = new URL('docs/building-pool/unified/', repo);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const limit = .85;

async function checkCohort({ group, volumes }) {
  const { sourcePath, sourceExport, sourceSelection } = group[0];
  let versions;
  if (sourceSelection === 'cohort') {
    const source = await import(new URL(sourcePath, repo));
    const compiled = source[sourceExport]();
    versions = new Map(compiled.map(row => [row.id, row]));
  }
  const reports = [];
  for (const row of group) {
    const built = versions ? versions.get(row.canonicalId) : await loadInheritedBuilding(row);
    assert.equal(built.id, row.canonicalId);
    assert.equal(digest(built), row.version, row.canonicalId);
    const previous = packWallVolume(built);
    reports.push({ id: built.id, version: row.version, occupiedCells: previous.count,
      comparisons: volumes.map(candidate => ({ canonicalId: candidate.id,
        maxD4: comparePackedWallVolumes(candidate, previous).max })),
    });
  }
  return reports;
}

if (!isMainThread) {
  parentPort.postMessage(await checkCohort(workerData));
} else {
  const bound = JSON.parse(await readFile(new URL('bound-roadmap-3b.json', docs), 'utf8'));
  const rows = bound.rows.filter(row => row.slot.startsWith('roadmap-3b/city-wall/'));
  assert.equal(rows.length, 38);
  assert.equal(new Set(rows.map(row => row.canonicalId)).size, rows.length);
  const released = process.argv.includes('--session58');
  const regional = process.argv.includes('--regional');
  const authored = released ? [buildSunrackCityWall(), buildMossarchCityWall(), buildFrostlineCityWall()]
    : regional
    ? [buildShalegateCityWall(), buildReedcrossCityWall()]
    : [buildDuneclaspFreightCircuit(), buildAlderrootGreenwall()];
  const versions = authored.map(digest);
  const volumes = authored.map(packWallVolume);
  const cohorts = Map.groupBy(rows, row => [row.sourcePath, row.sourceExport, row.sourceSelection].join('|'));
  const iterator = cohorts.values();
  async function runGroups() {
    const completed = [];
    for (const group of iterator) {
      const groupResult = await new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { group, volumes } });
        worker.once('message', resolve);
        worker.once('error', reject);
        worker.once('exit', code => {
          if (code) reject(new Error(`Wall qualification worker exited with status ${code}`));
        });
      });
      completed.push(...groupResult);
    }
    return completed;
  }
  const compared = (await Promise.all([runGroups(), runGroups(), runGroups()])).flat()
    .sort((a, b) => a.id.localeCompare(b.id));
  assert.equal(compared.length, rows.length);
  const historicalPair = released ? null : comparePackedWallVolumes(volumes[0], volumes[1]);
  const recent = [buildDuneclaspPanelGateWall, buildAlderrootPanelGateWall];
  if (released) recent.push(buildShalegateCityWall, buildReedcrossCityWall);
  const additions = released || regional ? recent.map(build => {
    const blueprint = build();
    return { volume: packWallVolume(blueprint), version: digest(blueprint) };
  }) : [];
  const result = volumes.map(({ id, count }, index) => {
    const comparisons = compared.map(row => ({
      id: row.id, version: row.version, occupiedCells: row.occupiedCells,
      maxD4: row.comparisons.find(entry => entry.canonicalId === id).maxD4,
    }));
    for (const [other, sibling] of volumes.entries()) {
      if (other === index) continue;
      comparisons.push({ id: sibling.id, version: versions[other], occupiedCells: sibling.count,
        maxD4: (historicalPair ?? comparePackedWallVolumes(volumes[index], sibling)).max });
    }
    for (const { volume, version } of additions) {
      comparisons.push({ id: volume.id, version, occupiedCells: volume.count,
        maxD4: comparePackedWallVolumes(volumes[index], volume).max });
    }
    const failures = comparisons.filter(row => row.maxD4 >= limit);
    return { canonicalId: id, version: versions[index], cells: count, comparisonCount: comparisons.length,
      maxD4: Math.max(...comparisons.map(row => row.maxD4)), failures, comparisons };
  });
  const filename = released ? 'session58-medium-walls-history' : regional ? 'regional-city-wall-history' : 'large-city-wall-history';
  const output = new URL(`qualification/${filename}.json`, docs);
  const contents = JSON.stringify({ scope: 'Exact versioned 3B city-wall occupied-volume D4 checks', limit, rows: result }, null, 2) + '\n';
  if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
  else await writeFile(output, contents);
  for (const row of result) {
    assert.deepEqual(row.failures, []);
    console.log(`${row.canonicalId}: ${row.comparisonCount} historical and current geometry comparisons passed`);
  }
}
