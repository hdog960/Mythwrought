// HB6 S17: bounded continuation of S16 same-ID support cohort.
import {getHearthsSession16SupportCohort} from './session16-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession17SupportCohort(){return getHearthsSession16SupportCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function auditHearthsSession17SupportCohort(){const prior=getHearthsSession16SupportCohort().filter(s=>s.after.beyond5>0);return prior.map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
