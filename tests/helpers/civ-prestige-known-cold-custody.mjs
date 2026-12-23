import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {checkColdCustody as original} from './civ-prestige-cold-custody.mjs';
import {checkColdCustody as observed} from './civ-prestige-cold-custody-observed.mjs';
const sha=f=>createHash('sha256').update(readFileSync(new URL(f,import.meta.url))).digest('hex');
const policies=new Map([
 [sha('./civ-prestige-cold-custody.mjs'),original],
 [sha('./civ-prestige-cold-custody-observed.mjs'),observed],
]);
export function checkKnownColdCustody(c,audit){
 const exact=policies.get(c?.helperSha256);assert(exact,'Unrecognized actual cold custody helper');
 return exact(c,audit);
}