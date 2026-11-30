// HB6 S33 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession32Services} from './session32-services.mjs';
import {getHearthsSession31BearingSuccessors} from './session31-bearing.mjs';
export function getHearthsSession33BearingPriors(){const rows=[...getHearthsSession32Services(),...getHearthsSession31BearingSuccessors().map(s=>s.effective)];const ids=["r1:farm-barn:snow:large:002","r1:lighthouse:desert:large:003","r1:lighthouse:temperate:small:002","r1:fishing-lodge:desert:large:003","r1:farm-barn:temperate:large:004","r1:greenhouse:desert:large:003","r1:greenhouse:temperate:large:004","r1:farm-barn:desert:medium:004","r1:bathhouse:snow:medium:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S33 identity changed');return rows;}
export function getHearthsSession33BearingSuccessors(){return getHearthsSession33BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
