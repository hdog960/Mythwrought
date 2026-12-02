// HB6 S20 continuation of S19 residual, preserve closed cohorts.
import {getHearthsSession19SupportCohort} from './session19-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession20SupportCohort(){return getHearthsSession19SupportCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function auditHearthsSession20SupportCohort(){return getHearthsSession19SupportCohort().filter(s=>s.after.beyond5>0).map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
