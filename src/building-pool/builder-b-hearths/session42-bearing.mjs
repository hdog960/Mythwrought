// S42 bounded successors. Completed S41 and predecessor closures are excluded.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession41WallSuccessors} from './session41-wall-extensions.mjs';
import {getHearthsSession42Services} from './session42-services.mjs';
export function getHearthsSession42BearingSuccessors(){return [...getHearthsSession41WallSuccessors().filter(s=>s.after.unreachable.length+s.after.beyond5.length>0).map(s=>s.effective),...getHearthsSession42Services()].map(b=>reinforceHearthsServiceBearing(b));}
