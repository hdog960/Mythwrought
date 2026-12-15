import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { indexReviewedTerrainRuns, openReviewedAuthoredTerrain, readReviewedAuthoredStage } from '../src/civilization/reviewed-authored-terrain.mjs';
import { FOUR_REGION_GENERATOR } from '../src/manual-biomes/profile-world.mjs';
import { expandTerrainRuns } from '../src/terrain-save-runs.mjs';
import { openManual14CityTownReceipts } from '../tools/civilization/inspect-manual14-city-town-receipts.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const archiveRoot = new URL('../assets/civilization/negative88-authored/', import.meta.url);

test('both exact published authored terrain indexes retain every selected row and source pin', async () => {
  const pinned = [
    ['terrain-runs.json.gz', '637fc7f34264bfce6e72acb431b226913e748f7e7b06d3c0e17358b93dc711e5'],
    ['terrain-runs-v2.json.gz', 'f6ade835534b2235f7bd8d89c14778a60b2ec938bc4c4793a4e80a2f01bb7f71'],
  ];
  for (const [path, expected] of pinned) {
    const archive = await readFile(new URL(path, archiveRoot));
    assert.equal(sha(archive), expected);
    const { seed, generator, version, sites: packedSites } = JSON.parse(gunzipSync(archive));
    const terrain = indexReviewedTerrainRuns({ seed, generator, packedSites, version });
    assert.ok(terrain);
    for (const source of packedSites) {
      const { edits } = JSON.parse(expandTerrainRuns({ seed, runs: source.runs }));
      const site = terrain.sites.find(row => row.site === source.site);
      assert.deepEqual(site, { site: source.site, sha256: source.sha256, buildings: source.buildings,
        runs: source.runs.length, rows: edits.length });
      const readback = edits.map(([x, y, z]) => [x, y, z, terrain.get(x, y, z)]);
      assert.equal(sha(JSON.stringify(readback)), sha(JSON.stringify(edits)));
    }
  }
});

test('the original Sunford and second Desert Town name their registered materials without substituting cells', async () => {
  const { sources, report: { seed, generator } } = await openManual14CityTownReceipts();
  const terrain = await openReviewedAuthoredTerrain({ seed, generator, sources });
  assert.ok(terrain);
  const counts = [];
  for (const source of sources) {
    const stage = await readReviewedAuthoredStage({ seed, generator, ...source });
    const base = stage.staged.base[0];
    const edits = JSON.parse(base).edits;
    const readback = edits.map(([x, y, z]) => [x, y, z, terrain.get(x, y, z)]);
    assert.equal(sha(JSON.stringify({ schema: 1, seed, edits: readback })), sha(base));
    counts.push([readback.filter(row => row[3] === 261).length, readback.filter(row => row[3] === 346).length]);
  }
  assert.deepEqual(counts, [[465, 438], [390, 0]]);
  assert.equal(terrain.get(0, 11, 0), undefined);

  const checked = id => [
    { site: sources[0].site, sha256: sources[0].sha256, buildings: 1, runs: [[0, 10, 0, id]] },
    { site: sources[1].site, sha256: sources[1].sha256, buildings: 1, runs: [[100, 10, 100, 3]] },
  ];
  assert.equal(indexReviewedTerrainRuns({ seed, generator, packedSites: checked(261) }).get(0, 10, 0), 261);
  assert.equal(indexReviewedTerrainRuns({ seed, generator: FOUR_REGION_GENERATOR, packedSites: checked(261) }), null);
  assert.equal(indexReviewedTerrainRuns({ seed, generator, packedSites: checked(71) }), null);
  assert.equal(indexReviewedTerrainRuns({ seed, generator, packedSites: checked(1000000) }), null);
});
