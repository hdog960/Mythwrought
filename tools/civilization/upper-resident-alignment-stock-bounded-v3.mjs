import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BLOCK, CHUNK_SIZE, chunkCoord, meshChunk } from '../../src/voxel.mjs';
import { runtimeSectionForY, runtimeMeshKey, UPPER_MIN_Y } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded,
  validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { MAX_INDEXED_TERRAIN_VERTICES } from '../../src/indexed-terrain-geometry.mjs';
import { PACK3_LITERAL_ROOF_MIN_Y } from '../../src/builder-assets/pack3-roof-compaction.mjs';
import { PACK3_ROOF_STRIP_SELECTORS } from '../../src/builder-assets/pack3-roof-instancing.mjs';
import { resolveAuthoredPack3Asset } from '../../src/builder-assets/pack3.mjs';
import { supportsStockPack3RoofInstancing } from '../../src/builder-assets/pack3-live.mjs';
import { createPack3RuntimeStage, pack3AssetBudget, pack3CompactAssetBudget, Pack3ChunkBudgetExceeded,
  PACK3_RUNTIME_LIMIT, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_EXPANDED_INPUT_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { ownerMask } from './prestige-owner-claims.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { orientFoundationContact } from '../../src/civilization/settlement-foundation-centers.mjs';
import { chooseInstitutionHillBase } from '../../src/civilization/institution-hill-base-pick.mjs';
import { rankOrdinaryHillParcels } from './rank-ordinary-hill-parcels.mjs';

const integer = Number.isSafeInteger;
const point = p => Array.isArray(p) && p.length === 3 && p.every(integer);
const size = CHUNK_SIZE;
const empty = new Float32Array();
const cube = new Map([['live:stone', BLOCK.STONE], ['live:wood', BLOCK.WOOD],
  ['builtin:stone', BLOCK.STONE], ['builtin:wood', BLOCK.WOOD]]);
const neighbors = [[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
const v120 = 'mythwrought-world-ascension-v120';
const here = new URL('../../', import.meta.url);

// The shortcut proves only the plain suffix branch of this renderer. Reject
// drift in its private preference thresholds and triangle-pair/index policy.
function checkRenderer() {
  for (const [file, sha] of Object.entries({
    'src/builder-assets/pack3-runtime.mjs': 'd43c03cb43eba52b83b8e6f9244b35e86329b2e1',
    'src/builder-assets/pack3-roof-instancing.mjs': '64fab6fb4118cec0e03e9a86298244ef91b52553',
    'src/terrain-mesh-composition.mjs': 'b85a07ef47ae464c6122563e08ac2d2ec98b01ff',
    'src/indexed-terrain-geometry.mjs': '2e9d30f1dcc4a2f2f37d2215ec5a649d13cf51d9',
    'src/voxel.mjs': '0d42a1a0b86eb9c83871b2fee141d478e1de9f9c',
  })) {
    const b = readFileSync(new URL(file, here));
    assert.equal(createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex'), sha,
      'Recheck shortcut against changed renderer ' + file);
  }
}

function tile(asset, orientation, authoredRoof, literal) {
  const cost = (mask, high) => pack3CompactAssetBudget(asset, orientation, authoredRoof, mask, high);
  const plain = cost(0, false), chosen = literal ? cost(0, true) : plain;
  const minInputs = Math.min(...Array.from({ length: 16 }, (_, m) => Math.min(cost(m, true).raw, cost(m, false).raw)));
  const minBytes = Math.min(...Array.from({ length: 16 }, (_, m) => cost(m, false).bytes));
  return { regular: pack3AssetBudget(asset, orientation, authoredRoof), plain, chosen, minInputs, minBytes };
}

// A compact suffix is appended verbatim: no vertex sharing across tiles.
// Only use this count where neither contacts nor strip selection can win.
function plainCharge(rows, faces) {
  const preferred = 12000, inputs = 2 * preferred;
  const fits = (vertices, bytes, limit) => vertices <= Math.min(limit, MAX_INDEXED_TERRAIN_VERTICES) && bytes <= limit * 36;
  let raw = 0, indexed = 0, ordinary = 0, low = 0, lowBytes = 0, min = 0, floor = 0, verts = 0, bytes = 0;
  for (const { asset, cost: { regular, plain, chosen, minInputs, minBytes } } of rows) {
    if (asset === 'pack3:070' || plain.raw !== regular.raw || chosen.raw !== regular.raw) return;
    raw += regular.raw;
    indexed += regular.vertices;
    ordinary += regular.bytes;
    low += plain.vertices;
    lowBytes += plain.bytes;
    min += minInputs;
    floor += minBytes;
    verts += chosen.vertices;
    bytes += chosen.bytes;
  }
  const live = faces * 6 * 36, indexedLive = faces * (4 * 36 + 6 * 2);
  if (raw <= preferred) {
    const n = live + raw * 36;
    if (n <= UPPER_SECTION_BYTES) return n;
    return;
  }
  if (fits(indexed, ordinary, preferred)) return;
  let limit = preferred;
  if (raw > inputs) {
    // Even with every possible underlay contact, a strip needs five
    // references for each six-input quad it saves one reference on.
    const strip = PACK3_ROOF_STRIP_SELECTORS.length;
    if (min <= inputs || (min - inputs) * strip <= preferred * (6 - strip)) return;
    // The preferred retry can take more inputs but still retains
    // the smaller vertex/byte ceiling, including for literal selection.
    if (!fits(low, lowBytes, preferred)) {
      if (floor <= preferred * 36) return;
      limit = PACK3_RUNTIME_CHUNK_VERTEX_LIMIT;
    }
  }
  if (raw > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT || !fits(low, lowBytes, limit)) return;
  if (!fits(verts, bytes, limit)) { verts = low; bytes = lowBytes; }
  // Otherwise the renderer may switch to a styled/global-indexed packet.
  if (2 * bytes + live + 2 * faces * 6 * 38 > UPPER_STAGE_BYTES ||
      verts + 4 * faces > MAX_INDEXED_TERRAIN_VERTICES || faces * 6 > MAX_INDEXED_TERRAIN_VERTICES) return;
  return bytes + indexedLive;
}

function stock(world, b, offsetX, offsetZ, instancing, terrain) {
  const { cx, cz, section, roofs } = b;
  const stage = createPack3RuntimeStage(world, { allowIndexed: true, allowRoofInstancing: instancing });
  if (roofs.length) stage.placeMany(roofs.map(({ x, y, z, asset, orientation, authoredRoof }) => ({
    at: [x + offsetX, y, z + offsetZ], asset, orientation, ...(authoredRoof && { authoredRoof }),
  })), { allowAuthoredRoofs: true });
  const original = meshChunk(terrain ?? world, cx, cz, section,
    (x,y,z) => world.get(x,y,z) || terrain?.get(x,y,z) || BLOCK.AIR);
  const { vertices, indices, roofInstances, indexedRoofSelectors, styledOpaque } =
    composeTerrainMesh(original, stage, empty, null, cx, cz, section, null, null, { reuseSurfaceSource: true });
  const water = terrain ? pack2WaterSectionVertices(terrain, cx, cz, section) : empty;
  return validateUpperSectionGeometry(vertices, water, indices, null, roofInstances, indexedRoofSelectors, styledOpaque);
}

// Source-only coordinate frame. Lower fixtures cannot be approximated as
// empty if they can change even one face of an upper cube.
export function upperSurvey({ overlay, canonicalId, sourceVersion, baseY, seed, turns = 0, instancing, current }) {
  const bp = overlay.original, { width, depth } = bp.footprint;
  assert.equal(bp.id, canonicalId);
  assert.equal(createHash('sha256').update(JSON.stringify(bp)).digest('hex'), sourceVersion, 'Changed original');
  assert(integer(seed) && seed === (seed | 0) && integer(baseY) && baseY >= 0 && typeof current === 'function');
  const unsupported = reason => { throw Object.assign(Error(reason), { code: 'UPPER_UNSUPPORTED' }); };
  if (baseY >= UPPER_MIN_Y - 1) unsupported('Foundation reaches upper halo');
  assert(typeof instancing === 'boolean' && [0,1,2,3].includes(turns));
  if (!current()) throw Error('Upper survey deadline');
  checkRenderer();
  const relevant = rows => rows.filter(c => baseY + c.at[1] >= UPPER_MIN_Y - 1)
    .map(c => [c.at, c.asset, c.orientation, c.numericId, c.variant]);
  assert.deepEqual(relevant(overlay.staticPlacements), relevant(bp.placements), 'Reviewed upper source changed');
  const at = ([x,,z]) => orientFoundationContact(x, z, width, depth, turns);
  const halo = [], cells = [], occupied = new Set(), live = new Map(), costs = new Map();
  let roofCount = 0;
  for (const c of overlay.staticPlacements) {
    assert(point(c.at));
    const [x,z] = at(c.at), y = baseY + c.at[1], asset = c.asset, key = [x,y,z].join();
    assert(x >= 0 && z >= 0 && x < (turns % 2 ? depth : width) && z < (turns % 2 ? width : depth));
    assert(!occupied.has(key), 'Duplicate source cell');
    occupied.add(key);
    if (asset.startsWith('pack3:')) roofCount++;
    if (y < UPPER_MIN_Y - 1) continue;
    halo.push([x,y,z]);
    const section = runtimeSectionForY(y);
    assert(section !== null);
    if (cube.has(asset)) {
      live.set(key, cube.get(asset));
      if (section) cells.push({ x, y, z, section });
    } else {
      if (!asset.startsWith('pack3:')) unsupported('Unsupported upper or halo material ' + asset);
      if (!section) continue;
      const authored = overlay.authoredRoofOrientations && resolveAuthoredPack3Asset(asset, c.orientation);
      if (authored && c.numericId !== undefined) assert.equal(c.numericId, authored.blockId);
      const authoredRoof = authored?.kind === 'roof-surface';
      const orientation = ((authored ? authored.yaw : resolveHearthCell(c).orientation) + turns) % 4;
      const literal = y >= PACK3_LITERAL_ROOF_MIN_Y;
      const tag = [asset, orientation, authoredRoof, literal].join();
      if (!costs.has(tag)) costs.set(tag, tile(asset, orientation, authoredRoof, literal));
      cells.push({ x, y, z, section, asset, orientation, authoredRoof, cost: costs.get(tag) });
    }
  }
  assert(roofCount <= PACK3_RUNTIME_LIMIT, 'Total Pack 3 capacity exceeded');
  if (overlay.doors.some(d => d.cells.some(([,y]) => y + baseY >= UPPER_MIN_Y - 1))) unsupported('Door reaches upper halo');
  for (const c of cells) if (!c.asset) c.faces = neighbors.reduce((n,[i,j,k]) =>
    n + Number(!live.has([c.x+i,c.y+j,c.z+k].join())), 0);

  function measure(origin, stockOnly = false, stopEarly = false, terrain) {
    stockOnly = true; // exact current compositor, never use historical shortcut
    assert(point(origin) && origin[1] === baseY, 'Different elevation');
    const [ox,,oz] = origin, buckets = new Map();
    if (terrain) {
      // Disposable overlay only, on the caller's already prepared fresh terrain.
      // Existing mounted construction needs the full native receiver.
      assert(terrain.seed === seed && terrain.base.generationProfile.generator === v120 &&
        supportsStockPack3RoofInstancing(terrain) === instancing, 'Different receiving world');
      assert(!terrain.pack3Runtime?.size() && !terrain.manual14Layer?.size() &&
        !terrain.pack5Layer?.count(), 'Mounted layers require native composition');
      for (const [x,y,z] of halo) {
        if (!current()) throw Error('Upper survey deadline');
        if (terrain.get(ox+x,y,oz+z) !== BLOCK.AIR || settlementCellProtected(terrain,ox+x,y,oz+z))
          throw Object.assign(Error('Occupied or protected source at ' + [ox+x,y,oz+z]), { code: 'UPPER_OCCUPIED' });
      }
      stockOnly = true;
    }
    for (const c of cells) {
      const cx = chunkCoord(c.x+ox), cz = chunkCoord(c.z+oz), section = c.section;
      const key = cx + ',' + cz + ',' + section;
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { cx, cz, section, roofs: [], faces: 0 });
      if (c.asset) b.roofs.push(c);
      else b.faces += c.faces;
    }
    const world = { seed, edits: new Map(), get: (x,y,z) => live.get([x-ox,y,z-oz].join()) ?? BLOCK.AIR };
    const sections = [], refused = [];
    const list = [...buckets.values()];
    if (!stockOnly) for (const b of list) b.charge = plainCharge(b.roofs, b.faces);
    if (stopEarly) list.sort((a,b) => (b.charge ?? 0) - (a.charge ?? 0));
    for (const b of list) {
      if (stopEarly && refused.length) break;
      if (!current()) throw Error('Upper survey deadline');
      const key = runtimeMeshKey(b.cx, b.cz, b.section);
      let bytes = b.charge;
      const direct = bytes === undefined;
      try {
        if (direct) bytes = stock(world, b, ox, oz, instancing, terrain);
        if (bytes > UPPER_SECTION_BYTES) refused.push({ key, phase: direct ? 'above-ordinary-target' : 'section-resident', bytes, cap: UPPER_SECTION_BYTES });
      } catch (error) {
        if (!(error instanceof UpperTerrainBudgetExceeded && error.renderBudget || error instanceof Pack3ChunkBudgetExceeded)) throw error;
        const failure = error.renderBudget ?? { phase: 'pack3', details: error.pack3Budget };
        refused.push({ key, ...failure });
        bytes = failure.phase === 'section-resident' ? failure.bytes : null;
      }
      sections.push({ key, bytes, direct, tiles: b.roofs.length, faces: b.faces });
    }
    if (!current()) throw Error('Upper survey deadline');
    sections.sort((a,b) => b.bytes - a.bytes);
    return { origin: origin.slice(), sections, refused, peak: sections.length && sections.length === list.length && sections.every(s => s.bytes !== null) ? sections[0] : null };
  }
  function phases(stopEarly = false) {
    const out = [];
    for (let x = 0; x < size; x++) for (let z = 0; z < size; z++) {
      const { peak, sections, refused } = measure([x,baseY,z], false, stopEarly);
      out.push({ x, z, peak, measured: sections.length, direct: sections.filter(s => s.direct).length, refused });
    }
    return out.sort((a,b) => a.refused.length - b.refused.length || (a.peak?.bytes ?? Infinity) - (b.peak?.bytes ?? Infinity));
  }
  return { measure, phases };
}

export async function openSurvey(builder, canonicalId, sourceVersion, baseY, seed, current) {
  const pinned = await openPinnedBuilderSources(builder);
  const source = pinned.sources.get(canonicalId);
  assert.equal(source?.version, sourceVersion, 'Wrong Builder version');
  assert.equal(source.sourceBlob, pinned.git('rev-parse', pinned.builderHead + ':' + source.sourcePath));
  const { blueprint } = await readPinnedBlueprint(pinned.inherited, source);
  const overlay = buildReviewedHearthOverlay(blueprint, sourceVersion, {}, buildHearthsDoorSuccessor);
  const instancing = supportsStockPack3RoofInstancing({ base: { generationProfile: { generator: v120 } } });
  const args = { overlay, canonicalId, sourceVersion, baseY, seed, current, instancing };
  return { survey: upperSurvey(args), args, source, builderHead: pinned.builderHead, builderTree: pinned.builderTree };
}

// Nomination only. Consume stock terrain, clearance/landmark and owner
// screens. Never shift a lot, pick a new grade or manufacture a road.
export function rankResidentHills(world, site, contract, terrain, options) {
  const { current, isReserved, overlay, limit = 12 } = options;
  const owners = ownerMask(world.seed, options);
  assert(owners && typeof isReserved === 'function' && typeof current === 'function', 'Missing protections');
  assert(integer(limit) && limit > 0 && limit <= 256);
  const { width, depth } = overlay.original.footprint;
  assert.equal(overlay.original.biome, site.biome);
  assert.equal(world.base.generationProfile.generator, v120);
  const ranked = rankOrdinaryHillParcels(world, site, contract, terrain, { ...options, limit: 24 });
  if (!ranked) return null;
  const proposals = [];
  for (const p of ranked.poses) {
    if (!current()) return null;
    const { turns, center: [cx, preferredBaseY, cz] } = p;
    assert(contract.orientations.includes(turns));
    const [w,d] = turns % 2 ? [depth,width] : [width,depth];
    const x = cx - Math.floor(w/2), z = cz - Math.floor(d/2);
    const selection = chooseInstitutionHillBase(terrain, { x, z, width: w, depth: d, preferredBaseY, permitSparse: true });
    if (!selection || p.road === null) continue;
    const { baseY } = selection, origin = [x,baseY,z];
    proposals.push({ pose: p, origin });
  }
  const result = prioritizeUpper(proposals, contract, { ...options, owners,
    seed: world.seed, instancing: supportsStockPack3RoofInstancing(world) });
  return { ...ranked, ...result, poses: result.scored.slice(0,limit).map(r => r.pose) };
}

// Only compare already nominated origins, with the exact chosen base elevation.
// The site preparation and full owner review still run after this ordering.
export function prioritizeUpper(proposals, contract, { overlay, owners, queueRevision, seed, instancing, current }) {
  const mask = ownerMask(seed, { owners, queueRevision });
  assert(mask && proposals.length <= 256 && typeof current === 'function', 'Missing protections or unbounded proposals');
  const { canonicalId, sourceVersion, dimensions } = contract;
  const { width, height, depth } = overlay.original.footprint;
  assert.deepEqual(dimensions, [width, height, depth]);
  const profiles = new Map(), scored = [], excluded = [];
  for (const { pose: p, origin, road = [] } of proposals) {
    if (!current()) throw Error('Upper survey deadline');
    const { turns } = p, [x, baseY, z] = origin;
    assert(point(origin) && contract.orientations.includes(turns));
    assert.deepEqual([p.center[0], p.center[2]],
      [x + Math.floor((turns % 2 ? depth : width)/2), z + Math.floor((turns % 2 ? width : depth)/2)]);
    const issue = ownerIssue(mask, contract, origin, turns, road);
    if (issue) { excluded.push({ origin, reason: issue }); continue; }
    const k = turns + ',' + baseY;
    if (!profiles.has(k)) {
      try { profiles.set(k, upperSurvey({ overlay, canonicalId, sourceVersion,
        seed, turns, baseY, instancing, current })); }
      catch (error) {
        if (error.code !== 'UPPER_UNSUPPORTED') throw error;
        profiles.set(k, { unsupported: error.message });
      }
    }
    if (profiles.get(k).unsupported) { excluded.push({ origin, reason: profiles.get(k).unsupported }); continue; }
    const { refused, peak } = profiles.get(k).measure(origin, false, true);
    if (refused.length) { excluded.push({ origin, reason: refused[0] }); continue; }
    scored.push({ pose: p, origin, peak });
  }
  if (!current()) throw Error('Upper survey deadline');
  scored.sort((a,b) => (a.peak?.bytes ?? 0) - (b.peak?.bytes ?? 0));
  return { scored, excluded, grantsPlacementAuthority: false };
}

function ownerIssue(mask, contract, origin, turns, road = []) {
  const { canonicalId: owner, sourceVersion: version, dimensions } = contract;
  const result = mask.review({ seed: mask.seed, origin, turns, dimensions, owner, version, road });
  if (result.state !== 'pending-root-reservation') return result.state;
}


// Only an exclusion or ordering hint. Call after the stock source gates.
// The hill ranker's numeric road score is not a road course. Recheck the
// real approaches and any grade lanes when scanHearthPlot returns them.
export function nativeUpperSelection(world, site, contract, overlay, {
  owners, queueRevision, isReserved, current, withinDeadline, contractSha256, recheck,
}) {
  const { seed } = world, { canonicalId, sourceVersion, dimensions } = contract;
  const mask = ownerMask(seed, { owners, queueRevision });
  const bp = overlay.original;
  assert(mask && [isReserved,current,withinDeadline,recheck].every(f => typeof f === 'function'), 'Missing upper survey protections');
  assert(site.classification === 'town' && site.biome === bp.biome &&
    bp.size === 'large' && bp.id === canonicalId && world.base.generationProfile.generator === v120, 'Upper survey scope');
  assert.deepEqual(dimensions, [bp.footprint.width,bp.footprint.height,bp.footprint.depth]);
  const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
  assert.equal(hash(bp), sourceVersion, 'Changed original');
  assert.equal(hash(contract), contractSha256, 'Changed placement contract');
  const instancing = supportsStockPack3RoofInstancing(world);
  const profiles = new Map(), ranked = new Map();
  const stats = { checked: 0, direct: 0, rejected: 0, grantsPlacementAuthority: false };
  function live() {
    if (!withinDeadline() || !current()) throw Error('Expired or changed upper survey');
  }
  function hills(terrain) {
    live();
    const result = rankResidentHills(world,site,contract,terrain,{
      overlay, owners: mask, queueRevision, isReserved, current: withinDeadline,
    });
    live();
    assert(result, 'No protected upper hill survey');
    for (const r of result.scored) ranked.set(r.pose, r.origin);
    stats.hill = { considered: result.scored.length + result.excluded.length,
      nominated: result.poses.length, firstExcluded: result.excluded[0] };
    return { poses: result.poses, refusals: result.refusals, candidates: result.candidates,
      ownerObservation: result.ownerObservation, upper: stats.hill };
  }
  function beforeMount({ plan, approaches }, view, parcel, courses = []) {
    live();
    const { origin, turns } = plan;
    assert(plan.ok && plan.canonicalId === canonicalId && plan.sourceVersion === sourceVersion &&
      point(origin) && contract.orientations.includes(turns), 'Foreign upper plan');
    if (parcel) {
      assert.equal(turns,parcel.turns,'Changed nominated turn');
      assert.deepEqual(origin,ranked.get(parcel),'Changed nominated grade');
    }
    else assert.equal(view,world,'Unranked hill');
    assert(view?.seed === seed && view.base.generationProfile.generator === v120, 'Foreign upper view');
    assert(Array.isArray(approaches) && approaches.length === contract.entrances.length &&
      Array.isArray(courses) && [...approaches,...courses].every(a => Array.isArray(a) && a.length && a.every(point)),
      'Missing exact approach');
    if (++stats.checked > 256) throw Error('Upper candidate limit');
    function stop(reason, detail) {
      stats.rejected++;
      stats.first ??= { origin, turns, reason, detail };
      return reason;
    }
    const road = [...approaches,...courses].flat();
    const issue = ownerIssue(mask,contract,origin,turns,road);
    if (issue) return stop(issue);
    if (road.some(([x,,z]) => isReserved(x,z))) return stop('reserved-approach');
    const baseY = origin[1], k = turns + ',' + baseY;
    if (!profiles.has(k)) {
      try { profiles.set(k, upperSurvey({ overlay, canonicalId, sourceVersion,
        seed, baseY, turns, instancing, current: withinDeadline })); }
      catch (error) {
        if (error.code !== 'UPPER_UNSUPPORTED') throw error;
        return stop('unsupported-upper-profile',error.message);
      }
    }
    const survey = profiles.get(k);
    if (!parcel) {
      const [issue] = survey.measure(origin,false,true).refused;
      if (issue) return stop('source-upper-budget',issue);
    }
    stats.direct++;
    let result;
    try { result = survey.measure(origin,true,true,view); }
    catch (error) {
      if (error.code !== 'UPPER_OCCUPIED') throw error;
      return stop('occupied-upper-cell',error.message);
    }
    live();
    if (result.refused.length) return stop('terrain-upper-budget',result.refused[0]);
    recheck();
    live();
    stats.last = { origin, turns, sections: result.sections.length, peak: result.peak };
  }
  return { hills, beforeMount, stats, checkCurrent() { recheck(); live(); } };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [builder, id, pin, y, seed, flag] = process.argv.slice(2);
  assert(builder && id && pin && y && seed && (!flag || flag === '--full') && process.argv.length <= 8);
  const start = performance.now(), current = () => performance.now() - start < 90000;
  const { survey, source, builderHead, builderTree } = await openSurvey(builder,id,pin,Number(y),Number(seed),current);
  const phases = survey.phases(!flag);
  assert(current(), 'Upper survey deadline');
  console.log(JSON.stringify({ scope: 'source-only-upper-geometry', grantsPlacementAuthority: false,
    builderHead, builderTree, source, seed: Number(seed), baseY: Number(y), turns: 0, generator: v120,
    cap: UPPER_SECTION_BYTES, offsets: phases.length, fits: phases.filter(p => !p.refused.length).length,
    ms: performance.now()-start, phases }));
}
