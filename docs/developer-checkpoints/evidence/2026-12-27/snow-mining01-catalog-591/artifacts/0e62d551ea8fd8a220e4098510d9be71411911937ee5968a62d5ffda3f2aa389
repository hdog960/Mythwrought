// The authored movable gate of one exact original gatehouse, bound to the existing
// native gate panels (pack2:020) and the stock wall gate actuator.
// Only the opening that carries the source's "future movable gate" feature gets panels;
// the other opening stays the open archway the source authors. The guard is separate
// (original-gatehouse-guard.mjs), so either can refuse without masking the other.
import { tradePlacementTransform } from './trade-materializer.mjs';
import { openWallGateActuator } from './wall-gate-actuator.mjs';

// Builder adcdef73, master-builder/session29-gatehouses.mjs blob 06dad98a, getMasterSession29Gatehouses()[0].
export const temperateSmallGatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:temperate:small:1',
  sourceVersion: '012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1',
});
// Builder adcdef73, master-builder/session30-gatehouses.mjs blob 06c2ed79, getMasterSession30Gatehouses(): the Mountain small
// gatehouse authors the same "future movable gate" on its south gate and the same open north archway.
export const mountainSmallGatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:mountain:small:1',
  sourceVersion: '39e1f0340320a89e1a3b143ac6959374a8318e99260844d49d0a8a59b1346026',
});
// Same Builder blob 06c2ed79: the Snow small gatehouse authors the same south movable gate and open north archway.
export const snowSmallGatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:snow:small:1',
  sourceVersion: '8c8335e721881202095d2db11e2caf9d5fd4d757b6198f11c5f06ba410c5cd55',
});
// Same Builder blob 06c2ed79: the Forest small gatehouse authors the same south movable gate and open north archway.
export const forestSmallGatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:enchanted-forest:small:1',
  sourceVersion: '17049b054e307032349c88e7a715617c919778cdade5cd1aa62b60f8b08eff85',
});
// Builder adcdef73 unified catalog, inspectBlueprint('r3:gatehouse:mountain:small:2'): a second Mountain small gatehouse with its own south
// movable gate, six lanes wide, and an open north archway.
export const mountainSmall2GatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:mountain:small:2',
  sourceVersion: '50e873146f84db6bcc8048bb98197f29f7d600ab895429797f3789e4d4dcb5f1',
});
// Builder adcdef73 unified catalog, inspectBlueprint('r3:gatehouse:temperate:small:2'): a second Temperate small gatehouse with its own south
// movable gate, seven lanes wide, and an open north archway.
export const temperateSmall2GatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:temperate:small:2',
  sourceVersion: '5590539233b02e012a3b837d0f30c5aabdef18937d80006814365f2740ef09ca',
});
// Builder adcdef73 unified catalog: Desert small gatehouse 1, Snow small gatehouse 2 and Forest small gatehouse 2 each author their own
// south movable gate, six, four and six lanes wide, and an open north archway.
export const desertSmallGatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:desert:small:1',
  sourceVersion: '05196ccf9f51d9a9d5e72946a432c482c92e05e81dd0cd2c604809b452fe8c65',
});
export const desertSmall2GatehouseGateSource=Object.freeze({canonicalId:"r3:gatehouse:desert:small:2",sourceVersion:"dee6a8a66d75055df51dc060055dfd543056d2987532840afbabad1a9678bd5d"});
export const snowSmall2GatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:snow:small:2',
  sourceVersion: '4699990bc024183b0c7360433e5546c80c36ed59268751e8fd8bbc9d6befd8a9',
});
export const forestSmall2GatehouseGateSource = Object.freeze({
  canonicalId: 'r3:gatehouse:enchanted-forest:small:2',
  sourceVersion: 'a077fa6756d5974c125851698657c8cf52954413490fa884d32696c32dfebba5',
});
/** Every exact Village gatehouse after the first Temperate one. The site survey and both job reviewers read this list. */
export const sharedGatehouseGateSources = Object.freeze([mountainSmallGatehouseGateSource, snowSmallGatehouseGateSource,
  forestSmallGatehouseGateSource, mountainSmall2GatehouseGateSource, temperateSmall2GatehouseGateSource,
  desertSmallGatehouseGateSource, desertSmall2GatehouseGateSource, snowSmall2GatehouseGateSource, forestSmall2GatehouseGateSource]);
