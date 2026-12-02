// HB6 S13: bounded same-ID continuation and the next two retained original designs.
import {getHearthsSession12ResidualCohort,getHearthsSession12NextCohort,continueHearthsSupportSuccessor} from './session12-support.mjs';
import {getHearthsSession09Houses} from './session09-houses.mjs';
import {buildHearthsSupportSuccessor} from './session09-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession13PriorResidualCohort(){
 return [...getHearthsSession12ResidualCohort(),...getHearthsSession12NextCohort()].filter(s=>s.after.beyond5>0);
}
export function getHearthsSession13ResidualCohort(){return getHearthsSession13PriorResidualCohort().map(continueHearthsSupportSuccessor);}
export function getHearthsSession13NextCohort(){return getHearthsSession09Houses().map(buildHearthsSupportSuccessor);}
export function getHearthsSession13SupportSuccessors(){return [...getHearthsSession13ResidualCohort().filter(s=>s.newPiers.length),...getHearthsSession13NextCohort().filter(s=>s.piers.length)];}
// Scope to new piers only: the prior effective cells are already qualified
// against these unchanged fixture sources. Preserve all earlier evidence.
export function auditHearthsSession13NewPierClearance(){
 const previous=getHearthsSession13PriorResidualCohort();
 const continued=previous.map(continueHearthsSupportSuccessor);
 return [...continued.map((s,i)=>auditHearthsPierFixtureClearance({...s,original:previous[i].effective,piers:s.newPiers})),...getHearthsSession13NextCohort().map(auditHearthsPierFixtureClearance)];
}
