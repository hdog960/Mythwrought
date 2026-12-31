import {desertBakeryPins} from './desert-bakery-source-pins.mjs';
import {scoutTradeMount,scoutTradeVoxels} from './scout4-trade-rows.mjs';
import {fittedBearingRuntime} from './fitted-bearing-runtime.mjs';
import { villageBakeryForPlot } from './original-village-bakeries.mjs';
import { bankLanternSupport, bankStructuralChoices, requiresBankLanternSupport } from './bank-lantern-support.mjs';
import { bankFixtureVariant, bankSource, bankVault, readBankDoors, readBankFixtures } from './bank-source.mjs';
import {readPreparedGeneralStore,generalStoreSources} from './original-general-store.mjs';
import { readPreparedSunveilStructuralFloor, requiresSunveilStaging } from './sunveil-sanctuary-source-receiving.mjs';
import {readPreparedAuthoredStageStairs, requiresAuthoredStageStairs} from './authored-stage-stair-receiving.mjs';
import { resolveManualFivePackAsset,normalizeBuilderOrientation } from '../builder-assets/manual-five-pack.mjs';
import { resolveAuthoredPack3Asset } from '../builder-assets/pack3.mjs';
import { biome130Block } from '../biome130-registry.mjs';
import { BLOCK } from '../voxel.mjs';
import { readOriginalButcherFixtures, readOriginalMarketFixtures, readPreparedInactiveTheaterFixtures } from './original-trade-shop-fixtures.mjs';
import { requireFittedConstruction, withVerifiedClearance } from './settlement-fit.mjs';

const liveIds = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD };
const templeAltarVariants = Object.freeze({ 'ceremonial-stone-altar': 'runesworn-stone-altar',
  'sunwell-altar': 'sunspire-reliquary-plinth' });
/** The one stock look of an authored temple altar role. An unlisted role has none and stays a creator choice. */
export const stockTempleAltarVariant = (blueprint, { material, kind, role }) => blueprint.category === 'temple' &&
  material === 'pack5:093' && kind === 'fixture' && Object.hasOwn(templeAltarVariants, role) ? templeAltarVariants[role] : undefined;

function requirePlacement(ok, reason) {
  if (!ok) throw Error(reason);
}

export function tradePlacementTransform(blueprint, { origin: [ox, oy, oz], turns }) {
  const { x: width, z: depth } = blueprint.extents;
  return ([x, y, z], cell = 1) => {
    switch (turns) {
      case 1: return [ox + depth - cell - z, oy + y, oz + x];
      case 2: return [ox + width - cell - x, oy + y, oz + depth - cell - z];
      case 3: return [ox + z, oy + y, oz + width - cell - x];
      default: return [ox + x, oy + y, oz + z];
    }
  };
}

export function readOriginalTradeRouteTargets(blueprint) {
  const targets = blueprint.routeTargets;
  if (targets.every(target => Number.isSafeInteger(target.y))) return targets;
  const occupied = new Set(), floors = new Map();
  for (const { x, y, z, kind } of blueprint.voxels) {
    occupied.add([x, y, z].join(','));
    if (kind !== 'floor') continue;
    const column = [x, z].join(',');
    if (!floors.has(column)) floors.set(column, []);
    floors.get(column).push(y);
  }
  return targets.map(target => {
    if (target.y !== undefined) {
      requirePlacement(Number.isSafeInteger(target.y), `Invalid authored trade route height for ${target.name}`);
      return target;
    }
    const { x, z, name } = target;
    const options = (floors.get([x, z].join(',')) ?? []).filter(y =>
      !occupied.has([x, y + 1, z].join(',')) && !occupied.has([x, y + 2, z].join(',')));
    requirePlacement(options.length === 1, `Original trade route target ${name} lacks a unique clear authored floor`);
    return { ...target, y: options[0] + 1 };
  });
}

