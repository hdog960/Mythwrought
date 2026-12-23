// Runs the stock first-road browser proof in a Town. The stock runner names its settlement class in one literal, so a Town run uses
// the same bytes with only that literal changed, in a temporary copy beside it. The stock file stays as published, because its hash
// is part of every other building's evidence. The launch record names both files, and the stock review derives this copy again.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,rm,stat,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),village="classification:'village'";
export const stockRunner='tests/civ-prestige-initial-road-browser.mjs';

/** The exact Town runner for these stock runner bytes. */
export function townRunnerBytes(stock){
  const text=stock.toString('utf8');
  assert.equal(text.split(village).length,2,'the stock runner no longer names one settlement class');
  return Buffer.from(text.replace(village,"classification:'town'"));
}

// The record that tests/helpers/civ-prestige-session-evidence.mjs keeps for a Village run, plus the exact copy that ran.
async function launchRecord(out,stock,runner){
  const {checkColdCustody,readDocumentHistory,readSessions}=await import(pathToFileURL(resolve('tests/helpers/civ-prestige-cold-custody.mjs')));
  const report=await readFile(join(out,'report.json')),proof=JSON.parse(report),profile=join(out,'profile');
  assert(proof.ok&&proof.originClosed==='ECONNREFUSED'&&proof.cold&&proof.saved);
  const sessions=await readSessions(profile),documentHistory=await readDocumentHistory(profile,proof.browserCustody);
  const created=async name=>(await stat(join(out,name))).birthtimeMs;
  const record={documentHistory,source:'post-run metadata from the two Chromium Session files in this site’s isolated profile',
    reportSha256:sha(report),launcherSha256:sha(stock),executedLauncherSha256:sha(await readFile(runner)),launcherModifiedMs:(await stat(runner)).mtimeMs,
    frontMs:await created('front.png'),returnMs:await created('returned.png'),reportMs:await created('report.json'),sessions};
  checkColdCustody(proof.browserCustody,record);
  return record;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2),[,,,,out]=args;
  assert(out&&(args.length<=6||args.length===10&&args[6]==='--pending-turned-house'),'PAIR PAIR_SHA256 ORIGINAL_JSON_OR_GZ MANIFEST_SHA256 NEW_OUTPUT [INTERIOR_STOPS]. Use output - for the read-only preflight.');
  const stock=await readFile(stockRunner),runner='tests/.town-first-road-'+process.pid+'.mjs';
  await writeFile(runner,townRunnerBytes(stock),{flag:'wx'});
  try{
    const {status,error}=spawnSync(process.execPath,[runner,...args],{stdio:'inherit'});
    if(error)throw error;
    process.exitCode=status??1;
    if(status===0&&out!=='-')await writeFile(join(out,'launch.json'),JSON.stringify(await launchRecord(out,stock,runner),null,2)+'\n',{flag:'wx'});
  }finally{await rm(runner,{force:true});}
}
