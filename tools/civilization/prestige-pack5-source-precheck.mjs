import { createHash } from 'node:crypto';
import { resolveHearthCell } from '../../src/civilization/hearth-materializer.mjs';

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Bounds the work only. The largest ordinary building in the frozen source has 50,218 cells.
const maxRows=65536,maxDisplayedIssues=32;
const xyz=at=>Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger);
function observe(rows) {
  const issues=[];
  let checked=0, issueCount=0;
  for(const cell of rows) {
    if(typeof cell?.asset!=='string'||!cell.asset.startsWith('pack5:'))continue;
    checked++;
    let issue;
    if(!xyz(cell.at))issue={kind:'invalid-descriptor',reason:'invalid-authored-coordinate'};
    else if(cell.variant===undefined||cell.variant===null||cell.variant==='')issue={kind:'missing-variant'};
    else {
      try {resolveHearthCell(cell);}
      catch(error){issue={kind:'invalid-descriptor',reason:error.message};}
    }
    if(issue){
      issueCount++;
      if(issues.length<maxDisplayedIssues)issues.push({asset:cell.asset,at:xyz(cell.at)?[...cell.at]:null,
        role:typeof cell.role==='string'?cell.role:null,...issue});
    }
  }
  return {checked,issueCount,issues};
}

/** Review-only receiving geometry precheck. Expected overlay digest is supplied
 * by the trusted receiving adapter, not an unverified candidate. Without the
 * actual mounted-ready overlay a raw observation is only a diagnostic. */
export function inspectPack5SourceAdmissibility({canonicalId,sourceVersion,blueprint,
  mountedOverlay,expectedOverlaySha256,expectedPayloadSha256=sourceVersion}={}) {
  const subject={canonicalId,sourceVersion,scope:'pack5-source-variants-only',grantsPlacementAuthority:false};
  const not=(reason,rawObservation)=>({...subject,state:'not-verified',reason,...(rawObservation&&{rawObservation})});
  if(!blueprint||blueprint.id!==canonicalId||!Array.isArray(blueprint.placements)||
      blueprint.placements.length>maxRows||digest(blueprint)!==expectedPayloadSha256)return not('unverified-exact-original');
  if(!mountedOverlay)return not('no-authenticated-mounted-ready-overlay',observe(blueprint.placements));
  if(!Array.isArray(mountedOverlay.staticPlacements)||mountedOverlay.staticPlacements.length>maxRows||
      !mountedOverlay.original||digest(mountedOverlay.original)!==expectedPayloadSha256||
      digest(mountedOverlay)!==expectedOverlaySha256)return not('stale-or-foreign-mounted-overlay');
  const observed=observe(mountedOverlay.staticPlacements);
  return {...subject,state:observed.issueCount?'refused':'verified',...observed};
}
