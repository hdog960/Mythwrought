// HB6 S31 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession30Services} from './session30-services.mjs';
import {getHearthsSession29BearingSuccessors} from './session29-bearing.mjs';
export function getHearthsSession31BearingPriors(){const rows=[...getHearthsSession30Services(),...getHearthsSession29BearingSuccessors().map(s=>s.effective)];const ids=["r1:lighthouse:temperate:small:002","r1:fishing-lodge:desert:large:003","r1:farm-barn:temperate:large:004","r1:greenhouse:desert:large:003","r1:greenhouse:temperate:large:004","r1:farm-barn:desert:medium:004","r1:bathhouse:snow:medium:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S31 identity changed');return rows;}
export function getHearthsSession31BearingSuccessors(){return getHearthsSession31BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
