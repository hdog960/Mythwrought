// HB6 S23 close final two older residual identities. All previous sources remain immutable.
import {getHearthsSession14ResidualCohort} from './session14-support.mjs';
import {getHearthsSession22SupportCohort} from './session22-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession23PriorCohort(){
 const snow=getHearthsSession22SupportCohort().find(s=>s.id==='r1:house:snow:large:018');
 const mountain=getHearthsSession14ResidualCohort().find(s=>s.id==='r1:house:mountain:large:020');
 if(snow?.after.beyond5!==10||mountain?.after.beyond5!==1)throw Error('Unexpected final residual inputs');
 return [snow,mountain];
}
export function getHearthsSession23SupportCohort(){return getHearthsSession23PriorCohort().map(continueHearthsSupportSuccessor);}
export function auditHearthsSession23SupportCohort(){return getHearthsSession23PriorCohort().map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
