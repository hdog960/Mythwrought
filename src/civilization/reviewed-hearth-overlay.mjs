import { resolveManualFivePackAsset } from '../builder-assets/manual-five-pack.mjs';

const cellKey = at => at.join(',');

// These original, non-operational wood furnishings alone accept the two
// inventory stations. The indices refer to the frozen, door-free static list.
const inventoryTables = new Map([
  ['r1:farm-barn:enchanted-forest:large:002', {
    version: 'f6c485162c39f96662856043fe2532e835ed1f85a263d449e33004ab8ecfa544',
    cells: [[4103, [16,1,5], 'disused-root-crate'], [4106, [39,1,19], 'dry-seed-counter']],
  }],
  ['r1:greenhouse:mountain:large:002', {
    version: 'c31d71fb58035b50155bd2dfc6d8b9d5208d06bfdd13be30223f35c4ae42a031',
    cells: [[5115, [22,1,5], 'mountain-seed-catalogue'], [5117, [6,1,22], 'dry-cliff-planter']],
  }],
  ['r1:greenhouse:snow:large:001', {
    version: 'd431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7',
    cells: [[3424, [6,1,6], 'unpowered-winter-storage'], [3427, [28,1,7], 'snow-seed-bin']],
  }],
]);

// Exact source-scoped stock post variants; actual source SHA remains authenticated upstream.
const greenhousePostInventoryPins=Object.freeze([{"id":"r1:greenhouse:mountain:large:002","old":"c31d71fb58035b50155bd2dfc6d8b9d5208d06bfdd13be30223f35c4ae42a031","sourceVersion":"5f6d394b0d6e0c157ce11d34fc452d169d620a6b19e8d82cd518c93895cda4d9","fingerprint":"7c5a58ea","rows":5196,"profileFingerprint":"acd330f0","posts":72},{"id":"r1:greenhouse:snow:large:001","old":"d431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7","sourceVersion":"6ccbb17bb0381da85314fc2dd7c01f63d20c2ec1c938817260be0d3603bbf246","fingerprint":"2e998898","rows":3476,"profileFingerprint":"de8e73b6","posts":47}]);
const inventoryPostFingerprint=raw=>{let h=2166136261;for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
export function inventoryWorktableOverrides(blueprint, sourceVersion) {
  const approved = inventoryTables.get(blueprint.id);
  if (!approved) return [];
  if (approved.version !== sourceVersion) {
    const pin=greenhousePostInventoryPins.find(p=>p.id===blueprint.id&&p.old===approved.version&&p.sourceVersion===sourceVersion);
    if(!pin||blueprint.placements.length!==pin.rows||blueprint.localBearings?.stockPosts?.length!==pin.posts||inventoryPostFingerprint(JSON.stringify(blueprint))!==pin.fingerprint||inventoryPostFingerprint(JSON.stringify(blueprint.localBearings))!==pin.profileFingerprint)throw Error('Inventory worktable source changed');
  }
  const occupied = new Map(blueprint.placements.map(cell => [cellKey(cell.at), cell]));
  const reserved = new Set([...blueprint.walkable, ...blueprint.portals.map(p => p.at),
    ...(blueprint.footprintReservations ?? []).flatMap(r => r.extraCells)].map(cellKey));
  if (occupied.size !== blueprint.placements.length || blueprint.placements.some(c => c.role === 'door'))
    throw Error('Inventory worktable geometry changed');
  return approved.cells.map(([index, at, purpose]) => {
    const [x, y, z] = at, key = cellKey(at), cell = occupied.get(key);
    const floor = occupied.get(cellKey([x, y - 1, z]));
    if (!cell || cell !== blueprint.placements[index] || cell.asset !== 'live:wood' || cell.role !== 'furnishing' ||
        cell.purpose !== purpose || cell.orientation !== 'north' || cell.workingMechanics !== false ||
        reserved.has(key) || occupied.has(cellKey([x, y + 1, z])) || floor?.role !== 'foundation' ||
        floor.asset !== 'live:stone' || floor.occupancy?.kind !== 'full-cell')
      throw Error('Inventory worktable furnishing or support changed');
    return [index, { asset: 'pack4:059', numericId: 172 }];
  });
}

export function prepareHearthDoorFixtureInput(blueprint, overrides) {
  const moved = overrides.filter(([index, patch]) => patch.at && blueprint.placements[index]?.asset === 'pack4:064');
  if (!moved.length) return blueprint;

  const authored = new Map(blueprint.placements.map(placement => [cellKey(placement.at), placement]));
  const walk = new Set(blueprint.walkable.map(cellKey));
  const passages = new Set(blueprint.portals.map(portal => cellKey(portal.at)));
  const standsIn = (roomId, at) => {
    const room = blueprint.rooms.find(room => room.id === roomId);
    return room && at.every((n, axis) => n >= room.min[axis] && n < room.max[axis]);
  };
  const placements = blueprint.placements.slice(), walkable = blueprint.walkable.slice();
  for (const [index, patch] of moved) {
    const lamp = blueprint.placements[index];
    const [x, y, z] = lamp.at;
    const floor = authored.get(cellKey([x, y - 1, z]));
    const at = cellKey(lamp.at), destination = cellKey(patch.at);
    if (!['foundation', 'floor'].includes(floor?.role) || authored.has(cellKey([x, y + 1, z])) ||
        walk.has(at) || authored.has(destination) || walk.has(destination) || passages.has(destination)) continue;

    // A mounted fixture can reopen an authored internal connection only when the
    // old footprint is the one intervening stance between existing walk cells.
    const opensPortal = blueprint.portals.some(({ from, to, at: [px, py, pz], opening, passable }) => {
      const dx = px - x, dz = pz - z;
      if (from === 'outside' || !passable || opening !== 'hinged-leaf' || py !== y || Math.abs(dx) + Math.abs(dz) !== 1) return false;
      const near = [x - dx, y, z - dz], far = [px + dx, y, pz + dz];
      const other = lamp.room === from ? to : lamp.room === to ? from : null;
      return other && standsIn(lamp.room, lamp.at) && standsIn(lamp.room, near) && standsIn(other, far) &&
        walk.has(cellKey(near)) && walk.has(cellKey(far));
    });
    const sameColumn = patch.at[0] === x && patch.at[2] === z;
    if (!opensPortal || sameColumn && patch.at[1] <= y + 1) continue;
    placements[index] = { ...lamp, ...patch };
    walkable.push(lamp.at);
  }
  return walkable.length === blueprint.walkable.length ? blueprint : { ...blueprint, placements, walkable };
}

const singleDividerSources=Object.freeze({
 "r1:stable:enchanted-forest:large:003":"f688ba019f8ea9b54645457c85095142cb22deba5c5813e90e0dfb7c0e844d6c",
 "r1:stable:mountain:medium:002":"9518c7a35382f4559b4179365f59852a6dbeadf578fcc32c0cc52cd5525e2344",
 'r1:stable:desert:medium:002':'7bb465fa62c3ab7c5b4c23497694a489b3c114df9c9689f71f90eb21b6b4ac6e',
 'r1:stable:snow:medium:002':'1a3a22744498f95c4abab5274138f97fd6f2c450d4542a7668248d5408376a0a',
 'r1:stable:enchanted-forest:small:001':'39bd556eab26ff32da3e1a3c405db1ed0544d914a6b79f8b9cedcf4682eefe7b'
});
const exactSingleLayouts=Object.freeze({
 "r1:stable:enchanted-forest:large:003":{"pairs":[[[10,1,5],[10,1,6]],[[10,1,12],[10,1,13]],[[10,1,14],[10,1,15]],[[14,1,5],[14,1,6]],[[14,1,12],[14,1,13]],[[14,1,14],[14,1,15]]],"singles":[[10,1,7],[14,1,7]]},
 "r1:stable:mountain:medium:002":{"pairs":[[[7,1,10],[7,1,11]],[[11,1,10],[11,1,11]]],"singles":[[7,1,5],[11,1,5]]},
 'r1:stable:desert:medium:002':{pairs:[[[7,1,8],[7,1,9]],[[11,1,8],[11,1,9]]],singles:[[7,1,10],[11,1,10]]},
 'r1:stable:snow:medium:002':{pairs:[[[7,1,5],[7,1,6]],[[11,1,5],[11,1,6]]],singles:[[7,1,7],[7,1,12],[11,1,7],[11,1,12]]},
 'r1:stable:enchanted-forest:small:001':{pairs:[],singles:[[4,1,9],[8,1,9]]}
});
export function approvedStableDividerLayout(id,version){
 if(singleDividerSources[id]!==version)return null;
 return structuredClone(exactSingleLayouts[id]);
}
function replayReviewedStableDividers(blueprint, staticPlacements, pairs, singles, sourceVersion) {
  const fail = () => { throw Error('Reviewed stable divider footprint changed'); };
  if (blueprint.schema !== 'mythwrought.building-pool.roadmap-1.v1' || blueprint.category !== 'stable' ||
      blueprint.architecturalIdentity?.plan !== 'stable' || !Array.isArray(pairs) || (!pairs.length && !singles?.length)) fail();
  if(singles!==undefined){const approved=approvedStableDividerLayout(blueprint.id,sourceVersion);
    if(!approved||JSON.stringify(approved.pairs)!==JSON.stringify(pairs)||JSON.stringify(approved.singles)!==JSON.stringify(singles))fail();}
  const unresolved = cell => cell?.asset === 'pack5:096' && cell.role === 'partition' &&
    cell.orientation === 'north' && cell.variant === undefined && cell.occupancy?.kind === 'unresolved';
  const at = new Map(blueprint.placements.map(cell => [cellKey(cell.at), cell]));
  const walk = new Set(blueprint.walkable.map(cellKey));
  const portals = new Set(blueprint.portals.map(cell => cellKey(cell.at)));
  const reserved = new Set((blueprint.footprintReservations ?? []).flatMap(row => row.extraCells.map(cellKey)));
  const claimed = new Set(), anchors = new Set(), covered = new Set();
  const variant = 'oak-stall-divider';
  const shape = resolveManualFivePackAsset('pack5:096', { orientation: 'north', variant });
  const placement = new Map(staticPlacements.map(cell => [cellKey(cell.at), cell]));
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some(cell =>
      !Array.isArray(cell) || cell.length !== 3 || !cell.every(Number.isSafeInteger))) fail();
    const [anchor, extension] = pair, keys = pair.map(cellKey);
    const occupied = new Set(shape.occupiedOffsets.map(offset => cellKey(anchor.map((n, axis) => n + offset[axis]))));
    if (occupied.size !== 2 || new Set(keys).size !== 2 || !keys.every(key => occupied.has(key))) fail();
    for (const point of pair) {
      const key = cellKey(point);
      const floor = at.get(cellKey([point[0], point[1] - 1, point[2]]));
      if (claimed.has(key) || walk.has(key) || portals.has(key) || reserved.has(key) || !unresolved(at.get(key)) ||
          !unresolved(placement.get(key)) || !['foundation', 'floor'].includes(floor?.role) ||
          (floor.occupancy?.kind !== 'full-cell' && floor.asset !== 'pack2:013')) fail();
      claimed.add(key);
    }
    anchors.add(cellKey(anchor));
    covered.add(cellKey(extension));
  }
  const singleKeys=new Set();
  for(const point of singles??[]){
    const key=cellKey(point),floor=at.get(cellKey([point[0],point[1]-1,point[2]]));
    const one=resolveManualFivePackAsset('pack5:096',{orientation:'north',variant:'oak-stall-divider-single'});
    if(one.occupiedOffsets.length!==1||one.occupiedOffsets[0].join()!=='0,0,0'||claimed.has(key)||walk.has(key)||portals.has(key)||reserved.has(key)||!unresolved(at.get(key))||!unresolved(placement.get(key))||!['foundation','floor'].includes(floor?.role)||(floor.occupancy?.kind!=='full-cell'&&floor.asset!=='pack2:013'))fail();
    claimed.add(key);singleKeys.add(key);
  }
  if (blueprint.placements.some(cell => cell.asset === 'pack5:096' && cell.role === 'partition' &&
      cell.variant === undefined && !claimed.has(cellKey(cell.at)))) fail();
  return staticPlacements.flatMap(cell => {
    const key = cellKey(cell.at);
    if (covered.has(key)) return [];
    return [anchors.has(key) ? { ...cell, variant } : singleKeys.has(key)?{...cell,variant:'oak-stall-divider-single'}:cell];
  });
}

