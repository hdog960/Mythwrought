import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {checkColdCustody as original} from './civ-prestige-cold-custody.mjs';
import {checkColdCustody as observed} from './civ-prestige-cold-custody-observed.mjs';
import {checkColdCustody as lane02Historical} from './historical-lane02-07/helpers/civ-prestige-cold-custody.mjs';
const sha=f=>createHash('sha256').update(readFileSync(new URL(f,import.meta.url))).digest('hex');
const policies=new Map([
 // Exact historical proof base 70ad9e00 (helper and launcher byte-pinned).
 ['8bd10620329989962117dcb459a355b230b105ddbdbad72e6a08341c424321c8',lane02Historical],
 [sha('./civ-prestige-cold-custody.mjs'),original],
 // The helper as it was before c082d35d. Its own check lists these exact bytes as reviewed legacy.
 ['0f43185ebcb56490edb87268216603bbe15a5410af28146244b759fc8d801906',original],
 [sha('./civ-prestige-cold-custody-observed.mjs'),observed],
]);
export function checkKnownColdCustody(c,audit){
 const exact=policies.get(c?.helperSha256);assert(exact,'Unrecognized actual cold custody helper');
 return exact(c,audit);
}