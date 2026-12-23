import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolveManualFivePackAsset } from '../../../src/builder-assets/manual-five-pack.mjs';
import { stepPlayer } from '../../../src/physics.mjs';
import { collides } from '../../../src/voxel.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from '../pinned-builder-sources.mjs';
import { grounded } from './stock.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => readFileSync(new URL(file, import.meta.url));
const bytes = read('temple-bypass.json');
assert.equal(sha(bytes), 'f315e4872a005edbac17c99766ff7099806f5ed537d726f03992b5f80e8c86e8');
const proof = JSON.parse(bytes);
// Checkpoint 1479 reuses the original source observations.
const rebind = { head: '15b3b4242fe0c299a36a480b0d2b7f570df14557', stockTree: '5849c21c7a972d954bb976cb8d03c08772ed628d' };

function lanes({ type, x, y, z, clearHeightCells, doorSymbol }) {
  assert.deepEqual([type, y, z, clearHeightCells, doorSymbol], ['entrance', 2, 0, 3, 'pack2:020']);
  assert(Number.isSafeInteger(x));
  return [x - .5, x + 1.5];
}

// The player's footprint overlaps the authored sill at -0.10. No outside floor is assumed.
function walk(world, x, z, end) {
  const p = { x, z, feet: 2, yaw: end > z ? 0 : Math.PI, pitch: 0, onGround: true,
    vX: 0, vY: 0, vZ: 0, coyote: .09, jumpBuffer: 0 };
  if (!grounded(world, [x, 2, z])) return false;
  for (let tick = 0; tick < 390; tick++) {
    const forward = Math.min(1, Math.abs(end - p.z) * 1.7);
    const frame = stepPlayer(world, p, { forward }, 1 / 60);
    if (frame.stepped || frame.jumped || frame.hitWall || frame.ceiling ||
        !grounded(world, [p.x, p.feet, p.z])) return false;
    if (Math.abs(end - p.z) <= .02) return true;
  }
  return false;
}

// For a new isolated observation only. The caller owns the closed-panel world.
// A supplied world must never inherit a pass from the source receipts.
export function inspectTempleBypass(world, entrance) {
  const candidates = lanes(entrance);
  const { numericId } = resolveManualFivePackAsset(entrance.doorSymbol);
  for (const y of [2, 3]) {
    const panel = world.getPack2State(entrance.x, y, 0);
    if (panel?.id !== numericId || panel.rotation !== 0 || panel.open !== false)
      return { result: 'refusal', next: 'Supply both closed north-facing pack2:020 panels.' };
  }
  const bypassX = candidates.filter(x => {
    for (let i = -10; i <= 170; i++) {
      if (i < 0 ? collides(world, x, 2, i / 20) : !grounded(world, [x, 2, i / 20])) return false;
    }
    return walk(world, x, -.1, 8.5) && walk(world, x, 8.5, -.1);
  });
  if (!bypassX.length) return { bypassX, result: 'refusal', next: 'Neither side lane reaches the nave both ways.' };
  return { bypassX, result: 'pass', coverage: bypassX.length === 2 ? 'both sides' : 'one side only',
    next: 'Verify exterior footing separately.' };
}

// Match the captured input before returning targets. No construction or walking on reuse.
export async function templeBypass(catalog, request, world) {
  const { id, version } = request;
  assert(Object.keys(request).every(key => key === 'id' || key === 'version'), 'Expected only source ID and version.');
  const row = proof.cases.find(r => r.id === id && r.version === version);
  assert(row?.result === 'pass', 'No recorded pass for this exact temple and version.');
  const record = catalog.sources.get(id);
  assert(catalog.builderHead === proof.builderHead && record?.version === version &&
    record.sourcePath === proof.sourcePath && record.sourceBlob === proof.sourceBlob &&
    catalog.git('rev-parse', 'HEAD:' + record.sourcePath) === proof.sourceBlob, 'Frozen producer differs.');
  if (row.versionBasis) assert(record.versionBasis === row.versionBasis && record.signature === row.signature);
  const { blueprint } = await readPinnedBlueprint(catalog.inherited, record);
  assert.equal(blueprint.id, id);
  assert.equal(sha(JSON.stringify(blueprint)), row.payloadSha256 ?? version, 'Original payload differs.');
  const entries = blueprint.openings.filter(o => o.type === 'entrance');
  assert.equal(entries.length, 1);
  const [entry] = entries, at = [entry.x, entry.y, entry.z], bypassX = lanes(entry);
  assert.deepEqual(at, row.at);
  assert.deepEqual(bypassX, row.bypassX);
  // Only the entrance coordinates are bound to the source when the caller supplies a world.
  if (world !== undefined) return { scope: 'isolated probe', site: null, at, ...inspectTempleBypass(world, entry) };
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
    { cwd: import.meta.dirname, encoding: 'utf8' }).trim();
  assert(git('rev-parse', 'HEAD:src') === rebind.stockTree && !git('status', '--porcelain', '--', '../../../src') &&
    sha(read('../pinned-builder-sources.mjs')) === '4b972ccd476d62580f86f45badee1d6555eca8f55ff2432cc253fc70f3c9eb3a' &&
    sha(read('stock.mjs')) === proof.stockCheckerSha256, 'Stock inputs changed. Review before reuse.');
  return { id, version, site: null, scope: 'source', class: 'temple side bypass', at, bypassX,
    result: 'reuse', recorded: row.result, reusedFrom: proof.head, reboundAt: rebind.head,
    next: 'Verify exterior footing separately.' };
}

if (import.meta.main) {
  process.env.GIT_OPTIONAL_LOCKS = '0';
  const [builder, ...args] = process.argv.slice(2);
  assert(builder && [0, 2].includes(args.length), 'Usage: node temple-bypass.mjs BUILDER [ID VERSION]');
  const requests = args.length ? [{ id: args[0], version: args[1] }] : proof.cases;
  const catalog = await openPinnedBuilderSources(builder);
  for (const { id, version } of requests) {
    try { console.log(JSON.stringify(await templeBypass(catalog, { id, version }))); }
    catch (error) {
      console.log(JSON.stringify({ id, version, site: null, scope: 'source', class: 'temple side bypass',
        result: 'refusal', next: error.message.split('\n')[0] }));
      process.exitCode = 1;
    }
  }
}
