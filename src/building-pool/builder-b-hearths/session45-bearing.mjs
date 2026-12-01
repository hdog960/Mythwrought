// HB6 S45 scoped bounded repair of eight remaining non-Moonfern S44 lineages.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession44WallSuccessors} from './session44-wall-extensions.mjs';
export function getHearthsSession45BearingSuccessors(){return getHearthsSession44WallSuccessors().filter(s=>s.after.unreachable.length+s.after.beyond5.length>0&&s.id!=='r1:lighthouse:enchanted-forest:medium:002').map(s=>reinforceHearthsServiceBearing(s.effective));}
