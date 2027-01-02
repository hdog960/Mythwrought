// Read-only owner screening. No queue writes, no launch and no placement proof.
// One immutable owner snapshot for the whole batch, re-fenced on delivery.
import assert from 'node:assert/strict';
import {digest,readPinnedOwnerBytes} from './prestige-owner-claims.mjs';
import {sourceFootprintHandoff,sourceFootprintHandoffExpanded} from './receiver-footprint-gate.mjs';
import {assertCatalogSiteSeedPlan} from './prestige-catalog-seed-plan.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';

const hash=x=>digest(JSON.stringify(x));
const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const denyExternal=()=>{throw Error('Expanded Manual14 needs the exact external source recipe and rows');};

// Callers must provide the original native report as well as the pair. A plot
// alone misses retained ends, public approaches and terrain edits. Never fall
// back to a smaller mask when the exact bank decoder fails.
async function inspect(ref,inputs,read,resolveSource){
  const {pairSha256,nativeSha256,contractSha256,claimSha256}=ref;
  const pairBytes=read(ref.pair,pairSha256), nativeBytes=read(ref.native,nativeSha256);
  const contract=JSON.parse(read(ref.contract,contractSha256));
  const placementContractSha256=hash(contract);
  assert.equal(ref.previous===undefined,ref.previousSha256===undefined,'Incomplete previous check');
  const prior=ref.previous===undefined?undefined:JSON.parse(read(ref.previous,ref.previousSha256));
  if(prior!==undefined){
    assert(prior&&prior.state==='pending-root-reservation'&&prior.pairSha256===pairSha256&&
      prior.contractSha256===contractSha256,'Stale prior pair or contract');
  }
  if(claimSha256!==undefined)assert(pin(claimSha256),'Missing exact self claim');
  const {placement,paving}=JSON.parse(pairBytes),scope=villagePlacementStageScope(placement);
  const expanded=[placement,paving].some(bytes=>{
    const {stage}=openVillagePlacementStage(bytes,scope);
    return [stage.before,stage.staged].some(bank=>bank.constructionFence?.[0]!=null);
  });
  const request={pairBytes,pairSha256,nativeBytes,nativeSha256,contract,contractSha256:placementContractSha256,
    sourceVersion:contract.sourceVersion};
  const handoff=expanded?await sourceFootprintHandoffExpanded(request,{resolveSource}):
    sourceFootprintHandoff(request);
  const g=handoff.geometry;
  const check=claimSha256!==undefined||prior?.self?
    inputs.recheck(pairBytes,contract,claimSha256??prior.self.claimSha256,prior):
    inputs.forSeed(g.seed).review(g,prior);
  if(check.self)assert.equal(check.self.nativeReportSha256,nativeSha256,'Different historical native report');
  const report=JSON.parse(nativeBytes);
  assert.equal(report.generator,scope.generator,'Mismatched native generator');
  const accepted=report.results.find(r=>r.canonicalId===g.owner&&r.sourceVersion===g.version&&
    r.state==='native-placement').accepted;
  const road=accepted.institutionRoad;
  const columns=new Set(handoff.columns);
  for(const course of [road?.network?.flat()??road?.course,check.candidate?.road]){
    if(course===undefined)continue;
    assert(Array.isArray(course)&&course.length,'Invalid retained course');
    for(const p of course){
      assert(Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger),'Invalid retained point');
      columns.add(p[0]+','+p[2]);
    }
  }
  const ordered=[...columns].sort();
  const extra=inputs.checkColumns(g,ordered,check,pairSha256);
  const reason=check.state!=='pending-root-reservation'?check.state:check.hints.length?
    'unresolved-owner-hint':extra.length?'full-column-conflict':null;
  const source={id:g.owner,version:g.version,contractSha256:placementContractSha256};
  const site={...source,site:g.site,seed:g.seed,region:g.site.split(':').slice(-2).map(Number)};
  assertCatalogSiteSeedPlan({source,sites:[site],purpose:'one-site-job'});
  return {source,site,columns:ordered,reason,
    summary:{...site,pairSha256,nativeSha256,contractFileSha256:contractSha256,geometrySha256:check.geometrySha256,
      columnSha256:hash(ordered),columnCount:ordered.length,changes:handoff.categories,
      expandedManual14:expanded,existing:check.existing,advanced:check.advanced},
    details:{conflicts:check.conflicts,unresolved:check.unresolved,hints:check.hints,columns:extra}};
}

