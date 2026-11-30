// HB6 S30 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession29Services} from './session29-services.mjs';
import {getHearthsSession28BearingSuccessors} from './session28-bearing.mjs';
export function getHearthsSession30BearingPriors(){const rows=[...getHearthsSession29Services(),...getHearthsSession28BearingSuccessors().map(s=>s.effective)];const ids=["r1:farm-barn:snow:small:004","r1:greenhouse:snow:medium:003","r1:fishing-lodge:desert:medium:004","r1:harbor-office:desert:large:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S30 identity changed');return rows;}
export function getHearthsSession30BearingSuccessors(){return getHearthsSession30BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
