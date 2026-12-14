import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {posix} from 'node:path';
import {buildStageCacheManifest} from '../../scripts/ci/build-stage-cache-manifest.mjs';

test('checked-in staged asset manifest matches every source shell byte',async()=>{
  const expected=await buildStageCacheManifest(process.cwd());
  const actual=JSON.parse(await readFile('nonblock-stage-assets.json','utf8'));
  assert.deepEqual(actual,expected);
  assert.match(actual.version,/^\d{8}-v\d+$/);
  assert.equal(actual.assets['./'],actual.assets['./index.html']);
  for(const path of ['./src/main.mjs','./sw-m5.js','./sw-nonblock-stage.js','./src/nonblock/candidate-effects.mjs'])
    assert.match(actual.assets[path],/^[a-f0-9]{64}$/);
  assert.ok(Object.keys(actual.assets).length>200);
});

test('offline Civilization modules include their runtime dependencies',async()=>{
  const {assets}=JSON.parse(await readFile('nonblock-stage-assets.json','utf8'));
  const modules=Object.keys(assets).filter(path=>path.startsWith('./src/civilization/')&&path.endsWith('.mjs'));
  assert.ok(modules.includes('./src/civilization/town-citizens.mjs'));
  assert.ok(modules.includes('./src/civilization/ordinary-desert-village.mjs'));
  for(const file of modules){
    const source=await readFile(file,'utf8');
    for(const [, , specifier] of source.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)(['"])(\.\.?\/[^'"]+)\1/g)){
      const dependency='./'+posix.join(posix.dirname(file),specifier.split('?')[0]);
      assert.ok(Object.hasOwn(assets,dependency),`${file} requires ${dependency} offline`);
    }
  }
});
