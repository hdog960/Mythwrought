import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkStageDependencies } from '../tools/civilization/prestige-stage-deps.mjs';

test('installed stage refuses missing, shadowed or incorrectly pinned dependencies before Chromium', t => {
  const dir = mkdtempSync(join(tmpdir(), 'stage-deps-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const modules = join(dir, 'private/node_modules'), stage = join(dir, 'stage');
  mkdirSync(modules, { recursive: true });
  mkdirSync(stage);
  const check = () => checkStageDependencies({ modules, stage, chromium: process.execPath });
  assert.throws(() => checkStageDependencies({ modules, stage, chromium:process.execPath, playwright:'9.9.9' }),/Unknown owner-approved Playwright pin/);
  const stub = (root, name, version) => {
    const path = join(root, name);
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, 'package.json'), JSON.stringify({ name, version }));
    writeFileSync(join(path, 'index.js'), 'throw Error("unexpected module execution")');
  };
  stub(modules, 'playwright', '1.58.2');
  stub(modules, 'playwright-core', '1.58.2');
  assert.throws(() => checkStageDependencies({modules,stage,chromium:process.execPath,playwright:'1.64.1'}),/playwright pin differs/);
  assert.throws(check, /pngjs/);
  assert.throws(() => checkStageDependencies({ modules, stage, chromium: process.execPath,
    consumers: {playwright:['actual-runner.mjs'],pngjs:['tests/helpers/visual.mjs']} }), /pngjs/);
  stub(modules, 'pngjs', '6.0.0');
  assert.throws(check, /pngjs pin differs/);
  stub(join(stage, 'tests/node_modules'), 'playwright', '1.58.2');
  assert.throws(check, /playwright outside private dependencies/);
});
