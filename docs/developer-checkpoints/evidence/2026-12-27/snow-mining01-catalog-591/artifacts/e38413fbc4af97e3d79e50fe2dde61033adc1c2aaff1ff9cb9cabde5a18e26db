// Prestige-only, opt-in clearance of whole generated Enchanted Forest trees that
// truly block one reviewed parcel (its building volume, the bearing columns under
// it, its approach lane or its deferred road). A cell is cleared only when exactly
// the exact closed group of ordinary trees from one live generator claims it,
// the actual material agrees with generator precedence, and nothing protects it.
// Unknown, edited, cross-generator, district-owned or protected trees always refuse.
import { ENVIRONMENT_GROUND as G } from '../environment-ground.mjs';
import { enchantedTreeCandidateAtSite, keepLegacyGroveTree } from '../manual-biomes/environment-v7.mjs';
import { ENCHANTED_TREE_MAX_RADIUS } from '../manual-biomes/enchanted-tree-candidates.mjs';
import { WILDS_FAMILIES } from '../world-ascension/wilds-families.mjs';
import { BLOCK, worldKey, chunkCoord } from '../voxel.mjs';
import { settlementCellProtected, readSettlementPlotBearing } from './site-discovery.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { WORLD_MAX_Y } from '../depth.mjs';
import { MOUNTAIN_V8_MATERIAL as M } from '../manual-biomes/mountain-v8-materials.mjs';

export const maxGeneratedTreeClearanceTrees = 50;
export const maxGeneratedTreeClearanceCells = 40960;
const enchantedTreeMaterials = new Set([G.aetherBark, G.aetherLeaves, G.moonLeaves]);
export const isEnchantedTreeMaterial = id => enchantedTreeMaterials.has(id);
// Lumenspire's generic Crystal accent is only eligible after matching its
// exact repeatable flora source. It never authorizes mining generic Crystal.
export const isForestCanopyClearanceMaterial = (id,world,...at) => isEnchantedTreeMaterial(id) || id===BLOCK.CRYSTAL ||
  id===G.gneiss&&(world?.base??world)?.wildsCanopyCellAt?.(...at)===id;
const decorativeCanopy=tree=>tree.owner==='wilds-canopy'&&tree.kind==='fungus'&&
  WILDS_FAMILIES[tree.familyId]?.kind==='fungus'&&WILDS_FAMILIES[tree.familyId]?.name===tree.family;
const amethystCrown=tree=>tree.owner==='wilds-canopy'&&tree.kind==='tree'&&tree.familyId===3&&tree.family==='Amethyst Crown';
const ordinaryCanopyTree=tree=>tree.owner==='wilds-canopy'&&tree.kind==='tree'&&WILDS_FAMILIES[tree.familyId]?.kind==='tree'&&WILDS_FAMILIES[tree.familyId]?.name===tree.family;
const unsupportedCanopy=tree=>tree.owner==='wilds-canopy'&&tree.kind!=='tree'&&!decorativeCanopy(tree);
const mountainTreeMaterials=new Set([BLOCK.WOOD,G.coldNeedles,M['conifer-trunk'],M['conifer-needles'],M.flower,M['flower-petal'],M.heather,M['heather-tip']]);
const treeMaterial=(id,biome)=>biome==='mountain'?mountainTreeMaterials.has(id):isEnchantedTreeMaterial(id);
const districtPlans = ['court', 'rotunda', 'rotundaApproach', 'twinwood', 'canopyGate', 'archwood', 'fallenGiant'];
const refuse = (reason, at) => ({ ok: false, reason, ...(at && { at }) });

// Two live generators place Enchanted Forest trees on a v120 surface: the Wilds
// canopy sites (large authored families) and the small Enchanted candidate trees.
function readers(world,biome) {
  const base = world?.base ?? world;
  if(biome==='mountain')return base?.generationProfile?.generator==='mythwrought-world-ascension-v120' &&
    typeof base.inspectWholeMountainConifers==='function'&&typeof base.isUnlayeredMountainConiferCell==='function'&&
    typeof base.liveDistrictAt==='function'&&base.edits instanceof Map?{base,mountain:true}:null;
  if (typeof base?._columnPlan !== 'function' || typeof base._environmentBaseline !== 'function' ||
      typeof base._environmentTreeAt !== 'function' || typeof base.wildsCanopySitesNear !== 'function' ||
      typeof base.wildsCanopyCellAt !== 'function' || base.enchantedTreesEnabled !== true ||
      !Number.isSafeInteger(base.seed) || typeof base.naturalAndLandmarkBlock !== 'function' ||
      typeof base.liveDistrictAt !== 'function' || !(base.edits instanceof Map)) return null;
  return {
    base,
    column: (x, z) => base._columnPlan(x, z),
    cell: (x, y, z) => base._columnPlan(x, z).get(y) ?? base._environmentBaseline(x, y, z),
  };
}

