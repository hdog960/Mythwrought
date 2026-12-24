import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const stockFiles=['catalog-pins.mjs','catalog.json.gz','production-approvals.json.gz'].map(f=>'assets/civilization/ordinary-desert-production/'+f);
// Call before terrain or browser work; name the exact candidate seal, and use canonicalRoot only for official-stock lanes.
export function assertStagePacketCoherence({stageRoot,expectedManifest,canonicalRoot,expectedStock}){
 assert.match(expectedManifest,/^[a-f0-9]{64}$/);const bytes=readFileSync(resolve(stageRoot,'nonblock-stage-assets.json'));
 assert.equal(sha(bytes),expectedManifest,'stage manifest mismatch before placement');const manifest=JSON.parse(bytes),pins={};
 for(const path of stockFiles){const actual=sha(readFileSync(resolve(stageRoot,path)));assert.equal(actual,manifest.assets['./'+path],'stage stock asset differs from declared manifest: '+path);if(canonicalRoot)assert.equal(actual,sha(readFileSync(resolve(canonicalRoot,path))),'mixed official/candidate stock packet: '+path);if(expectedStock)assert.equal(actual,expectedStock[path],'candidate stock pin differs: '+path);pins[path]=actual;}
 return Object.freeze({manifest:expectedManifest,pins:Object.freeze(pins)});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const [stageRoot,expectedManifest,canonicalRoot]=process.argv.slice(2);console.log(JSON.stringify(assertStagePacketCoherence({stageRoot,expectedManifest,canonicalRoot})));}