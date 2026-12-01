// S38 provisional bounded bearing successors, not load-certified or physically admitted.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession37Services} from './session37-services.mjs';
export function getHearthsSession38BearingSuccessors(){return getHearthsSession37Services().map(b=>reinforceHearthsServiceBearing(b));}
