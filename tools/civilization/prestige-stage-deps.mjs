import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, delimiter, dirname, isAbsolute, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const allowedPlaywright = new Set(['1.58.2','1.62.1','1.64.1']), pngjs = '7.0.0';

// NODE_PATH is captured at process startup. Resolve from the worker and helper locations in a fresh Node.
if (process.argv[1] === script) {
  const [stage, modules, json, playwright] = process.argv.slice(2);
  assert(allowedPlaywright.has(playwright),'Unknown owner-approved Playwright pin');
  const consumers = JSON.parse(json);
  function pinned(load, name, version) {
    const root = join(modules, name);
    assert.equal(realpathSync(load.resolve(name + '/package.json')), join(root, 'package.json'), name + ' outside private dependencies');
    assert.ok(realpathSync(load.resolve(name)).startsWith(root + sep), name + ' entry outside private dependencies');
    const manifest = load(name + '/package.json');
    assert.ok(manifest.name === name && manifest.version === version, name + ' pin differs');
  }
  for (const [name, paths] of Object.entries(consumers)) {
    assert.ok(name === 'playwright' || name === 'pngjs', 'Unsupported package ' + name);
    for (const path of paths) {
      const load = createRequire(join(stage, path));
      pinned(load, name, name === 'playwright' ? playwright : pngjs);
      if (name === 'playwright') pinned(createRequire(load.resolve(name)), 'playwright-core', playwright);
    }
  }
  const runner = createRequire(join(stage, consumers.playwright[0]));
  assert.equal(typeof runner('playwright').chromium.launchPersistentContext, 'function');
  if (consumers.pngjs) {
    const helper = createRequire(join(stage, consumers.pngjs[0]));
    assert.equal(typeof helper('pngjs').PNG.sync.read, 'function');
  }
  process.stdout.write('verified');
}

export function checkStageDependencies({ modules, chromium, stage, playwright = '1.58.2', consumers = {
  playwright: ['tests/runner.mjs'], pngjs: ['tests/helpers/visual.mjs']
} }) {
  assert(allowedPlaywright.has(playwright),'Unknown owner-approved Playwright pin');
  assert.ok(consumers.playwright?.length, 'No installed Playwright resolver found');
  assert.ok(!process.env.PLAYWRIGHT_MODULE, 'Unset PLAYWRIGHT_MODULE so the installed runner uses NODE_PATH');
  assert.ok(modules && chromium && isAbsolute(modules) && isAbsolute(chromium), 'Pass absolute node_modules and Chromium paths');
  modules = realpathSync(modules);
  assert.ok(basename(modules) === 'node_modules' && !modules.includes(delimiter) &&
    !modules.startsWith(fileURLToPath(new URL('../../', import.meta.url))), 'Use private node_modules outside the checkout');
  const env = { ...process.env, NODE_PATH: modules, CHROMIUM_EXECUTABLE_PATH: chromium };
  const options = { env, encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'] };
  const probe = execFileSync(process.execPath, [script, stage || dirname(modules), modules, JSON.stringify(consumers), playwright], options);
  assert.equal(probe, 'verified', 'Private dependency probe did not finish');
  // On Windows chrome.exe --version can open a window. Read the binary's version resource instead.
  const version = process.platform === 'win32'
    ? execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      '$v=(Get-Item -LiteralPath $env:CHROMIUM_EXECUTABLE_PATH).VersionInfo; "$($v.ProductName) $($v.ProductVersion)"'], options)
    : execFileSync(chromium, ['--version'], options);
  const chromiumVersion = /(?:Chromium|Chrome)(?: for Testing| Headless Shell)?\s+(\d+\.\d+\.\d+\.\d+)/i.exec(version)?.[1];
  assert.ok(chromiumVersion, 'Cannot verify Chromium version');
  return { modules, chromium, playwright, ...(consumers.pngjs && { pngjs }), chromiumVersion, node: process.version };
}