function enchantedSite(source, tx, tz) {
  const tree = enchantedTreeCandidateAtSite(tx, tz, source.base.seed, source.column, source.cell);
  return tree && { owner: 'enchanted-tree', site: tree.site, origin: tree.origin, family: 'Enchanted tree', cells: tree.cells,
    live: (x, y, z) => source.base._environmentTreeAt(x, y, z) };
}

/** Every generated Enchanted Forest tree whose cells could reach this column. */
function treesNear(source, x, z, cache) {
  if(source.mountain){
    const cx=chunkCoord(x),cz=chunkCoord(z),k='mc:'+cx+','+cz;
    if(!cache.has(k)){
      const rows=[];
      source.base.inspectWholeMountainConifers(cx,cz,({tx,tz,root,cells,mountain})=>{
        if(!cells.some(([a,,b])=>chunkCoord(a)===cx&&chunkCoord(b)===cz))return;
        rows.push({owner:mountain?'mountain-m7-conifer':'unrelated-source-tree',site:[tx,tz],origin:root,family:'Mountain cold fir',cells,
          live:(a,b,c)=>{const material=source.base._environmentTreeAt(a,b,c);
            return source.base.isUnlayeredMountainConiferCell(a,b,c,material)?material:BLOCK.AIR;}});
      });
      source.base.inspectWholeMountainV8Plants?.(cx,cz,({tx,tz,root,cells,kind})=>{
        rows.push({owner:kind==='dwarf-conifer'?'mountain-v8-conifer':'mountain-v8-flora',site:[tx,tz],origin:root,family:'Mountain V8 '+kind,cells,
          live:(a,b,c)=>source.base._mountainV8ConiferAt(a,b,c)});
      });
      cache.set(k,rows);
    }
    return cache.get(k);
  }
  const trees = [], reach = ENCHANTED_TREE_MAX_RADIUS + 1;
  for (let tx = Math.floor((x - reach) / 8); tx <= Math.floor((x + reach) / 8); tx++)
    for (let tz = Math.floor((z - reach) / 8); tz <= Math.floor((z + reach) / 8); tz++) {
      const key = 'e:' + tx + ',' + tz;
      if (!cache.has(key)) cache.set(key, enchantedSite(source, tx, tz));
      if (cache.get(key)) trees.push(cache.get(key));
    }
  for (const { site, plan } of source.base.wildsCanopySitesNear(x, z) ?? []) {
    const key = 'w:' + site.join(',');
    if (!cache.has(key)) cache.set(key, { owner: 'wilds-canopy', site, origin: [...plan.origin], family: plan.family,
      kind: WILDS_FAMILIES[plan.id]?.kind, familyId:plan.id, footprint:plan.footprint, cells: plan.cells, live: (a, b, c) => source.base.wildsCanopyCellAt(a, b, c) });
    trees.push(cache.get(key));
  }
  return trees;
}
const treeKey = tree => tree.owner + ':' + tree.site.join(',');

// One index per proof, including its overlap walk. A full Wilds crown can
// contain hundreds of cells. Scanning every nearby crown for every voxel
// made a whole-tree proof quadratic. Index only the rows, never permission.
function treeClaimReader() {
  const indexes = new WeakMap();
  return (tree, at) => {
    let byCell = indexes.get(tree);
    if (!byCell) {
      byCell = new Map();
      for (const row of tree.cells) {
        const key = worldKey(...row);
        if (!byCell.has(key)) byCell.set(key, []);
        byCell.get(key).push(row);
      }
      indexes.set(tree, byCell);
    }
    return byCell.get(worldKey(...at)) ?? [];
  };
}

