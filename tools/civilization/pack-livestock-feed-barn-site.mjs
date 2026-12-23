// Packs one site's real Rimecroft job bytes into the typed site record the livestock-feed receiver reads.
// Nothing is typed in by hand: every field comes from the given files, and the stock checks run before anything
// is written. A missing field in the run report is a refusal that names the field, never a default.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {checkLivestockFeedLedger,checkLivestockFeedWorkday,checkLivestockFeeding,livestockFeedBarns,siteSchema} from './reviewed-livestock-feed-barn-job.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function packLivestockFeedBarnSite({files,out}){
  const barn=livestockFeedBarns[0],w=barn.workplace;
  const raw=Object.fromEntries(await Promise.all(Object.entries(files).filter(([,f])=>f).map(async([k,f])=>[k,await readFile(f)])));
  for(const k of ['pair','report','savedLedger','coldLedger','savedWorkday','coldWorkday'])assert(raw[k],'Missing '+k);
  const pair=JSON.parse(raw.pair),report=JSON.parse(raw.report),{scope}=pair;
  for(const k of ['scope','plot','manifest','settingsSave','originClosed','errors'])assert(Object.hasOwn(report,k),'Run report has no '+k);
  assert.deepEqual(report.scope,scope,'Run report is for another site');
  const plot=report.plot;
  assert(plot&&plot.canonicalId===w.canonicalId&&plot.sourceVersion===w.sourceVersion&&plot.turns===0,'Run report has no exact Rimecroft plot');
  assert.equal(sha(raw.savedLedger),sha(raw.coldLedger),'Cold ledger bytes differ from the saved ledger');
  assert.equal(sha(raw.savedWorkday),sha(raw.coldWorkday),'Cold workday bytes differ from the saved workday');
  const {parts,feeds}=checkLivestockFeedLedger(JSON.parse(raw.savedLedger),scope,plot,barn);
  checkLivestockFeedWorkday(raw.savedWorkday.toString(),scope,plot,sha(pair.placement),barn);
  if(feeds.length)checkLivestockFeeding({feed:feeds[0],parts,saved:raw.savedRoster?.toString(),cold:raw.coldRoster?.toString(),before:raw.preFeedRoster?.toString()});
  else assert(!raw.savedRoster&&!raw.coldRoster&&!raw.preFeedRoster,'Roster given for a site with no stock feed receipt');
  const pinOf=k=>raw[k]?sha(raw[k]):undefined;
  const record={schema:siteSchema,scope,plot,pairSha256:sha(raw.pair),manifestPin:report.manifest,settingsSave:report.settingsSave,
    originClosed:report.originClosed,errors:report.errors,runReportSha256:sha(raw.report),
    saved:{ledgerSha256:pinOf('savedLedger'),workdaySha256:pinOf('savedWorkday'),...(feeds.length&&{rosterSha256:pinOf('savedRoster')})},
    cold:{ledgerSha256:pinOf('coldLedger'),workdaySha256:pinOf('coldWorkday'),...(feeds.length&&{rosterSha256:pinOf('coldRoster')})},
    ...(raw.preFeedRoster&&{preFeedRosterSha256:pinOf('preFeedRoster')})};
  const bytes=Buffer.from(JSON.stringify(record));
  await mkdir(join(out,'artifacts'),{recursive:true});
  for(const b of [...Object.values(raw),bytes])await writeFile(join(out,'artifacts',sha(b)),b,{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e;});
  return {recordSha256:sha(bytes),fed:feeds.length===1,record};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=Object.fromEntries(process.argv.slice(2).map(a=>{const m=/^--([a-z-]+)=(.+)$/.exec(a);assert(m,'Use --name=path');return [m[1],m[2]];}));
  const camel=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
  const {out,...rest}=args;assert(out,'--out=DIR');
  const files=Object.fromEntries(Object.entries(rest).map(([k,v])=>[camel(k),v]));
  const {record,...shown}=await packLivestockFeedBarnSite({files,out});
  console.log(JSON.stringify(shown));
}
