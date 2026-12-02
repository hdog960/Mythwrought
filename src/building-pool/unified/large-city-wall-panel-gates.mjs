import { buildAlderrootGreenwall, buildDuneclaspFreightCircuit } from './large-city-wall-originals.mjs';

const panel = 'pack2:020';

function buildPanelGateWall(original) {
  const gateAssemblies = original.openings.map(opening => {
    const { id, facing, width, height } = opening;
    const [x, y, z] = original.features.find(feature => feature.assetRef === 'pack5:094' &&
      feature.position[0] === opening.x).position;
    const cells = [];
    for (let lane = 0; lane < width; lane++) {
      for (let layer = 0; layer < height; layer++) cells.push([x + lane, y + layer, z]);
    }
    return { openingId: id, facing, asset: panel, orientation: 0, cells, defaultState: { open: true } };
  });
  return {
    ...original,
    features: original.features.map(feature => feature.assetRef === 'pack5:094'
      ? { ...feature, assetRef: panel, state: 'open-panel assembly candidate' }
      : feature),
    gateAssemblies,
  };
}

export function buildDuneclaspPanelGateWall() {
  return buildPanelGateWall(buildDuneclaspFreightCircuit());
}

export function buildAlderrootPanelGateWall() {
  return buildPanelGateWall(buildAlderrootGreenwall());
}