// Stock v120 suppresses whole legacy tree ownership in strong climates.
// Only the original seeded district tree may be masked; named landmarks and
// fresh-world owner checks remain independent. This is not permission to edit.
export function isSuppressedForestGrove(base,district,tree) {
  return base?.generationProfile?.generator==='mythwrought-world-ascension-v120' &&
    base.enchantedTreesEnabled===true && !base.authoredTerrain &&
    district?.seed===base.seed && tree?.seed===base.seed &&
    district.trees?.includes(tree) && Array.isArray(tree.cells) &&
    tree.blockCount===tree.cells.length && tree.cells.every(row=>row[3]===BLOCK.WOOD||row[3]===BLOCK.LEAVES) &&
    !keepLegacyGroveTree(base.seed,tree);
}
function districtClaims(base, [x, y, z], index) {
  const district = base.liveDistrictAt(x, z);
  if (!district) return false;
  if (!index.has(district)) {
    if (!Array.isArray(district.trees)) return true;
    const plans = [...district.trees.filter(tree => !isSuppressedForestGrove(base,district,tree)),
      ...districtPlans.map(name => district[name]).filter(Boolean)];
    if (plans.some(plan => !Array.isArray(plan.cells))) return true;
    index.set(district, new Set(plans.flatMap(plan => plan.cells.map(row => worldKey(...row)))));
  }
  return index.get(district).has(worldKey(x,y,z));
}

