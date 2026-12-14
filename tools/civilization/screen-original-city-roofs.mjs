import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { Pack3UncertifiedRotation, resolveAuthoredPack3Asset, resolvePack3BuilderAsset } from '../../src/builder-assets/pack3.mjs';
import { pack3AssetBudget, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT as maximumVertices,
  PACK3_RUNTIME_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, geometryDirectory, ...ids] = process.argv.slice(2);
assert.ok(builder && output && geometryDirectory && ids.length > 0 && ids.length <= 16 && new Set(ids).size === ids.length,
  'Pass BUILDER OUTPUT GEOMETRY_DIRECTORY and up to sixteen original City institutions.');
const began = performance.now();
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const facings = ['north', 'east', 'south', 'west'];
const byteLimit = maximumVertices * 9 * Float32Array.BYTES_PER_ELEMENT;
const foundationRange = [4, 22];
const rows = [];
let transferReads = 0, archiveReads = 0;

function possibleSections(roof) {
  const heights = [...new Set(roof.map(({ at }) => at[1]))];
  const signatures = new Map();
  for (let y = foundationRange[0]; y <= foundationRange[1]; y++) {
    const sections = heights.map(height => runtimeSectionForY(y + height));
    const signature = sections.join(',');
    if (!signatures.has(signature)) signatures.set(signature, { y, byHeight: new Map(heights.map((height, i) => [height, sections[i]])) });
  }
  return [...signatures.values()];
}

function firstRoofFit(roof, overlay, turns, profiles) {
  const authored = overlay.authoredRoofOrientations === true;
  const resolveAsset = authored ? resolveAuthoredPack3Asset : resolvePack3BuilderAsset;
  let checked = 0;
  for (const turn of turns) {
    const plan = { turns: turn, origin: [0, 0, 0], entrances: [{ facing: facings[turn] }] };
    const { at } = housePositions(overlay, plan);
    let placed;
    try {
      placed = roof.map(cell => ({ at: at(cell.at), cost: pack3AssetBudget(cell.asset,
        (resolveAsset(cell.asset, cell.orientation).yaw + turn) % 4, authored) }));
    } catch (error) {
      if (error instanceof Pack3UncertifiedRotation) continue;
      throw error;
    }
    for (const { y, byHeight } of profiles) {
      for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
        checked++;
        const chunks = new Map();
        let refused = false;
        for (const { at: [dx, dy, dz], cost } of placed) {
          const key = [Math.floor((x + dx) / CHUNK_SIZE), byHeight.get(dy), Math.floor((z + dz) / CHUNK_SIZE)].join(',');
          const chunk = chunks.get(key) ?? { raw: 0, vertices: 0, bytes: 0 };
          chunk.raw += cost.raw;
          chunk.vertices += cost.vertices;
          chunk.bytes += cost.bytes;
          if (chunk.raw > maximumVertices && (chunk.vertices > maximumVertices || chunk.bytes > byteLimit)) {
            refused = true;
            break;
          }
          chunks.set(key, chunk);
        }
        if (!refused) return { checked, witness: { turns: turn, origin: [x, y, z],
          peakVertices: Math.max(0, ...[...chunks.values()].map(chunk => chunk.raw <= maximumVertices ? chunk.raw : chunk.vertices)) } };
      }
    }
  }
  return { checked };
}

for (const canonicalId of ids) {
  const entry = inherited.get(canonicalId), original = sources.get(canonicalId);
  assert.ok(original && ['civic-hall', 'embassy', 'castle-palace'].includes(entry?.category) && entry.size !== 'small');
  assert.equal(git('rev-parse', builderHead + ':' + original.sourcePath), original.sourceBlob);
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, geometryDirectory);
  archiveReads += Number(archiveRead);
  transferReads += Number(!archiveRead);
  const record = { canonicalId, sourceVersion: original.version, dimensions: entry.dimensions, sourcePath: original.sourcePath };
  try {
    const { overlay, placement } = originalInstitutionPlacement(blueprint, original.version);
    const roof = overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack3:'));
    record.roofCells = roof.length;
    if (roof.length > PACK3_RUNTIME_LIMIT) {
      record.state = 'construction-overlay-limit';
    } else {
      const profiles = possibleSections(roof);
      Object.assign(record, firstRoofFit(roof, overlay, placement.orientations, profiles));
      record.state = record.witness ? 'within-screened-roof-budget' : 'outside-screened-roof-budget';
    }
  } catch (error) {
    record.state = 'original-source-exception';
    record.reason = error.message;
  }
  rows.push(record);
  console.log(JSON.stringify(record));
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, archiveReads, transferReads, foundationRange,
  maximumVertices, byteLimit, placementQualified: false, rows, milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });
