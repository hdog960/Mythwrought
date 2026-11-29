// Exercise the browser planner with the exact released depth and body rules.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { physicsCompositionPins } from './composition-pins.mjs';

assert.ok(process.argv[2], 'Pass the pinned Physics P1–P4 checkout');
const release = resolve(process.argv[2]);
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: release, encoding: 'utf8' }).trim(),
  physicsCompositionPins['release-main']);
const asset = file => pathToFileURL(resolve(release, 'src', file)).href;
const [{ chunkWindow }, { sectionWindow, sectionChunkRadius }, H] = await Promise.all(
  ['voxel.mjs', 'depth.mjs', 'world-height.mjs'].map(file => import(asset(file))));
const browserSource = await readFile(new URL('./composition-depth-residency.mjs', import.meta.url), 'utf8');
const originalImport = '/src/world-height.mjs';
assert.equal(browserSource.split(originalImport).length, 2);
const localized = browserSource.replace(originalImport, asset('world-height.mjs'));
const { CAVE_RESIDENT_LIMIT, limitCompositionDepthWindow } = await import(
  'data:text/javascript;base64,' + Buffer.from(localized).toString('base64'));
const owner = ({ cx, cz, section }) => H.runtimeMeshKey(cx, cz, section);
const depths = [-209.99, -194, -193.9, -180.01, -180, -179.99, -164, -163, -148, -100, -20, -4, -3, -2.99, 0, 2.99];
const offsets = [-.01, 0, .28, 7.99, 8, 15.72, 15.999, 16];
const report = { windows: 0, trims: 0, maximumLegacy: 0, maximumCandidate: 0, retainedBodies: true };
for (const feet of depths) for (const dx of offsets) for (const dz of offsets) for (const shaft of [false, true]) {
  const player = { x: dx - 32, feet, z: dz - 128 };
  const { x, z } = player, sections = sectionWindow(feet, shaft), active = H.runtimeSectionForY(feet);
  const legacy = sections.flatMap(section => chunkWindow(x, z, sectionChunkRadius(section, sections[0]))
    .map(row => ({ ...row, section })));
  const selected = limitCompositionDepthWindow(player, legacy);
  const before = new Set(legacy.map(owner)), after = new Set(selected.map(owner));
  assert.equal(after.size, selected.length);
  assert.equal(selected.length, Math.min(CAVE_RESIDENT_LIMIT, legacy.length));
  assert.ok([...after].every(key => before.has(key)));
  for (const { key } of H.physicalBodyRegions(player) ?? []) {
    if (before.has(key)) assert.ok(after.has(key), 'Missing body owner ' + key);
  }
  const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
  const immediate = legacy.filter(row => row.section === active && Math.max(Math.abs(row.cx - cx), Math.abs(row.cz - cz)) <= 1);
  assert.ok(immediate.every(row => after.has(owner(row))));
  report.windows++;
  report.trims += Number(legacy.length > CAVE_RESIDENT_LIMIT);
  report.maximumLegacy = Math.max(report.maximumLegacy, legacy.length);
  report.maximumCandidate = Math.max(report.maximumCandidate, selected.length);
}
console.log(JSON.stringify(report));
