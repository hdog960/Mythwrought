import { createForestLichenPatch } from '../nonblock-scene48/forest-lichen-patch.mjs';
import { createMeadowWoodland } from '../nonblock-scene48/meadow-woodland.mjs';
import { candidateFamilies } from '../nonblock/candidate-families.mjs';

export const FROST_LICHEN_SCENE = 'frostbound:s3:frost-lichen';
export const RIMED_SEEDHEADS_SCENE = 'frostbound:s3:rimed-seedheads';

const lichen = Object.freeze({
  lane: '48',
  palette: [[.44,.55,.56],[.54,.66,.67],[.73,.82,.82],[.85,.9,.89]],
  mesh({ seed, anchor, variant }) {
    const { mesh } = createForestLichenPatch(seed, ...anchor, variant);
    const base = Math.fround(.022);
    const positions = mesh.positions.map((value, i) => i % 3 === 1 ? value - base : value);
    return { ...mesh, positions };
  },
});

const seedheads = Object.freeze({
  lane: '48',
  palette: [[.39,.36,.28],[.55,.51,.41],[.63,.64,.56],[.73,.79,.76],[.89,.93,.9]],
  mesh(options) {
    const { mesh } = createMeadowWoodland('scene48:seedhead-meadow-mix', options);
    const positions = mesh.positions.map((value, i) => i % 3 === 1 ? value * .72 : value);
    return { ...mesh, positions };
  },
});

export function registerWinterGroundCover() {
  for (const [id, family] of [[FROST_LICHEN_SCENE,lichen],[RIMED_SEEDHEADS_SCENE,seedheads]]) {
    const current = candidateFamilies.get(id);
    if (current && current !== family) throw Error('Frostbound scenery identity is already reserved: ' + id);
    candidateFamilies.set(id, family);
  }
}
