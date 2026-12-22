// The last step before the owner's catalog writer, for a passive public building in a Village or a Town.
// It reads the sealed index that prepublish already takes, and separates a wrong field name from different evidence.
// It adds no evidence rule, approval or publication. Every decision is made by the stock checks and the stock writer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {basename,dirname,isAbsolute,relative,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources} from './pinned-builder-sources.mjs';
import {prepare,serviceDraft} from './prepublish-prestige.mjs';
import {openOriginalServiceProduction,writeQualifiedOriginalServiceProduction} from './write-original-service-production.mjs';

const area='assets/civilization/ordinary-desert-production';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const kinds={digest:/^[0-9a-f]{64}$/,commit:/^[0-9a-f]{40}$/,text:/\S/};
const file={file:'text',sha256:'digest'},build={commit:'commit',seal:'digest',approvals:'digest'};
const surveyed={...build,report:'digest',occupancy:'digest',observation:'digest'};
const review={schema:'text',site:'digest',prefab:'digest',owner:{operator:'text',session:'text'}};
const receipt={schema:'text',kind:'text',evidence:'object',subject:{canonicalId:'text',sourceVersion:'digest',role:'text',
  placementContractSha256:'digest',prefabDependenciesSha256:'digest'}};

const siteScope={site:'text',seed:'integer',generator:'text',classification:'text',biome:'text',origin:['integer'],
  turns:'integer',placementAuthority:'text',servicePath:'text',baselineSha256:'digest',runtimeDependenciesSha256:'digest',
  placementSha256:'digest',pavingSha256:'digest'};
const prestigeScope={prestigePlanSha256:'digest',prestigeBeforeSha256:'digest'};

/** The stock handoff shapes in one place. A value only has to look right here. Whether it is true is for the stock checks. */
export const handoffShapes=Object.freeze({
  'prestige-sealed-review-v1':{schema:'text',directory:'text',approvals:'digest',entry:file,prefab:file,
    sites:[{...file,seal:'digest',launch:'digest'}]},
  entry:{canonicalId:'text',sourceVersion:'digest',role:'text',biome:'text',classes:['text'],placement:'object',
    prefabDependenciesSha256:'digest'},
  prefab:receipt,
  site:{...receipt,scope:{...siteScope,...prestigeScope}},
  ordinarySite:{...receipt,scope:siteScope},
  'prestige-owner-captured-site-review-v1':{...review,from:build,to:build,
    capture:{pair:'digest',report:'digest',runner:'digest',launch:'digest',proof:'digest'}},
  'prestige-owner-site-review-v1':{...review,from:surveyed,to:surveyed},
});

// approval, approvals and approvalsSha256 are one word spelled three ways.
const word=name=>name.toLowerCase().replace(/[^a-z]/g,'').replace(/sha$/,'').replace(/s$/,'');

/** Every field that is missing, misnamed or of the wrong kind. An empty list says nothing about the evidence. */
export function formatProblems(shape,value,at=''){
  if(Array.isArray(shape))return Array.isArray(value)&&value.length?
    value.flatMap((item,i)=>formatProblems(shape[0],item,at+'['+i+']')):[{at,problem:'needs a list'}];
  if(shape==='integer')return Number.isSafeInteger(value)?[]:[{at,problem:'not an integer'}];
  if(typeof shape==='string'&&shape!=='object')
    return typeof value==='string'&&kinds[shape].test(value)?[]:[{at,problem:'not a '+shape}];
  if(!value||typeof value!=='object'||Array.isArray(value))return [{at,problem:'needs an object'}];
  if(shape==='object')return [];
  const spare=Object.keys(value).filter(key=>!Object.hasOwn(shape,key));
  return Object.entries(shape).flatMap(([key,inner])=>{
    const where=at?at+'.'+key:key,found=spare.find(name=>word(name)===word(key));
    return Object.hasOwn(value,key)?formatProblems(inner,value[key],where):[{at:where,problem:'missing',...(found&&{found})}];
  });
}

