// S39 bounded additive source successors; not load-certified.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession38Services} from './session38-services.mjs';
import {getHearthsSession39Services} from './session39-services.mjs';
export function getHearthsSession39BearingSuccessors(){return [...getHearthsSession38Services(),...getHearthsSession39Services()].map(b=>reinforceHearthsServiceBearing(b));}
