import { readFile } from 'node:fs/promises';
import { auditCandidateSiteCompatibility } from './candidate-site-compatibility.mjs';
if(process.argv.length!==4)throw Error('Usage: node tools/civilization/check-candidate-site-compatibility.mjs <frozen-builder-dir> <explicit-pair-spec.json>');
const spec=JSON.parse(await readFile(process.argv[3],'utf8'));
const result=await auditCandidateSiteCompatibility(process.argv[2],spec.candidate,spec.incumbent);
console.log(JSON.stringify({scopeLimitation:'Read-only historical source voxels, listed roads, base owner edits, and recorded route observations. Not an owner admission, current selection, full saved-owner parity or gameplay qualification.',...result},null,2));
