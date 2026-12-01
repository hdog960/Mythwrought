// HB6 S16 isolated same-ID support proposals for the next S11 original cohort.
import {getHearthsSession11Houses} from './session11-houses.mjs';
import {buildHearthsSupportSuccessor} from './session09-support.mjs';
import {auditHearthsPierFixtureClearance} from './session11-support.mjs';
export function getHearthsSession16SupportCohort(){return getHearthsSession11Houses().map(buildHearthsSupportSuccessor);}
export function auditHearthsSession16SupportCohort(){return getHearthsSession16SupportCohort().map(auditHearthsPierFixtureClearance);}
