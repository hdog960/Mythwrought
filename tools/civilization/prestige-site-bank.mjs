// Developer-only. Picks real Villages for one exact original from requests already checked in, and runs the stock
// prepare-initial-prestige command on them until two independent sites have a pair. It discovers no new site, grants
// nothing, and writes only inside its own fresh output directory.
//   node tools/civilization/prestige-site-bank.mjs CANDIDATE.json OUT [--rank-only | BUILDER REPORT REPORT_SHA256]
// CANDIDATE: {canonicalId,sourceVersion,placementContractSha256,biome,dimensions:[w,h,d],setbacks,bounds,siteMs?,pairs?:[dir]}
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionAt} from '../../src/civilization/site-discovery.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {claimedColumns} from './plan-initial-prestige-frontage.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {assessIntrinsicReuse,builderIdentity,qualifierEntry,certifiedResidentialTurns} from './prefab-intrinsic-reuse.mjs';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),evidence='docs/developer-checkpoints/evidence';
const sha=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),json=path=>JSON.parse(readFileSync(path));
export const siteBudgetMs=90_000;

/** Opens a checked-in request only if its empty banks and its Village both still re-derive from stock. */
export function openBankSite({seed,before,beforeSha256,site,siteSha256}){
  if(sha(before)!==beforeSha256||sha(site)!==siteSha256||site.classification!=='village'||
    !['pack2','pack3','manual14','pack5'].every(k=>before[k]?.length&&before[k].every(v=>v===null)))return null;
  const storage=storageForVillageImage(seed,before),{world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
  const region=settlementRegionAt(site.center[0],site.center[2]);
  if(source!=='primary'||world.save().edits.length||!same(discoverProceduralSettlementSite(world,region.regionX,region.regionZ),site))return null;
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  return same(readVillagePlacementSave(storage,seed,{includePack3:true}),before)?{world,site,seed,region:[region.regionX,region.regionZ]}:null;
}

/** Read-only availability: lots clear of landmarks and trees, then those whose sampled ground is dry and within stock depth. */
export function rankBankSite({world,site},{dimensions:[w,,d],setbacks:s,bounds:{radius}}){
  const x0=site.center[0]-Math.floor(w/2),z0=site.center[2]-Math.floor(d/2),pad=radius+s,ox=x0-pad,oz=z0-pad-7;
  const wide=w+2*pad+1,deep=d+2*pad+8,claimed=claimedColumns(world.base,ox,oz,x0+w+pad,z0+d+pad,site.biome==='desert'?world:undefined);
  if(!claimed)return {open:0,level:0};
  const sum=new Int32Array((wide+1)*(deep+1));
  for(let j=0;j<deep;j++)for(let i=0;i<wide;i++)sum[(j+1)*(wide+1)+i+1]=sum[j*(wide+1)+i+1]+sum[(j+1)*(wide+1)+i]-
    sum[j*(wide+1)+i]+Number(claimed.has((ox+i)+','+(oz+j)));
  const taken=(a,b,c,e)=>sum[(e-oz)*(wide+1)+c-ox]-sum[(b-oz)*(wide+1)+c-ox]-sum[(e-oz)*(wide+1)+a-ox]+sum[(b-oz)*(wide+1)+a-ox];
  const seen=new Map(),feet=(x,z)=>{const k=x+','+z;if(!seen.has(k)){const b=readSettlementPlotBearing(world,x,z,site.biome);seen.set(k,b&&!b.water?b.topY+1:null);}return seen.get(k);};
  const pitch=8;let open=0,level=0;
  for(let z=z0-radius;z<=z0+radius;z++)for(let x=x0-radius;x<=x0+radius;x++){
    if(taken(x-s,z-s,x+w+s,z+d+s))continue;
    open++;
    let low=Infinity,high=-Infinity;
    for(let b=Math.ceil(z/pitch)*pitch;b<z+d&&low!==null;b+=pitch)for(let a=Math.ceil(x/pitch)*pitch;a<x+w;a+=pitch){
      const h=feet(a,b);if(h===null){low=null;break;}low=Math.min(low,h);high=Math.max(high,h);
    }
    if(low!==null&&high-low<=9)level++; // stock allows 4 blocks of fill and 5 of cut
  }
  return {open,level,bearingReads:seen.size};
}

/** A pair is reused only for the same original, version, contract and pristine Village, with both stages intact. */
export function exactPair(folder,candidate,request){
  const [pairPath,requestPath]=['pair.json','request.json'].map(name=>join(folder,name));
  if(!existsSync(pairPath)||!existsSync(requestPath))return null;
  const pair=json(pairPath),prior=json(requestPath),{canonicalId,sourceVersion,placementContractSha256}=candidate;
  return same(pair.proposal?.original,{canonicalId,sourceVersion})&&prior.source?.placementContractSha256===placementContractSha256&&
    pair.scope?.site===request.site.id&&pair.scope.seed===request.seed&&pair.proposal.beforeSha256===request.beforeSha256&&
    prior.siteSha256===request.siteSha256&&consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope)?pairPath:null;
}