export function buildReviewedHearthOverlay(blueprint, sourceVersion, review, buildHearthsDoorSuccessor) {
  let fixture = review.fixtureOverlays?.[blueprint.id];
  if (fixture && fixture.sourceVersion !== sourceVersion) throw Error('Reviewed hearth fixture source changed');
  const doors = review.doorOverlays?.[blueprint.id];
  const tables = inventoryWorktableOverrides(blueprint, sourceVersion);
  if (tables.length) {
    if (doors?.length || fixture && JSON.stringify(fixture.overrides) !== JSON.stringify(tables))
      throw Error('Inventory worktable receiving changed');
    fixture = { sourceVersion, overrides: tables };
  } else if (['farm-barn', 'greenhouse'].includes(blueprint.category) &&
      fixture?.overrides.some(([, patch]) => patch.asset === 'pack4:059' || patch.numericId === 172)) {
    throw Error('Unapproved inventory worktable source');
  }
  const received = fixture && !doors ? prepareHearthDoorFixtureInput(blueprint, fixture.overrides) : blueprint;
  const authored = doors || !blueprint.placements.some(cell => cell.role === 'door')
    ? { original: blueprint, staticPlacements: blueprint.placements, doors: doors ?? [] }
    : { ...buildHearthsDoorSuccessor(received), original: blueprint };
  if (!fixture) return authored;

  const staticPlacements = authored.staticPlacements.slice();
  for (const [index, patch] of fixture.overrides) {
    if (!staticPlacements[index]) throw Error('Reviewed hearth fixture position changed');
    staticPlacements[index] = { ...staticPlacements[index], ...patch };
  }
  return { ...authored, staticPlacements: fixture.dividerPairs === undefined ? staticPlacements :
    replayReviewedStableDividers(blueprint, staticPlacements, fixture.dividerPairs, fixture.dividerSingles, sourceVersion) };
}
