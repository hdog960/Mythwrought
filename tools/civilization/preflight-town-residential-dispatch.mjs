// Pre-dispatch receipt for the existing ordinary Town residential runner. No world mounting.
import {createHash} from 'node:crypto';
import {openTownResidentialReview,isUntouchedTownSave} from './desert-town-passive-receiver.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const valueDigest=value=>digest(JSON.stringify(value));
const hex=/^[a-f0-9]{64}$/;

export async function prepareTownResidentialDispatch({builder,stock,requestBytes,requestSha256,intrinsicBytes,intrinsicSha256}={}){
  const began=performance.now();
  const finish=(status,reason,evidence={},authorized)=>({...(authorized??{}),receipt:{
    schema:'mythwrought.prestige-dispatch-readiness.v1',
    lane:'ordinary-town-residential',status,reason,
    milliseconds:Math.round(performance.now()-began),
    authority:false,changesAssignmentClock:false,qualification:'not-run',
    ...evidence,
  }});
  const matches=(bytes,sha,max)=>bytes instanceof Uint8Array&&bytes.length<=max&&hex.test(sha??'')&&digest(bytes)===sha;
  if(!matches(requestBytes,requestSha256,2_000_000))return finish('blocked','missing-or-changed-ranked-request');
  if(!matches(intrinsicBytes,intrinsicSha256,16_000_000))return finish('blocked','missing-or-changed-intrinsic-report',{requestSha256});
  let request;
  try{request=JSON.parse(requestBytes);}catch{return finish('blocked','invalid-ranked-request',{requestSha256});}
  const {seed,before,beforeSha256,site,siteSha256,source,bounds,heldLots}=request??{};
  const custody={requestSha256,intrinsicSha256,site:site?.id,canonicalId:source?.canonicalId};
  if(!Number.isSafeInteger(seed)||!before||!site||!source||!bounds||!Array.isArray(heldLots)||
      valueDigest(before)!==beforeSha256||valueDigest(site)!==siteSha256||!isUntouchedTownSave(before,seed))
    return finish('blocked','descriptor-or-bank-custody-invalid',custody);
  if(stock?.catalog?.get(source.canonicalId)?.sourceVersion)
    return finish('blocked','already-admitted-in-current-catalog',custody);
  try{
    const handle=await openTownResidentialReview({builder,stock,site,source,heldLots,
      intrinsic:{reportBytes:intrinsicBytes,reportSha256:intrinsicSha256}});
    if(!handle||handle.scope.seed!==seed)return finish('blocked','stock-source-or-scope-refused',custody);
    const contract=handle.catalog.get(source.canonicalId).placement;
    return finish('dispatchable','exact-inputs-ready-native-required',{
      ...custody,sourceVersion:source.sourceVersion,contractSha256:source.placementContractSha256,beforeSha256,siteSha256,
      turns:source.turns,dimensions:contract.dimensions,foundationContacts:contract.foundations.length,
      rankedSearchBounds:bounds,declaredHeldLots:heldLots.length,role:handle.role,
      protection:{declaredReservations:'validated-by-stock-receiver',actualWorld:'unknown-use-stock-native-check'},
    },{handle,request});
  }catch(error){
    return finish('blocked','stock-intrinsic-or-receiver-refused',{
      ...custody,detail:String(error?.message??error).slice(0,800),
    });
  }
}

export async function preflightTownResidentialDispatch(input){
  return (await prepareTownResidentialDispatch(input)).receipt;
}