/** Independent means another world seed, as in every accepted pair. A region number alone can repeat across seeds. */
export const independent=(a,b)=>a.seed!==b.seed;

export function bankRequests(biome,requestPins=[]){
  const files=execFileSync('git',['-C',root,'ls-files',evidence],{maxBuffer:1<<28}).toString().split('\n').filter(f=>f.endsWith('/request.json'));
  for(const {file,sha256} of requestPins){assert.equal(sha(readFileSync(file)),sha256,'bank request pin');files.push(resolve(file));}
  const sites=new Map();
  for(const file of files){let request;try{request=json(resolve(root,file));}catch{continue;}
    if(request?.before&&request.site?.biome===biome&&request.site.classification==='village'&&!sites.has(request.site.id))sites.set(request.site.id,{file,request});}
  return {files,sites:[...sites.values()]};
}

export function dispatch(candidate,out,{rankOnly=false,builder,report,reportSha256,turns=[],run=spawnSync,log=()=>{}}={}){
  assert(/^[0-9a-f]{64}$/.test(candidate.sourceVersion)&&/^[0-9a-f]{64}$/.test(candidate.placementContractSha256),'exact version and contract required');
  assert(candidate.dimensions?.every(Number.isSafeInteger)&&Number.isSafeInteger(candidate.setbacks)&&candidate.bounds?.radius<=48,'exact size and bounds required');
  const wallStart=performance.now();
  mkdirSync(out);
  const {files,sites}=bankRequests(candidate.biome,candidate.requests??[]),folders=[...files.map(f=>dirname(resolve(root,f))),...(candidate.pairs??[])];
  const rankStart=performance.now();
  const skipped=[];const ranked=sites.map(({file,request})=>{const start=performance.now();if((candidate.skipSites??[]).includes(request.site.id)){skipped.push({site:request.site.id,seed:request.seed,file,state:'already-tried'});return null;}const opened=openBankSite(request);
    if(!opened){log('refused '+file);return null;}
    const pair=folders.map(folder=>exactPair(folder,candidate,request)).find(Boolean)??null;
    const north=pair?{open:0,level:0,bearingReads:0}:rankBankSite(opened,candidate);
    const [w,h,d]=candidate.dimensions;
    // Keep one cheap rank per distinct footprint. The actual selected door/turn is always
    // screened again against the pinned report by the real stock planner, never by this hint.
    const turned=!pair&&w!==d&&turns.some(n=>n%2===1)?rankBankSite(opened,{...candidate,dimensions:[d,h,w]}):null;
    const rank=turned&&(turned.level>north.level||turned.level===north.level&&turned.open>north.open)?turned:north;
    return {site:request.site.id,seed:request.seed,region:opened.region,file,request,pair,...rank,ms:Math.round(performance.now()-start)};
  }).filter(Boolean).sort((a,b)=>Number(Boolean(b.pair))-Number(Boolean(a.pair))||b.level-a.level||b.open-a.open);
  const rankWallMs=Math.round(performance.now()-rankStart);
  const chosen=[],attempts=[...skipped];let attemptSequence=0;
  for(const row of ranked){
    const {request,...facts}=row; facts.rankMs=facts.ms;
    if(chosen.length===2||!chosen.every(prior=>independent(prior,row)))continue;
    if(row.pair){chosen.push({...facts,state:'reused-pair'});continue;}
    if((candidate.skipSites??[]).includes(row.site)){attempts.push({...facts,state:'already-tried'});continue;}
    if(rankOnly||!row.open){attempts.push({...facts,state:row.open?'ranked':'no-open-lot'});continue;}
    const folder=join(out,'site-'+(++attemptSequence)),input=join(folder,'request.json');mkdirSync(folder);
    const {canonicalId,sourceVersion,placementContractSha256}=candidate;
    const body=JSON.stringify({...request,source:{canonicalId,sourceVersion,placementContractSha256,...(turns.length&&{autoTurns:true})},producer:'frozen-builder',bounds:candidate.bounds},null,2)+'\n';
    writeFileSync(input,body,{flag:'wx'});
    const start=performance.now(),result=run(process.execPath,[join(root,'tools/civilization/prepare-initial-prestige.mjs'),'--deadline-ms='+Math.min(candidate.siteMs??siteBudgetMs,siteBudgetMs),input,sha(body),join(folder,'native'),
      '--pending-intrinsic',builder,report,reportSha256],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
    const pairPath=join(folder,'native','pair.json'),ok=result.status===0&&existsSync(pairPath);
    const attemptMs=Math.round(performance.now()-start);
    const nativeResult=(()=>{try{return JSON.parse(result.stdout);}catch{return null;}})();
    const entry={...facts,ms:attemptMs,attemptMs,state:ok?'new-pair':result.status===124||nativeResult?.state==='site-timed-out'||result.error?.code==='ETIMEDOUT'?'site-timed-out':'refused',
      ...(nativeResult?.supervisorTiming||nativeResult?.timing?{nativeTiming:nativeResult.supervisorTiming??nativeResult.timing}:{}),
      ...(ok?{pair:pairPath}:{detail:(result.stderr||result.stdout||'').trim().split('\n').find(line=>/AssertionError|Error:|refus/i.test(line))?.trim().slice(0,500)??(result.stderr||result.stdout||'').trim().slice(0,500)})};
    (ok?chosen:attempts).push(entry);log(entry.state+' '+entry.site);
  }
  const summary={schema:'mythwrought.prestige-site-bank.v1',candidate:candidate.canonicalId,state:chosen.length===2?'two-independent-pairs':rankOnly?'ranked':'needs-more-sites',
    chosen,attempts,timing:{rankWallMs,attemptWallMs:[...chosen,...attempts].reduce((sum,row)=>sum+(row.attemptMs??0),0),totalWallMs:Math.round(performance.now()-wallStart)},skippedAsDependent:ranked.filter(r=>![...chosen,...attempts].some(c=>c.site===r.site)).map(r=>r.site),grantsAuthority:false};
  writeFileSync(join(out,'site-bank.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
  return summary;
}

// The exact source proof is global to both lots. Refresh a changed native dependency
// once, before expensive scanning, not once for each unrelated terrain candidate.
export async function readyBankIntrinsic(candidate,out,builder,report,reportSha256,{run=spawnSync,log=()=>{}}={}){
  const request={canonicalId:candidate.canonicalId,sourceVersion:candidate.sourceVersion,
    placementContractSha256:candidate.placementContractSha256,turns:candidate.turns??0,
    mode:candidate.canonicalId.startsWith('r1:house:')?'--selected-houses':'--selected-hearth-services'};
  const identity=await builderIdentity(builder);
  const assess=async(file,pin)=>assessIntrinsicReuse({root,reportBytes:readFileSync(file),reportSha256:pin,
    request,builder:identity,approvedBuilderHead:pins.expectedBuilderHead});
  let decision=await assess(report,reportSha256);
  const sourceTurns=d=>request.mode==='--selected-houses'?certifiedResidentialTurns(d.row).map(row=>row.turns):[];
  if(decision.decision==='reuse')return {report,reportSha256,refreshed:false,turns:sourceTurns(decision)};
  assert(decision.reasons.length&&decision.reasons.every(r=>['dependency-drift','harness-drift'].includes(r.reason)),
    'Intrinsic proof cannot be refreshed automatically: '+JSON.stringify(decision.reasons));
  const fresh=resolve(out+'.intrinsic.json');assert(!existsSync(fresh),'Fresh report output already exists');
  log('Refreshing exact native proof once before survey: '+candidate.canonicalId);
  const result=run(process.execPath,[join(root,qualifierEntry),builder,fresh,request.mode,'--sources='+request.canonicalId,'--pending'],
    {cwd:root,timeout:90_000,encoding:'utf8',maxBuffer:1<<26});
  assert(result.status===0&&existsSync(fresh),'Intrinsic refresh failed: '+(result.stderr||result.stdout||result.error?.message||'unknown').slice(0,2000));
  const reportPin=sha(readFileSync(fresh));decision=await assess(fresh,reportPin);
  assert.equal(decision.decision,'reuse',JSON.stringify(decision.reasons));
  return {report:fresh,reportSha256:reportPin,refreshed:true,turns:sourceTurns(decision)};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [input,out,mode,report,reportSha256]=process.argv.slice(2),rankOnly=mode==='--rank-only';
  assert(input&&out&&(rankOnly||mode&&report&&/^[0-9a-f]{64}$/.test(reportSha256??'')),'CANDIDATE.json OUT [--rank-only | BUILDER REPORT REPORT_SHA256]');
  const candidate=json(input),log=line=>console.error(line);
  const intrinsic=rankOnly?{report,reportSha256}:await readyBankIntrinsic(candidate,resolve(out),mode,report,reportSha256,{log});
  const summary=dispatch(candidate,resolve(out),{rankOnly,builder:mode,...intrinsic,log});
  console.log(JSON.stringify(summary,null,1));process.exitCode=summary.state==='needs-more-sites'?1:0;
}