const gateSources = [temperateSmallGatehouseGateSource, ...sharedGatehouseGateSources];
const isGateSource = (canonicalId, sourceVersion) =>
  gateSources.some(source => source.canonicalId === canonicalId && source.sourceVersion === sourceVersion);
const bearings = ['north', 'east', 'south', 'west'];
const contains = ({ x, y, z, width, height, depth }, [cx, cy, cz]) =>
  cx >= x && cx < x + width && cy >= y && cy < y + height && cz >= z && cz < z + depth;

/** The single authored movable gate as a native panel assembly, or null. */
export function deriveOriginalGatehouseGate(blueprint, sourceVersion) {
  const { id, type, envelope, openings, modules, clearances, features } = blueprint ?? {};
  if (!isGateSource(id, sourceVersion) || type !== 'gatehouse' || !envelope || envelope.x !== 0 || envelope.y !== 0 || envelope.z !== 0 ||
      !Array.isArray(openings) || !Array.isArray(modules) || !Array.isArray(clearances)) return null;
  const actuators = (features ?? []).filter(feature => feature.name === 'future movable gate' && feature.assetRef === null);
  if (actuators.length !== 1) return null;
  const at = actuators[0].position?.join(',');
  const gates = openings.filter(opening => [opening.x, opening.y, opening.z].join(',') === at);
  if (gates.length !== 1) return null;
  const [gate] = gates, bearing = bearings.indexOf(gate.facing);
  if (bearing < 0 || ![gate.width, gate.height].every(value => Number.isSafeInteger(value) && value > 0)) return null;
  const acrossX = bearing % 2 === 0;
  const occupied = new Set();
  for (const { cells } of modules) for (const [x, y, z] of cells) occupied.add([x, y, z].join(','));
  const cells = [];
  for (let lane = 0; lane < gate.width; lane++) {
    const [x, z] = acrossX ? [gate.x + lane, gate.z] : [gate.x, gate.z + lane];
    // Each lane stands on an authored floor cell.
    if (!occupied.has([x, gate.y - 1, z].join(','))) return null;
    for (let layer = 0; layer < gate.height; layer++) {
      const cell = [x, gate.y + layer, z];
      if (occupied.has(cell.join(',')) || !contains(envelope, cell) || !clearances.some(volume => contains(volume, cell))) return null;
      cells.push(cell);
    }
  }
  return Object.freeze({ openingId: gate.id, facing: gate.facing, asset: 'pack2:020', orientation: bearing,
    defaultState: Object.freeze({ open: true }), cells: Object.freeze(cells.map(cell => Object.freeze(cell))) });
}

/** Door rows for the stock module materializer: the exact gate, or none. */
export function originalGatehouseDoors(blueprint, sourceVersion) {
  const gate = deriveOriginalGatehouseGate(blueprint, sourceVersion);
  return gate ? [{ asset: gate.asset, yaw: gate.orientation, cells: gate.cells.map(cell => [...cell]) }] : [];
}

/** The placed panel group in world cells, as the stock actuator reads it. */
export function originalPlacedGatehouseGateGroups(blueprint, plot) {
  const gate = deriveOriginalGatehouseGate(blueprint, plot?.sourceVersion);
  if (!gate || plot.canonicalId !== blueprint.id || plot.turns !== 0 || !Array.isArray(plot.origin) ||
      plot.origin.length !== 3 || !plot.origin.every(Number.isSafeInteger)) return null;
  const at = tradePlacementTransform({ extents: { x: blueprint.envelope.width, z: blueprint.envelope.depth } }, plot);
  return [{ rotation: (gate.orientation + plot.turns) % 4, cells: gate.cells.map(cell => at(cell)) }];
}

/** Reopen the placed gatehouse gate with the stock actuator and save authority. Null refuses. */
export async function openPlacedGatehouseGateActuator({ world, storage, catalog, plots, settlement, isCurrent }) {
  const plot = (plots ?? []).find(({ canonicalId, sourceVersion }) => isGateSource(canonicalId, sourceVersion));
  const entry = plot && catalog?.get(plot.canonicalId);
  if (!plot || entry?.category !== 'gatehouse' || entry.sourceVersion !== plot.sourceVersion ||
      !entry.settlements?.includes(settlement) || !entry.placement?.orientations?.includes(plot.turns) || !isCurrent()) return null;
  const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement, version: plot.sourceVersion });
  if (!blueprint || !isCurrent()) return null;
  const groups = originalPlacedGatehouseGateGroups(blueprint, plot);
  return groups && openWallGateActuator(groups, (live, save) => live === world && save === storage && isCurrent());
}
