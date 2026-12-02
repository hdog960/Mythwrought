// HB6 S29 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession28Services} from './session28-services.mjs';
import {getHearthsSession26BearingSuccessors} from './session26-bearing.mjs';
export function getHearthsSession29BearingPriors(){const rows=[...getHearthsSession28Services(),...getHearthsSession26BearingSuccessors().map(s=>s.effective)];const ids=["r1:farm-barn:temperate:large:004","r1:greenhouse:desert:large:003","r1:greenhouse:temperate:large:004","r1:farm-barn:desert:medium:004","r1:bathhouse:snow:medium:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S29 identity changed');return rows;}
export function getHearthsSession29BearingSuccessors(){return getHearthsSession29BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