// Ordered first-fit across groups, with backtracking within a two-site group.
// No orphan provisional plot if the second seed has no valid option.
export function planDisjointOwnerGroups(groups){
  const used=new Map(),keys=new Set(),sources=new Set();
  assert(Array.isArray(groups)&&groups.length,'Empty owner batch');
  return groups.map(({key,sites})=>{
    assert(typeof key==='string'&&key.trim()&&!keys.has(key),'Missing or duplicate group key');
    keys.add(key);
    assert(Array.isArray(sites)&&[1,2].includes(sites.length),'Expected one job site or two catalog sites');
    const source=sites[0]?.[0]?.source;
    assert(source&&!sources.has(source.id),'Missing or duplicate building');
    sources.add(source.id);
    const diagnostics=[];
    const available=sites.map((options,slot)=>{
      assert(Array.isArray(options)&&options.length,'Empty site alternatives');
      return options.flatMap((record,alternative)=>{
        const {site,columns,reason,details,summary}=record;
        assert.deepEqual(record.source,source,'Alternative source/version/contract changed');
        assertCatalogSiteSeedPlan({source,sites:[site],purpose:'one-site-job'});
        const id={slot,alternative,site:site.site};
        if(reason){diagnostics.push({...id,reason,...details});return [];}
        const prior=used.get(site.seed),column=prior&&columns.find(c=>prior.has(c));
        if(column){
          diagnostics.push({...id,reason:'earlier-group-overlap',column,group:prior.get(column)});
          return [];
        }
        return [{site,columns,summary:{...summary,slot,alternative}}];
      });
    });
    const selected=[];
    if(sites.length===1&&available[0].length)selected.push(available[0][0]);
    if(sites.length===2&&available[0].length&&available[1].length){
      for(const first of available[0]){
        const second=available[1].find(x=>x.site.seed!==first.site.seed);
        if(second){selected.push(first,second);break;}
        diagnostics.push({slot:0,alternative:first.summary.alternative,
          site:first.site.site,reason:'no-independent-second-seed'});
      }
    }
    const purpose=sites.length===2?'two-world-catalog':'one-site-job';
    if(selected.length)assertCatalogSiteSeedPlan({source,sites:selected.map(x=>x.site),purpose});
    for(const {site,columns} of selected){
      if(!used.has(site.seed))used.set(site.seed,new Map());
      for(const c of columns)used.get(site.seed).set(c,key);
    }
    return {key,source,purpose,state:selected.length?'nominated':'hold',
      selected:selected.map(x=>x.summary),diagnostics,grantsPlacementAuthority:false};
  });
}

// Optional downstream probes may only veto or annotate an owner-clear option.
// Pass copies so a routing or camera probe cannot alter the verified geometry.
export async function inspectOwnerChoice({ref,record,read},inspectCandidate){
  if(record.reason||inspectCandidate===undefined)return record;
  const answer=await inspectCandidate({ref:structuredClone(ref),record:structuredClone(record),read});
  if(answer===undefined)return record;
  assert(answer&&typeof answer==='object','Invalid owner candidate probe result');
  if(answer.reason!=null){
    assert(typeof answer.reason==='string'&&answer.reason.trim(),'Invalid candidate refusal reason');
    return {...record,reason:answer.reason,details:{details:answer.details}};
  }
  assert(Object.hasOwn(answer,'summary'),'Candidate probe must annotate or refuse');
  return {...record,summary:{...record.summary,precheck:answer.summary}};
}

export async function screenPrestigeOwnerBatch(manifest,inputs,{resolveSource=denyExternal,inspectCandidate}={}){
  assert(manifest?.schema==='mythwrought.prestige-owner-batch.v1'&&Array.isArray(manifest.groups),
    'Invalid owner batch manifest');
  const files=new Map(), seen=new Map(), groups=[];
  function read(path,sha){
    assert(typeof path==='string'&&path.length&&pin(sha),'Required file and exact SHA-256 missing');
    assert(!files.has(path)||files.get(path)===sha,'Different pins on one path');
    files.set(path,sha);
    return readPinnedOwnerBytes(path,sha);
  }
  for(const group of manifest.groups){
    const sites=[];
    assert(Array.isArray(group.sites),'Missing site list');
    for(const {alternatives} of group.sites){
      assert(Array.isArray(alternatives),'Missing site alternatives');
      const choices=[];
      for(const ref of alternatives){
        const k=hash(ref);
        if(!seen.has(k)){
          const record=await inspect(ref,inputs,read,resolveSource);
          seen.set(k,await inspectOwnerChoice({ref,record,read},inspectCandidate));
        }
        choices.push(seen.get(k));
      }
      sites.push(choices);
    }
    groups.push({key:group.key,sites});
  }
  const result=planDisjointOwnerGroups(groups);
  for(const [path,sha] of files)readPinnedOwnerBytes(path,sha);
  inputs.checkCurrent();
  return {schema:'mythwrought.prestige-owner-batch-result.v1',...inputs.stamp,groups:result,
    grantsPlacementAuthority:false,reserved:false,admitted:false,requiresFreshWriterCheck:true};
}
