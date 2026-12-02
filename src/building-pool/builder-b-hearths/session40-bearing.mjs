// S40 bounded additive successors from exact S39 effective and S40 original sources.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession39WallSuccessors} from './session39-wall-extensions.mjs';
import {getHearthsSession40Services} from './session40-services.mjs';
export function getHearthsSession40BearingSuccessors(){return [...getHearthsSession39WallSuccessors().map(s=>s.effective),...getHearthsSession40Services()].map(b=>reinforceHearthsServiceBearing(b));}
