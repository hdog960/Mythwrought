// HB6 S18 bounded continuation; retain all earlier piers and original identities.
import {getHearthsSession17SupportCohort} from './session17-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession18SupportCohort(){return getHearthsSession17SupportCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function auditHearthsSession18SupportCohort(){return getHearthsSession17SupportCohort().filter(s=>s.after.beyond5>0).map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
