import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import{createHash}from'node:crypto';
import vm from 'node:vm';import {spawnSync} from 'node:child_process';import{fileURLToPath}from'node:url';
import { planInstalledDispatch } from '../tools/civilization/prestige-installed-dispatch.mjs';
const sha=v=>createHash('sha256').update(v).digest('hex');
function fixture(t){const stage=fs.mkdtempSync(path.join(os.tmpdir(),'prestige-dispatch-'));t.after(()=>fs.rmSync(stage,{recursive:true,force:true}));fs.mkdirSync(path.join(stage,'tests')); const runner='tests/runner.mjs',source="import './helper.mjs'; import {createRequire} from 'node:module'; const r=createRequire(import.meta.url); r('playwright');";fs.writeFileSync(path.join(stage,runner),source);fs.writeFileSync(path.join(stage,'tests/helper.mjs'),"import {createRequire} from 'node:module'; createRequire(import.meta.url)('pngjs');");const manifest=JSON.stringify({assets:{}});fs.writeFileSync(path.join(stage,'nonblock-stage-assets.json'),manifest);return{stage,runner,runnerSha256:sha(source),manifestSha256:sha(manifest)};}
if(!vm.SourceTextModule){test('run required VM module preflight regression in a fresh Node',()=>{const r=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(r.status,0,r.stdout+r.stderr);});}else{
test('plan resolves exact runner and all package consumers before launch',t=>{const f=fixture(t),p=planInstalledDispatch(f);assert.deepEqual(p.consumers,{playwright:['tests/runner.mjs'],pngjs:['tests/helper.mjs']});assert.equal(p.runnerSha256,f.runnerSha256);});
test('missing or altered dependency rejects before launch',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.stage,'tests/helper.mjs'));assert.throws(()=>planInstalledDispatch(f),/helper\.mjs/);});
test('changed runner or manifest rejects before launch',t=>{const f=fixture(t);assert.throws(()=>planInstalledDispatch({...f,runnerSha256:'0'.repeat(64)}),/runner hash/i);assert.throws(()=>planInstalledDispatch({...f,manifestSha256:'0'.repeat(64)}),/manifest hash/i);});

}
