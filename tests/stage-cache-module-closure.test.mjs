import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {assertOfflineModuleClosure} from '../scripts/ci/build-stage-cache-manifest.mjs';
test('offline seal rejects omitted actual runtime dependency before caching',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 const worker=await readFile(new URL('../sw-m5.js',import.meta.url),'utf8');
 const paths=[...worker.match(/const SOURCE_ASSETS=\[([\s\S]*?)\];/)[1].matchAll(/^\s*"([.]\/[^"]*)",?$/gm)].map(m=>m[1]).concat('./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js');
 await assertOfflineModuleClosure(root,paths);
 const omitted='./src/civilization/ordinary-duneflute-resident.mjs';
 assert(paths.includes(omitted));
 await assert.rejects(()=>assertOfflineModuleClosure(root,paths.filter(x=>x!==omitted)),/ordinary-duneflute-resident/);
});
