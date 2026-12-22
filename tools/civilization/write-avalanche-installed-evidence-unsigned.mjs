import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {verifyAvalancheInstalledEvidence} from './verify-avalanche-installed-evidence.mjs';
const [directory='.',output='avalanche-two-city-installed.unsigned.json',...extra]=process.argv.slice(2);
if(extra.length)throw Error('Usage: node tools/civilization/write-avalanche-installed-evidence-unsigned.mjs [EVIDENCE_DIR] [NEW_OUTPUT]');
const bytes=verifyAvalancheInstalledEvidence(path=>readFileSync(resolve(directory,path)));
writeFileSync(resolve(directory,output),bytes,{flag:'wx'});
console.log(createHash('sha256').update(bytes).digest('hex'));
