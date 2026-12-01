// S41 bounded additive successors: preserve S40 Slatehoof and earlier complete closures.
import {reinforceHearthsServiceBearing,auditHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession40WallSuccessors} from './session40-wall-extensions.mjs';
import {getHearthsSession41Services} from './session41-services.mjs';
import {getHearthsSession32Services} from './session32-services.mjs';
// S32 originals each received the unchanged standard algorithm in S33, S35 and S37.
// Reconstruct only the two selected older identities; do not rerun prior qualification.
const olderExpected={"r1:farm-barn:snow:large:002":[0,120,40],"r1:lighthouse:desert:large:003":[0,258,40]};
export function getHearthsSession41BearingSuccessors(){const older=getHearthsSession32Services().map(original=>{const b=[33,35,37].reduce(b=>reinforceHearthsServiceBearing(b).effective,original),a=auditHearthsServiceBearing(b);if(JSON.stringify([a.unreachable.length,a.beyond5.length,a.groundedRoots])!==JSON.stringify(olderExpected[b.id]))throw Error('S37 older baseline mismatch');return b;});return [...getHearthsSession40WallSuccessors().filter(s=>s.after.unreachable.length+s.after.beyond5.length>0).map(s=>s.effective),...getHearthsSession41Services(),...older].map(b=>reinforceHearthsServiceBearing(b));}
