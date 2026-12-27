import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const scope=/recoverScopedSettlementFixture|installPrestigeShell|installOrdinaryTheater/;
const direct=/createRequire\(import\.meta\.url\)\(\s*['"]playwright['"]\s*\)|\brequire\(\s*['"]playwright['"]\s*\)/;
test('every scoped installed CIV launcher uses common exact dependency resolution',()=>{
 const rows=execFileSync('git',['ls-files','tests/civ-*.mjs'],{cwd:dirname(root),encoding:'utf8'}).trim().split(/\r?\n/).map(p=>p.slice(6)).filter(n=>/^civ-.*\.mjs$/.test(n)&&!n.includes('.test.')).map(n=>[n,readFileSync(join(root,n),'utf8')]).filter(([,s])=>scope.test(s)&&/chromium\.launch/.test(s));
 assert(rows.length>=35);
 const custodyAnchor='civ-prestige-initial-road-browser.mjs';
 const anchor=rows.find(([n])=>n===custodyAnchor);assert(anchor);assert.equal(createHash('sha256').update(anchor[1]).digest('hex'),'b1488dc86d889d328a1656ae4f789f70792198848f23ba5a065d5a5ab28093b8','Preserve genuine historical cold-custody launcher identity; current execution must use global dispatcher');
 const wrapper=readFileSync(join(root,'../tools/civilization/prestige-installed-dispatch.mjs'),'utf8');assert(wrapper.includes('runInstalledDispatch(config,args=[]){ const p=preflightInstalledDispatch(config)'));
 const bad=rows.filter(([n])=>n!==custodyAnchor).filter(([,s])=>direct.test(s)||!/(installedBrowserDependency|ordinaryTheaterBrowserDependency)\(\s*\{[\s\S]*?requireFromLauncher/.test(s)).map(([n])=>n);
 assert.deepEqual(bad,[]);
});
