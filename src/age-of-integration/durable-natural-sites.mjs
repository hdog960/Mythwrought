// S72 candidate admission receipts on original GI2; explicit owner policy only.
// Bounded technical review scope, not a rarity or occurrence policy.
import {createNaturalShrineReview,surfaceCandidateGeometry} from './natural-shrine-review.mjs';
import {loadExploration,mapStorageKey} from '../exploration-map.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {knownLifecycle} from '../age-of-ancients/blessing-policy.mjs';
import {gameplayTransition} from './gameplay-transactions.mjs';
export const SITE_SOURCE='world:ancient-site-admit';
const MAX_SITES=32,MAX_HISTORY=8192,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(v=>Object.hasOwn(o,v));
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const overlap=(a,b)=>a[0]<=b[3]&&a[3]>=b[0]&&a[2]<=b[5]&&a[5]>=b[2];
const claim=r=>'ancient-site:'+r.request.slug+':'+r.origin.join('/');
function validRow(r,worldKey,seed,sourceCommit){
 try{
  if(!exact(r,['identity','request','origin','cell','bounds','seed','sourceCommit','admissionGeneration','receiptRevision'])||r.seed!==seed||r.sourceCommit!==sourceCommit||!token(r.admissionGeneration)||!nat(r.receiptRevision)||r.receiptRevision<1)return false;
  const g=surfaceCandidateGeometry(seed,r.request);
  return !!g&&same(g.origin,r.origin)&&same(g.cell,r.cell)&&same(g.bounds,r.bounds)&&knownLifecycle.create(worldKey,r.request.slug,r.origin).identity===r.identity;
 }catch{return false;}
}
function validRows(rows,worldKey,seed,sourceCommit){
 return Array.isArray(rows)&&rows.length<=MAX_SITES&&rows.every((r,i)=>validRow(r,worldKey,seed,sourceCommit)&&rows.slice(0,i).every(p=>p.identity!==r.identity&&p.receiptRevision!==r.receiptRevision&&!overlap(p.bounds,r.bounds)));
}
export function composeNaturalSiteAdmission({ports,terrain,worldKey,actorId,sourceCommit,storage,isCurrent,verifyExploration,verifyProtectedClearance,authorizeAdmission}={}){
 if(!ports?.base||!Array.isArray(ports.routes)||ports.routes.some(r=>r.source===SITE_SOURCE)||!token(sourceCommit)||![isCurrent,verifyExploration,verifyProtectedClearance,authorizeAdmission].every(f=>typeof f==='function'))throw Error('Missing site owner');
 const scope=Object.freeze({...ports.base.scope}),seed=terrain.seed,mapKey=mapStorageKey(seed),epoch=createMobSourceRevision(terrain);
 const validate=raw=>{try{return ports.base.validateState(raw)===true&&validRows(JSON.parse(raw).naturalSites,worldKey,seed,sourceCommit);}catch{return false;}};
 function plan(q,raw){
  let review;
  try{
   if(q.source!==SITE_SOURCE||q.actorId!==actorId||!validate(raw)||isCurrent()!==true||q.sourceRevision!=='terrain:'+epoch()||!nat(q.expectedRevision))return null;
   const e=JSON.parse(q.evidence),s=JSON.parse(raw),old=s.naturalSites;
   if(!exact(e,['request','history'])||typeof e.history!=='string'||e.history.length>MAX_HISTORY||e.history!==storage.getItem(mapKey)||old.length>=MAX_SITES)return null;
   const g=surfaceCandidateGeometry(seed,e.request);
   if(!g||old.some(r=>overlap(r.bounds,g.bounds)))return null;
   review=createNaturalShrineReview({world:terrain,worldKey,scope,storage,requests:[e.request],isCurrent,verifyExploration,verifyProtectedClearance});
   if(!review.ok||!review.isCurrent())return null;
   const p=review.placements[0],r={identity:p.identity,request:e.request,origin:p.origin,cell:p.cell,bounds:g.bounds,seed,sourceCommit,admissionGeneration:scope.generation,receiptRevision:q.expectedRevision+1};
   if(!validRow(r,worldKey,seed,sourceCommit))return null;
   const f={scope,actorId,site:r,history:e.history,terrainRevision:epoch()};
   const verify=()=>authorizeAdmission(copy(f),q,raw)===true&&review.isCurrent()&&storage.getItem(mapKey)===e.history&&q.sourceRevision==='terrain:'+epoch();
   if(!verify()||!verify())return null;
   const state=JSON.stringify({...s,naturalSites:[...old,r]});
   if(state.length>65536||!validate(state))return null;
   return {claim:claim(r),state,outcome:JSON.stringify({version:1,kind:SITE_SOURCE,scope,site:r})};
  }catch{return null;}finally{review?.close?.();}
 }
 return {...ports,base:{...ports.base,validateState:validate},routes:[...ports.routes,{source:SITE_SOURCE,plan}],additionalCommitGuard:(before,after,q)=>{
  try{
   if(ports.additionalCommitGuard!==undefined&&ports.additionalCommitGuard(before,after,q)!==true)return false;
   const a=JSON.parse(before),b=JSON.parse(after);
   if(q.source!==SITE_SOURCE)return same(JSON.parse(a.state).naturalSites,JSON.parse(b.state).naturalSites);
   const p=plan(q,a.state),r=b.receipts.at(-1);
   return !!p&&p.state===b.state&&p.claim===r.claim&&p.outcome===r.outcome&&same(q,r.request);
  }catch{return false;}
 }};
}
// Historical map is read only from the actual original admission receipt.
// Current explored bytes may grow, but may not erase earlier observations.
// Still requires an explicit historical/physical owner witness on every read.
export async function openCommittedNaturalSite({world,terrain,worldKey,actorId,sourceCommit,storage,identity,isCurrent,verifyHistory,verifyProtectedClearance,verifyCommittedRevision}={}){
 let review;
 try{
  if(![isCurrent,verifyHistory,verifyProtectedClearance,verifyCommittedRevision].every(f=>typeof f==='function')||isCurrent()!==true||world.isCurrent()!==true||world.host.readContext()?.actorId!==actorId)return null;
  const snap=await world.transactions.snapshot(),checked=gameplayTransition(snap.raw,{kind:'snapshot'},world.host).result;
  if(!snap.ok||!checked.ok||checked.raw!==snap.raw||checked.revision!==snap.revision)return null;
  const a=JSON.parse(snap.raw),s=JSON.parse(a.state),scope=world.host.scope,seed=terrain.seed;
  if(!validRows(s.naturalSites,worldKey,seed,sourceCommit))return null;
  const site=s.naturalSites.find(r=>r.identity===identity);if(!site)return null;
  const receipt=a.receipts[site.receiptRevision-1],out=JSON.parse(receipt.outcome),e=JSON.parse(receipt.request.evidence);
  if(receipt.revision!==site.receiptRevision||receipt.request.source!==SITE_SOURCE||receipt.request.actorId!==actorId||receipt.claim!==claim(site)||
     out.kind!==SITE_SOURCE||!same(out.site,site)||!same(e.request,site.request)||out.scope.worldId!==scope.worldId||out.scope.profileId!==scope.profileId||out.scope.generation!==site.admissionGeneration||
     typeof e.history!=='string'||e.history.length>MAX_HISTORY)return null;
  const mapKey=mapStorageKey(seed),currentHistory=storage.getItem(mapKey),historicalStorage={getItem:k=>k===mapKey?e.history:null};
  const old=loadExploration(historicalStorage,seed),current=loadExploration(storage,seed);
  if(typeof currentHistory!=='string'||old.readOnly||current.readOnly||[...old.seen].some(k=>!current.seen.has(k)))return null;
  const f={scope,actorId,site,receipt,currentHistory,revision:snap.revision};
  const live=()=>{try{return isCurrent()===true&&world.isCurrent()===true&&storage.getItem(mapKey)===currentHistory&&verifyCommittedRevision(copy(f))===true&&verifyHistory(copy(f))===true;}catch{return false;}};
  if(!live())return null;
  review=createNaturalShrineReview({world:terrain,worldKey,scope,storage:historicalStorage,requests:[site.request],isCurrent:live,verifyExploration:()=>live(),verifyProtectedClearance});
  if(!review.ok||!review.isCurrent()||review.placements[0].identity!==identity){review?.close?.();return null;}
  const after=await world.transactions.snapshot();
  if(!after.ok||after.raw!==snap.raw||!review.isCurrent()){review.close();return null;}
  return Object.freeze({site:copy(site),revision:snap.revision,terrain:review.terrain,isCurrent:review.isCurrent,readPlacement:review.readPlacement,terrainRevision:review.terrainRevision,close:review.close});
 }catch{review?.close?.();return null;}
}
