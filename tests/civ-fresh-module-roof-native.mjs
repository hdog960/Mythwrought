// Opt in with: node tests/civ-fresh-module-roof-native.mjs <exact-original.json>
// Geometry controls only. No terrain, road, resident GPU or installed proof.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { freshModuleRoofScreen } from '../tools/civilization/fresh-module-roof-screen.mjs';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { pack2WorldVertices } from '../src/pack2-integration.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { UPPER_STAGE_BYTES } from '../src/world-height-budget.mjs';

const start = performance.now();
const file = readFileSync(process.argv[2]);
const version = createHash('sha256').update(file).digest('hex');
assert.equal(version, '423d133f8764a4ccd062c646b8cb4658b2c2b407415592b8f25a9f12909f9d37');
const cells = originalModuleStaticPlacements(JSON.parse(file), version);
const world = { seed: 27501, base: { generationProfile: { generator: 'mythwrought-world-ascension-v120' } } };
const screen = freshModuleRoofScreen(world, cells);
const original = { origin: [1860, 7, -419], turns: 0 };
const shifted = { origin: [1860, 7, -418], turns: 0 };
const issue = screen(original);
assert.deepEqual(issue, { sectionKey: '116,-24', physicalBytes: 2716416, roofBytes: 363934,
  minimumBytes: 3080350, cap: UPPER_STAGE_BYTES });
assert.equal(screen(shifted), undefined);
assert.equal(screen({ ...original, turns: 1 }), undefined);
for (const k of ['manual14Layer', 'pack3Runtime'])
  assert.equal(freshModuleRoofScreen({ ...world, [k]: { size: () => 1 } }, cells), undefined);

// Independent lower bound from exact expanded Pack 2 attributes and stock roof plan.
function compose({ origin }) {
  const rows = [], parts = [];
  for (const c of cells) {
    const at = c.at.map((v, i) => origin[i] + v);
    if (Math.floor(at[0] / 16) !== 116 || Math.floor(at[2] / 16) !== -24 || runtimeSectionForY(at[1])) continue;
    assert(!/^pack[14]:/.test(c.asset));
    if (c.asset.startsWith('pack3:')) rows.push({ at, asset: c.asset, orientation: resolveHearthCell(c).orientation });
    if (c.asset.startsWith('pack2:')) {
      const { numericId, orientation } = resolveHearthCell(c);
      parts.push(pack2WorldVertices(numericId, { rotation: numericId === 59 || numericId === 62 ? 0 : orientation }, at));
    }
  }
  const roof = createPack3RuntimeStage({ seed: world.seed, edits: new Map(), get: () => 0 },
    { allowIndexed: true, allowRoofInstancing: true });
  assert.equal(roof.placeMany(rows), rows.length);
  assert.equal(roof.hasOnlyAuthoredIndexedRoof(116, -24, 0), false);
  const input = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) { input.set(part, offset); offset += part.length; }
  console.log({ origin, physical: parts.length, tiles: rows.length, physicalBytes: input.byteLength });
  return composeTerrainMesh(input, roof, new Float32Array(), null, 116, -24, 0, null, null, { reuseSurfaceSource: true });
}
assert.throws(() => compose(original), e => {
  assert.deepEqual(e.renderBudget, { phase: 'indexed-staging', bytes: issue.minimumBytes,
    cap: UPPER_STAGE_BYTES, subphase: 'roof-instance-staging' });
  return true;
});
const result = compose(shifted);
assert(!result.roofInstances && result.vertices.length && result.indices.length);
console.log({ issue, shiftedVertexBytes: result.vertices.byteLength, shiftedIndexBytes: result.indices.byteLength,
  elapsedMs: Math.round(performance.now() - start) });
