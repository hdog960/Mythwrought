import test from 'node:test';
import assert from 'node:assert/strict';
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
 const bad=rows.filter(([,s])=>direct.test(s)||!/(installedBrowserDependency|ordinaryTheaterBrowserDependency)\(\s*\{[\s\S]*?requireFromLauncher/.test(s)).map(([n])=>n);
 assert.deepEqual(bad,[]);
});