/** Plan the whole-tree clearance for the probe cells of one parcel. Read-only. */
export function planGeneratedTreeClearance(world, { probes, reservedAt, maxTrees = maxGeneratedTreeClearanceTrees,
  maxCells = maxGeneratedTreeClearanceCells, biome='enchanted-forest' } = {}) {
  if (!Array.isArray(probes) || typeof reservedAt !== 'function' || !Number.isSafeInteger(maxTrees) ||
      !Number.isSafeInteger(maxCells) || maxTrees < 1 || maxCells < 1) return refuse('invalid-tree-clearance');
  const blocking = probes.filter(at => biome==='mountain'?treeMaterial(world.get(...at),biome):isForestCanopyClearanceMaterial(world.get(...at),world,...at));
  if(biome==='mountain'&&blocking.length!==probes.length)return refuse('not-source-owned-mountain-tree',probes.find(at=>!blocking.includes(at)));
  if (!blocking.length) return { ok: true, trees: [], cells: [] };
  const source = readers(world,biome);
  if (!source) return refuse('unverified-tree-generator', blocking[0]);
  const cache = new Map(), chosen = new Map(), claims = treeClaimReader();
  for (const at of blocking) {
    const owners = treesNear(source, at[0], at[2], cache).filter(tree => claims(tree, at).length);
    // Never launder: a tree material that no generated tree claims is not ordinary.
    if (owners.length === 0) return refuse('unknown-tree-provenance', at);
    if(source.mountain&&owners.some(tree=>tree.owner!=='mountain-m7-conifer'&&tree.owner!=='mountain-v8-conifer'&&tree.owner!=='mountain-v8-flora'))return refuse('ambiguous-mountain-tree-provenance',at);
    if (owners.some(unsupportedCanopy) || new Set(owners.map(t=>t.owner)).size !== 1)
      return refuse('ambiguous-tree-provenance', at);
    if([BLOCK.CRYSTAL,G.gneiss].includes(world.get(...at))&&!owners.every(decorativeCanopy)&&
       !(world.get(...at)===BLOCK.CRYSTAL&&owners.length===1&&ordinaryCanopyTree(owners[0])&&source.base.generationProfile?.generator==='mythwrought-world-ascension-v120'&&!source.base.authoredTerrain&&source.base.wildsCanopyHasEmptyBackground?.(...at)===true))
      return refuse('not-source-owned-decorative-accent',at);
    if (!owners.some(tree => claims(tree, at).some(row=>row[3]===world.get(...at)))) return refuse('changed-generated-tree', at);
    for (const tree of owners) chosen.set(treeKey(tree), tree);
  }
  // Close over overlapping trees from the same ordinary generator. A leaf
  // from an adjacent tree may win the stock generator's precedence. Clearing
  // only a partial crown is not an acceptable fix. Cross-generator and
  // landmark/district overlaps remain refused.
  const queue=[...chosen.values()], ownersByCell=new Map();
  for(let i=0;i<queue.length;i++) {
    if(chosen.size>maxTrees)return refuse('tree-clearance-budget');
    const tree=queue[i];
    for(const [x,y,z,material] of tree.cells){
      const at=[x,y,z],key=worldKey(...at);
      const otherOwners=treesNear(source,x,z,cache).filter(t=>claims(t,at).length);
      for(const other of otherOwners){
        if(other.owner!==tree.owner || unsupportedCanopy(other) || decorativeCanopy(other)!==decorativeCanopy(tree))
          return refuse('ambiguous-tree-provenance',at);
        if(!chosen.has(treeKey(other))){chosen.set(treeKey(other),other);queue.push(other);}
      }
      if(!ownersByCell.has(key))ownersByCell.set(key,{at,claims:[]});
      ownersByCell.get(key).claims.push({tree,material});
      if(ownersByCell.size>maxCells)return refuse('tree-clearance-budget');
    }
  }
  const districtIndex = new WeakMap();
  if(source.mountain)for(const tree of chosen.values()){
    const root=tree.origin;
    if(reservedAt(...root)!==false||districtClaims(source.base,root,districtIndex)||settlementCellProtected(world,...root)||
       source.base.edits.has(worldKey(...root))||world.getPack2State?.(...root)||
       !readSettlementPlotBearing(generatedTreeClearanceView(world,tree.cells.map(([x,y,z])=>({at:[x,y,z]}))),root[0],root[2],'mountain'))
      return refuse('protected-or-unverified-mountain-root',root);
  }
  for(const tree of chosen.values())if(decorativeCanopy(tree)){
    if(source.base.generationProfile?.generator!=='mythwrought-world-ascension-v120'||source.base.authoredTerrain||
      !tree.footprint?.length)return refuse('unverified-decorative-canopy-origin',tree.origin);
    for(const [x,z] of tree.footprint)for(const y of [tree.origin[1],tree.origin[1]-1]){
      const at=[x,y,z],root=world.get(...at);
      if(root===BLOCK.AIR||root===76||source.base.naturalAndLandmarkBlock(...at)!==root||
        reservedAt(...at)!==false||source.base.edits.has(worldKey(...at))||world.edits?.has(worldKey(...at))||
        world.getPack2State?.(...at)||districtClaims(source.base,at,districtIndex)||settlementCellProtected(world,...at))
        return refuse('protected-or-unverified-decorative-canopy-root',at);
    }
  }
  const trees=[...chosen.values()].sort((a,b)=>treeKey(a)<treeKey(b)?-1:treeKey(a)>treeKey(b)?1:0),keys=new Map();
  const group=typeof reservedAt.generatedTreeCell==='function'?[...ownersByCell.values()].map(c=>c.at):null;
  for(const [key,{at,claims:cellClaims}] of ownersByCell){
    const [x,y,z]=at;
    if(source.base.edits.has(key)||world.edits instanceof Map&&world.edits!==source.base.edits&&world.edits.has(key))return refuse('edited-generated-tree',at);
    if(world.getPack2State?.(...at))return refuse('pack2-generated-tree',at);
    if(settlementCellProtected(world,...at))return refuse('protected-generated-tree',at);
    if(districtClaims(source.base,at,districtIndex))return refuse('district-feature-tree',at);
    const material=world.get(...at);
    const amethystClaims=cellClaims.filter(c=>amethystCrown(c.tree));
    if(amethystClaims.length&&(source.base.generationProfile?.generator!=='mythwrought-world-ascension-v120'||
       source.base.authoredTerrain||source.base.wildsCanopyHasEmptyBackground?.(...at)!==true))
      return refuse('nonempty-amethyst-crown-background',at);
    const uniqueOrdinaryCanopyCrystal=material===BLOCK.CRYSTAL&&cellClaims.length===1&&ordinaryCanopyTree(cellClaims[0].tree)&&
      source.base.generationProfile?.generator==='mythwrought-world-ascension-v120'&&!source.base.authoredTerrain&&source.base.wildsCanopyHasEmptyBackground?.(...at)===true;
    const sourceMaterial=c=>c.material===material&&c.tree.live(...at)===material&&
      (treeMaterial(material,biome)||[BLOCK.CRYSTAL,G.gneiss].includes(material)&&decorativeCanopy(c.tree)||
       uniqueOrdinaryCanopyCrystal&&ordinaryCanopyTree(c.tree));
    if(source.base.naturalAndLandmarkBlock(...at)!==material||!cellClaims.some(sourceMaterial))return refuse('changed-generated-tree',at);
    const reserved=group?reservedAt.generatedTreeCell(world,at,group):reservedAt(...at);
    if(reserved!==false)return refuse('reserved-generated-tree',at);
    keys.set(key,{at,material});
  }
  if (keys.size > maxCells) return refuse('tree-clearance-budget');
  return { ok: true, trees: trees.map(({ owner, site, origin, family, cells }) => ({ owner, family, site, origin, cellCount: cells.length })),
    cells: [...keys.values()].sort(({ at: a }, { at: b }) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) };
}

