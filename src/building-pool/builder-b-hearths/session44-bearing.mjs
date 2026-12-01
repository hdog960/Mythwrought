// HB6 S44: preserve completed S43 closures and resume three authenticated older lineages.
import {reinforceHearthsServiceBearing,auditHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession43WallSuccessors} from './session43-wall-extensions.mjs';
import {getHearthsSession30Services} from './session30-services.mjs';
import {getHearthsSession31Services} from './session31-services.mjs';
const expected={"r1:fishing-lodge:desert:large:003":[0,155,50],"r1:farm-barn:desert:large:003":[0,307,42],"r1:bathhouse:desert:large:003":[9,271,40]};
export function getHearthsSession44BearingSuccessors(){
 const older=[...getHearthsSession30Services().filter(b=>expected[b.id]).map(b=>[31,33,35,37].reduce(x=>reinforceHearthsServiceBearing(x).effective,b)),...getHearthsSession31Services().map(b=>[32,34,36].reduce(x=>reinforceHearthsServiceBearing(x).effective,b))];
 for(const b of older){const a=auditHearthsServiceBearing(b);if(JSON.stringify([a.unreachable.length,a.beyond5.length,a.groundedRoots])!==JSON.stringify(expected[b.id]))throw Error('S44 older baseline mismatch '+b.id);}
 return [...getHearthsSession43WallSuccessors().filter(s=>s.after.unreachable.length+s.after.beyond5.length>0).map(s=>s.effective),...older].map(b=>reinforceHearthsServiceBearing(b));
}
