import assert from 'node:assert/strict';
import { resolvePack2BuilderAsset } from '../../src/builder-assets/pack2.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { orientPrestigeContract } from './prestige-turn.mjs';

const facings = ['north', 'east', 'south', 'west'];

/** World geometry of one authored original at its planned quarter turn. It reads no world and approves nothing.
 *  Cells and player points come from the stock house transform. Turn zero with no contract keeps the north door, as before.
 *  Any other turn, or a door authored on another side, needs the contract for this exact source. */
export function orientPrestigeOriginal(original, { canonicalId, sourceVersion, origin, turns }, contract) {
  assert(facings[turns] && Number.isInteger(turns), 'Unknown quarter turn');
  assert(origin.length === 3 && origin.every(Number.isSafeInteger), 'Invalid original origin');
  const { width, depth } = original.footprint, portals = original.portals.filter(p => p.from === 'outside' && p.passable === true);
  assert.equal(portals.length, 1);
  const [{ at: door }] = portals;
  // Portal rows carry no facing. The contract's road entrance at the same cell does.
  let authored = 'north';
  if (contract || turns !== 0) {
    assert(contract, 'A rotated original needs its placement contract');
    assert.deepEqual([original.id, contract.canonicalId, contract.sourceVersion], [canonicalId, canonicalId, sourceVersion], 'Different contract source');
    assert(contract.orientations.includes(turns), 'Turn ' + turns + ' is not allowed for ' + canonicalId);
    assert.deepEqual([contract.dimensions[0], contract.dimensions[2]], [width, depth], 'Different contract footprint');
    authored = contract.entrances[0]?.facing;
    assert(facings.includes(authored));
    assert.deepEqual(contract.entrances, [{ at: door, facing: authored, road: true }], 'Different authored entrance');
  }
  const { w, d, facing, out: [dx, dz] } = orientPrestigeContract({ canonicalId, dimensions: [width, 1, depth], foundations: [],
    orientations: [turns], entrances: [{ at: door, facing: authored }] }, turns);
  const { at: globalAt, playerAt: pointAt } = housePositions({ original }, { origin, turns, entrances: [{ facing: facings[turns] }] });
  const threshold = { at: globalAt(door), facing }, [x, , z] = origin, min = [x, z], max = [x + w, z + d];
  return {
    globalAt, pointAt, threshold,
    /** First approach column outside the authored door. */
    lip: [threshold.at[0] + dx, threshold.at[2] + dz],
    /** Whether a road point is beyond the building on the side its door faces. */
    facesDoor: ([px, , pz]) => dx ? (dx > 0 ? px >= max[0] : px < min[0]) : dz > 0 ? pz >= max[1] : pz < min[1],
    /** Recorded beside the installed evidence, so a review can compare it with the contract. */
    orientation: { turns, authoredEntrance: { at: door, facing: authored }, threshold, footprint: { min, max } },
  };
}

/** The same geometry for an original with two authored outside doors. The first door is where its street arrives. Each door is
 *  read by the one-door rules above, and the contract must name exactly the doors that the source itself declares. */
export function orientTwoDoorOriginal(original, plot, contract) {
  const outside = original.portals.filter(p => p.from === 'outside');
  assert.equal(outside.length, 2);
  assert.deepEqual(contract?.entrances.map(({ at, road }) => ({ at, road })), outside.map(({ at }) => ({ at, road: true })), 'Different authored entrances');
  const doors = contract.entrances.map((entrance, i) =>
    orientPrestigeOriginal({ ...original, portals: [outside[i]] }, plot, { ...contract, entrances: [entrance] }));
  return { ...doors[0], orientation: { ...doors[0].orientation,
    doors: doors.map(({ threshold, orientation: { authoredEntrance } }) => ({ authoredEntrance, threshold })) } };
}

/** Every authored door and Pack 5 fixture of one mounted original, exactly where and how stock turned it, and no other door.
 *  `mounted` is the reviewed overlay of the original. A doorway it leaves open must have no door in the saved stage either. */
