// HB6 S21 finish remaining Hazelcross span cohort; closed identities excluded.
import {getHearthsSession20SupportCohort} from './session20-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession21SupportCohort(){return getHearthsSession20SupportCohort().filter(s=>s.after.beyond5>0).map(continueHearthsSupportSuccessor);}
export function auditHearthsSession21SupportCohort(){return getHearthsSession20SupportCohort().filter(s=>s.after.beyond5>0).map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
