// S43 bounded successors. Preserve completed prior closures, including Frostlantern.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession42WallSuccessors} from './session42-wall-extensions.mjs';
import {getHearthsSession43Services} from './session43-services.mjs';
export function getHearthsSession43BearingSuccessors(){return [...getHearthsSession42WallSuccessors().filter(s=>s.after.unreachable.length+s.after.beyond5.length>0).map(s=>s.effective),...getHearthsSession43Services()].map(b=>reinforceHearthsServiceBearing(b));}