export function checkTurnedStage(image, mounted, at, turns) {
  const cells = JSON.parse(image.pack2[0] ?? '{}').cells ?? [], doors = new Set();
  for (const door of mounted.doors) {
    const { state, blockId } = resolvePack2BuilderAsset(door.asset, (door.yaw + turns) % 4, { open: door.initialOpen, ...(door.variant!==undefined&&{variant:door.variant}) });
    assert.equal(door.cells.length, 2);
    for (const p of door.cells) {
      assert.deepEqual(cells.filter(c => c.slice(0, 3).join() === at(p).join()), [[...at(p), blockId, state]], 'different mounted door');
      doors.add(at(p).join());
    }
  }
  for (const p of mounted.staticPlacements) if (p.asset === 'pack2:020') doors.add(at(p.at).join());
  const doorPanel = resolvePack2BuilderAsset('pack2:020', 0, { open: true }).blockId;
  assert(cells.every(c => c[3] !== doorPanel || doors.has(c.slice(0, 3).join())), 'unauthored door in the stage');
  const actual = JSON.parse(image.pack5[0] ?? '{}').entries ?? [], fixtures = mounted.staticPlacements.filter(c => c.asset.startsWith('pack5:'));
  assert.equal(actual.length, fixtures.length);
  const table = new Map(actual.map(c => [c.slice(0, 3).join(), c]));
  for (const c of fixtures) {
    const a = at(c.at), side = facings.indexOf(c.orientation), rotation = side < 0 ? side : (side + turns) % 4;
    assert.deepEqual(table.get(a.join()), [...a, c.asset, rotation, c.variant], 'different mounted fixture');
  }
}

/** The text the game shows for one lighthouse from a player standing at `feet`, by the stock signal's own bearing rule. */
export function lighthouseSignalText(name, lens, [x, feet, z]) {
  const dx = lens[0] - x, dz = lens[2] - z, bearing = (Math.round(Math.atan2(dx, -dz) * 180 / Math.PI) + 360) % 360;
  return name + ' lighthouse · ' + String(bearing).padStart(3, '0') + '° · ' + Math.round(Math.hypot(dx, dz)) + ' blocks';
}

/** Runs this build's own signal on the saved village: activate it on the turned stand, then read it from dry natural ground
 *  with a clear line to the lens. Sixty blocks south comes first, as before. Trees or a turned lantern can hide the lens
 *  there, so other sides and shorter distances follow. Returns where the installed run must stand and what it must read. */
export function viewLighthouseSignal(world, signal, { stand: [x, y, z], lens }, name, biome) {
  assert(signal.activate({ x: x + .5, feet: y, z: z + .5, onGround: true, creative: false }), 'The signal does not activate on its authored stand');
  let now = 0;
  for (let reach = 60; reach >= 24; reach -= 4) for (const [dx, dz] of [[0, 1], [-1, 0], [0, -1], [1, 0], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const u = lens[0] + dx * reach, v = lens[2] + dz * reach, ground = readSettlementPlotBearing(world, u, v, biome);
    if (!ground || ground.water) continue;
    const feet = [u, ground.topY + 1, v], reading = signal.observe({ x: u + .5, y: feet[1] + 1.55, z: v + .5 }, now += 1000);
    if (!reading) continue;
    const text = lighthouseSignalText(name, lens, feet);
    assert.equal(text, name + ' lighthouse · ' + String(reading.bearing).padStart(3, '0') + '° · ' + reading.distance + ' blocks');
    return { feet, text };
  }
  assert.fail('No nearby dry ground has a clear view of this lens');
}

/** Transfer a pinned physical report only at the installed turn. Houses can
 *  carry one independently checked snapshot per turn inside their base result. */
export function selectNativeTurnProof(report,{ canonicalId, sourceVersion, contract, turns }) {
  if(![0,1,2,3].includes(turns)||!contract?.orientations?.includes(turns))return null;
  const [base,...extra]=report?.results??[report?.result];
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const exact=r=>r?.canonicalId===canonicalId&&r.sourceVersion===sourceVersion&&r.state==='native-compatible'&&
    /^[a-f0-9]{64}$/.test(r.nativeSnapshot??'')&&Number.isSafeInteger(r.nativeAccess?.walkableCellsChecked)&&r.nativeAccess.walkableCellsChecked>0;
  if(extra.length||!exact(base))return null;
  if(base.turns===turns)return same(base.placement,contract)?base:null;
  if(report.scopeMode!=='--selected-houses'||!canonicalId.startsWith('r1:house:')||base.turns!==0||
    !Array.isArray(base.residentialTurns))return null;
  const [variant,duplicate]=base.residentialTurns.filter(r=>r?.turns===turns);
  return !duplicate&&exact(variant)&&same(variant.placement,contract)&&contract.orientations.length===1&&
    same(variant.producer,base.producer)&&same(variant.fixtureOverrides??null,base.fixtureOverrides??null)&&
    same({...contract,orientations:[0]},base.placement)&&variant.rooms?.length&&
    variant.nativeAccess.exteriorWalks?.length&&variant.nativeAccess.exteriorWalks.every(w=>w.frames>0)?variant:null;
}