function exactDesertBakeryReceiving(blueprint){
 const descriptor=desertBakeryPins.find(p=>p.canonicalId===blueprint.id);if(!descriptor)return null;
 const pin=fittedBearingRuntime.candidate({canonicalId:blueprint.id,sourceVersion:descriptor.sourceVersion});
 if(!blueprint.localBearings||!pin||JSON.stringify(blueprint.localBearings)!==JSON.stringify(pin.profile)||JSON.stringify(blueprint.nativeMaterialOverrides)!==JSON.stringify(pin.profile.buried))throw Error('Wrong exact desert bakery source/pin');
 const coords=new Set(pin.profile.buried.map(({at,asset})=>{if(asset!=='biome130:006'||at[1]!==0)throw Error('Wrong bakery backing');return at.join(',')}));const floors=blueprint.voxels.filter(v=>v.kind==='floor'&&v.material==='pack5:081');
 if(floors.length!==coords.size||!floors.every(v=>v.y===1&&coords.has([v.x,0,v.z].join(','))))throw Error('Wrong exact bakery glazed floor backing');
 const choices=new Map(pin.profile.scout4Choices.map(x=>[x.at.join(','),x]));if(!floors.every(v=>choices.get([v.x,v.y,v.z].join(','))?.variant==='moonwoven-glaze-sandstone-backed'))throw Error('Wrong bakery floor variant');
 return {pin,coords,floors:new Set(floors.map(v=>[v.x,v.y,v.z].join(',')))};
}
export function tradeNativeMaterialOverrides(blueprint) {
  const bakery=exactDesertBakeryReceiving(blueprint);if(bakery)return new Map([...bakery.coords].map(k=>[k,biome130Block('biome130:006',0).blockId]));
  return new Map((blueprint.nativeMaterialOverrides ?? []).map(({ at, asset }) => [at.join(','), liveIds[asset]]));
}

// Owner approved matching solid oak for the six exact gap-wall originals on 2026-12-25.
// The frozen Builder version, existing occupied wall cells, doors, windows, and workstations remain unchanged.
const approvedSolidTradeWalls = new Map([
  ['r2:butcher:desert:small:02', ['3124acd2086aab791731c5d5688a6f8effe132609c029492cdc211dd40c4e3c3', 775]],
  ['r2:butcher:enchanted-forest:small:01', ['b0707d7096da5f4f9bdaa488ec7dbab735dfc29ce8582719bd178b8b8839a90f', 576]],
  ['r2:butcher:temperate:small:01', ['b48ce634df9d13ff4124c9760803636050058b8fa4a277cf8a77df69aa0c40a0', 468]],
  ['r2:butcher:mountain:small:01', ['cc0046f29ae967ada73acf71329d65242c080671a6c35ecbbe1fc54c199bb93b', 604]],
  ['r2:butcher:snow:small:01', ['a6d7e9373144bf6dcb0c8f49275ebf2dfbdb8406c6bc3d0cc9b752020af0f4e5', 601]],
  ['r2:bookshop:desert:small:01', ['af8d50ea600398032976077c2277593deb3ed2f04198912d715c1d3a5294374f', 559]],
]);
export function approvedSolidTradeWallCells(blueprint, sourceVersion) {
  const approval=approvedSolidTradeWalls.get(blueprint.id);
  if(!approval||approval[0]!==sourceVersion)return new Set();
  const cells=blueprint.voxels.filter(v=>v.kind==='wall'&&v.material==='pack2:015');
  const keys=new Set(cells.map(v=>[v.x,v.y,v.z].join(',')));
  requirePlacement(cells.length===approval[1]&&keys.size===approval[1],'Approved log-wall original changed');
  const openings=new Set(blueprint.openings.flatMap(o=>Array.from({length:o.type==='entrance'?(o.clearHeightCells??2):1},(_,dy)=>[o.x,o.y+dy,o.z].join(','))));
  requirePlacement(![...keys].some(key=>openings.has(key)),'Approved wood fill overlaps an authored opening');
  return keys;
}
// Rotate the assembly, never the local shape of a fixed square post. For an
// original north-facing roof the existing authored sidecar rotates every part,
// including collision. The free-building Pack 3 resolver stays north-only.
export function orientedTradeShape(material, orientation, turns, variant) {
  const sourceYaw=normalizeBuilderOrientation(orientation), yaw=(normalizeBuilderOrientation(turns)+sourceYaw)%4;
  if (material === 'pack2:013' || (material === 'pack2:022' && sourceYaw === 0))
    return resolveManualFivePackAsset(material, { orientation: 0, variant });
  if (turns && sourceYaw === 0 && material.startsWith('pack3:')) {
    const source = resolveManualFivePackAsset(material, { orientation, variant });
    const rotated = resolveAuthoredPack3Asset(material, yaw);
    requirePlacement(source.numericId === rotated.blockId, 'Trade roof identity changed');
    if (rotated.kind === 'roof-surface')
      return { sourcePack: 3, numericId: rotated.blockId, orientation: rotated.yaw, authoredRoof: true };
  }
  return resolveManualFivePackAsset(material, { orientation: yaw, variant });
}

