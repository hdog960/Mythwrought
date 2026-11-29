// Compose Acid A's private staging with the existing shared sidecar codec.
// No independent save, terrain write or durable authority. The host owns
// atomic adoption of the returned shared state and ALL companion ledgers.
import {stageAcidBoundary} from './staging.mjs';

function exact(o,keys){
  if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))
    throw new TypeError('Invalid acid persistence companion');
}
export function stageAcidPersistence({codec,shared,acid,expectedRevision,readRevision,
  createLiquidEngine,engineOptions,reactionOptions,corrosionOptions,changed,
  reactionVisits,corrosionVisits,maxStageCells,maxOutputChanged}={}){
  if(typeof codec?.validate!=='function'||typeof codec?.encode!=='function'||typeof readRevision!=='function')
    throw new TypeError('Explicit shared codec and host revision required');
  const canonical=codec.validate(shared);
  exact(acid,['version','worldId','policyId','revision','scheduler','corrosion']);
  if(acid.version!==1||acid.worldId!==canonical.worldId||acid.policyId!==canonical.policyId||acid.revision!==canonical.revision)
    throw new TypeError('Acid companion identity or revision mismatch');
  const result=stageAcidBoundary({state:{version:1,revision:canonical.revision,engine:canonical.resident,
    scheduler:acid.scheduler,corrosion:acid.corrosion},expectedRevision,readRevision,
    createLiquidEngine,engineOptions,reactionOptions,corrosionOptions,changed,
    reactionVisits,corrosionVisits,maxStageCells,maxOutputChanged});
  if(result.status!=='staged')return result;
  const next=codec.validate({...canonical,revision:result.next.revision,resident:result.next.engine});
  const encoded=codec.encode(next);
  if(readRevision()!==expectedRevision)return Object.freeze({status:'rejected',reason:'stale-revision',expectedRevision});
  const companion=Object.freeze({version:1,worldId:next.worldId,policyId:next.policyId,revision:next.revision,
    scheduler:result.next.scheduler,corrosion:result.next.corrosion});
  const {next:discarded,...report}=result;
  return Object.freeze({status:'staged',expectedRevision,shared:next,acid:companion,encoded,report:Object.freeze(report)});
}
