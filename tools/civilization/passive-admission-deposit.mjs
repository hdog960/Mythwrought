import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {recordAdmissionNativeDeposit} from './admission-ticket-handoff.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

/** Retain the successful detached pair immediately. Never turns a browser observation into a site receipt. */
export async function depositCompletedPassiveNative({ticketFile,ticketSha256,slot,requestFile,requestSha256,destination}){
 const [ticketBytes,request,pair,summary]=await Promise.all([
  readFile(ticketFile),readFile(requestFile),readFile(join(destination,'pair.json')),readFile(join(destination,'summary.json')),
 ]);
 const result=JSON.parse(summary),nativePairSha256=sha(pair);
 assert(result.ok&&result.authority==='detached-only'&&result.admitted===false);
 assert.deepEqual([result.inputSha256,result.pairSha256],[requestSha256,nativePairSha256]);
 const deposit=await recordAdmissionNativeDeposit({ticketBytes,expectedTicketSha256:ticketSha256,slotIndex:slot,requestSha256,
  nativePairSha256,readArtifact:pin=>pin===nativePairSha256?pair:pin===requestSha256?request:null});
 await writeFile(join(destination,'admission-native-deposit.json'),JSON.stringify(deposit)+'\n',{flag:'wx'});
 return deposit;
}
