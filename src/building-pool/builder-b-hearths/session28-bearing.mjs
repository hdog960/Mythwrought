// HB6 S28 bounded continuation of the exact S27 Saltreed/Miragequay successors.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession27BearingSuccessors} from './session27-bearing.mjs';
export function getHearthsSession28BearingPriors(){const rows=getHearthsSession27BearingSuccessors().slice(0,2).map(s=>s.effective);const ids=["r1:fishing-lodge:desert:medium:004","r1:harbor-office:desert:large:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S28 identity changed');return rows;}
export function getHearthsSession28BearingSuccessors(){return getHearthsSession28BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
