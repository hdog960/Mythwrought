// HB6 S19 continuation of S14's next cohort, without touching closed S16 cohort.
import {getHearthsSession14NextCohort} from './session14-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession19SupportCohort(){return getHearthsSession14NextCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function auditHearthsSession19SupportCohort(){return getHearthsSession14NextCohort().filter(s=>s.after.beyond5>0).map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
