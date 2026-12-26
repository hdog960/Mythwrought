// Only inspect inputs and the installed dependency environment. Never run evidence producers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const plan = role=>JSON.parse(readFileSync('tests/fixtures/civ/runner-557/'+role+'.json'));
const stock = plan('bakery').head===execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
function harness(t) {
  const root=mkdtempSync(join(tmpdir(),'runner-stage-')), input=join(root,'plan.json'), stage=join(root,'private');
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const modules=join(root,'node_modules');
  mkdirSync(modules);
  return (p,mode='seed',env={NODE_PATH:modules,CHROMIUM_EXECUTABLE_PATH:process.execPath})=>{
    writeFileSync(input,JSON.stringify(p));
    const r=spawnSync(process.execPath,['--experimental-vm-modules','tools/civilization/prestige-runner-stage.mjs',
      mode,input,stage],{encoding:'utf8',env:{...process.env,PLAYWRIGHT_MODULE:'',...env}});
    assert(!existsSync(stage),'Failed preflight wrote a stage');
    return r;
  };
}

test('revision, manifest, owner pins, sidecars and module misses stop before materialization',{skip:!stock},t=>{
  const run=harness(t), bakery=plan('bakery'), guard=plan('guard');
  const reject=(p,pattern,mode)=>{
    const r=run(p,mode);
    assert.notEqual(r.status,0);
    assert.match(r.stderr,pattern);
  };
  reject({...bakery,head:'0'.repeat(40)},/Game revision/);
  reject({...bakery,manifestSha256:'0'.repeat(64)},/Changed canonical manifest/);
  reject(bakery,/playwright/);
  reject({family:'publican',head:bakery.head},/exact family runner/);
  reject(plan('publican'),/probe-only/);
  reject(guard,/probe-only/);
  reject({...guard,controlOnly:false},/Stale installed setup/);
  delete guard.files['plan.json'];
  reject(guard,/Missing pinned runner input plan.json/,'probe');
  guard.files['warmup.mjs'].sha256='0'.repeat(64);
  reject(guard,/Changed runner input warmup.mjs/,'probe');
});

test('installed family probes include transitive reads, with no browser or game run',
  {skip:!stock || !process.env.NODE_PATH || !process.env.CHROMIUM_EXECUTABLE_PATH || !process.env.BUILDER_CHECKOUT},t=>{
  const run=harness(t);
  for (const [family,witness] of Object.entries({
    bakery:'tools/civilization/mounted-hearth-access.mjs',guard:'warmup.mjs',
    publican:'docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz',
    'worker-free':'scripts/ci/build-stage-cache-manifest.mjs'
  })) {
    const r=run(plan(family),'probe',{});
    assert.equal(r.status,0,r.stderr);
    const p=JSON.parse(r.stdout);
    assert.equal(p.authority,false);
    assert.ok(p.pins[witness]);
    if (family!=='publican') assert.ok(p.pins['tests/civ-prestige-initial-road-browser.mjs']);
    if (family==='guard') assert.deepEqual(p.inputs,['barracks-installed-setup.json','plan.json']);
    assert.deepEqual(Object.keys(p.consumers),['playwright']);
    assert(!p.dependencies.pngjs);
  }
});
