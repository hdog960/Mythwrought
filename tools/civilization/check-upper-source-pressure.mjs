import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { inspectUpperSourcePressure } from './upper-source-pressure.mjs';
if(process.argv.length!==4)throw Error('Usage: node tools/civilization/check-upper-source-pressure.mjs SPEC.json SPEC_SHA256');
const bytes=await readFile(process.argv[2]);assert.equal(createHash('sha256').update(bytes).digest('hex'),process.argv[3],'Spec bytes differ');
console.log(JSON.stringify(await inspectUpperSourcePressure(JSON.parse(bytes)),null,2));
