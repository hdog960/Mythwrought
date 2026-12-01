// HB6 S14: preserve all previous same-ID sources, audit only additional cells.
import {getHearthsSession13ResidualCohort,getHearthsSession13NextCohort} from './session13-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {getHearthsSession10Houses} from './session10-houses.mjs';
import {buildHearthsSupportSuccessor} from './session09-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession14PriorResidualCohort(){
 return [...getHearthsSession13ResidualCohort(),...getHearthsSession13NextCohort()].filter(s=>s.after.beyond5>0);
}
export function getHearthsSession14ResidualCohort(){return getHearthsSession14PriorResidualCohort().map(continueHearthsSupportSuccessor);}
export function getHearthsSession14NextCohort(){return getHearthsSession10Houses().map(buildHearthsSupportSuccessor);}
export function getHearthsSession14SupportSuccessors(){return [...getHearthsSession14ResidualCohort().filter(s=>s.newPiers.length),...getHearthsSession14NextCohort().filter(s=>s.piers.length)];}
export function auditHearthsSession14NewPierClearance(){
 const prior=getHearthsSession14PriorResidualCohort();
 const continued=prior.map(continueHearthsSupportSuccessor);
 return [...continued.map((s,i)=>auditHearthsPierFixtureClearance({...s,original:prior[i].effective,piers:s.newPiers})),...getHearthsSession14NextCohort().map(auditHearthsPierFixtureClearance)];
}