/** Select a form, never an authority. The actual receipt still goes to the existing stock verifier. */
export function passiveSiteFormatProblems(value, entry) {
  const scope=value?.scope;
  if(scope?.placementAuthority!=='ordinary')return formatProblems(handoffShapes.site,value);
  const problems=formatProblems(handoffShapes.ordinarySite,value);
  if(scope.servicePath!=='ordinary'&&typeof scope.servicePath==='string')
    problems.push({at:'scope.servicePath',problem:'ordinary placement needs ordinary service for this helper'});
  for(const key of Object.keys(prestigeScope))
    if(Object.hasOwn(scope,key))problems.push({at:'scope.'+key,problem:'must not be supplied for ordinary placement'});
  if(!problems.length&&entry&&value?.subject?.canonicalId!==entry.canonicalId)
    problems.push({at:'subject.canonicalId',problem:'does not match the pinned entry'});
  if(!problems.length&&entry&&value?.subject?.sourceVersion!==entry.sourceVersion)
    problems.push({at:'subject.sourceVersion',problem:'does not match the pinned entry'});
  return problems;
}

/** The three fields that name one build, read from that commit. Use it for `from` and `to`, so that nobody types them. */
export function buildIdentity(commit){
  assert.match(commit,kinds.commit);
  const read=path=>execFileSync('git',['--no-replace-objects','cat-file','blob',commit+':'+path],{maxBuffer:16*1024**2});
  const [,approvals]=/"expectedApprovalSha256": "([0-9a-f]{64})"/.exec(read(area+'/catalog-pins.mjs').toString());
  return {commit,seal:sha(read('nonblock-stage-assets.json')),approvals};
}

function within(root,path){const r=relative(root,path);return r!==''&&r!=='..'&&!r.startsWith('..'+sep)&&!isAbsolute(r);}
export function detachedOutput(root,folder){
  const checkout=realpathSync(root),path=resolve(folder),parent=realpathSync(dirname(path));
  const output=resolve(parent,basename(path));
  assert(output!==checkout&&!within(checkout,output),'Write to a new folder outside the checkout');
  return output; // The stock writer uses non-recursive mkdir and refuses an existing target.
}
function parsed(bytes){try{return JSON.parse(bytes);}catch{return undefined;}}

// Reads only bytes that match their own pins. Bytes that do not match are different evidence, and stock reports those.
function handoffProblems(indexFile,index,siteReviews){
  const found=[],add=(where,list)=>found.push(...list.map(p=>({in:where,...p})));
  add('index',formatProblems(handoffShapes['prestige-sealed-review-v1'],index));
  if(!found.length&&index.schema!=='prestige-sealed-review-v1')add('index',[{at:'schema',problem:'unknown schema'}]);
  if(found.length)return {found};
  const input=realpathSync(dirname(resolve(indexFile))),folder=resolve(input,index.directory);
  function pinned(where,shape,{file,sha256},check=value=>formatProblems(handoffShapes[shape],value)){
    const path=resolve(folder,file);
    if(!within(input,folder)||!within(folder,path)){
      add(where,[{at:'file',problem:'path outside input'}]);return;
    }
    let bytes;
    try{
      const realFolder=realpathSync(folder),realFile=realpathSync(path);
      if(!within(input,realFolder)||!within(realFolder,realFile)){
        add(where,[{at:'file',problem:'path outside input'}]);return;
      }
      bytes=readFileSync(realFile);
    }catch(error){if(error.code!=='ENOENT')throw error;return;} // Missing evidence remains for stock.
    if(sha(bytes)!==sha256)return;
    const value=parsed(bytes);
    add(where,check(value));
    return value;
  }
  const entry=pinned('entry','entry',index.entry);
  pinned('prefab receipt','prefab',index.prefab);
  index.sites.forEach((row,i)=>pinned('site receipt '+(i+1),'site',row,value=>passiveSiteFormatProblems(value,entry)));
  if(siteReviews!==undefined&&!(siteReviews instanceof Map))add('site reviews',[{at:'',problem:'needs a Map'}]);
  else for(const [site,reviewInput] of siteReviews??[]){
    const {bytes,expectedSha256}=reviewInput??{};
    const where='review '+String(site).slice(0,12);
    if(!index.sites.some(row=>row.sha256===site))add(where,[{at:'key',problem:'not a site receipt digest from the index'}]);
    if(!(bytes instanceof Uint8Array)||sha(bytes)!==expectedSha256)continue;
    const body=parsed(bytes),shape=/^prestige-owner-/.test(body?.schema)&&handoffShapes[body.schema];
    add(where,shape?formatProblems(shape,body):[{at:'schema',problem:'not a review for a passive building'}]);
  }
  return {found,entry};
}

