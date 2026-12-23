import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../persistence.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { reviewedAuthoredReceiptPins } from './reviewed-authored-source.mjs';
import { NATIVE_WALL_GATE_PANEL, openWallGateActuator } from './wall-gate-actuator.mjs';

const duneclaspSite = 'civ:surface-v1:-88:-9:10';
export const DUNECLASP_GATE_PANEL = NATIVE_WALL_GATE_PANEL;
// The pinned Duneclasp witness describes the two original panel groups.
const groups = [[-6313, -6314], [-6499, -6500]].map(columns => ({
  rotation: 2, cells: columns.flatMap(x => [16, 17, 18].map(y => [x, y, 8310])),
}));

export function openReviewedWallGates({ authoredTerrain, pairs }) {
  const { seed, generator, version } = authoredTerrain ?? {};
  if (version !== 2) return null;
  const pins = reviewedAuthoredReceiptPins(seed, generator, version)?.find(({ site }) => site === duneclaspSite);
  if (!pins) return null;
  const paired = pairs?.find(({ scope }) => scope.site === duneclaspSite && scope.seed === seed && scope.generator === generator);
  if (!paired) return null;
  const { scope, placement, paving, extensions } = paired;
  if (extensions?.length !== pins.extensionPins.length) return null;
  const receipts = [placement, paving, ...extensions];
  const expected = [
    villagePlacementReceiptReference(scope, pins.placementSha256, 'placement'),
    villagePlacementReceiptReference(scope, pins.roadSha256, 'road'),
    ...pins.extensionPins.map(({ sha256, extension }) => villagePlacementReceiptReference(scope, sha256, 'extension', extension)),
  ];
  if (expected.some((reference, index) => {
    const receipt = receipts[index];
    return receipt?.revision !== index + 1 || receipt.request?.evidence !== reference;
  })) return null;
  const descriptor = authoredTerrainSlotRecord(authoredTerrain);
  const key = authoredTerrainSlotKey(seed);

  return openWallGateActuator(groups, (world, storage) =>
    world.base.authoredTerrain === authoredTerrain && storage.getItem(key) === descriptor);
}
