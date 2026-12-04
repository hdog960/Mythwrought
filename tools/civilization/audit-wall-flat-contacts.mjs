import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const [receiver, builder] = process.argv.slice(2);
const [receiverHead, sourceHead] = ['f7e68a3a2b58c63cef5b6e8834b1ba43073e6932', 'adcdef7351e4c18a0129c50624cad4f7889e828b'];
function check(root, head) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('status', '--porcelain'), '');
}
check(receiver, receiverHead);
check(builder, sourceHead);
const load = (root, path) => import(pathToFileURL(join(root, path)));
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const [{ openUnifiedBuildingCatalog }, { createWallPlacementContract }, { discoverSettlementSite,
  readSettlementBearingColumn, settlementBiomeAt }, { FourRegionWorld, fourRegionProfile }, { Pack2LiveWorld }] = await Promise.all([
  load(builder, 'src/building-pool/unified/catalog.mjs'), load(builder, 'src/building-pool/unified/wall-placement.mjs'),
  load(receiver, 'src/civilization/site-discovery.mjs'), load(receiver, 'src/manual-biomes/profile-world.mjs'),
  load(receiver, 'src/pack2-world.mjs'),
]);
const catalog = await openUnifiedBuildingCatalog({ readJson: json });
const intake = await json(join(receiver, 'docs/civilization/BUILDER_INTAKE_EVIDENCE.json'));
const authored = await json(join(builder, 'docs/building-pool/unified/qualification/session58-medium-walls-placement.json'));
const offsets = [-48, -24, 0, 24, 48];
const results = [];
for (const { canonicalId, sourceVersion, trials } of intake.walls) {
  const { criteria } = authored.rows.find(row => row.canonicalId === canonicalId);
  const { blueprint } = await catalog.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(hash(blueprint), sourceVersion);
  assert.equal(criteria.maxSurfaceRise, 0);
  const { placement } = createWallPlacementContract(blueprint, criteria);
  const [width, , depth] = placement.dimensions;
  const ordered = placement.foundations.toSorted(([x, z], [otherX, otherZ]) => z - otherZ || x - otherX);
  const contacts = Array.from({ length: 17 }, (_, i) => ordered[Math.round(i * (ordered.length - 1) / 16)]);
  for (const trial of trials) {
    const generator = 'mythwrought-world-ascension-v2';
    const world = new Pack2LiveWorld(new FourRegionWorld(trial.seed, fourRegionProfile(trial.seed, generator)));
    const [, , , rx, rz] = trial.site.split(':').map(Number);
    const site = discoverSettlementSite(world, rx, rz);
    assert.equal(site.id, trial.site);
    const refusals = {}, shortlisted = [], cache = new Map();
    function get(x, z) {
      const id = `${x},${z}`;
      if (!cache.has(id)) cache.set(id, settlementBiomeAt(x, z, trial.seed) === site.biome ?
        readSettlementBearingColumn(world, x, z) : null);
      return cache.get(id);
    }
    const [cx, , cz] = site.center;
    for (const turns of criteria.orientations) for (const dx of offsets) for (const dz of offsets) {
      const ox = cx + dx - Math.floor((turns % 2 ? depth : width) / 2);
      const oz = cz + dz - Math.floor((turns % 2 ? width : depth) / 2);
      let y, refusal;
      for (const [x, z] of contacts) {
        const [a, b] = [[x, z], [depth - 1 - z, x], [width - 1 - x, depth - 1 - z], [z, width - 1 - x]][turns];
        const column = get(ox + a, oz + b);
        if (!column || column.water) { refusal = 'surface'; break; }
        if (y !== undefined && column.topY !== y) { refusal = 'surface-rise'; break; }
        y = column.topY;
      }
      if (refusal) refusals[refusal] = (refusals[refusal] ?? 0) + 1;
      else shortlisted.push({ origin: [ox, y + 1, oz], turns });
    }
    assert.deepEqual(world.save().edits, []);
    results.push({ id: canonicalId, sourceVersion, seed: trial.seed, site: site.id, dimensions: placement.dimensions,
      authoredCriteria: criteria, attemptedPoses: offsets.length ** 2 * criteria.orientations.length, contactsPerPose: contacts.length,
      distinctColumnReads: cache.size, refusals, shortlisted });
  }
}
console.log(JSON.stringify({ receiverHead, sourceHead, basis: 'Readonly filter for exact flat authored wall placement. Any shortlist still requires the complete planner and physical replay.', offsets, results }, null, 2));
