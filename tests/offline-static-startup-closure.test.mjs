import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = new URL('../',import.meta.url);
const worker = readFileSync(new URL('sw-m5.js',root),'utf8');
const index = readFileSync(new URL('index.html',root),'utf8');
const release = worker.match(/const ASSET_RELEASE='([^']+)'/)?.[1];
const imports = JSON.parse(index.match(/<script type="importmap" id="releaseModulePins">([\s\S]*?)<\/script>/)[1]).imports;
const paths = new Set(JSON.parse(worker.match(/const SOURCE_ASSETS=(\[[\s\S]*?\]);/)[1].replace(/,\s*\]/,']')));
const servedRoot = new URL('https://example.test/Mythwrought/');
const main = './src/main.mjs';

function verifyStartupClosure(cachePaths, modulePins=imports) {
  const seen=new Set();
  const visit=path=>{
    if(seen.has(path))return;
    seen.add(path);
    const url=new URL(path,servedRoot);
    const source=new vm.SourceTextModule(readFileSync(new URL(path,root),'utf8'));
    for(const specifier of source.dependencySpecifiers) {
      assert.match(specifier,/^\.{1,2}\//,'Unexpected startup specifier in '+path);
      const resolved=new URL(specifier,url);
      assert.ok(resolved.href.startsWith(servedRoot.href),'Startup import leaves shell: '+specifier);
      const target='./'+resolved.href.slice(servedRoot.href.length);
      assert.ok(cachePaths.has(target),'Uncached startup import: '+path+' -> '+target);
      assert.equal(modulePins[target],target+'?mw-release='+release,'Unpinned startup import: '+path+' -> '+target);
      visit(target);
    }
  };
  assert.ok(cachePaths.has(main),'Main entry is not cached');
  visit(main);
  return seen;
}

if(!vm.SourceTextModule) {
  // Keep ordinary `node --test` usable without adding a parser dependency.
  test('offline startup graph checks with the built-in ECMAScript parser',()=>{
    execFileSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{stdio:'pipe'});
  });
} else {
  const hill='./src/civilization/prestige-hill-composed.mjs';
  test('verified offline shell includes the complete parsed static main module graph',()=>{
    const modules=verifyStartupClosure(paths);
    assert.ok(modules.has(hill));
  });

  test('removing the hill import from the cache fails the actual startup graph',()=>{
    const incomplete=new Set(paths);
    incomplete.delete(hill);
    assert.throws(()=>verifyStartupClosure(incomplete),
      /Uncached startup import: .*village-road\.mjs -> .\/src\/civilization\/prestige-hill-composed\.mjs/);
  });

  test('an allowlisted but unpinned hill import still fails closure',()=>{
    const incomplete={...imports};
    delete incomplete[hill];
    assert.throws(()=>verifyStartupClosure(paths,incomplete),
      /Unpinned startup import: .*village-road\.mjs -> .\/src\/civilization\/prestige-hill-composed\.mjs/);
  });
}
