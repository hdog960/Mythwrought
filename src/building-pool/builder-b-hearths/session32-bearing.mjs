// HB6 S32 bounded same-ID successors, original geometry immutable.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession31Services} from './session31-services.mjs';
import {getHearthsSession30BearingSuccessors} from './session30-bearing.mjs';
export function getHearthsSession32BearingPriors(){const rows=[...getHearthsSession31Services(),...getHearthsSession30BearingSuccessors().map(s=>s.effective)];const ids=["r1:farm-barn:desert:large:003","r1:bathhouse:desert:large:003","r1:farm-barn:snow:small:004","r1:greenhouse:snow:medium:003","r1:fishing-lodge:desert:medium:004","r1:harbor-office:desert:large:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S32 identity changed');return rows;}
export function getHearthsSession32BearingSuccessors(){return getHearthsSession32BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}
