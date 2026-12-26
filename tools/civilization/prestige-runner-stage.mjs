// Dependency-only private staging. Never import a runner or open a browser here.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync as read, realpathSync,
  renameSync, rmSync, writeFileSync} from 'node:fs';
import {isBuiltin} from 'node:module';
import {basename, dirname, join, posix, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {buildStageCacheManifest} from '../../scripts/ci/build-stage-cache-manifest.mjs';
import {checkStageDependencies} from './prestige-stage-deps.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const git = (...args) => execFileSync('git',args,{timeout:30000,maxBuffer:16<<20});
const manifest = 'nonblock-stage-assets.json';
const stock = {bakery:'tests/civ-village-bakery-browser.mjs','worker-free':'tests/civ-palace-public-access-browser.mjs'};
const safe = p => assert(/^[\w./-]+$/.test(p) && !p.startsWith('/') &&
  !p.split('/').some(s=>!s || s.startsWith('.') || s==='node_modules'), 'Unsafe installed path: '+p);

// Parse static edges, including re-exports, without evaluating top-level launcher code.
// Literal browser imports belong to the sealed game. URL reads include custody hash inputs.
function discover({runner,files={}}, assets) {
  const helpers = new Map(), seen = new Set(), consumers = {}, inputs = new Set();
  for (const p of Object.keys(files)) {
    safe(p);
    assert(/^(?:tests\/)?[\w-]+\.mjs$|^[\w-]+\.json$/.test(p) && !['package.json',manifest].includes(p),'Unsafe private file '+p);
  }
  function visit(path, parse=true) {
    safe(path);
    if (Object.hasOwn(assets,'./'+path)) return;
    assert(!/^(src|assets)\//.test(path),'Missing game dependency '+path);
    if (seen.has(path) || (!parse && helpers.has(path))) return;
    const input = Object.hasOwn(files,path) ? files[path] : null;
    const bytes = read(input ? input.path : path);
    if (input) assert.equal(sha(bytes),input.sha256,'Changed runner input '+path);
    helpers.set(path,bytes);
    if (!parse) return;
    seen.add(path);
    const text = bytes.toString(), mod = new vm.SourceTextModule(text,{identifier:path});
    const relative = name => posix.join(posix.dirname(path),name);
    for (const name of [...mod.dependencySpecifiers,...Array.from(text.matchAll(/\bimport\(\s*['"]([^'"]+)['"]/g),x=>x[1])]) {
      if (isBuiltin(name)) continue;
      if (name.startsWith('/src/')) assert(Object.hasOwn(assets,'.'+name),'Missing browser dependency '+name);
      else {
        assert(/^\.\.?\//.test(name),'Unresolved ESM import '+name+' from '+path);
        visit(relative(name));
      }
    }
    for (const [,name] of text.matchAll(/\breadFile(?:Sync)?\(\s*['"]([^'"]+)['"]\s*[,)]/g)) {
      if (name===manifest || Object.hasOwn(assets,'./'+name)) continue;
      assert(Object.hasOwn(files,name),'Missing pinned runner input '+name);
      inputs.add(name);
      visit(name,false);
    }
    for (const [,name] of text.matchAll(/new URL\(\s*['"](\.\.?\/[^'"]+)['"]\s*,\s*import\.meta\.url/g))
      visit(relative(name),false);
    for (const [,name] of text.matchAll(/(?:\brequire|\brequireFromLauncher|createRequire\(import\.meta\.url\))\(\s*(?:process\.env\.PLAYWRIGHT_MODULE\s*\?\?\s*)?['"]([^'"]+)['"]/g)) {
      if (isBuiltin(name)) continue;
      assert(['playwright','pngjs'].includes(name),'Unsupported runner package '+name);
      (consumers[name] ??= []).push(path.endsWith('/ordinary-theater-browser-dependency.mjs') ? runner : path);
    }
  }
  visit(runner);
  for (const name of Object.keys(files)) assert(helpers.has(name),'Unreferenced input '+name);
  // Check exact checkout bytes in one Git call, including helpers read only by URL.
  const paths = [...helpers.keys(),'recover.html','recover.mjs','tools/devkit/materialize-stage.mjs',
    'scripts/ci/build-stage-cache-manifest.mjs'].filter(p=>!Object.hasOwn(files,p));
  const tree = new Map(git('ls-tree','HEAD','--',...paths).toString().trim().split('\n').map(row=>{
    const [meta,path] = row.split('\t');
    return [path,meta.split(' ')[2]];
  }));
  for (const path of paths) {
    const b = helpers.get(path) ?? read(path);
    const blob = createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
    assert.equal(blob,tree.get(path),'Untracked or modified dependency '+path);
  }
  return {helpers,consumers,inputs:[...inputs]};
}

function fresh(head) {
  const ref = 'refs/heads/development';
  assert.equal(git('rev-parse','HEAD').toString().trim(),head,'Game revision changed');
  assert.equal(git('ls-remote','--exit-code','https://github.com/hdog960/Mythwrought.git',ref).toString().trim(),
    head+'\t'+ref,'Canonical development moved');
}

async function stage(mode,plan,target,reuse) {
  assert(['probe','seed','check'].includes(mode) && target && (!reuse || mode==='seed'));
  const {head,manifestSha256,family,runner=stock[family],files={}} = plan;
  assert.equal(git('rev-parse','HEAD').toString().trim(),head,'Game revision changed');
  assert(['bakery','publican','guard','worker-free'].includes(family) && runner,'Pass an exact family runner');
  if (Object.hasOwn(stock,family)) assert(runner===stock[family] && !Object.keys(files).length);
  else assert(files[runner]?.sha256,'Supply the owner-pinned site runner');
  const raw = read(manifest), {assets} = JSON.parse(raw);
  assert(sha(raw)===manifestSha256 && git('show','HEAD:'+manifest).equals(raw),'Changed canonical manifest');
  const parent = realpathSync(dirname(resolve(target))), dest = join(parent,basename(resolve(target)));
  const root = realpathSync('.');
  assert(dest!==root && !dest.startsWith(root+sep),'Use a private directory outside the game');
  if (mode==='seed') assert(!existsSync(dest),'Refusing to replace a stage');
  if (existsSync(dest)) assert(lstatSync(dest).isDirectory(),'Unsafe stage');
  assert(!plan.controlOnly || mode==='probe','Archive controls are probe-only');
  const {helpers,consumers,inputs} = discover({runner,files},assets);
  if (!plan.controlOnly) {
    assert(![...helpers.keys()].some(p=>p.startsWith('docs/')),'Historical runner dependencies are probe-only');
    for (const p of inputs.filter(x=>x.endsWith('-installed-setup.json'))) {
      const setup = JSON.parse(helpers.get(p));
      assert.equal(setup.manifest,plan.installedManifestSha256 ?? manifestSha256,'Stale installed setup');
    }
  }
  const dependencies = checkStageDependencies({stage:dest,consumers,modules:process.env.NODE_PATH,
    chromium:process.env.CHROMIUM_EXECUTABLE_PATH,playwright:plan.playwrightVersion});
  if (family==='worker-free') {
    const builder = realpathSync(process.env.BUILDER_CHECKOUT);
    const scope = 'assets/civilization/alpha-1515-scope.mjs';
    assert.equal(sha(read(scope)),assets['./'+scope],'Changed Builder scope');
    const {alphaBuildingScope:s} = await import('../../assets/civilization/alpha-1515-scope.mjs');
    assert.equal(git('-C',builder,'rev-parse','HEAD','HEAD^{tree}').toString().trim(),s.builderHead+'\n'+s.builderTree);
    assert.equal(git('-C',builder,'status','--porcelain').length,0,'Changed Builder');
    for (const file of ['placement','catalog']) read(join(builder,'src/building-pool/unified',file+'.mjs'));
  }
  const pins = Object.fromEntries([...helpers].map(([p,b])=>[p,sha(b)]));
  const result = {mode,head,manifestSha256,family,runner,pins,inputs,consumers,dependencies,controlOnly:!!plan.controlOnly,authority:false};
  if (mode==='probe') return result;
  fresh(head);
  if (mode==='check') {
    for (const [p,b] of helpers) {
      const file = join(dest,p);
      assert(realpathSync(file)===file && read(file).equals(b),'Installed helper changed: '+p);
    }
    for (const p of ['recover.html','recover.mjs']) assert(read(join(dest,p)).equals(read(p)),'Recovery changed: '+p);
    const installed = read(join(dest,manifest));
    assert.equal(sha(installed),plan.installedManifestSha256 ?? manifestSha256,'Installed seal changed');
    assert.deepEqual(await buildStageCacheManifest(dest),JSON.parse(installed),'Installed assets differ');
    return {...result,installedManifestSha256:sha(installed)};
  }
  const temp = mkdtempSync(join(parent,'.runner-')), game = join(temp,'game');
  try {
    const copy = JSON.parse(execFileSync(process.execPath,['tools/devkit/materialize-stage.mjs',game,
      ...(reuse ? ['--reuse='+realpathSync(reuse)] : [])]));
    assert.equal(copy.manifestSha256,manifestSha256);
    assert.equal(copy.recoverySha256,sha(read('recover.html')));
    assert.equal(copy.recoveryModuleSha256,sha(read('recover.mjs')));
    for (const [path,bytes] of helpers) {
      mkdirSync(dirname(join(game,path)),{recursive:true});
      writeFileSync(join(game,path),bytes,{flag:'wx',mode:0o444});
    }
    fresh(head);
    renameSync(game,dest);
    return {...result,linked:copy.linked,copied:copy.copied};
  } finally { rmSync(temp,{recursive:true,force:true}); }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode,plan,target,reuse,...rest] = process.argv.slice(2);
  assert(vm.SourceTextModule && !rest.length,'node --experimental-vm-modules tools/civilization/prestige-runner-stage.mjs probe|seed|check PLAN TARGET [PRIOR_IMMUTABLE_STAGE]');
  console.log(JSON.stringify(await stage(mode,JSON.parse(read(plan)),target,reuse)));
}
