// HB6 S22 continue only older desert and snow residuals from S14; preserve mountain and closed cohorts.
import {getHearthsSession14ResidualCohort} from './session14-support.mjs';
import {continueHearthsSupportSuccessor} from './session12-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
const ids=['r1:house:desert:large:015','r1:house:snow:large:018'];
function prior(){const pool=getHearthsSession14ResidualCohort();return ids.map(id=>{const s=pool.find(b=>b.id===id);if(!s||s.after.beyond5<=0)throw Error('S22 prior missing '+id);return s;});}
export function getHearthsSession22SupportCohort(){return prior().map(continueHearthsSupportSuccessor);}
export function auditHearthsSession22SupportCohort(){return prior().map(s=>{const next=continueHearthsSupportSuccessor(s);return auditHearthsPierFixtureClearance({...next,original:s.effective,piers:next.newPiers});});}
