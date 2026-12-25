import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { link, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Authenticate a loaded blueprint under its frozen catalog's recorded version basis. */
export function authenticatePinnedBlueprint(blueprint, { canonicalId, producerId, version, signature, sourceBlob, versionBasis }) {
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.equal(blueprint.id, producerId ?? canonicalId, 'Original blueprint identity differs from the frozen source record');
  const payloadSha256 = digest(JSON.stringify(blueprint));
  if (versionBasis === 'compiled-cells-and-source') {
    assert.equal(digest(JSON.stringify(blueprint.cells ?? blueprint.voxels ?? blueprint.placements)), signature,
      'Original compiled cells differ from the authenticated producer signature');
    assert.equal(digest(sourceBlob + '\n' + signature), version, 'Original compiled version differs from the frozen catalog');
  } else {
    assert.equal(payloadSha256, version, 'Original blueprint bytes differ from the catalog version');
  }
  return payloadSha256;
}

// A paired overlay belongs to its frozen producer, not to the generic open-portal path.
const doorFamilies=new Map([
  ['src/building-pool/unified/woodland-and-highland-services.mjs','buildWoodlandAndHighlandOverlays'],
  ['src/building-pool/unified/regional-lighthouses.mjs','buildRegionalLighthouseOverlays'],
]);
// Some frozen repaired sources expose one original-specific paired overlay instead of an array family.
// Only the two audited exporters belonging to this exact pinned repair module are accepted.
const singularDoorFamilies=new Map([
  ['src/building-pool/unified/regional-service-furnishing-repairs.mjs',new Set([
    'buildOchreshadeFurnishingRepairOverlay','buildReedglassFurnishingRepairOverlay',
  ])],
]);
/** A family without its own producer may have paired its doors with the game's standard door builder.
 * That counts only when the builder reproduces the pinned door record exactly; the ordinary path then mounts them. */
export function standardDoorsMatchPinned({sourcePath,pairedDoorOverlay:paired},blueprint,buildHearthsDoorSuccessor) {
  if(!paired||doorFamilies.has(sourcePath)||singularDoorFamilies.has(sourcePath)||!blueprint.placements.some(cell=>cell.role==='door'))return false;
  const {doors}=buildHearthsDoorSuccessor(blueprint);
  return doors.length===paired.doorCount&&createHash('sha256').update(JSON.stringify(doors)).digest('hex')===paired.version;
}
export async function readPinnedHearthDoors(original,blueprint,load,cache=new Map()) {
  const {canonicalId:id,sourcePath,pairedDoorOverlay:paired}=original;
  const singular=singularDoorFamilies.get(sourcePath);
  const exporter=doorFamilies.get(sourcePath)??(singular?.has(paired?.sourceExport)?paired.sourceExport:undefined);
  assert(exporter && paired,'missing-pinned-door-producer');
  assert.equal(authenticatePinnedBlueprint(blueprint,original),original.version);
  const cacheKey=singular?sourcePath+'#'+exporter:exporter;
  if(!cache.has(cacheKey)){
    const producer=(await load(sourcePath))[exporter];
    assert.equal(typeof producer,'function','missing-pinned-door-producer');
    const output=producer();
    assert(singular?!Array.isArray(output)&&output?.original:Array.isArray(output),'unexpected-pinned-door-producer-shape');
    cache.set(cacheKey,singular?[output]:output);
  }
  const matching=cache.get(cacheKey).filter(o=>o.original.id===id);
  assert.equal(matching.length,1,'ambiguous-door-source');
  const [{doors,original:base,staticPlacements}]=matching;
  const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
  assert(hash(base)===original.version && hash(doors)===paired.version && doors.length===paired.doorCount &&
    hash(staticPlacements)===hash(blueprint.placements),'foreign-paired-doors');
  return structuredClone(doors);
}

/** Reuse an exact full-blueprint payload across independent qualification stages. */
export async function readPinnedBlueprint(inherited, original, geometryDirectory) {
  const { canonicalId, version, versionBasis } = original;
  const filename = geometryDirectory && versionBasis !== 'compiled-cells-and-source' ? resolve(geometryDirectory, version + '.json') : null;
  const cached = filename && await readFile(filename).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (cached) {
    assert.equal(createHash('sha256').update(cached).digest('hex'), version, 'Transferred Builder payload hash differs');
    const blueprint = JSON.parse(cached);
    authenticatePinnedBlueprint(blueprint, original);
    return { blueprint, archiveRead: false };
  }
  const blueprint = await inherited.inspectBlueprint(canonicalId, version);
  authenticatePinnedBlueprint(blueprint, original);
  if (filename) {
    const bytes = Buffer.from(JSON.stringify(blueprint));
    await mkdir(geometryDirectory, { recursive: true });
    const temporary = await mkdtemp(resolve(geometryDirectory, '.incoming-'));
    try {
      const staged = resolve(temporary, 'original.json');
      await writeFile(staged, bytes, { flag: 'wx' });
      await link(staged, filename).catch(async error => {
        if (error.code !== 'EEXIST') throw error;
        assert.deepEqual(await readFile(filename), bytes);
      });
    } finally { await rm(temporary, { recursive: true, force: true }); }
  }
  return { blueprint, archiveRead: true };
}

export async function openPinnedBuilderSources(builder) {
  const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
  const git = (...args) => execFileSync('git', args, { cwd: builder, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  assert.equal(git('rev-parse', 'HEAD'), builderHead);
  assert.equal(git('status', '--porcelain'), '');
  const builderTree = git('rev-parse', 'HEAD^{tree}');
  const { createBuildingCatalog, openUnifiedBuildingCatalog } = await import(pathToFileURL(resolve(builder,
    'src/building-pool/unified/catalog.mjs')));

  // Observe the same metadata payloads the original catalog validates and applies.
  const sources = new Map();
  let ledger, repairs;
  let collectingSources = true;
  const inherited = await openUnifiedBuildingCatalog({ async readJson(url) {
    const data = JSON.parse(await readFile(url, 'utf8'));
    if (!collectingSources) return data;
    const file = basename(url.pathname);
    if (file === 'ownership-ledger.json') ledger = data;
    else if (file === 'physical-source-repairs.json') repairs = data.rows;
    else for (const source of data.rows) sources.set(source.canonicalId, source);
    return data;
  } });
  collectingSources = false;
  for (const repair of repairs) {
    const original = sources.get(repair.canonicalId);
    sources.set(repair.canonicalId, {
      ...repair, evidencePath: original.evidencePath ?? original.sourcePath, evidenceBlob: original.evidenceBlob ?? original.sourceBlob,
    });
  }
  assert.equal(sources.size, 3030);
  assert.equal(inherited.query().length, sources.size);
  const eager = [...sources.values()].filter(source => source.sourceSelection === 'array' || source.sourceSelection === 'object');
  return { builderHead, builderTree, git, inherited, createBuildingCatalog, ledger, sources, eager };
}