/** Read-only planning view: the world as if the generator had never grown the
 * planned trees. Those cells read as natural air in both the live and natural
 * readers; every other read, edit and owner passes through unchanged. */
const issuedClearanceViews=new WeakMap();
/** Only a view minted by this module over the exact raw owner may support a read-only road preview. */
export function isGeneratedTreeClearanceViewOf(view,world) {
 const row=issuedClearanceViews.get(view);
 return row?.world===world&&row.base===(world.base??world)&&row.owners.every(([name,owner])=>world[name]===owner);
}
export function generatedTreeClearanceView(world, cells) {
  const cleared = typeof cells === 'function' ? null : new Set(cells.map(({ at }) => worldKey(...at)));
  if (cleared && !cleared.size) return world;
  const isCleared = cleared ? (x, y, z) => cleared.has(worldKey(x, y, z)) : cells;
  // Identity of collision readers is a stock freshness signal. Cache bound
  // functions separately for each underlying owner, but refresh on replacement.
  const methods = new WeakMap();
  const pass = (target, prop) => {
    const value = Reflect.get(target, prop, target);
    if (typeof value !== 'function') return value;
    let cached = methods.get(target);
    if (!cached) methods.set(target, cached = new Map());
    const previous = cached.get(prop);
    if (previous?.value === value) return previous.bound;
    const bound = value.bind(target);
    cached.set(prop, {value, bound});
    return bound;
  };
  const sourceBase = world.base ?? world;
  const base = new Proxy(sourceBase, { get(target, prop) {
    if (prop === 'naturalAndLandmarkBlock') return (x, y, z) => isCleared(x, y, z) ? BLOCK.AIR : target.naturalAndLandmarkBlock(x, y, z);
    if (prop === 'get') return (x, y, z) => isCleared(x, y, z) ? BLOCK.AIR : target.get(x, y, z);
    if (prop === 'set') return () => false;
    return pass(target, prop);
  } });
  let view;
  const owners = new Map();
  const ownerView = owner => {
    if (!owner || owner.world !== world) return owner;
    // Owners are frozen records: inherit every reader and rebind only the world identity.
    if (!owners.has(owner)) owners.set(owner, Object.freeze(Object.create(owner, { world: { value: view, enumerable: true } })));
    return owners.get(owner);
  };
  view = new Proxy(world, { get(target, prop) {
    if (prop === 'get') return (x, y, z) => isCleared(x, y, z) ? BLOCK.AIR : target.get(x, y, z);
    if (prop === 'set') return () => false;
    if (prop === 'base') return target.base ? base : undefined;
    if (prop === 'naturalAndLandmarkBlock') return base.naturalAndLandmarkBlock;
    if (prop === 'manual14Layer' || prop === 'pack3Runtime' || prop === 'pack5Layer') return ownerView(Reflect.get(target, prop, target));
    return pass(target, prop);
  } });
  issuedClearanceViews.set(view,{world,base:sourceBase,owners:['manual14Layer','pack3Runtime','pack5Layer'].map(name=>[name,world[name]])});
  return view;
}