// Adapt the pinned Builder trade fixture to the receiving native save owners.
export function placeVillageTrade(world, { manual14, pack3, pack5, registerUpperTradeCell }, blueprint, candidate, orient, cleared) {
  const { plan, approachFill } = candidate;
  const bank = bankSource(plan);
  const bankChoices = bank ? readBankFixtures(blueprint, plan) : null;
  const support = bank && bankLanternSupport(blueprint, plan);
  const bankWalls = bank ? bankStructuralChoices(blueprint, plan) : [];
  requirePlacement(bankWalls, 'Unverified original bank plaster');
  if (requiresBankLanternSupport(blueprint.id) || requiresBankLanternSupport(plan.canonicalId))
    requirePlacement(bank && support, 'Unverified bank lantern source');
  const stageStairs=readPreparedAuthoredStageStairs(blueprint,plan.sourceVersion);
  requirePlacement(!requiresAuthoredStageStairs(blueprint)||stageStairs,'Unverified authored stage stairs');
  for (const { x, z, fromY, toYExclusive } of [...plan.foundation, ...approachFill]) for (let y = fromY; y < toYExclusive; y++) {
    requirePlacement(world.get(x, y, z) === BLOCK.AIR, 'Service foundation is occupied');
    requirePlacement(world.set(x, y, z, BLOCK.STONE), 'Service foundation was refused');
    registerUpperTradeCell?.(x, y, z);
  }
  const overrides = tradeNativeMaterialOverrides(blueprint);
  const solidWalls = approvedSolidTradeWallCells(blueprint, plan.sourceVersion);
  const artisans = [], roofs = [], furnishings = [], structuralFloors = [];
  const general=generalStoreSources.some(s=>s.canonicalId===blueprint.id)?readPreparedGeneralStore(blueprint,plan.sourceVersion):null;
  requirePlacement(!generalStoreSources.some(s=>s.canonicalId===blueprint.id)||general,'Unverified reviewed general-store fixture source');
  const includedUpper=new Set(general?.skip.map(at=>at.join(','))??[]);
  const correctionMoves=new Map(general?.moves.map(row=>[row.from.join(','),row.to])??[]);
  for(const row of support ? [support] : general?.supports??[]){const at=orient(row.at);
    requirePlacement(world.get(...at)===BLOCK.AIR&&!world.manual14Layer?.get?.(at)&&!world.pack5Layer?.cell?.(at)&&!world.pack3Runtime?.get?.(at),'Original lantern support cell occupied');
    requirePlacement(world.set(...at,BLOCK.WOOD),'Original lantern wood support refused');registerUpperTradeCell?.(...at);}
  const sunveilFloor=readPreparedSunveilStructuralFloor(blueprint,plan.sourceVersion);
  requirePlacement(!requiresSunveilStaging(blueprint)||sunveilFloor,'Unverified Sunveil structural-floor ordering');
  const glazed=fittedBearingRuntime.courtyardFloor(plan);
  const exactBakery=exactDesertBakeryReceiving(blueprint);if(exactBakery)requirePlacement(plan.sourceVersion===exactBakery.pin.sourceVersion&&plan.turns===0,'Wrong exact bakery construction plan');
  const structuralFloor=exactBakery?.floors??(glazed?new Set(glazed):sunveilFloor??(general?.structuralFloor&&new Set(general.structuralFloor.map(at=>at.join(',')))));
  const bakery = blueprint.category === 'bakery' && villageBakeryForPlot(plan);
  const bakingFixtures = bakery && bakery.fixtures.filter(f => f.asset?.startsWith('pack5:'));
  if (bakery) {
    const original = blueprint.voxels.filter(v => v.material.startsWith('pack5:'));
    const exactBriarwood=plan.canonicalId==='r2:bakery:enchanted-forest:medium:01'&&plan.sourceVersion==='8fbe7dcdd8ae6833ab04efd4bb107035a8a0c3a5c587a02f71770c0e173ccf17';
    const authoredWalls=exactBriarwood?original.filter(v=>v.kind==='wall'&&v.material==='pack5:079'&&v.physicalVariant==='chalk-lime-oak-backed'):[];
    if(exactBriarwood)requirePlacement(authoredWalls.length===518,'Changed exact approved Briarwood structural walls');
    const originalFixtures=original.filter(v=>!authoredWalls.includes(v));
    requirePlacement(blueprint.id === bakery.canonicalId && originalFixtures.length === bakingFixtures.length &&
      originalFixtures.every(v => v.kind === 'fixture' && bakingFixtures.some(f => f.asset === v.material &&
        f.at[0] === v.x && f.at[1] === v.y && f.at[2] === v.z && (!v.physicalVariant || f.variant === v.physicalVariant))),
    'Changed original bakery fixtures');
    requirePlacement(plan.entrances.length === 2 && bakery.paired.entrances.every(({ at, facing }, index) =>
      plan.entrances[index].facing === facing && orient(at).every((n, axis) => plan.entrances[index].at[axis] === n)),
    'Changed paired bakery thresholds');
  }
  const pinned = fittedBearingRuntime.candidate(plan);
  const selected = pinned?.profile.scout4Choices;
  if (selected) requirePlacement(fittedBearingRuntime.plan(plan) && blueprint.id === pinned.producerId &&
    JSON.stringify(blueprint.localBearings) === JSON.stringify(pinned.profile), 'Wrong fitted shop');
  const banner=selected&&scoutTradeMount(blueprint,selected);if(banner)correctionMoves.set(banner.at.join(','),banner.mountAt);
  const choices = selected ?? (bank ? bankChoices : bakery ? bakingFixtures : general?general.choices:blueprint.category === 'butcher' ? readOriginalButcherFixtures(blueprint) :
    blueprint.category === 'market-square' ? readOriginalMarketFixtures(blueprint, cell => cell.physicalVariant === undefined) :
    blueprint.category === 'theater' ? readPreparedInactiveTheaterFixtures(blueprint, plan.sourceVersion) : null);
  const fixtureChoices = [...(choices ?? []), ...bankWalls, ...(stageStairs ?? [])];
  const fixtures = new Map(fixtureChoices.map(choice => [choice.at.join(','), choice]));
  if (bankWalls.length) requirePlacement(fixtures.size === fixtureChoices.length, 'Overlapping bank wall or fixture');
  for (const voxel of scoutTradeVoxels(blueprint,pinned?.profile)) {
    const { x, y, z, orientation = 0, physicalVariant } = voxel;
    const material = solidWalls.has([x,y,z].join(','))?'pack2:013':voxel.material;
    const local = [x, y, z], key = local.join(','), at = orient(correctionMoves.get(key)??local), native = overrides.get(key);
    requirePlacement(world.get(...at) === BLOCK.AIR, 'Service voxel is occupied');
    registerUpperTradeCell?.(...at);
    if(includedUpper.has(key))continue; // the exact real two-cell assembly owns this unchanged authored upper cell
    if (native) {
      requirePlacement(world.set(...at, native), 'Native service voxel was refused');
      continue;
    }
    const fixture = fixtures.get(key);
    if (material.startsWith('biome130:')) {
      const yaw = (normalizeBuilderOrientation(plan.turns) + normalizeBuilderOrientation(fixture?.orientation ?? orientation)) % 4;
      const block = biome130Block(material);
      requirePlacement(world.set(...at, block.blockId, yaw), 'Original regional voxel was refused');
      continue;
    }
    const altarVariant = stockTempleAltarVariant(blueprint, voxel);
    const crate = general?.numericCrate;
    const resolvedCrate = crate && key === crate.at.join(',') && material === crate.asset;
    const variant = resolvedCrate ? null : fixture?.variant ?? (bank ? bankFixtureVariant(bank, voxel) : physicalVariant) ?? altarVariant;
    if (!variant && material.startsWith('pack5:'))
      requirePlacement(false, 'Missing original ' + material + ' variant and clear approach at ' + key + ' for ' + (voxel.role ?? voxel.kind));
    const shape = orientedTradeShape(material, fixture?.orientation ?? orientation, plan.turns, variant);
    if (resolvedCrate) requirePlacement(shape.numericId === crate.numericId, 'Original crate identity changed');
    if (altarVariant && physicalVariant === undefined)
      fixtureChoices.push({ at: local, asset: material, variant, orientation, authoredUse: voxel.role });
    if (shape.sourcePack === 2) requirePlacement(world.placePack2(...at, shape.numericId, { rotation: shape.orientation }), 'Service Pack 2 placement was refused');
    else if (shape.sourcePack === 3) roofs.push({ at, asset: material, orientation: shape.orientation,
      ...(shape.authoredRoof && { authoredRoof: true }) });
    else if (shape.sourcePack === 1 || shape.sourcePack === 4) artisans.push({ at, asset: material, numericId: shape.numericId,
      orientation: shape.orientation, ...(shape.sourcePack === 1 && { variant: shape.variant }) });
    else {
      requirePlacement(shape.sourcePack === 5, 'Unknown service material owner for ' + material);
      const row={ at, material, orientation:shape.orientation, variant:shape.variant };
      if(structuralFloor?.has(key)){
        requirePlacement(material==='pack5:081'&&variant==='moonwoven-glaze-sandstone-backed','Foreign Sunveil structural floor');
        structuralFloors.push(row);
      }else furnishings.push(row);
    }
  }
  if (roofs.length) {
    requirePlacement(pack3, 'Trade roof requires its Pack 3 construction owner');
    requireFittedConstruction(pack3.placeMany(withVerifiedClearance(roofs, cleared), { allowAuthoredRoofs: roofs.some(row => row.authoredRoof), allowCleared: Boolean(cleared?.size) }));
  }
  if(structuralFloor){
    requirePlacement(structuralFloors.length===structuralFloor.size,'Missing authenticated Sunveil structural floor');
    for(const {at,material,orientation,variant} of structuralFloors){
      const placed=pack5.layer.place(material,at,orientation,variant);
      requirePlacement(placed.ok,placed.reason);
      requirePlacement(pack5.layer.structuralFloorBackingAt(at),'Unbacked Sunveil structural floor');
    }
  }
  requireFittedConstruction(manual14.placeMany(artisans));
  if (bank?.paths) {
    const vault = bankVault(blueprint, bank);
    requirePlacement(vault, 'Unverified original bank vault');
    for (const local of vault.footprint) {
      const cell = orient(local);
      requirePlacement(world.get(...cell) === BLOCK.AIR, 'Occupied original bank vault');
      registerUpperTradeCell?.(...cell);
    }
    furnishings.push({ at: orient(vault.footprint[0]), material: vault.material,
      orientation: vault.orientation, variant: vault.physicalVariant });
  }
  for (const { at, material, orientation, variant } of furnishings) {
    const placed = pack5.layer.place(material, at, orientation, variant);
    requirePlacement(placed.ok, placed.reason);
  }
  const doors=blueprint.openings.filter(opening=>opening.type==='entrance');
  const doorCells=[];
  const sourceDoors=bank?readBankDoors(blueprint,plan):bakery?bakery.paired.doors:general?.doors??doors.map(({x,y,z})=>({at:[x,y,z],facing:pinned?.profile.west&&(pinned.canonicalId!=='r2:pet-shop:desert:small:01'||(pinned.sourceVersion==='e007cf1b55aec9d7c36b5e2ccb58c067f544593ea028bde58e62f47b97a14cc0'&&blueprint.openings.some(o=>o.type==='entrance'&&o.x===x&&o.y===y&&o.z===z&&o.intendedFacing==='west')))?'west':'north',external:true}));
  for(const d of sourceDoors){
    const authoredFacing=['north','east','south','west'].indexOf(d.facing);
    requirePlacement(authoredFacing>=0,'Unknown authenticated source door facing');
    const rotation=(authoredFacing+plan.turns)%4,state={rotation,open:true};
    const panel=resolveManualFivePackAsset('pack2:020',{orientation:rotation,state});
    for(const dy of [0,1]){
      const at=orient(d.at.map((v,i)=>v+(i===1?dy:0)));
      requirePlacement(world.placePack2(...at,panel.numericId,state),'Service door placement was refused');
      doorCells.push(at);registerUpperTradeCell?.(...at);
    }
  }
  for(const row of general?.supports??[]){const at=orient(row.at),below=orient(row.lower);
    for(let y=at[1];y>below[1];y--)requirePlacement(world.get(at[0],y,at[2])===BLOCK.WOOD,'Original lantern oak support is incomplete');
    if(row.wall){
      const owned=row.wall.startsWith('biome130:')?world.get(...below)===biome130Block(row.wall).blockId:world.manual14Layer?.get?.(below)?.numericId===resolveManualFivePackAsset(row.wall,{orientation:0}).numericId;
      requirePlacement(owned,'Lantern wood backing lacks its authored solid wall');continue;
    }
    const anchor=orient(row.fixtureAnchor),placed=pack5.layer.cell(below);
    requirePlacement(world.get(...at)===BLOCK.WOOD&&placed?.variant===row.variant&&placed.anchor.every((v,i)=>v===anchor[i]),'Lantern wood backing lacks its exact mounted stack');
    const physical=resolveManualFivePackAsset(placed.symbolicId,{variant:placed.variant,orientation:placed.rotation});
    const tops=physical.collisionBoxes.filter(box=>box[4]===2&&box[1]>=1.95&&box[3]-box[0]>.07&&box[5]-box[2]>.07);
    requirePlacement(tops.length===4,'Lantern wood backing has no actual upper post contact');
  }
  if (support) {
    const lamp = world.manual14Layer?.get?.(orient(support.lantern));
    requirePlacement(world.get(...orient(support.at)) === BLOCK.WOOD &&
      lamp?.numericId === resolveManualFivePackAsset('pack4:035', { orientation: 0 }).numericId &&
      lamp.orientation === 0, 'Original bank lantern or wood support missing');
  }
  pack5.save();
  return { doors, doorCells, fixtureChoices, ...(support && { bankLanternSupport: support }), ...(general&&{generalStoreCorrections:{moves:general.moves,supports:general.supports}}) };
}