/** Returns one of four states. `format-only`: a named field to correct, and no evidence was judged. `not-eligible`: another
 * role or class has its own route. `evidence-differs`: the stock checks refused the evidence, with their own reason.
 * `ready-for-owner-write`: every stock check passed, and `write(folder)` runs the stock writer into a new outside folder. */
export async function openPassiveCatalogHandoff({indexFile,indexPin,siteReviews,verifySite}){
  const root=process.cwd(),builder=process.env.BUILDER,bytes=readFileSync(indexFile);
  if(sha(bytes)!==indexPin)return {state:'evidence-differs',reason:'the index is not the one that was pinned'};
  const {found,entry}=handoffProblems(indexFile,parsed(bytes),siteReviews);
  if(!builder)found.push({in:'environment',at:'BUILDER',problem:'missing'});
  if(found.length)return {state:'format-only',problems:found};
  if(entry&&(entry.role!=='passive-public-access'||entry.classes.length!==1||!['village','town'].includes(entry.classes[0])))
    return {state:'not-eligible',reason:'only a passive public building for one Village or Town class'};
  let checked;
  try{checked=await prepare({indexFile,indexPin,siteReviews,verifySite});}
  catch(error){
    // A programming or system fault is neither kind of refusal.
    if(!(error instanceof assert.AssertionError)&&error.constructor!==Error)throw error;
    const {code,decisions,path,actual,expected}=error,plain=[actual,expected].every(v=>typeof v==='string'&&v.length<=128);
    const reason=code==='PRESTIGE_SITE_HOLD'?'a site is on hold':code==='ENOENT'?'missing file '+path:
      plain?error.message.split('\n')[0]:error.message.replace(/\s+/g,' ').slice(0,240);
    // The stock check that refused, so that a bare assertion can still be found.
    const at=/^\s+at .*tools[\\/]civilization[\\/]([\w.-]+:\d+)/m.exec(error.stack)?.[1];
    return {state:'evidence-differs',reason,at,...(plain&&{actual,expected}),...(decisions&&{decisions}),cause:error};
  }
  const {plan,result,entry:candidate,prefab,sites,fixture,services}=checked;
  if(sites.length!==2)return {state:'evidence-differs',reason:'needs two independent sites'};
  const expectedApprovalSha256=plan.approvals;
  async function write(folder){
    const output=detachedOutput(root,folder);
    const {builderHead,builderTree}=await openPinnedBuilderSources(builder);
    const ledger=await openOriginalServiceProduction(resolve(root,area),{builderHead,builderTree});
    // No catalog rows are taken from the caller. The writer derives them, with sourceSelection, from the frozen Builder.
    return writeQualifiedOriginalServiceProduction({...ledger,root,output,builderHead,builderTree,pendingBuilder:builder,
      expectedApprovalSha256,siteReviews,verifySite,
      reviewedEntries:[{entry:candidate,prefab,sites,expectedScopes:sites.map(site=>site.scope)}]});
  }
  return {state:'ready-for-owner-write',subject:plan.subject,classes:plan.classes,sites:plan.sites,handback:result.handback??[],
    readback:plan,receiving:plan.fixtures.count||plan.fixtures.paired?serviceDraft(plan,fixture,services):null,write};
}

// Check only. Writing stays with the owner's own call.
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [indexFile,indexPin,...extra]=process.argv.slice(2);
  assert(indexPin&&!extra.length,'INDEX.json INDEX_SHA256');
  const {cause,write,readback,receiving,...shown}=await openPassiveCatalogHandoff({indexFile,indexPin});
  console.log(JSON.stringify(shown,null,2));
  process.exitCode={'ready-for-owner-write':0,'format-only':2,'not-eligible':3,'evidence-differs':4}[shown.state];
}
