// S27 bounded same-ID successors; preserve all originals.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession22Services} from './session22-services.mjs';
import {getHearthsSession25BearingSuccessors} from './session25-bearing.mjs';
export function getHearthsSession27BearingPriors(){
 const rows=[...getHearthsSession22Services(),...getHearthsSession25BearingSuccessors().map(s=>s.effective)];
 const ids=["r1:fishing-lodge:desert:medium:004","r1:harbor-office:desert:large:003","r1:farm-barn:temperate:small:002","r1:stable:temperate:medium:001","r1:fishing-lodge:snow:medium:003"];
 if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S27 identity changed');
 return rows;
}
export function getHearthsSession27BearingSuccessors(){return getHearthsSession27BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
