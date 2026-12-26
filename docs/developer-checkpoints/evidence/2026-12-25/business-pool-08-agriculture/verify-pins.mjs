import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [game,report]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const x=JSON.parse(readFileSync(report));
const pins=x.harness.files;
for (const [path,pin] of pins)assert.equal(sha(readFileSync(join(game,path))),pin,path);
console.log('Matched',pins.length,'mode dependencies to the independently patched checkout');