/** Re-plan on the draft, require the identical clearance, then write air; restore on any refused write. */
export function applyGeneratedTreeClearance(world, expected, { probes, reservedAt }) {
  const fresh = planGeneratedTreeClearance(world, { probes, reservedAt });
  if (!fresh.ok) return fresh;
  if (JSON.stringify(fresh.cells) !== JSON.stringify(expected.cells) || JSON.stringify(fresh.trees) !== JSON.stringify(expected.trees))
    return refuse('stale-tree-clearance');
  const written = [];
  for (const { at, material } of fresh.cells) {
    if (!world.set(...at, BLOCK.AIR)) {
      for (const row of written.reverse()) world.set(...row.at, row.material);
      return refuse('tree-clearance-write-refused', at);
    }
    written.push({ at, material });
  }
  return { ok: true, cleared: new Set(fresh.cells.map(({ at }) => worldKey(...at))) };
}

/** A per-lot read-only bearing repair index. One proof for an entire connected
 * tree group, reused for every crown contact during immutable source scouting.
 * The returned plan is not placement permission: stage must apply and recheck
 * the exact whole-tree closure, and every unrelated owner remains untouched. */
export function createGeneratedTreeBearingReader(world,{reservedAt,biome='enchanted-forest'}={}) {
  const revision=createMobSourceRevision(world), epoch=revision(), byCell=new Map(), columns=new Map();
  const metrics={nativeProofs:0,proofReuses:0};
  function read(x,z){
    if(revision()!==epoch)return refuse('stale-tree-survey',[x,z]);
    const key=x+','+z;
    if(columns.has(key))return columns.get(key);
    const bearing=readSettlementPlotBearing(world,x,z,biome);
    if(bearing){const row={ok:!bearing.water,bearing,plan:null};columns.set(key,row);return row;}
    let probe;
    // Match the stock Forest surface bearing band. Upper islands are separate owners, never candidate ground.
    for(let y=WORLD_MAX_Y;y>=0;y--){const id=world.get(x,y,z);if(id===BLOCK.AIR)continue;if(biome==='mountain'?treeMaterial(id,biome):isForestCanopyClearanceMaterial(id,world,x,y,z))probe=[x,y,z];break;}
    if(!probe){const row=refuse('no-ordinary-tree-bearing',[x,z]);columns.set(key,row);return row;}
    const cellKey=worldKey(...probe);
    let entry=byCell.get(cellKey);
    if(entry)metrics.proofReuses++;
    else {
      metrics.nativeProofs++;
      const plan=planGeneratedTreeClearance(world,{probes:[probe],reservedAt,biome});
      if(!plan.ok){const row={...plan,probe};columns.set(key,row);return row;}
      entry={plan,view:generatedTreeClearanceView(world,plan.cells)};
      for(const row of plan.cells)byCell.set(worldKey(...row.at),entry);
    }
    let repaired=readSettlementPlotBearing(entry.view,x,z,biome);
    const probes=[probe];
    // Distinct non-overlapping trees can stack in one bearing column. Re-prove the combined actual groups on the unedited world.
    // The first group remains cached alone so nearby columns do not inherit an unrelated second tree.
    while(!repaired&&probes.length<maxGeneratedTreeClearanceTrees){
      let lower;for(let y=WORLD_MAX_Y;y>=0;y--){const id=entry.view.get(x,y,z);if(id===BLOCK.AIR)continue;
        if(biome==='mountain'?treeMaterial(id,biome):isForestCanopyClearanceMaterial(id,entry.view,x,y,z))lower=[x,y,z];break;}
      if(!lower||probes.some(at=>worldKey(...at)===worldKey(...lower)))break;
      probes.push(lower);metrics.nativeProofs++;const plan=planGeneratedTreeClearance(world,{probes,reservedAt,biome});
      if(!plan.ok){const row={...plan,probe,probes};columns.set(key,row);return row;}
      entry={plan,view:generatedTreeClearanceView(world,plan.cells)};repaired=readSettlementPlotBearing(entry.view,x,z,biome);
    }
    const row=repaired&&!repaired.water?{ok:true,bearing:repaired,plan:entry.plan,probe,probes}:refuse('tree-dependent-bearing-still-refused',probe);
    columns.set(key,row);return row;
  }
  return Object.freeze({read,metrics});
}


export const isPrestigeHillTreeContact=(world,biome,x,y,z)=>biome==='mountain'?treeMaterial(world.get(x,y,z),biome):isForestCanopyClearanceMaterial(world.get(x,y,z),world,x,y,z);
